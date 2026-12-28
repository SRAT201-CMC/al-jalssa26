import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Clock,
  Crown,
  Flame,
  RotateCcw,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import { getCategoryMeta } from '../shared/characters';
import type { RoomState } from '../shared/types';
import { CharacterAvatar } from './CharacterAvatar';
import { PunishmentCard } from './PunishmentCard';
import { sound } from '../utils/sound';

const OPTION_LETTERS = ['أ', 'ب', 'ج', 'د'];

interface GamePlayStageProps {
  room: RoomState;
  playerId: string;
  isHostOrController: boolean;
  onAnswer: (optionIndex: number) => void;
  onForceReveal: () => void;
  onNextRound: () => void;
  onEnterPick: () => void;
  onPickCard: (slotIndex: number) => void;
  onToExecute: () => void;
  onToggleDone: (slotIndex: number) => void;
  onRematch: () => void;
  // Optional overrides for single-device Pass & Play prompt banner
  activeResponderName?: string;
  activeResponderCharId?: string;
}

export const GamePlayStage: React.FC<GamePlayStageProps> = ({
  room,
  playerId,
  isHostOrController,
  onAnswer,
  onForceReveal,
  onNextRound,
  onEnterPick,
  onPickCard,
  onToExecute,
  onToggleDone,
  onRematch,
  activeResponderName,
  activeResponderCharId,
}) => {
  const [secondsLeft, setSecondsLeft] = useState<number>(room.settings.timerSeconds);
  const lastTickRef = useRef<number | null>(null);

  const me = room.players.find((p) => p.id === playerId);

  // Sync live countdown timer
  useEffect(() => {
    if (room.phase !== 'QUESTION' || !room.questionEndsAt) {
      lastTickRef.current = null;
      return;
    }

    const updateTimer = () => {
      const rem = Math.max(0, Math.ceil((room.questionEndsAt! - Date.now()) / 1000));
      setSecondsLeft(rem);
      if (rem !== lastTickRef.current && rem > 0 && rem <= 5) {
        sound.playTick(true);
      }
      lastTickRef.current = rem;
    };

    updateTimer();
    const interval = window.setInterval(updateTimer, 200);
    return () => window.clearInterval(interval);
  }, [room.phase, room.questionEndsAt]);

  // ========== QUESTION & REVEAL PHASES ==========
  if ((room.phase === 'QUESTION' || room.phase === 'REVEAL') && room.currentQuestion) {
    const q = room.currentQuestion;
    const cat = getCategoryMeta(q.category);
    const isReveal = room.phase === 'REVEAL';
    const totalSec = room.settings.timerSeconds || 20;
    const timerPercent = isReveal ? 0 : Math.min(100, Math.max(0, (secondsLeft / totalSec) * 100));
    const urgent = !isReveal && secondsLeft <= 5;
    const myAnswer = me?.lastAnswerIndex ?? null;

    return (
      <div className="animate-deal-in bg-[#FAF6EC] text-[#18231F] rounded-3xl p-5 sm:p-7 shadow-[0_24px_60px_rgba(0,0,0,0.45)] border-2 border-[#D99B26]/70">
        {/* Clean unboxed metadata header + timer */}
        <div className="flex items-center justify-between gap-3 mb-3">
          <div className="flex items-center gap-2 text-xs sm:text-sm font-bold">
            <span style={{ color: cat.color }}>{cat.label}</span>
            <span aria-hidden="true" className="text-[#18231F]/30">·</span>
            <span className="text-[#4A2E1B] tabular-nums">
              السؤال {room.roundIndex + 1} من {room.totalRounds}
            </span>
          </div>

          {!isReveal ? (
            <div
              className={`flex items-center gap-1.5 text-sm font-extrabold tabular-nums ${
                urgent ? 'text-[#B83227] animate-timer-urgent' : 'text-[#0F4C3A]'
              }`}
            >
              <Clock className="w-4 h-4" />
              <span>{secondsLeft}ث</span>
            </div>
          ) : (
            <span className="text-xs font-bold text-[#108A65]">كشف الإجابة</span>
          )}
        </div>

        {/* Pass & Play active player banner */}
        {activeResponderName && !isReveal && (
          <div className="mb-3 px-3.5 py-2 rounded-2xl bg-[#0F4C3A] text-[#FAF6EC] flex items-center gap-2.5">
            {activeResponderCharId && (
              <CharacterAvatar characterId={activeResponderCharId} size="xs" highlighted />
            )}
            <div className="text-sm font-bold">
              دورك الآن: <span className="text-[#F2C96B]">{activeResponderName}</span> — اختر إجابتك!
            </div>
          </div>
        )}

        {/* Progress Timer Bar */}
        {!isReveal && (
          <div className="w-full h-2 rounded-full bg-[#E5DEC9] overflow-hidden mb-5">
            <div
              className={`h-full rounded-full transition-all duration-200 ${
                urgent ? 'bg-[#B83227]' : 'bg-[#0F4C3A]'
              }`}
              style={{ width: `${timerPercent}%` }}
            />
          </div>
        )}

        {/* Question text */}
        <h2 className="font-display text-xl sm:text-2xl font-bold leading-relaxed text-[#18231F] text-center my-3 sm:my-5">
          {q.question}
        </h2>

        {/* 4 Option Buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4">
          {q.options.map((opt, idx) => {
            const isSelected = myAnswer === idx && !activeResponderName;
            const isCorrect = isReveal && q.correctIndex === idx;
            const isWrongPick = isReveal && isSelected && q.correctIndex !== idx;

            let btnStyle =
              'bg-white border-[#18231F]/15 text-[#18231F] hover:border-[#0F4C3A] hover:bg-[#F2EFE6]';
            if (isReveal) {
              if (isCorrect) {
                btnStyle = 'bg-[#108A65] border-[#0C6A4E] text-[#FAF6EC] shadow-md';
              } else if (isWrongPick) {
                btnStyle = 'bg-[#B83227] border-[#8D251D] text-[#FAF6EC]';
              } else {
                btnStyle = 'bg-[#EFE9DA]/60 border-[#18231F]/10 text-[#5C6662] opacity-70';
              }
            } else if (isSelected) {
              btnStyle = 'bg-[#0F4C3A] border-[#0F4C3A] text-[#FAF6EC] shadow-md';
            }

            return (
              <button
                key={idx}
                type="button"
                disabled={isReveal || (myAnswer !== null && !activeResponderName)}
                onClick={() => {
                  sound.playAnswerLock();
                  onAnswer(idx);
                }}
                className={`min-h-[56px] px-4 py-3 rounded-2xl border-2 text-right font-bold text-sm sm:text-base flex items-center gap-3 transition-all duration-150 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#D99B26] ${
                  isReveal || (myAnswer !== null && !activeResponderName)
                    ? 'cursor-default'
                    : 'cursor-pointer active:scale-[0.98]'
                } ${btnStyle}`}
              >
                <span
                  className={`w-8 h-8 rounded-xl text-sm font-extrabold flex items-center justify-center shrink-0 ${
                    isReveal && isCorrect
                      ? 'bg-white/25 text-white'
                      : isSelected || isWrongPick
                        ? 'bg-white/20 text-white'
                        : 'bg-[#EFE9DA] text-[#4A2E1B]'
                  }`}
                >
                  {isReveal && isCorrect ? (
                    <Check className="w-4 h-4 stroke-[3]" />
                  ) : isWrongPick ? (
                    <X className="w-4 h-4 stroke-[3]" />
                  ) : (
                    OPTION_LETTERS[idx]
                  )}
                </span>
                <span className="flex-1 leading-snug">{opt}</span>
              </button>
            );
          })}
        </div>

        {/* Waiting feedback or Fact Reveal */}
        {!isReveal ? (
          <div className="mt-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs font-bold text-[#4A2E1B]">
            <span className="tabular-nums">
              {myAnswer !== null && !activeResponderName
                ? 'تم تثبيت إجابتك · في انتظار بقية اللاعبين...'
                : `أجاب ${room.answeredPlayerIds.length} من ${room.players.length} لاعبين`}
            </span>
            {isHostOrController && !activeResponderName && (
              <button
                type="button"
                onClick={onForceReveal}
                className="text-xs font-bold text-[#0F4C3A] hover:underline cursor-pointer whitespace-nowrap"
              >
                كشف الإجابة الآن
              </button>
            )}
          </div>
        ) : (
          <div className="mt-5 pt-4 border-t border-[#18231F]/12 space-y-4">
            {q.fact && (
              <p className="text-sm leading-relaxed text-[#2D3B35] bg-[#EFE9DA] rounded-2xl px-4 py-3 font-medium">
                <strong className="text-[#0F4C3A]">معلومة: </strong>
                {q.fact}
              </p>
            )}

            {/* Quick round result strip */}
            <div className="flex flex-wrap items-center justify-center gap-2">
              {[...room.players]
                .sort((a, b) => b.score - a.score)
                .map((p) => (
                  <div
                    key={p.id}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 tabular-nums ${
                      p.lastAnswerCorrect
                        ? 'bg-[#108A65]/12 text-[#0C6A4E]'
                        : 'bg-[#B83227]/10 text-[#96281F]'
                    }`}
                  >
                    <span>{p.name}</span>
                    <span>
                      {p.lastAnswerCorrect ? `✓ +${p.lastPointsEarned}` : '✗ 0'}
                    </span>
                  </div>
                ))}
            </div>

            <div className="flex justify-center">
              {isHostOrController ? (
                <button
                  type="button"
                  onClick={() => {
                    sound.playSelect();
                    onNextRound();
                  }}
                  className="min-h-[48px] px-7 py-2.5 rounded-2xl bg-[#0F4C3A] text-[#FAF6EC] font-display text-lg font-bold flex items-center gap-2 shadow-lg hover:bg-[#14614B] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>
                    {room.roundIndex + 1 >= room.totalRounds
                      ? 'النتائج وأوراق العقاب'
                      : 'السؤال التالي'}
                  </span>
                  <ArrowLeft className="w-5 h-5" />
                </button>
              ) : (
                <span className="text-xs font-bold text-[#5A6661]">
                  في انتظار المضيف للانتقال للسؤال التالي...
                </span>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  // ========== PUNISHMENT INTRO (PODIUM & WINNER/LOSER) ==========
  if (room.phase === 'PUNISHMENT_INTRO') {
    const sorted = [...room.players].sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return b.correctCount - a.correctCount;
    });
    const winner = sorted[0];
    const loser = sorted[sorted.length - 1];
    const canAdvance = isHostOrController || playerId === winner?.id;

    return (
      <div className="animate-deal-in bg-[#FAF6EC] text-[#18231F] rounded-3xl p-5 sm:p-7 shadow-[0_24px_60px_rgba(0,0,0,0.45)] border-2 border-[#F2C96B] text-center space-y-5">
        <div>
          <span className="text-xs font-bold text-[#9A6012]">انتهت الجلسة · الترتيب النهائي</span>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#18231F] mt-1">
            بطل الطاولة: {winner?.name}
          </h2>
        </div>

        {/* Winner & Loser spotlight */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {winner && (
            <div className="rounded-2xl bg-[#0F4C3A] text-[#FAF6EC] p-4 flex flex-col items-center">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#F2C96B] mb-2">
                <Crown className="w-4 h-4" />
                <span>المركز الأول · يختار العقاب أولاً</span>
              </div>
              <CharacterAvatar characterId={winner.characterId} size="lg" highlighted />
              <div className="font-display text-xl font-bold mt-2">{winner.name}</div>
              <div className="text-sm font-bold text-[#F2C96B] tabular-nums">
                {winner.score.toLocaleString('en-US')} نقطة · {winner.correctCount} صحيحة
              </div>
            </div>
          )}

          {loser && (
            <div className="rounded-2xl bg-[#7A1E1A] text-[#FAF6EC] p-4 flex flex-col items-center">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#F5B7B1] mb-2">
                <Flame className="w-4 h-4" />
                <span>أقل نقاط · سينفّذ العقاب</span>
              </div>
              <CharacterAvatar characterId={loser.characterId} size="lg" />
              <div className="font-display text-xl font-bold mt-2">{loser.name}</div>
              <div className="text-sm font-bold text-[#F5B7B1] tabular-nums">
                {loser.score.toLocaleString('en-US')} نقطة · {loser.correctCount} صحيحة
              </div>
            </div>
          )}
        </div>

        {/* Full leaderboard */}
        <div className="divide-y divide-[#18231F]/10 rounded-2xl bg-[#EFE9DA] overflow-hidden text-right">
          {sorted.map((p, idx) => (
            <div key={p.id} className="px-4 py-2.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-6 text-center font-display font-bold text-[#4A2E1B] tabular-nums">
                  {idx + 1}
                </span>
                <CharacterAvatar characterId={p.characterId} size="xs" />
                <span className="font-bold text-sm truncate text-[#18231F]">{p.name}</span>
              </div>
              <div className="text-sm font-bold text-[#0F4C3A] tabular-nums shrink-0">
                {p.score.toLocaleString('en-US')}
              </div>
            </div>
          ))}
        </div>

        {canAdvance ? (
          <button
            type="button"
            onClick={() => {
              sound.playDrumroll();
              onEnterPick();
            }}
            className="w-full sm:w-auto min-h-[50px] px-8 py-3 rounded-2xl bg-[#B83227] text-[#FAF6EC] font-display text-lg font-bold inline-flex items-center justify-center gap-2 shadow-lg hover:bg-[#96281F] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Trophy className="w-5 h-5" />
            <span>اكشف أوراق العقاب</span>
          </button>
        ) : (
          <p className="text-xs font-bold text-[#5A6661]">
            في انتظار الفائز لفتح طاولة أوراق العقاب...
          </p>
        )}
      </div>
    );
  }

  // ========== PUNISHMENT CARD PICK PHASE (Winner first, then players!) ==========
  if (room.phase === 'PUNISHMENT_PICK') {
    const pickerId = room.pickerOrderIds[room.currentPickerTurnIndex];
    const pickerPlayer = room.players.find((p) => p.id === pickerId);
    const loserPlayer = room.players.find((p) => p.id === room.loserId);
    const flippedCount = room.dealtCards.filter((c) => c.flipped).length;
    const allPickersDone =
      room.currentPickerTurnIndex >= room.pickerOrderIds.length ||
      flippedCount >= room.dealtCards.length;
    const isMyTurnToPick =
      !allPickersDone &&
      (playerId === pickerId ||
        Boolean(isHostOrController && (!pickerPlayer?.connected || activeResponderName)));

    return (
      <div className="animate-deal-in space-y-4">
        <div className="bg-[#FAF6EC] text-[#18231F] rounded-3xl px-5 py-4 shadow-xl border-2 border-[#D99B26]/80 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {pickerPlayer && !allPickersDone && (
              <CharacterAvatar characterId={pickerPlayer.characterId} size="sm" highlighted />
            )}
            <div className="text-center sm:text-right">
              {!allPickersDone ? (
                <>
                  <div className="text-xs font-bold text-[#B83227]">
                    {room.currentPickerTurnIndex === 0
                      ? 'الاختيار الأول للفائز!'
                      : `الدور رقم ${room.currentPickerTurnIndex + 1} في اختيار العقاب`}
                  </div>
                  <div className="font-display text-xl font-bold text-[#18231F]">
                    {pickerPlayer?.name} يختار ورقة لـ «{loserPlayer?.name}»
                  </div>
                </>
              ) : (
                <>
                  <div className="text-xs font-bold text-[#108A65]">تم اختيار أوراق العقاب</div>
                  <div className="font-display text-xl font-bold text-[#18231F]">
                    جاهزون لتنفيذ العقاب على «{loserPlayer?.name}»!
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {flippedCount > 0 && (isHostOrController || playerId === room.winnerId) && (
              <button
                type="button"
                onClick={() => {
                  sound.playDrumroll();
                  onToExecute();
                }}
                className="min-h-[44px] px-5 py-2 rounded-xl bg-[#B83227] text-[#FAF6EC] text-sm font-bold hover:bg-[#96281F] transition-colors cursor-pointer whitespace-nowrap shadow"
              >
                {allPickersDone ? 'ابدأ التنفيذ' : 'اكتفِ بهذا وابدأ'}
              </button>
            )}
          </div>
        </div>

        {/* Fanned grid of flippable punishment cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
          {room.dealtCards.map((slot) => (
            <PunishmentCard
              key={slot.slotIndex}
              dealt={slot}
              selectable={isMyTurnToPick && !slot.flipped}
              onSelect={() => {
                sound.playCardFlip();
                onPickCard(slot.slotIndex);
              }}
              compact
            />
          ))}
        </div>
      </div>
    );
  }

  // ========== PUNISHMENT EXECUTION PHASE ==========
  if (room.phase === 'PUNISHMENT_EXECUTE') {
    const loserPlayer = room.players.find((p) => p.id === room.loserId);
    const winnerPlayer = room.players.find((p) => p.id === room.winnerId);
    const chosenCards = room.dealtCards
      .filter((c) => c.flipped)
      .sort((a, b) => (a.pickOrder ?? 99) - (b.pickOrder ?? 99));
    const completedCount = chosenCards.filter((c) => c.completed).length;
    const allDone = chosenCards.length > 0 && completedCount === chosenCards.length;
    const canToggle =
      isHostOrController || playerId === room.winnerId || playerId === room.loserId;

    return (
      <div className="animate-deal-in space-y-5">
        <div className="bg-[#FAF6EC] text-[#18231F] rounded-3xl p-5 shadow-xl border-2 border-[#B83227]/70 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            {loserPlayer && (
              <CharacterAvatar characterId={loserPlayer.characterId} size="md" highlighted />
            )}
            <div className="text-center sm:text-right">
              <div className="text-xs font-bold text-[#B83227] flex items-center justify-center sm:justify-start gap-1">
                <Flame className="w-3.5 h-3.5" />
                <span>وقت تنفيذ العقاب ({completedCount}/{chosenCards.length})</span>
              </div>
              <h2 className="font-display text-2xl font-bold text-[#18231F]">
                «{loserPlayer?.name}» ينفّذ {chosenCards.length}{' '}
                {chosenCards.length === 1 ? 'ورقة' : 'أوراق'}
              </h2>
              {winnerPlayer && (
                <p className="text-xs font-semibold text-[#4A2E1B]">
                  الفائز «{winnerPlayer.name}» يتابع التنفيذ مع الطاولة
                </p>
              )}
            </div>
          </div>

          {allDone && (
            <div className="flex items-center gap-1.5 text-sm font-bold text-[#108A65]">
              <Sparkles className="w-4 h-4" />
              <span>بطل! نفّذ كل العقابات</span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {chosenCards.map((slot) => (
            <PunishmentCard
              key={slot.slotIndex}
              dealt={slot}
              showDoneToggle={canToggle}
              onToggleDone={() => onToggleDone(slot.slotIndex)}
            />
          ))}
        </div>

        <div className="flex justify-center pt-1">
          {isHostOrController ? (
            <button
              type="button"
              onClick={() => {
                sound.playGameStart();
                onRematch();
              }}
              className="min-h-[50px] px-8 py-3 rounded-2xl bg-[#D99B26] text-[#1B120C] font-display text-lg font-bold inline-flex items-center gap-2 shadow-lg hover:bg-[#E7AD3B] transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-5 h-5" />
              <span>جولة جديدة</span>
            </button>
          ) : (
            <span className="text-xs font-bold text-[#FAF6EC]/80">
              في انتظار المضيف لبدء جولة جديدة...
            </span>
          )}
        </div>
      </div>
    );
  }

  return null;
};
