import React, { useMemo, useState } from 'react';
import { Play, Plus, Trash2, Users } from 'lucide-react';
import { CATEGORIES, CHARACTERS } from '../shared/characters';
import { DEFAULT_PUNISHMENTS } from '../shared/punishments';
import { pickQuestionsForGame, shuffleArray } from '../shared/questions';
import type {
  DealtPunishmentCard,
  PlayerState,
  QuestionCategory,
  QuestionItem,
  RoomState,
} from '../shared/types';
import { CharacterAvatar } from './CharacterAvatar';
import { ConfettiLayer } from './ConfettiLayer';
import { GamePlayStage } from './GamePlayStage';
import { SeatedTable } from './SeatedTable';
import { sound } from '../utils/sound';

interface LocalPassPlayProps {
  onExit: () => void;
}

interface DraftPlayer {
  id: string;
  name: string;
  characterId: string;
}

const INITIAL_DRAFTS: DraftPlayer[] = [
  { id: 'lp_1', name: 'يوسف', characterId: 'tea_master' },
  { id: 'lp_2', name: 'سلمى', characterId: 'atlas_lion' },
  { id: 'lp_3', name: 'أمين', characterId: 'philosopher' },
];

export const LocalPassPlay: React.FC<LocalPassPlayProps> = ({ onExit }) => {
  const [drafts, setDrafts] = useState<DraftPlayer[]>(INITIAL_DRAFTS);
  const [totalRounds, setTotalRounds] = useState<number>(6);
  const [timerSeconds, setTimerSeconds] = useState<number>(20);
  const [categories, setCategories] = useState<QuestionCategory[]>([
    'morocco',
    'sports',
    'politics',
    'philosophy',
    'culture',
    'general',
  ]);

  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const [room, setRoom] = useState<RoomState | null>(null);
  const [turnResponderIdx, setTurnResponderIdx] = useState<number>(0);

  const takenChars = useMemo(() => new Set(drafts.map((d) => d.characterId)), [drafts]);

  const addDraftPlayer = () => {
    if (drafts.length >= 8) return;
    const nextChar = CHARACTERS.find((c) => !takenChars.has(c.id))?.id ?? CHARACTERS[0].id;
    sound.playJoin();
    setDrafts((prev) => [
      ...prev,
      { id: `lp_${Date.now()}`, name: `لاعب ${prev.length + 1}`, characterId: nextChar },
    ]);
  };

  const removeDraftPlayer = (id: string) => {
    if (drafts.length <= 2) return;
    sound.playSelect();
    setDrafts((prev) => prev.filter((p) => p.id !== id));
  };

  const updateDraft = (id: string, patch: Partial<DraftPlayer>) => {
    setDrafts((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  };

  const toggleCategory = (catId: QuestionCategory) => {
    sound.playSelect();
    setCategories((prev) => {
      if (prev.includes(catId)) {
        return prev.length > 1 ? prev.filter((c) => c !== catId) : prev;
      }
      return [...prev, catId];
    });
  };

  const startLocalGame = () => {
    const picked = pickQuestionsForGame(categories, totalRounds);
    if (picked.length === 0) return;
    const players: PlayerState[] = drafts.map((d, idx) => ({
      id: d.id,
      name: d.name.trim() || `لاعب ${idx + 1}`,
      characterId: d.characterId,
      score: 0,
      streak: 0,
      correctCount: 0,
      seatIndex: idx,
      connected: true,
      isHost: idx === 0,
      lastAnswerIndex: null,
      lastAnswerCorrect: null,
      lastPointsEarned: 0,
      lastAnswerMs: null,
    }));

    const first = picked[0];
    const now = Date.now();
    setQuestions(picked);
    setTurnResponderIdx(0);
    setRoom({
      code: 'محلي',
      phase: 'QUESTION',
      hostId: players[0].id,
      settings: { totalRounds: picked.length, timerSeconds, categories },
      players,
      roundIndex: 0,
      totalRounds: picked.length,
      questionStartedAt: now,
      questionEndsAt: now + timerSeconds * 1000,
      currentQuestion: {
        id: first.id,
        category: first.category,
        question: first.question,
        options: first.options,
      },
      answeredPlayerIds: [],
      rankingIds: [],
      winnerId: null,
      loserId: null,
      pickerOrderIds: [],
      currentPickerTurnIndex: 0,
      maxPicks: 1,
      dealtCards: [],
      customPunishments: [],
      updatedAt: now,
    });
    sound.playGameStart();
  };

  const handleLocalAnswer = (optionIndex: number) => {
    setRoom((prev) => {
      if (!prev || prev.phase !== 'QUESTION') return prev;
      const q = questions[prev.roundIndex];
      const activePlayer = prev.players[turnResponderIdx];
      if (!q || !activePlayer) return prev;

      const isCorrect = optionIndex === q.correctIndex;
      const elapsedMs = Math.max(0, Date.now() - (prev.questionStartedAt ?? Date.now()));
      const totalMs = Math.max(1000, prev.settings.timerSeconds * 1000);
      const bonus = isCorrect ? Math.round(Math.max(0, 1 - elapsedMs / totalMs) * 400) : 0;
      const streakBonus = isCorrect && activePlayer.streak >= 1 ? Math.min(300, activePlayer.streak * 100) : 0;
      const points = isCorrect ? 1000 + bonus + streakBonus : 0;

      const updatedPlayers = prev.players.map((p, idx) =>
        idx === turnResponderIdx
          ? {
              ...p,
              score: p.score + points,
              streak: isCorrect ? p.streak + 1 : 0,
              correctCount: p.correctCount + (isCorrect ? 1 : 0),
              lastAnswerIndex: optionIndex,
              lastAnswerCorrect: isCorrect,
              lastPointsEarned: points,
              lastAnswerMs: elapsedMs,
            }
          : p
      );

      const answeredIds = prev.answeredPlayerIds.includes(activePlayer.id)
        ? prev.answeredPlayerIds
        : [...prev.answeredPlayerIds, activePlayer.id];

      const isLastPlayer = turnResponderIdx + 1 >= prev.players.length;
      if (isLastPlayer) {
        sound.playCorrect();
        return {
          ...prev,
          phase: 'REVEAL',
          players: updatedPlayers,
          answeredPlayerIds: answeredIds,
          currentQuestion: {
            id: q.id,
            category: q.category,
            question: q.question,
            options: q.options,
            correctIndex: q.correctIndex,
            fact: q.fact,
          },
          updatedAt: Date.now(),
        };
      }

      const now = Date.now();
      return {
        ...prev,
        players: updatedPlayers,
        answeredPlayerIds: answeredIds,
        questionStartedAt: now,
        questionEndsAt: now + prev.settings.timerSeconds * 1000,
        updatedAt: now,
      };
    });

    setTurnResponderIdx((idx) => idx + 1);
  };

  const handleForceReveal = () => {
    setRoom((prev) => {
      if (!prev || prev.phase !== 'QUESTION') return prev;
      const q = questions[prev.roundIndex];
      if (!q) return prev;
      return {
        ...prev,
        phase: 'REVEAL',
        players: prev.players.map((p) =>
          p.lastAnswerIndex === null ? { ...p, lastAnswerCorrect: false, lastPointsEarned: 0, streak: 0 } : p
        ),
        currentQuestion: {
          id: q.id,
          category: q.category,
          question: q.question,
          options: q.options,
          correctIndex: q.correctIndex,
          fact: q.fact,
        },
        updatedAt: Date.now(),
      };
    });
  };

  const handleNextRound = () => {
    setRoom((prev) => {
      if (!prev) return prev;
      const nextIdx = prev.roundIndex + 1;
      if (nextIdx >= prev.totalRounds) {
        const sorted = [...prev.players].sort((a, b) => {
          if (b.score !== a.score) return b.score - a.score;
          if (b.correctCount !== a.correctCount) return b.correctCount - a.correctCount;
          return a.seatIndex - b.seatIndex;
        });
        const pickers = sorted.slice(0, Math.max(1, sorted.length - 1)).map((p) => p.id);
        const deckSize = Math.max(6, Math.min(8, pickers.length + 4));
        const dealt: DealtPunishmentCard[] = shuffleArray(DEFAULT_PUNISHMENTS)
          .slice(0, deckSize)
          .map((card, i) => ({
            slotIndex: i,
            card,
            flipped: false,
            pickedById: null,
            pickedByName: null,
            pickOrder: null,
            completed: false,
          }));

        sound.playWinnerFanfare();
        return {
          ...prev,
          phase: 'PUNISHMENT_INTRO',
          rankingIds: sorted.map((p) => p.id),
          winnerId: sorted[0]?.id ?? null,
          loserId: sorted[sorted.length - 1]?.id ?? null,
          pickerOrderIds: pickers,
          currentPickerTurnIndex: 0,
          maxPicks: Math.min(pickers.length, 4),
          dealtCards: dealt,
          currentQuestion: null,
          updatedAt: Date.now(),
        };
      }

      const nextQ = questions[nextIdx];
      const now = Date.now();
      setTurnResponderIdx(0);
      sound.playQuestionReveal();
      return {
        ...prev,
        phase: 'QUESTION',
        roundIndex: nextIdx,
        questionStartedAt: now,
        questionEndsAt: now + prev.settings.timerSeconds * 1000,
        answeredPlayerIds: [],
        currentQuestion: {
          id: nextQ.id,
          category: nextQ.category,
          question: nextQ.question,
          options: nextQ.options,
        },
        players: prev.players.map((p) => ({
          ...p,
          lastAnswerIndex: null,
          lastAnswerCorrect: null,
          lastPointsEarned: 0,
          lastAnswerMs: null,
        })),
        updatedAt: now,
      };
    });
  };

  const handleEnterPick = () => {
    setRoom((prev) => (prev ? { ...prev, phase: 'PUNISHMENT_PICK', updatedAt: Date.now() } : prev));
  };

  const handlePickCard = (slotIndex: number) => {
    setRoom((prev) => {
      if (!prev || prev.phase !== 'PUNISHMENT_PICK') return prev;
      const pickerId = prev.pickerOrderIds[prev.currentPickerTurnIndex];
      const picker = prev.players.find((p) => p.id === pickerId) ?? prev.players[0];
      const updated = prev.dealtCards.map((c) =>
        c.slotIndex === slotIndex && !c.flipped
          ? {
              ...c,
              flipped: true,
              pickedById: picker.id,
              pickedByName: picker.name,
              pickOrder: prev.currentPickerTurnIndex + 1,
            }
          : c
      );
      return {
        ...prev,
        dealtCards: updated,
        currentPickerTurnIndex: prev.currentPickerTurnIndex + 1,
        updatedAt: Date.now(),
      };
    });
  };

  const handleToExecute = () => {
    setRoom((prev) => (prev ? { ...prev, phase: 'PUNISHMENT_EXECUTE', updatedAt: Date.now() } : prev));
  };

  const handleToggleDone = (slotIndex: number) => {
    setRoom((prev) => {
      if (!prev) return prev;
      const updated = prev.dealtCards.map((c) =>
        c.slotIndex === slotIndex ? { ...c, completed: !c.completed } : c
      );
      const justDone = updated.find((c) => c.slotIndex === slotIndex)?.completed;
      if (justDone) sound.playPunishmentDone();
      else sound.playCardFlip();
      return { ...prev, dealtCards: updated, updatedAt: Date.now() };
    });
  };

  const handleRematch = () => {
    setRoom(null);
    setTurnResponderIdx(0);
  };

  // Setup View
  if (!room) {
    return (
      <div className="w-full max-w-[920px] mx-auto px-4 pb-10">
        <div className="animate-deal-in bg-[#FAF6EC] text-[#18231F] rounded-3xl p-5 sm:p-7 shadow-[0_24px_60px_rgba(0,0,0,0.45)] border-2 border-[#D99B26]/70 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-[#18231F]/12">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#18231F]">
                لعب جماعي على نفس الجهاز
              </h2>
              <p className="text-sm text-[#4A5550] mt-0.5">
                أضف أصدقاءك، اختر لكل واحد شخصيته، ومرّروا الجهاز بالتناوب حول الطاولة.
              </p>
            </div>
            <button
              type="button"
              onClick={onExit}
              className="text-xs font-bold text-[#4A2E1B] hover:text-[#B83227] cursor-pointer whitespace-nowrap self-start sm:self-center"
            >
              العودة للرئيسية
            </button>
          </div>

          {/* Players list */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold text-[#4A2E1B]">
                <Users className="w-4 h-4 text-[#0F4C3A]" />
                <span>اللاعبون ({drafts.length}/8)</span>
              </div>
              {drafts.length < 8 && (
                <button
                  type="button"
                  onClick={addDraftPlayer}
                  className="px-3.5 py-1.5 rounded-xl bg-[#0F4C3A] text-[#FAF6EC] text-xs font-bold flex items-center gap-1.5 hover:bg-[#14614B] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  <span>إضافة صديق</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {drafts.map((dp, idx) => (
                <div
                  key={dp.id}
                  className="p-3 rounded-2xl bg-[#EFE9DA] border border-[#18231F]/10 flex flex-col gap-2.5"
                >
                  <div className="flex items-center gap-2.5">
                    <CharacterAvatar characterId={dp.characterId} size="sm" highlighted />
                    <input
                      type="text"
                      value={dp.name}
                      maxLength={18}
                      onChange={(e) => updateDraft(dp.id, { name: e.target.value })}
                      placeholder={`اسم اللاعب ${idx + 1}`}
                      className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-white border border-[#18231F]/15 text-sm font-bold text-[#18231F] focus:outline-none focus:ring-2 focus:ring-[#0F4C3A]"
                    />
                    {drafts.length > 2 && (
                      <button
                        type="button"
                        onClick={() => removeDraftPlayer(dp.id)}
                        className="p-2 rounded-xl text-[#5C6662] hover:bg-[#B83227]/12 hover:text-[#B83227] cursor-pointer"
                        aria-label="حذف اللاعب"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                    {CHARACTERS.map((char) => {
                      const isMine = dp.characterId === char.id;
                      const usedElsewhere = !isMine && takenChars.has(char.id);
                      return (
                        <button
                          key={char.id}
                          type="button"
                          disabled={usedElsewhere}
                          onClick={() => {
                            sound.playSelect();
                            updateDraft(dp.id, { characterId: char.id });
                          }}
                          title={char.name}
                          className={`rounded-full p-0.5 transition-all shrink-0 ${
                            isMine
                              ? 'ring-2 ring-[#0F4C3A] scale-105'
                              : usedElsewhere
                                ? 'opacity-30 cursor-not-allowed'
                                : 'opacity-80 hover:opacity-100 cursor-pointer'
                          }`}
                        >
                          <CharacterAvatar characterId={char.id} size="xs" />
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Categories & Rounds */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-[#18231F]/12">
            <div>
              <div className="text-xs font-bold text-[#4A2E1B] mb-2">أنواع الأسئلة</div>
              <div className="flex flex-wrap gap-1.5">
                {CATEGORIES.map((cat) => {
                  const active = categories.includes(cat.id);
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => toggleCategory(cat.id)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                        active ? 'text-[#FAF6EC] shadow-sm' : 'bg-[#EAE3D2] text-[#4A5550]'
                      }`}
                      style={active ? { backgroundColor: cat.color } : undefined}
                    >
                      {cat.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex gap-3">
              <div className="flex-1">
                <div className="text-xs font-bold text-[#4A2E1B] mb-2">عدد الأسئلة</div>
                <div className="flex items-center gap-1 p-1 rounded-xl bg-[#EAE3D2]">
                  {[4, 6, 8, 10].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => {
                        sound.playSelect();
                        setTotalRounds(num);
                      }}
                      className={`flex-1 py-1.5 rounded-lg text-xs font-bold tabular-nums cursor-pointer ${
                        totalRounds === num ? 'bg-[#0F4C3A] text-[#FAF6EC]' : 'text-[#3B4742]'
                      }`}
                    >
                      {num}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex-1">
                <div className="text-xs font-bold text-[#4A2E1B] mb-2">الوقت</div>
                <div className="flex items-center gap-1 p-1 rounded-xl bg-[#EAE3D2]">
                  {[15, 20, 30].map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => {
                        sound.playSelect();
                        setTimerSeconds(sec);
                      }}
                      className={`flex-1 py-1.5 rounded-lg text-xs font-bold tabular-nums cursor-pointer ${
                        timerSeconds === sec ? 'bg-[#0F4C3A] text-[#FAF6EC]' : 'text-[#3B4742]'
                      }`}
                    >
                      {sec}ث
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-center pt-2">
            <button
              type="button"
              onClick={startLocalGame}
              className="w-full sm:w-auto min-h-[52px] px-10 py-3 rounded-2xl bg-[#0F4C3A] text-[#FAF6EC] font-display text-xl font-bold flex items-center justify-center gap-2 shadow-lg hover:bg-[#14614B] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Play className="w-5 h-5 fill-current" />
              <span>اجلسوا وابدؤوا اللعب</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const activeResponder =
    room.phase === 'QUESTION' ? room.players[turnResponderIdx] : undefined;
  const activePickerId =
    room.phase === 'PUNISHMENT_PICK'
      ? room.pickerOrderIds[room.currentPickerTurnIndex]
      : undefined;

  return (
    <>
      <ConfettiLayer active={room.phase === 'PUNISHMENT_INTRO'} />
      <SeatedTable
        players={room.players}
        currentPlayerId={activeResponder?.id ?? activePickerId ?? null}
        phase={room.phase}
        winnerId={room.winnerId}
        loserId={room.loserId}
        activeTurnPlayerId={activeResponder?.id ?? activePickerId ?? null}
        answeredIds={room.answeredPlayerIds}
      >
        <GamePlayStage
          room={room}
          playerId={activePickerId ?? activeResponder?.id ?? room.hostId}
          isHostOrController
          onAnswer={handleLocalAnswer}
          onForceReveal={handleForceReveal}
          onNextRound={handleNextRound}
          onEnterPick={handleEnterPick}
          onPickCard={handlePickCard}
          onToExecute={handleToExecute}
          onToggleDone={handleToggleDone}
          onRematch={handleRematch}
          activeResponderName={activeResponder?.name}
          activeResponderCharId={activeResponder?.characterId}
        />
      </SeatedTable>
    </>
  );
};
