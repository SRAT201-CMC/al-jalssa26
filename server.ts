import express from 'express';
import http from 'http';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { WebSocket, WebSocketServer } from 'ws';
import { DEFAULT_PUNISHMENTS } from './src/shared/punishments.js';
import { pickQuestionsForGame, shuffleArray } from './src/shared/questions.js';
import type {
  ClientMessage,
  DealtPunishmentCard,
  NetworkInfo,
  PlayerState,
  PunishmentCardDef,
  QuestionCategory,
  QuestionItem,
  RoomState,
  ServerMessage,
} from './src/shared/types.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const MAX_PLAYERS = 8;

interface ServerRoom {
  state: RoomState;
  questions: QuestionItem[];
  sockets: Map<string, WebSocket>; // playerId -> ws
  timerHandle: NodeJS.Timeout | null;
}

const rooms = new Map<string, ServerRoom>();

function generateRoomCode(): string {
  for (let attempt = 0; attempt < 100; attempt += 1) {
    const code = String(Math.floor(1000 + Math.random() * 9000));
    if (!rooms.has(code)) return code;
  }
  return String(Date.now()).slice(-4);
}

function getLanUrls(port: number): string[] {
  const urls: string[] = [];
  const nets = os.networkInterfaces();
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] ?? []) {
      if (net.family === 'IPv4' && !net.internal && !net.address.startsWith('169.254.')) {
        urls.push(`http://${net.address}:${port}`);
      }
    }
  }
  return urls;
}

function sendJson(ws: WebSocket | undefined, msg: ServerMessage): void {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(msg));
  }
}

function broadcastRoom(room: ServerRoom, event?: ServerMessage): void {
  room.state.updatedAt = Date.now();
  const statePayload = JSON.stringify({ type: 'room:state', state: room.state } satisfies ServerMessage);
  const eventPayload = event ? JSON.stringify(event) : null;
  for (const ws of room.sockets.values()) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(statePayload);
      if (eventPayload) ws.send(eventPayload);
    }
  }
}

function clearRoomTimer(room: ServerRoom): void {
  if (room.timerHandle) {
    clearTimeout(room.timerHandle);
    room.timerHandle = null;
  }
}

function sanitizeText(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function getNextAvailableCharacter(room: ServerRoom, preferred: string): string {
  const taken = new Set(room.state.players.map((p) => p.characterId));
  const pool = [
    'tea_master',
    'atlas_lion',
    'philosopher',
    'gnawa',
    'explorer',
    'chef',
    'poet',
    'strategist',
  ];
  if (preferred && pool.includes(preferred) && !taken.has(preferred)) {
    return preferred;
  }
  return pool.find((id) => !taken.has(id)) ?? preferred ?? 'tea_master';
}

function startQuestionPhase(room: ServerRoom): void {
  clearRoomTimer(room);
  const q = room.questions[room.state.roundIndex];
  if (!q) {
    enterPunishmentIntro(room);
    return;
  }
  const now = Date.now();
  const durationMs = room.state.settings.timerSeconds * 1000;
  room.state.phase = 'QUESTION';
  room.state.questionStartedAt = now;
  room.state.questionEndsAt = now + durationMs;
  room.state.answeredPlayerIds = [];
  room.state.currentQuestion = {
    id: q.id,
    category: q.category,
    question: q.question,
    options: q.options,
  };
  room.state.players.forEach((p) => {
    p.lastAnswerIndex = null;
    p.lastAnswerCorrect = null;
    p.lastPointsEarned = 0;
    p.lastAnswerMs = null;
  });

  room.timerHandle = setTimeout(() => {
    revealCurrentQuestion(room);
  }, durationMs + 150);

  broadcastRoom(room, { type: 'room:event', event: 'start' });
}

function revealCurrentQuestion(room: ServerRoom): void {
  if (room.state.phase !== 'QUESTION') return;
  clearRoomTimer(room);
  const q = room.questions[room.state.roundIndex];
  if (!q) return;

  room.state.phase = 'REVEAL';
  room.state.currentQuestion = {
    id: q.id,
    category: q.category,
    question: q.question,
    options: q.options,
    correctIndex: q.correctIndex,
    fact: q.fact,
  };

  // Mark unanswered players
  room.state.players.forEach((p) => {
    if (p.lastAnswerIndex === null) {
      p.lastAnswerCorrect = false;
      p.streak = 0;
      p.lastPointsEarned = 0;
    }
  });

  broadcastRoom(room, { type: 'room:event', event: 'reveal' });
}

function enterPunishmentIntro(room: ServerRoom): void {
  clearRoomTimer(room);
  // Sort highest score -> lowest score; tiebreak by correctCount then seatIndex
  const sorted = [...room.state.players].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.correctCount !== a.correctCount) return b.correctCount - a.correctCount;
    return a.seatIndex - b.seatIndex;
  });

  room.state.rankingIds = sorted.map((p) => p.id);
  room.state.winnerId = sorted[0]?.id ?? null;
  room.state.loserId = sorted[sorted.length - 1]?.id ?? null;

  // Winner picks first, then other players in ranking order excluding the loser
  const pickers = sorted.slice(0, Math.max(1, sorted.length - 1)).map((p) => p.id);
  room.state.pickerOrderIds = pickers;
  room.state.currentPickerTurnIndex = 0;
  room.state.maxPicks = Math.min(pickers.length, 4);

  // Deal 6–8 face-down punishment cards combining custom + default shuffled
  const combinedPool: PunishmentCardDef[] = [
    ...shuffleArray(room.state.customPunishments),
    ...shuffleArray(DEFAULT_PUNISHMENTS),
  ];
  const deckSize = Math.max(6, Math.min(8, pickers.length + 4));
  const dealt: DealtPunishmentCard[] = combinedPool.slice(0, deckSize).map((card, idx) => ({
    slotIndex: idx,
    card,
    flipped: false,
    pickedById: null,
    pickedByName: null,
    pickOrder: null,
    completed: false,
  }));

  room.state.dealtCards = dealt;
  room.state.currentQuestion = null;
  room.state.phase = 'PUNISHMENT_INTRO';
  broadcastRoom(room, { type: 'room:event', event: 'winner' });
}

function findPlayer(room: ServerRoom, playerId: string): PlayerState | undefined {
  return room.state.players.find((p) => p.id === playerId);
}

const app = express();
app.use(express.json());

app.get('/api/network-info', (_req, res) => {
  const lanUrls = getLanUrls(PORT);
  const info: NetworkInfo = {
    lanUrls,
    primaryUrl: lanUrls[0] || `http://localhost:${PORT}`,
    port: PORT,
  };
  res.json(info);
});

app.get('/api/room-exists/:code', (req, res) => {
  const code = String(req.params.code || '').trim();
  const room = rooms.get(code);
  if (!room) {
    res.json({ exists: false });
    return;
  }
  res.json({
    exists: true,
    phase: room.state.phase,
    playerCount: room.state.players.length,
    takenCharacters: room.state.players.map((p) => p.characterId),
  });
});

async function startServer(): Promise<void> {
  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws) => {
    let activeRoomCode: string | null = null;
    let activePlayerId: string | null = null;

    ws.on('message', (raw) => {
      let msg: ClientMessage;
      try {
        msg = JSON.parse(String(raw)) as ClientMessage;
      } catch {
        sendJson(ws, { type: 'room:error', message: 'بيانات غير صالحة.' });
        return;
      }

      if (msg.type === 'room:create') {
        const name = sanitizeText(msg.name, 18) || 'المضيف';
        const playerId = sanitizeText(msg.playerId, 64) || `p_${Date.now()}`;
        const code = generateRoomCode();
        const defaultCats: QuestionCategory[] = [
          'morocco',
          'sports',
          'politics',
          'philosophy',
          'culture',
          'general',
        ];
        const hostPlayer: PlayerState = {
          id: playerId,
          name,
          characterId: msg.characterId || 'tea_master',
          score: 0,
          streak: 0,
          correctCount: 0,
          seatIndex: 0,
          connected: true,
          isHost: true,
          lastAnswerIndex: null,
          lastAnswerCorrect: null,
          lastPointsEarned: 0,
          lastAnswerMs: null,
        };
        const room: ServerRoom = {
          state: {
            code,
            phase: 'LOBBY',
            hostId: playerId,
            settings: {
              totalRounds: 8,
              timerSeconds: 20,
              categories: defaultCats,
            },
            players: [hostPlayer],
            roundIndex: 0,
            totalRounds: 8,
            questionStartedAt: null,
            questionEndsAt: null,
            currentQuestion: null,
            answeredPlayerIds: [],
            rankingIds: [],
            winnerId: null,
            loserId: null,
            pickerOrderIds: [],
            currentPickerTurnIndex: 0,
            maxPicks: 1,
            dealtCards: [],
            customPunishments: [],
            updatedAt: Date.now(),
          },
          questions: [],
          sockets: new Map([[playerId, ws]]),
          timerHandle: null,
        };
        rooms.set(code, room);
        activeRoomCode = code;
        activePlayerId = playerId;
        broadcastRoom(room, { type: 'room:event', event: 'join', payload: name });
        return;
      }

      if (msg.type === 'room:join') {
        const code = sanitizeText(msg.code, 8);
        const room = rooms.get(code);
        if (!room) {
          sendJson(ws, { type: 'room:error', message: 'رمز الطاولة غير موجود. تأكد من الرقم وحاول مجدداً.' });
          return;
        }
        const playerId = sanitizeText(msg.playerId, 64) || `p_${Date.now()}_${Math.random()}`;
        const existing = findPlayer(room, playerId);
        if (existing) {
          existing.connected = true;
          room.sockets.set(playerId, ws);
          activeRoomCode = code;
          activePlayerId = playerId;
          broadcastRoom(room);
          return;
        }
        if (room.state.phase !== 'LOBBY') {
          sendJson(ws, { type: 'room:error', message: 'اللعبة بدأت بالفعل في هذه الطاولة.' });
          return;
        }
        if (room.state.players.length >= MAX_PLAYERS) {
          sendJson(ws, { type: 'room:error', message: 'الطاولة ممتلئة (8 لاعبين كحد أقصى).' });
          return;
        }
        const name = sanitizeText(msg.name, 18) || `لاعب ${room.state.players.length + 1}`;
        const characterId = getNextAvailableCharacter(room, msg.characterId);
        const player: PlayerState = {
          id: playerId,
          name,
          characterId,
          score: 0,
          streak: 0,
          correctCount: 0,
          seatIndex: room.state.players.length,
          connected: true,
          isHost: false,
          lastAnswerIndex: null,
          lastAnswerCorrect: null,
          lastPointsEarned: 0,
          lastAnswerMs: null,
        };
        room.state.players.push(player);
        room.sockets.set(playerId, ws);
        activeRoomCode = code;
        activePlayerId = playerId;
        broadcastRoom(room, { type: 'room:event', event: 'join', payload: name });
        return;
      }

      if (msg.type === 'room:reconnect') {
        const code = sanitizeText(msg.code, 8);
        const playerId = sanitizeText(msg.playerId, 64);
        const room = rooms.get(code);
        if (!room) {
          sendJson(ws, { type: 'room:error', message: 'انتهت جلسة الطاولة السابقة.' });
          return;
        }
        const player = findPlayer(room, playerId);
        if (!player) {
          sendJson(ws, { type: 'room:error', message: 'لم يتم العثور على مقعدك السابق.' });
          return;
        }
        player.connected = true;
        room.sockets.set(playerId, ws);
        activeRoomCode = code;
        activePlayerId = playerId;
        broadcastRoom(room);
        return;
      }

      if (!activeRoomCode || !activePlayerId) return;
      const room = rooms.get(activeRoomCode);
      if (!room) return;
      const player = findPlayer(room, activePlayerId);
      if (!player) return;

      switch (msg.type) {
        case 'player:update': {
          if (msg.name !== undefined) {
            const cleaned = sanitizeText(msg.name, 18);
            if (cleaned) player.name = cleaned;
          }
          if (msg.characterId && room.state.phase === 'LOBBY') {
            const takenByOther = room.state.players.some(
              (p) => p.id !== player.id && p.characterId === msg.characterId
            );
            if (!takenByOther) {
              player.characterId = msg.characterId;
            }
          }
          broadcastRoom(room);
          break;
        }

        case 'settings:update': {
          if (room.state.hostId !== player.id || room.state.phase !== 'LOBBY') return;
          if (typeof msg.settings.totalRounds === 'number') {
            room.state.settings.totalRounds = Math.min(20, Math.max(3, msg.settings.totalRounds));
          }
          if (typeof msg.settings.timerSeconds === 'number') {
            room.state.settings.timerSeconds = Math.min(45, Math.max(10, msg.settings.timerSeconds));
          }
          if (Array.isArray(msg.settings.categories) && msg.settings.categories.length > 0) {
            room.state.settings.categories = msg.settings.categories;
          }
          room.state.totalRounds = room.state.settings.totalRounds;
          broadcastRoom(room);
          break;
        }

        case 'punishment:add_custom': {
          if (room.state.phase !== 'LOBBY') return;
          const title = sanitizeText(msg.title, 30);
          const description = sanitizeText(msg.description, 160);
          if (!title || !description) return;
          room.state.customPunishments.unshift({
            id: `custom_${Date.now()}`,
            title,
            description,
            intensity: msg.intensity || 'متوسط',
            iconKind: 'flame',
            isCustom: true,
          });
          broadcastRoom(room);
          break;
        }

        case 'punishment:remove_custom': {
          if (room.state.hostId !== player.id) return;
          room.state.customPunishments = room.state.customPunishments.filter((c) => c.id !== msg.cardId);
          broadcastRoom(room);
          break;
        }

        case 'game:start': {
          if (room.state.hostId !== player.id || room.state.phase !== 'LOBBY') return;
          if (room.state.players.length < 2) {
            sendJson(ws, { type: 'room:error', message: 'يلزم لاعبان على الأقل لبدء الجلسة.' });
            return;
          }
          room.questions = pickQuestionsForGame(
            room.state.settings.categories,
            room.state.settings.totalRounds
          );
          room.state.totalRounds = room.questions.length;
          room.state.roundIndex = 0;
          room.state.players.forEach((p) => {
            p.score = 0;
            p.streak = 0;
            p.correctCount = 0;
            p.lastAnswerIndex = null;
            p.lastAnswerCorrect = null;
            p.lastPointsEarned = 0;
            p.lastAnswerMs = null;
          });
          startQuestionPhase(room);
          break;
        }

        case 'game:answer': {
          if (room.state.phase !== 'QUESTION') return;
          if (player.lastAnswerIndex !== null) return;
          const optionIndex = Number(msg.optionIndex);
          if (optionIndex < 0 || optionIndex > 3 || Number.isNaN(optionIndex)) return;
          const q = room.questions[room.state.roundIndex];
          if (!q) return;

          const now = Date.now();
          const startedAt = room.state.questionStartedAt ?? now;
          const elapsedMs = Math.max(0, now - startedAt);
          const totalMs = Math.max(1000, room.state.settings.timerSeconds * 1000);
          const isCorrect = optionIndex === q.correctIndex;

          player.lastAnswerIndex = optionIndex;
          player.lastAnswerMs = elapsedMs;
          player.lastAnswerCorrect = isCorrect;

          if (isCorrect) {
            const speedRatio = Math.max(0, 1 - elapsedMs / totalMs);
            const speedBonus = Math.round(speedRatio * 500);
            const streakBonus = player.streak >= 1 ? Math.min(300, player.streak * 100) : 0;
            const points = 1000 + speedBonus + streakBonus;
            player.score += points;
            player.streak += 1;
            player.correctCount += 1;
            player.lastPointsEarned = points;
          } else {
            player.streak = 0;
            player.lastPointsEarned = 0;
          }

          if (!room.state.answeredPlayerIds.includes(player.id)) {
            room.state.answeredPlayerIds.push(player.id);
          }

          // Check if all connected players answered
          const connectedPlayers = room.state.players.filter((p) => p.connected);
          const allAnswered = connectedPlayers.every((p) => p.lastAnswerIndex !== null);
          if (allAnswered) {
            revealCurrentQuestion(room);
          } else {
            broadcastRoom(room, { type: 'room:event', event: 'answer', payload: player.id });
          }
          break;
        }

        case 'game:force_reveal': {
          if (room.state.hostId !== player.id) return;
          revealCurrentQuestion(room);
          break;
        }

        case 'game:next': {
          if (room.state.hostId !== player.id || room.state.phase !== 'REVEAL') return;
          room.state.roundIndex += 1;
          if (room.state.roundIndex >= room.state.totalRounds) {
            enterPunishmentIntro(room);
          } else {
            startQuestionPhase(room);
          }
          break;
        }

        case 'punishment:enter_pick': {
          if (
            (room.state.hostId !== player.id && room.state.winnerId !== player.id) ||
            room.state.phase !== 'PUNISHMENT_INTRO'
          ) {
            return;
          }
          room.state.phase = 'PUNISHMENT_PICK';
          broadcastRoom(room, { type: 'room:event', event: 'punish_ready' });
          break;
        }

        case 'punishment:pick_card': {
          if (room.state.phase !== 'PUNISHMENT_PICK') return;
          const pickerId = room.state.pickerOrderIds[room.state.currentPickerTurnIndex];
          // Only current picker (or host if picker disconnected) can flip
          const pickerConnected = pickerId ? findPlayer(room, pickerId)?.connected : false;
          if (player.id !== pickerId && !(player.isHost && !pickerConnected)) return;

          const cardSlot = room.state.dealtCards.find((c) => c.slotIndex === msg.slotIndex);
          if (!cardSlot || cardSlot.flipped) return;

          const pickerPlayer = pickerId ? findPlayer(room, pickerId) : player;
          cardSlot.flipped = true;
          cardSlot.pickedById = pickerPlayer?.id ?? player.id;
          cardSlot.pickedByName = pickerPlayer?.name ?? player.name;
          cardSlot.pickOrder = room.state.currentPickerTurnIndex + 1;

          room.state.currentPickerTurnIndex += 1;
          broadcastRoom(room, { type: 'room:event', event: 'flip' });
          break;
        }

        case 'punishment:to_execute': {
          if (room.state.phase !== 'PUNISHMENT_PICK') return;
          if (player.id !== room.state.hostId && player.id !== room.state.winnerId) return;
          const flippedCount = room.state.dealtCards.filter((c) => c.flipped).length;
          if (flippedCount === 0) return;
          room.state.phase = 'PUNISHMENT_EXECUTE';
          broadcastRoom(room, { type: 'room:event', event: 'punish_ready' });
          break;
        }

        case 'punishment:toggle_done': {
          if (room.state.phase !== 'PUNISHMENT_EXECUTE') return;
          if (
            player.id !== room.state.hostId &&
            player.id !== room.state.winnerId &&
            player.id !== room.state.loserId
          ) {
            return;
          }
          const slot = room.state.dealtCards.find((c) => c.slotIndex === msg.slotIndex && c.flipped);
          if (!slot) return;
          slot.completed = !slot.completed;
          broadcastRoom(room, { type: 'room:event', event: slot.completed ? 'punish_done' : 'flip' });
          break;
        }

        case 'game:rematch': {
          if (room.state.hostId !== player.id) return;
          clearRoomTimer(room);
          room.state.phase = 'LOBBY';
          room.state.roundIndex = 0;
          room.state.currentQuestion = null;
          room.state.answeredPlayerIds = [];
          room.state.dealtCards = [];
          room.state.winnerId = null;
          room.state.loserId = null;
          room.state.pickerOrderIds = [];
          room.state.rankingIds = [];
          room.state.players.forEach((p) => {
            p.score = 0;
            p.streak = 0;
            p.correctCount = 0;
            p.lastAnswerIndex = null;
            p.lastAnswerCorrect = null;
            p.lastPointsEarned = 0;
            p.lastAnswerMs = null;
          });
          broadcastRoom(room);
          break;
        }

        case 'room:leave': {
          room.sockets.delete(player.id);
          room.state.players = room.state.players.filter((p) => p.id !== player.id);
          if (room.state.players.length === 0) {
            clearRoomTimer(room);
            rooms.delete(activeRoomCode);
          } else {
            if (room.state.hostId === player.id) {
              room.state.hostId = room.state.players[0].id;
              room.state.players[0].isHost = true;
            }
            broadcastRoom(room);
          }
          activeRoomCode = null;
          activePlayerId = null;
          break;
        }
      }
    });

    ws.on('close', () => {
      if (!activeRoomCode || !activePlayerId) return;
      const room = rooms.get(activeRoomCode);
      if (!room) return;
      const existingWs = room.sockets.get(activePlayerId);
      if (existingWs === ws) {
        room.sockets.delete(activePlayerId);
        const p = findPlayer(room, activePlayerId);
        if (p) {
          p.connected = false;
          broadcastRoom(room);
        }
      }
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    const lan = getLanUrls(PORT);
    console.log(`طاولة الجلسة تعمل على: http://localhost:${PORT}`);
    if (lan.length > 0) {
      console.log(`رابط الواي فاي المحلي: ${lan[0]}`);
    }
  });
}

startServer().catch((err) => {
  console.error('فشل تشغيل الخادم:', err);
  process.exit(1);
});
