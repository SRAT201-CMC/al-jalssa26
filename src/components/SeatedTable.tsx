import React from 'react';
import { Check, Crown, Flame, WifiOff, X } from 'lucide-react';
import { TABLE_SURFACE_URL } from '../shared/characters';
import type { PlayerState, RoomPhase } from '../shared/types';
import { CharacterAvatar } from './CharacterAvatar';

interface SeatedTableProps {
  players: PlayerState[];
  currentPlayerId?: string | null;
  phase: RoomPhase;
  winnerId?: string | null;
  loserId?: string | null;
  activeTurnPlayerId?: string | null;
  answeredIds?: string[];
  children: React.ReactNode;
}

// Seat coordinates (% of tabletop container) arranged around the oval velvet edge
const SEAT_LAYOUTS: Record<number, Array<{ top: string; left: string }>> = {
  1: [{ top: '88%', left: '50%' }],
  2: [
    { top: '8%', left: '50%' },
    { top: '92%', left: '50%' },
  ],
  3: [
    { top: '9%', left: '50%' },
    { top: '80%', left: '14%' },
    { top: '80%', left: '86%' },
  ],
  4: [
    { top: '8%', left: '50%' },
    { top: '50%', left: '94%' },
    { top: '92%', left: '50%' },
    { top: '50%', left: '6%' },
  ],
  5: [
    { top: '8%', left: '34%' },
    { top: '8%', left: '66%' },
    { top: '56%', left: '94%' },
    { top: '92%', left: '50%' },
    { top: '56%', left: '6%' },
  ],
  6: [
    { top: '8%', left: '30%' },
    { top: '8%', left: '70%' },
    { top: '50%', left: '95%' },
    { top: '92%', left: '70%' },
    { top: '92%', left: '30%' },
    { top: '50%', left: '5%' },
  ],
  7: [
    { top: '8%', left: '25%' },
    { top: '8%', left: '50%' },
    { top: '8%', left: '75%' },
    { top: '52%', left: '95%' },
    { top: '91%', left: '68%' },
    { top: '91%', left: '32%' },
    { top: '52%', left: '5%' },
  ],
  8: [
    { top: '8%', left: '26%' },
    { top: '8%', left: '50%' },
    { top: '8%', left: '74%' },
    { top: '50%', left: '95%' },
    { top: '92%', left: '74%' },
    { top: '92%', left: '50%' },
    { top: '92%', left: '26%' },
    { top: '50%', left: '5%' },
  ],
};

function PlayerSeatChip({
  player,
  isSelf,
  phase,
  isWinner,
  isLoser,
  isActiveTurn,
  hasAnswered,
  compact = false,
}: {
  player: PlayerState;
  isSelf: boolean;
  phase: RoomPhase;
  isWinner: boolean;
  isLoser: boolean;
  isActiveTurn: boolean;
  hasAnswered: boolean;
  compact?: boolean;
}) {
  const showResult = phase === 'REVEAL' && player.lastAnswerCorrect !== null;

  return (
    <div
      className={`animate-seat-pop flex flex-col items-center text-center select-none ${
        compact ? 'min-w-[78px] shrink-0' : 'w-[108px]'
      }`}
    >
      <div className="relative">
        <CharacterAvatar
          characterId={player.characterId}
          size={compact ? 'sm' : 'md'}
          highlighted={isWinner || isActiveTurn || isSelf}
          dimmed={!player.connected}
        />

        {/* Winner Crown */}
        {isWinner && (
          <div
            className="absolute -top-2.5 -right-1.5 w-7 h-7 rounded-full bg-[#F2C96B] text-[#1B120C] flex items-center justify-center shadow-md ring-2 ring-[#1B120C]"
            title="الفائز"
          >
            <Crown className="w-4 h-4" />
          </div>
        )}

        {/* Loser Flame */}
        {isLoser && !isWinner && (
          <div
            className="absolute -top-2.5 -right-1.5 w-7 h-7 rounded-full bg-[#B83227] text-[#FAF6EC] flex items-center justify-center shadow-md ring-2 ring-[#1B120C]"
            title="المعاقَب"
          >
            <Flame className="w-4 h-4" />
          </div>
        )}

        {/* Answer locked / result indicator */}
        {phase === 'QUESTION' && hasAnswered && (
          <div
            className="absolute -bottom-1 -left-1 w-6 h-6 rounded-full bg-[#F2C96B] text-[#1B120C] flex items-center justify-center shadow ring-2 ring-[#1B120C]"
            title="أجاب"
          >
            <Check className="w-3.5 h-3.5 stroke-[3]" />
          </div>
        )}
        {showResult && (
          <div
            className={`absolute -bottom-1 -left-1 w-6 h-6 rounded-full flex items-center justify-center shadow ring-2 ring-[#1B120C] ${
              player.lastAnswerCorrect ? 'bg-[#10B981] text-[#FAF6EC]' : 'bg-[#B83227] text-[#FAF6EC]'
            }`}
          >
            {player.lastAnswerCorrect ? (
              <Check className="w-3.5 h-3.5 stroke-[3]" />
            ) : (
              <X className="w-3.5 h-3.5 stroke-[3]" />
            )}
          </div>
        )}
        {!player.connected && (
          <div
            className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-[#3A2E28] text-[#F2C96B] flex items-center justify-center shadow ring-2 ring-[#1B120C]"
            title="غير متصل مؤقتاً"
          >
            <WifiOff className="w-3.5 h-3.5" />
          </div>
        )}
      </div>

      {/* Name & Score bar */}
      <div
        className={`mt-1.5 px-2.5 py-1 rounded-xl bg-[#151D1A]/90 backdrop-blur-sm border shadow-md max-w-full ${
          isActiveTurn
            ? 'border-[#F2C96B]'
            : isWinner
              ? 'border-[#F2C96B]/90'
              : isLoser
                ? 'border-[#B83227]/90'
                : 'border-[#D99B26]/35'
        }`}
      >
        <div className="text-xs font-bold text-[#FAF6EC] truncate max-w-[92px] leading-tight">
          {player.name}
          {isSelf ? ' (أنت)' : ''}
        </div>
        <div className="text-[11px] font-bold text-[#F2C96B] tabular-nums leading-tight mt-0.5">
          {player.score.toLocaleString('en-US')} نقطة
          {showResult && player.lastPointsEarned > 0 && (
            <span className="text-[#5ED3B0] mr-1">+{player.lastPointsEarned}</span>
          )}
        </div>
      </div>
    </div>
  );
}

export const SeatedTable: React.FC<SeatedTableProps> = ({
  players,
  currentPlayerId,
  phase,
  winnerId,
  loserId,
  activeTurnPlayerId,
  answeredIds = [],
  children,
}) => {
  const count = Math.max(1, Math.min(8, players.length));
  const seats = SEAT_LAYOUTS[count] ?? SEAT_LAYOUTS[8];

  return (
    <div className="w-full max-w-[1280px] mx-auto px-3 sm:px-6 pb-8">
      {/* Mobile / Tablet compact seated strip */}
      <div className="lg:hidden mb-4">
        <div className="flex items-center gap-3 overflow-x-auto custom-scroll py-2 px-1">
          {players.map((p) => (
            <PlayerSeatChip
              key={p.id}
              player={p}
              isSelf={p.id === currentPlayerId}
              phase={phase}
              isWinner={winnerId === p.id}
              isLoser={loserId === p.id}
              isActiveTurn={activeTurnPlayerId === p.id}
              hasAnswered={answeredIds.includes(p.id) || p.lastAnswerIndex !== null}
              compact
            />
          ))}
        </div>
      </div>

      {/* Desktop luxury oval Moroccan salon tabletop */}
      <div className="relative rounded-[28px] lg:rounded-[48px] border border-[#D99B26]/35 overflow-hidden shadow-[0_28px_70px_rgba(0,0,0,0.55)] bg-[#0E3F31]">
        {/* Generated Moroccan carved wood & velvet table background */}
        <img
          src={TABLE_SURFACE_URL}
          alt="طاولة الجلسة المغربية"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-55 pointer-events-none select-none"
        />
        {/* Soft vignette scrim so foreground cards always pass WCAG contrast */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at 50% 50%, rgba(11, 56, 43, 0.52) 0%, rgba(10, 34, 27, 0.84) 85%)',
          }}
          aria-hidden="true"
        />

        {/* Desktop seated players around the perimeter */}
        <div className="hidden lg:block relative min-h-[680px]">
          {players.map((p, idx) => {
            const pos = seats[idx % seats.length];
            return (
              <div
                key={p.id}
                className="absolute z-20 -translate-x-1/2 -translate-y-1/2"
                style={{ top: pos.top, left: pos.left }}
              >
                <PlayerSeatChip
                  player={p}
                  isSelf={p.id === currentPlayerId}
                  phase={phase}
                  isWinner={winnerId === p.id}
                  isLoser={loserId === p.id}
                  isActiveTurn={activeTurnPlayerId === p.id}
                  hasAnswered={answeredIds.includes(p.id) || p.lastAnswerIndex !== null}
                />
              </div>
            );
          })}

          {/* Center tabletop action area */}
          <div className="relative z-10 flex items-center justify-center min-h-[680px] py-[126px] px-[142px]">
            <div className="w-full max-w-[780px]">{children}</div>
          </div>
        </div>

        {/* Mobile/Tablet table surface content */}
        <div className="lg:hidden relative z-10 p-4 sm:p-6 min-h-[380px] flex flex-col justify-center">
          {children}
        </div>
      </div>
    </div>
  );
};
