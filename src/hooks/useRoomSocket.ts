import { useCallback, useEffect, useRef, useState } from 'react';
import type { ClientMessage, RoomState, ServerMessage } from '../shared/types';
import { sound } from '../utils/sound';

const PLAYER_ID_KEY = 'tawla_player_id';
const LAST_ROOM_KEY = 'tawla_last_room';

export function getOrCreatePlayerId(): string {
  try {
    const existing = localStorage.getItem(PLAYER_ID_KEY);
    if (existing) return existing;
    const fresh = `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    localStorage.setItem(PLAYER_ID_KEY, fresh);
    return fresh;
  } catch {
    return `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  }
}

export function saveLastRoom(code: string | null): void {
  try {
    if (code) localStorage.setItem(LAST_ROOM_KEY, code);
    else localStorage.removeItem(LAST_ROOM_KEY);
  } catch {
    // ignore storage errors
  }
}

export function getLastRoom(): string | null {
  try {
    return localStorage.getItem(LAST_ROOM_KEY);
  } catch {
    return null;
  }
}

export interface RoomSocketHook {
  connected: boolean;
  roomState: RoomState | null;
  error: string | null;
  clearError: () => void;
  send: (msg: ClientMessage) => void;
  playerId: string;
}

export function useRoomSocket(): RoomSocketHook {
  const [connected, setConnected] = useState(false);
  const [roomState, setRoomState] = useState<RoomState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const playerIdRef = useRef<string>(getOrCreatePlayerId());
  const roomCodeRef = useRef<string | null>(null);
  const queueRef = useRef<ClientMessage[]>([]);
  const reconnectTimerRef = useRef<number | null>(null);

  const handleEventSound = useCallback((ev: Extract<ServerMessage, { type: 'room:event' }>) => {
    switch (ev.event) {
      case 'join':
        sound.playJoin();
        break;
      case 'start':
        sound.playQuestionReveal();
        break;
      case 'answer':
        sound.playAnswerLock();
        break;
      case 'reveal':
        sound.playCorrect();
        break;
      case 'flip':
        sound.playCardFlip();
        break;
      case 'winner':
        sound.playWinnerFanfare();
        break;
      case 'punish_ready':
        sound.playDrumroll();
        break;
      case 'punish_done':
        sound.playPunishmentDone();
        break;
    }
  }, []);

  useEffect(() => {
    let unmounted = false;

    const connect = () => {
      if (unmounted) return;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const url = `${protocol}//${window.location.host}/ws`;
      const ws = new WebSocket(url);
      wsRef.current = ws;

      ws.onopen = () => {
        if (unmounted) return;
        setConnected(true);
        // Re-sync existing room if any
        if (roomCodeRef.current) {
          ws.send(
            JSON.stringify({
              type: 'room:reconnect',
              code: roomCodeRef.current,
              playerId: playerIdRef.current,
            } satisfies ClientMessage)
          );
        }
        // Flush queued messages
        while (queueRef.current.length > 0) {
          const next = queueRef.current.shift();
          if (next) ws.send(JSON.stringify(next));
        }
      };

      ws.onmessage = (event) => {
        let data: ServerMessage;
        try {
          data = JSON.parse(String(event.data)) as ServerMessage;
        } catch {
          return;
        }
        if (data.type === 'room:state') {
          roomCodeRef.current = data.state.code;
          saveLastRoom(data.state.code);
          setRoomState(data.state);
        } else if (data.type === 'room:event') {
          handleEventSound(data);
        } else if (data.type === 'room:error') {
          setError(data.message);
          sound.playWrong();
        }
      };

      ws.onclose = () => {
        if (unmounted) return;
        setConnected(false);
        wsRef.current = null;
        if (reconnectTimerRef.current) window.clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = window.setTimeout(connect, 1800);
      };

      ws.onerror = () => {
        // close event will handle reconnect
      };
    };

    connect();

    return () => {
      unmounted = true;
      if (reconnectTimerRef.current) window.clearTimeout(reconnectTimerRef.current);
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [handleEventSound]);

  const send = useCallback((msg: ClientMessage) => {
    if (msg.type === 'room:leave') {
      roomCodeRef.current = null;
      saveLastRoom(null);
      setRoomState(null);
    }
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(msg));
    } else {
      queueRef.current.push(msg);
    }
  }, []);

  const clearError = useCallback(() => setError(null), []);

  return {
    connected,
    roomState,
    error,
    clearError,
    send,
    playerId: playerIdRef.current,
  };
}
