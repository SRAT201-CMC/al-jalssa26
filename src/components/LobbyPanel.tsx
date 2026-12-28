import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, Play, Plus, Trash2, Users, Wifi } from 'lucide-react';
import { CATEGORIES, CHARACTERS } from '../shared/characters';
import type { NetworkInfo, QuestionCategory, RoomSettings, RoomState } from '../shared/types';
import { CharacterAvatar } from './CharacterAvatar';
import { sound } from '../utils/sound';

interface LobbyPanelProps {
  room: RoomState;
  playerId: string;
  onUpdateCharacter: (charId: string) => void;
  onUpdateSettings: (settings: Partial<RoomSettings>) => void;
  onAddCustomPunishment: (title: string, description: string, intensity: 'خفيف' | 'متوسط' | 'حار') => void;
  onRemoveCustomPunishment: (id: string) => void;
  onStartGame: () => void;
}

export const LobbyPanel: React.FC<LobbyPanelProps> = ({
  room,
  playerId,
  onUpdateCharacter,
  onUpdateSettings,
  onAddCustomPunishment,
  onRemoveCustomPunishment,
  onStartGame,
}) => {
  const me = room.players.find((p) => p.id === playerId);
  const isHost = room.hostId === playerId;
  const [netInfo, setNetInfo] = useState<NetworkInfo | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);

  const [showCustomForm, setShowCustomForm] = useState(false);
  const [customTitle, setCustomTitle] = useState('');
  const [customDesc, setCustomDesc] = useState('');
  const [customIntensity, setCustomIntensity] = useState<'خفيف' | 'متوسط' | 'حار'>('متوسط');

  const joinBaseUrl = netInfo?.lanUrls?.[0] || window.location.origin;
  const joinUrl = `${joinBaseUrl}/?room=${room.code}`;

  useEffect(() => {
    let active = true;
    fetch('/api/network-info')
      .then((res) => res.json())
      .then((data: NetworkInfo) => {
        if (active) setNetInfo(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(joinUrl, {
      width: 220,
      margin: 1,
      color: { dark: '#18231F', light: '#FAF6EC' },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [joinUrl]);

  const handleCopy = () => {
    navigator.clipboard?.writeText(joinUrl).catch(() => {});
    setCopied(true);
    sound.playSelect();
    setTimeout(() => setCopied(false), 1800);
  };

  const toggleCategory = (catId: QuestionCategory) => {
    if (!isHost) return;
    sound.playSelect();
    const exists = room.settings.categories.includes(catId);
    if (exists && room.settings.categories.length === 1) return; // keep at least 1
    const next = exists
      ? room.settings.categories.filter((c) => c !== catId)
      : [...room.settings.categories, catId];
    onUpdateSettings({ categories: next });
  };

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customTitle.trim() || !customDesc.trim()) return;
    sound.playSelect();
    onAddCustomPunishment(customTitle.trim(), customDesc.trim(), customIntensity);
    setCustomTitle('');
    setCustomDesc('');
    setShowCustomForm(false);
  };

  return (
    <div className="animate-deal-in bg-[#FAF6EC] text-[#18231F] rounded-3xl p-5 sm:p-6 shadow-[0_20px_50px_rgba(0,0,0,0.4)] border-2 border-[#D99B26]/65 space-y-5">
      {/* Top invite header: Room Code + QR + Local WiFi URL */}
      <div className="flex flex-col sm:flex-row items-center gap-5 pb-5 border-b border-[#18231F]/12">
        <div className="shrink-0 text-center">
          {qrDataUrl ? (
            <div className="p-2 rounded-2xl bg-white border border-[#18231F]/15 shadow-sm inline-block">
              <img
                src={qrDataUrl}
                alt="رمز QR للانضمام للطاولة"
                className="w-28 h-28 sm:w-32 sm:h-32 block"
              />
            </div>
          ) : (
            <div className="w-28 h-28 rounded-2xl bg-[#EAE4D5] flex items-center justify-center">
              <Wifi className="w-8 h-8 text-[#4A2E1B]" />
            </div>
          )}
        </div>

        <div className="flex-1 text-center sm:text-right min-w-0">
          <div className="flex items-center justify-center sm:justify-start gap-2 text-xs font-bold text-[#4A2E1B]">
            <Wifi className="w-4 h-4 text-[#108A65]" />
            <span>الواي فاي المحلي · {room.players.length}/8 لاعبين</span>
          </div>
          <div className="mt-1 flex items-baseline justify-center sm:justify-start gap-3">
            <span className="text-sm font-semibold text-[#4A2E1B]">رمز الطاولة</span>
            <span className="font-display text-4xl sm:text-5xl font-bold tracking-widest text-[#0F4C3A] tabular-nums">
              {room.code}
            </span>
          </div>

          <div className="mt-2.5 flex flex-wrap items-center justify-center sm:justify-start gap-2">
            <code
              dir="ltr"
              className="text-xs bg-[#EFE9DA] text-[#18231F] px-3 py-1.5 rounded-lg border border-[#18231F]/10 truncate max-w-[260px]"
            >
              {joinUrl}
            </code>
            <button
              type="button"
              onClick={handleCopy}
              className="px-3 py-1.5 rounded-lg bg-[#18231F] text-[#FAF6EC] text-xs font-bold flex items-center gap-1.5 hover:bg-[#2A3A34] transition-colors cursor-pointer whitespace-nowrap"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'تم النسخ' : 'نسخ الرابط'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Character Selection */}
      <div>
        <div className="flex items-center justify-between mb-2.5">
          <h3 className="font-display text-lg font-bold text-[#18231F]">اختر شخصيتك على الطاولة</h3>
          <span className="text-xs font-semibold text-[#5A6661]">كل لاعب له شخصية فريدة</span>
        </div>
        <div className="grid grid-cols-4 sm:grid-cols-8 gap-2.5">
          {CHARACTERS.map((char) => {
            const owner = room.players.find((p) => p.characterId === char.id);
            const isMine = owner?.id === playerId;
            const takenByOther = Boolean(owner && owner.id !== playerId);

            return (
              <button
                key={char.id}
                type="button"
                disabled={takenByOther}
                onClick={() => {
                  sound.playSelect();
                  onUpdateCharacter(char.id);
                }}
                className={`p-1.5 rounded-2xl flex flex-col items-center text-center transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F4C3A] ${
                  isMine
                    ? 'bg-[#0F4C3A]/12 ring-2 ring-[#0F4C3A]'
                    : takenByOther
                      ? 'opacity-45 cursor-not-allowed'
                      : 'hover:bg-[#EAE3D2] cursor-pointer'
                }`}
              >
                <CharacterAvatar characterId={char.id} size="sm" highlighted={isMine} dimmed={takenByOther} />
                <span className="mt-1 text-[11px] font-bold text-[#18231F] truncate w-full">
                  {char.name}
                </span>
                {takenByOther && owner && (
                  <span className="text-[10px] text-[#7A352E] truncate w-full">{owner.name}</span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Host Settings */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-[#18231F]/12">
        <div>
          <div className="text-xs font-bold text-[#4A2E1B] mb-2">
            أنواع الأسئلة {isHost ? '(اضغط للتفعيل أو الإلغاء)' : '(يختارها المضيف)'}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map((cat) => {
              const active = room.settings.categories.includes(cat.id);
              return (
                <button
                  key={cat.id}
                  type="button"
                  disabled={!isHost}
                  onClick={() => toggleCategory(cat.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors whitespace-nowrap ${
                    isHost ? 'cursor-pointer' : 'cursor-default'
                  } ${
                    active
                      ? 'text-[#FAF6EC] shadow-sm'
                      : 'bg-[#EAE3D2] text-[#4A5550] hover:bg-[#E0D7C2]'
                  }`}
                  style={active ? { backgroundColor: cat.color } : undefined}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1">
            <div className="text-xs font-bold text-[#4A2E1B] mb-2">عدد الأسئلة</div>
            <div className="flex items-center gap-1 p-1 rounded-xl bg-[#EAE3D2]">
              {[5, 8, 10, 12].map((num) => (
                <button
                  key={num}
                  type="button"
                  disabled={!isHost}
                  onClick={() => {
                    sound.playSelect();
                    onUpdateSettings({ totalRounds: num });
                  }}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-bold tabular-nums transition-colors cursor-pointer ${
                    room.settings.totalRounds === num
                      ? 'bg-[#0F4C3A] text-[#FAF6EC] shadow-sm'
                      : 'text-[#3B4742] hover:text-[#18231F]'
                  }`}
                >
                  {num}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1">
            <div className="text-xs font-bold text-[#4A2E1B] mb-2">الوقت (ثانية)</div>
            <div className="flex items-center gap-1 p-1 rounded-xl bg-[#EAE3D2]">
              {[15, 20, 30].map((sec) => (
                <button
                  key={sec}
                  type="button"
                  disabled={!isHost}
                  onClick={() => {
                    sound.playSelect();
                    onUpdateSettings({ timerSeconds: sec });
                  }}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-bold tabular-nums transition-colors cursor-pointer ${
                    room.settings.timerSeconds === sec
                      ? 'bg-[#0F4C3A] text-[#FAF6EC] shadow-sm'
                      : 'text-[#3B4742] hover:text-[#18231F]'
                  }`}
                >
                  {sec}ث
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Custom Punishment Cards Drawer */}
      <div className="pt-2 border-t border-[#18231F]/12">
        <div className="flex items-center justify-between gap-2">
          <div className="text-xs font-bold text-[#4A2E1B]">
            أوراق عقاب مضافة من الصحاب ({room.customPunishments.length})
          </div>
          <button
            type="button"
            onClick={() => {
              sound.playSelect();
              setShowCustomForm((s) => !s);
            }}
            className="text-xs font-bold text-[#0F4C3A] hover:text-[#093226] flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{showCustomForm ? 'إخفاء' : 'إضافة ورقة عقاب'}</span>
          </button>
        </div>

        {showCustomForm && (
          <form onSubmit={handleCustomSubmit} className="mt-3 p-3 rounded-2xl bg-[#EFE9DA] space-y-2.5">
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder="عنوان العقاب (مثال: مول أتاي)"
                maxLength={30}
                className="flex-1 px-3 py-2 rounded-xl bg-white border border-[#18231F]/15 text-sm text-[#18231F] focus:outline-none focus:ring-2 focus:ring-[#0F4C3A]"
              />
              <select
                value={customIntensity}
                onChange={(e) => setCustomIntensity(e.target.value as 'خفيف' | 'متوسط' | 'حار')}
                className="px-3 py-2 rounded-xl bg-white border border-[#18231F]/15 text-sm font-bold text-[#18231F] focus:outline-none focus:ring-2 focus:ring-[#0F4C3A]"
              >
                <option value="خفيف">خفيف</option>
                <option value="متوسط">متوسط</option>
                <option value="حار">حار</option>
              </select>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={customDesc}
                onChange={(e) => setCustomDesc(e.target.value)}
                placeholder="تفاصيل العقاب للخاسر..."
                maxLength={140}
                className="flex-1 px-3 py-2 rounded-xl bg-white border border-[#18231F]/15 text-sm text-[#18231F] focus:outline-none focus:ring-2 focus:ring-[#0F4C3A]"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#B83227] text-[#FAF6EC] text-sm font-bold hover:bg-[#96281F] transition-colors cursor-pointer whitespace-nowrap"
              >
                إضافة
              </button>
            </div>
          </form>
        )}

        {room.customPunishments.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-2">
            {room.customPunishments.map((c) => (
              <div
                key={c.id}
                className="inline-flex items-center gap-2 px-3 py-1 rounded-xl bg-[#EFE9DA] text-xs font-bold text-[#18231F]"
              >
                <span>{c.title}</span>
                <span className="text-[#B83227]">{c.intensity}</span>
                {isHost && (
                  <button
                    type="button"
                    onClick={() => onRemoveCustomPunishment(c.id)}
                    className="text-[#5A6661] hover:text-[#B83227] cursor-pointer"
                    aria-label="حذف الورقة"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Start Button */}
      <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#4A2E1B]">
          <Users className="w-4 h-4 text-[#0F4C3A]" />
          <span>
            {room.players.length < 2
              ? 'في انتظار صديق آخر على الأقل للبدء...'
              : me?.isHost
                ? `الجميع جاهز (${room.players.length} لاعبين على الطاولة)`
                : 'في انتظار المضيف لبدء الجلسة...'}
          </span>
        </div>

        {isHost && (
          <button
            type="button"
            disabled={room.players.length < 2}
            onClick={() => {
              sound.playGameStart();
              onStartGame();
            }}
            className="w-full sm:w-auto min-h-[48px] px-7 py-2.5 rounded-2xl bg-[#0F4C3A] text-[#FAF6EC] font-display text-lg font-bold flex items-center justify-center gap-2 shadow-lg hover:bg-[#14614B] disabled:opacity-45 disabled:cursor-not-allowed transition-all cursor-pointer whitespace-nowrap"
          >
            <Play className="w-5 h-5 fill-current" />
            <span>ابدأ الجلسة</span>
          </button>
        )}
      </div>
    </div>
  );
};
