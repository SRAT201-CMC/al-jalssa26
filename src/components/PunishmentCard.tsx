import React from 'react';
import {
  Check,
  Clock,
  Crown,
  Flame,
  Laugh,
  Mic,
  Music,
  ScrollText,
  Sparkles,
  Theater,
  Trophy,
  Coffee,
} from 'lucide-react';
import type { DealtPunishmentCard, PunishmentCardDef } from '../shared/types';

function PunishmentIcon({ kind, className }: { kind: PunishmentCardDef['iconKind']; className?: string }) {
  switch (kind) {
    case 'mic':
      return <Mic className={className} />;
    case 'laugh':
      return <Laugh className={className} />;
    case 'trophy':
      return <Trophy className={className} />;
    case 'tea':
      return <Coffee className={className} />;
    case 'scroll':
      return <ScrollText className={className} />;
    case 'music':
      return <Music className={className} />;
    case 'clock':
      return <Clock className={className} />;
    case 'flame':
      return <Flame className={className} />;
    case 'crown':
      return <Crown className={className} />;
    case 'theater':
      return <Theater className={className} />;
    default:
      return <Sparkles className={className} />;
  }
}

interface PunishmentCardProps {
  dealt: DealtPunishmentCard;
  selectable?: boolean;
  onSelect?: () => void;
  onToggleDone?: () => void;
  showDoneToggle?: boolean;
  compact?: boolean;
}

export const PunishmentCard: React.FC<PunishmentCardProps> = ({
  dealt,
  selectable = false,
  onSelect,
  onToggleDone,
  showDoneToggle = false,
  compact = false,
}) => {
  const { card, flipped, pickedByName, pickOrder, completed } = dealt;

  const intensityStyle =
    card.intensity === 'حار'
      ? 'text-[#B83227]'
      : card.intensity === 'متوسط'
        ? 'text-[#9A6012]'
        : 'text-[#127053]';

  const cardSizeClass = compact
    ? 'w-full min-h-[210px]'
    : 'w-full min-h-[240px] sm:min-h-[268px]';

  return (
    <div className={`card-perspective ${cardSizeClass}`}>
      <div className={`card-inner ${flipped ? 'is-flipped' : ''}`}>
        {/* Face-down Back (clickable when selectable) */}
        <button
          type="button"
          disabled={!selectable || flipped}
          onClick={onSelect}
          className={`card-face rounded-2xl p-2.5 bg-[#1B120C] border-2 transition-all duration-200 flex flex-col items-center justify-center text-center focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#F2C96B] ${
            selectable && !flipped
              ? 'border-[#F2C96B] cursor-pointer hover:-translate-y-2 hover:shadow-[0_18px_36px_rgba(0,0,0,0.5)] shadow-[0_10px_22px_rgba(0,0,0,0.38)]'
              : 'border-[#D99B26]/50 cursor-default shadow-[0_8px_18px_rgba(0,0,0,0.3)]'
          }`}
          aria-label={selectable ? `اختر ورقة العقاب رقم ${dealt.slotIndex + 1}` : `ورقة عقاب رقم ${dealt.slotIndex + 1}`}
        >
          <div className="w-full h-full rounded-xl border border-[#D99B26]/50 bg-[#7A1E1A] flex flex-col items-center justify-center relative overflow-hidden p-4">
            {/* Moroccan 8-point star SVG motif */}
            <svg
              viewBox="0 0 120 120"
              className="w-24 h-24 text-[#F2C96B]/85"
              fill="none"
              aria-hidden="true"
            >
              <rect x="24" y="24" width="72" height="72" stroke="currentColor" strokeWidth="2.5" />
              <rect
                x="24"
                y="24"
                width="72"
                height="72"
                stroke="currentColor"
                strokeWidth="2.5"
                transform="rotate(45 60 60)"
              />
              <circle cx="60" cy="60" r="18" stroke="currentColor" strokeWidth="2" />
              <circle cx="60" cy="60" r="6" fill="currentColor" />
            </svg>
            <div className="mt-2 font-display text-lg text-[#FAF6EC] tracking-wide">
              ورقة {dealt.slotIndex + 1}
            </div>
            {selectable && (
              <span className="mt-1 text-xs font-semibold text-[#F2C96B]">
                اضغط لاختيارها
              </span>
            )}
          </div>
        </button>

        {/* Face-up Revealed Card */}
        <div
          className={`card-face card-face-back rounded-2xl p-2 bg-[#1B120C] border-2 ${
            completed
              ? 'border-[#10B981]'
              : pickOrder === 1
                ? 'border-[#F2C96B]'
                : 'border-[#D99B26]/80'
          } shadow-[0_14px_30px_rgba(0,0,0,0.45)] flex flex-col`}
        >
          <div
            className={`w-full h-full rounded-xl bg-[#FAF6EC] text-[#18231F] p-4 flex flex-col justify-between transition-opacity ${
              completed ? 'opacity-80' : ''
            }`}
          >
            <div>
              <div className="flex items-center justify-between gap-2 text-xs font-bold">
                <span className={intensityStyle}>
                  {card.intensity}
                  {card.isCustom ? ' · مخصص' : ''}
                </span>
                {pickedByName && (
                  <span className="text-[#4A2E1B] truncate max-w-[130px] tabular-nums">
                    {pickOrder === 1 ? 'الفائز: ' : `#${pickOrder} `}
                    {pickedByName}
                  </span>
                )}
              </div>

              <div className="mt-3 flex items-center gap-2.5">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    card.intensity === 'حار'
                      ? 'bg-[#B83227]/12 text-[#B83227]'
                      : card.intensity === 'متوسط'
                        ? 'bg-[#D99B26]/18 text-[#9A6012]'
                        : 'bg-[#108A65]/12 text-[#108A65]'
                  }`}
                >
                  <PunishmentIcon kind={card.iconKind} className="w-5 h-5" />
                </div>
                <h4 className="font-display text-lg font-bold leading-snug text-[#18231F]">
                  {card.title}
                </h4>
              </div>

              <p className="mt-3 text-sm leading-relaxed text-[#2D3B35] font-medium">
                {card.description}
              </p>
            </div>

            {showDoneToggle && onToggleDone && (
              <button
                type="button"
                onClick={onToggleDone}
                className={`mt-4 w-full min-h-[44px] px-4 py-2 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
                  completed
                    ? 'bg-[#108A65] text-[#FAF6EC] hover:bg-[#0D7052]'
                    : 'bg-[#18231F] text-[#FAF6EC] hover:bg-[#2A3B35]'
                }`}
              >
                <Check className="w-4 h-4 shrink-0" />
                <span>{completed ? 'تم التنفيذ' : 'تحديد كمنفّذ'}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
