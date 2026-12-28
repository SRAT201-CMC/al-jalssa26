export type QuestionCategory =
  | 'morocco'
  | 'general'
  | 'sports'
  | 'politics'
  | 'philosophy'
  | 'culture';

export interface CategoryMeta {
  id: QuestionCategory;
  label: string;
  shortLabel: string;
  color: string;
  bgClass: string;
  description: string;
}

export interface CharacterDef {
  id: string;
  name: string;
  title: string;
  accent: string;
  ringColor: string;
  imageUrl?: string;
  svgKind?: 'chef' | 'poet' | 'strategist';
}

export interface QuestionItem {
  id: string;
  category: QuestionCategory;
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  fact: string;
}

export interface PunishmentCardDef {
  id: string;
  title: string;
  description: string;
  intensity: 'خفيف' | 'متوسط' | 'حار';
  iconKind:
    | 'mic'
    | 'laugh'
    | 'trophy'
    | 'tea'
    | 'scroll'
    | 'music'
    | 'clock'
    | 'flame'
    | 'crown'
    | 'theater';
  isCustom?: boolean;
}

export interface DealtPunishmentCard {
  slotIndex: number;
  card: PunishmentCardDef;
  flipped: boolean;
  pickedById: string | null;
  pickedByName: string | null;
  pickOrder: number | null; // 1 = winner's first pick, 2 = next player, etc.
  completed: boolean;
}

export type RoomPhase =
  | 'LOBBY'
  | 'QUESTION'
  | 'REVEAL'
  | 'PUNISHMENT_INTRO'
  | 'PUNISHMENT_PICK'
  | 'PUNISHMENT_EXECUTE';

export interface RoomSettings {
  totalRounds: number;
  timerSeconds: number;
  categories: QuestionCategory[];
}

export interface PlayerState {
  id: string;
  name: string;
  characterId: string;
  score: number;
  streak: number;
  correctCount: number;
  seatIndex: number;
  connected: boolean;
  isHost: boolean;
  lastAnswerIndex: number | null;
  lastAnswerCorrect: boolean | null;
  lastPointsEarned: number;
  lastAnswerMs: number | null;
}

export interface PublicQuestion {
  id: string;
  category: QuestionCategory;
  question: string;
  options: [string, string, string, string];
  correctIndex?: number; // only populated during REVEAL
  fact?: string; // only populated during REVEAL
}

export interface RoomState {
  code: string;
  phase: RoomPhase;
  hostId: string;
  settings: RoomSettings;
  players: PlayerState[];
  roundIndex: number; // 0-based current question index
  totalRounds: number;
  questionStartedAt: number | null;
  questionEndsAt: number | null;
  currentQuestion: PublicQuestion | null;
  answeredPlayerIds: string[];
  // Punishment flow
  rankingIds: string[]; // sorted highest score -> lowest score
  winnerId: string | null;
  loserId: string | null;
  pickerOrderIds: string[]; // winner first, then remaining players except loser
  currentPickerTurnIndex: number; // index into pickerOrderIds
  maxPicks: number; // how many cards total will be picked before execution
  dealtCards: DealtPunishmentCard[];
  customPunishments: PunishmentCardDef[];
  updatedAt: number;
}

export interface NetworkInfo {
  lanUrls: string[];
  primaryUrl: string;
  port: number;
}

export type ClientMessage =
  | { type: 'room:create'; name: string; characterId: string; playerId: string }
  | { type: 'room:join'; code: string; name: string; characterId: string; playerId: string }
  | { type: 'room:reconnect'; code: string; playerId: string }
  | { type: 'player:update'; name?: string; characterId?: string }
  | { type: 'settings:update'; settings: Partial<RoomSettings> }
  | { type: 'punishment:add_custom'; title: string; description: string; intensity: 'خفيف' | 'متوسط' | 'حار' }
  | { type: 'punishment:remove_custom'; cardId: string }
  | { type: 'game:start' }
  | { type: 'game:answer'; optionIndex: number }
  | { type: 'game:force_reveal' }
  | { type: 'game:next' }
  | { type: 'punishment:enter_pick' }
  | { type: 'punishment:pick_card'; slotIndex: number }
  | { type: 'punishment:to_execute' }
  | { type: 'punishment:toggle_done'; slotIndex: number }
  | { type: 'game:rematch' }
  | { type: 'room:leave' };

export type ServerMessage =
  | { type: 'room:state'; state: RoomState }
  | { type: 'room:event'; event: 'join' | 'answer' | 'reveal' | 'flip' | 'start' | 'punish_ready' | 'punish_done' | 'winner'; payload?: string }
  | { type: 'room:error'; message: string };
