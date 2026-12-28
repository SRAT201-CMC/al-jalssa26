import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  LogOut,
  Users,
  Volume2,
  VolumeX,
  Wifi,
} from 'lucide-react';
import { CATEGORIES, CHARACTERS, TABLE_SURFACE_URL } from './shared/characters';
import { CharacterAvatar } from './components/CharacterAvatar';
import { ConfettiLayer } from './components/ConfettiLayer';
import { GamePlayStage } from './components/GamePlayStage';
import { LobbyPanel } from './components/LobbyPanel';
import { LocalPassPlay } from './components/LocalPassPlay';
import { SeatedTable } from './components/SeatedTable';
import { getLastRoom, useRoomSocket } from './hooks/useRoomSocket';
import { sound } from './utils/sound';

type AppMode = 'HOME' | 'CREATE_WIFI' | 'JOIN_WIFI' | 'PASS_PLAY';

export default function App() {
  const { connected, roomState, error, clearError, send, playerId } = useRoomSocket();
  const [mode, setMode] = useState<AppMode>('HOME');
  const [muted, setMuted] = useState<boolean>(() => sound.isMuted());

  const [playerName, setPlayerName] = useState<string>(() => {
    try {
      return localStorage.getItem('tawla_player_name') || '';
    } catch {
      return '';
    }
  });
  const [selectedCharId, setSelectedCharId] = useState<string>('tea_master');
  const [joinCode, setJoinCode] = useState<string>('');
  const [lastRoomHint, setLastRoomHint] = useState<string | null>(null);

  // Check URL query (?room=XXXX) for QR code scan instant join
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const codeFromUrl = params.get('room');
    if (codeFromUrl && /^\d{4}$/.test(codeFromUrl)) {
      setJoinCode(codeFromUrl);
      setMode('JOIN_WIFI');
    } else {
      setLastRoomHint(getLastRoom());
    }
  }, []);

  // Persist display name
  useEffect(() => {
    try {
      if (playerName.trim()) localStorage.setItem('tawla_player_name', playerName.trim());
    } catch {
      // ignore storage errors
    }
  }, [playerName]);

  const toggleAudio = () => {
    const next = sound.toggleMute();
    setMuted(next);
    if (!next) sound.playSelect();
  };

  const handleCreateWifiRoom = (e: React.FormEvent) => {
    e.preventDefault();
    sound.unlock();
    sound.playGameStart();
    clearError();
    send({
      type: 'room:create',
      name: playerName.trim() || 'المضيف',
      characterId: selectedCharId,
      playerId,
    });
  };

  const handleJoinWifiRoom = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = joinCode.trim();
    if (cleaned.length < 4) return;
    sound.unlock();
    sound.playJoin();
    clearError();
    send({
      type: 'room:join',
      code: cleaned,
      name: playerName.trim() || 'صديق',
      characterId: selectedCharId,
      playerId,
    });
  };

  const handleReconnectLastRoom = () => {
    if (!lastRoomHint) return;
    sound.unlock();
    clearError();
    send({ type: 'room:reconnect', code: lastRoomHint, playerId });
  };

  const handleLeaveRoom = () => {
    sound.playSelect();
    send({ type: 'room:leave' });
    setMode('HOME');
  };

  // Active Local WiFi room view
  if (roomState) {
    const activePickerId =
      roomState.phase === 'PUNISHMENT_PICK'
        ? roomState.pickerOrderIds[roomState.currentPickerTurnIndex]
        : undefined;
    const isHost = roomState.hostId === playerId;

    return (
      <div className="min-h-screen zellige-backdrop flex flex-col">
        <ConfettiLayer active={roomState.phase === 'PUNISHMENT_INTRO'} />

        {/* Clean 3-zone top bar */}
        <header className="w-full max-w-[1280px] mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-6">
          <div className="font-display text-2xl font-bold text-[#F2C96B] whitespace-nowrap shrink-0">
            طاولة الجلسة
          </div>

          <div className="hidden sm:flex items-center gap-2 text-xs font-bold text-[#FAF6EC]/80 whitespace-nowrap shrink-0">
            <span>طاولة {roomState.code}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{roomState.players.length} لاعبين</span>
            <span aria-hidden="true">·</span>
            <span>{connected ? 'متصل' : 'إعادة اتصال...'}</span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleAudio}
              className="w-10 h-10 rounded-xl bg-[#152D25] border border-[#D99B26]/35 text-[#FAF6EC] flex items-center justify-center hover:border-[#F2C96B] transition-colors cursor-pointer"
              aria-label={muted ? 'تشغيل الصوت' : 'كتم الصوت'}
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={handleLeaveRoom}
              className="h-10 px-3.5 rounded-xl bg-[#152D25] border border-[#D99B26]/35 text-[#FAF6EC] text-xs font-bold flex items-center gap-1.5 hover:border-[#B83227] hover:text-[#F5B7B1] transition-colors cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-4 h-4" />
              <span>مغادرة</span>
            </button>
          </div>
        </header>

        {error && (
          <div className="max-w-[760px] mx-auto px-4 mb-3 w-full">
            <div className="px-4 py-2.5 rounded-2xl bg-[#B83227] text-[#FAF6EC] text-sm font-bold flex items-center justify-between gap-3 shadow-lg">
              <span>{error}</span>
              <button type="button" onClick={clearError} className="text-xs underline cursor-pointer">
                إغلاق
              </button>
            </div>
          </div>
        )}

        <main className="flex-1 flex flex-col justify-center">
          <SeatedTable
            players={roomState.players}
            currentPlayerId={playerId}
            phase={roomState.phase}
            winnerId={roomState.winnerId}
            loserId={roomState.loserId}
            activeTurnPlayerId={activePickerId}
            answeredIds={roomState.answeredPlayerIds}
          >
            {roomState.phase === 'LOBBY' ? (
              <LobbyPanel
                room={roomState}
                playerId={playerId}
                onUpdateCharacter={(charId) => send({ type: 'player:update', characterId: charId })}
                onUpdateSettings={(settings) => send({ type: 'settings:update', settings })}
                onAddCustomPunishment={(title, description, intensity) =>
                  send({ type: 'punishment:add_custom', title, description, intensity })
                }
                onRemoveCustomPunishment={(cardId) =>
                  send({ type: 'punishment:remove_custom', cardId })
                }
                onStartGame={() => send({ type: 'game:start' })}
              />
            ) : (
              <GamePlayStage
                room={roomState}
                playerId={playerId}
                isHostOrController={isHost}
                onAnswer={(optionIndex) => send({ type: 'game:answer', optionIndex })}
                onForceReveal={() => send({ type: 'game:force_reveal' })}
                onNextRound={() => send({ type: 'game:next' })}
                onEnterPick={() => send({ type: 'punishment:enter_pick' })}
                onPickCard={(slotIndex) => send({ type: 'punishment:pick_card', slotIndex })}
                onToExecute={() => send({ type: 'punishment:to_execute' })}
                onToggleDone={(slotIndex) => send({ type: 'punishment:toggle_done', slotIndex })}
                onRematch={() => send({ type: 'game:rematch' })}
              />
            )}
          </SeatedTable>
        </main>
      </div>
    );
  }

  // Landing / Mode Selection / Join / Create / Pass & Play
  return (
    <div className="min-h-screen zellige-backdrop flex flex-col">
      {/* Clean 3-zone top bar */}
      <header className="w-full max-w-[1200px] mx-auto px-4 sm:px-6 py-5 flex items-center justify-between gap-6">
        <button
          type="button"
          onClick={() => {
            sound.playSelect();
            setMode('HOME');
          }}
          className="font-display text-2xl sm:text-3xl font-bold text-[#F2C96B] whitespace-nowrap shrink-0 cursor-pointer"
        >
          طاولة الجلسة
        </button>

        <nav className="hidden md:flex items-center gap-6 text-sm font-semibold text-[#FAF6EC]/85">
          <button
            type="button"
            onClick={() => setMode('CREATE_WIFI')}
            className="hover:text-[#F2C96B] transition-colors cursor-pointer whitespace-nowrap"
          >
            إنشاء طاولة
          </button>
          <button
            type="button"
            onClick={() => setMode('JOIN_WIFI')}
            className="hover:text-[#F2C96B] transition-colors cursor-pointer whitespace-nowrap"
          >
            دخول برمز
          </button>
          <button
            type="button"
            onClick={() => setMode('PASS_PLAY')}
            className="hover:text-[#F2C96B] transition-colors cursor-pointer whitespace-nowrap"
          >
            نفس الجهاز
          </button>
        </nav>

        <button
          type="button"
          onClick={toggleAudio}
          className="px-3.5 py-2 rounded-xl bg-[#152D25] border border-[#D99B26]/35 text-[#FAF6EC] text-xs font-bold flex items-center gap-2 hover:border-[#F2C96B] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          aria-label={muted ? 'تشغيل الصوت' : 'كتم الصوت'}
        >
          {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          <span>{muted ? 'الصوت مكتوم' : 'الصوت مفعّل'}</span>
        </button>
      </header>

      {error && (
        <div className="max-w-[680px] mx-auto px-4 mb-3 w-full">
          <div className="px-4 py-2.5 rounded-2xl bg-[#B83227] text-[#FAF6EC] text-sm font-bold flex items-center justify-between gap-3 shadow-lg">
            <span>{error}</span>
            <button type="button" onClick={clearError} className="text-xs underline cursor-pointer">
              إغلاق
            </button>
          </div>
        </div>
      )}

      <main className="flex-1 flex flex-col justify-center py-4 sm:py-8">
        {mode === 'PASS_PLAY' ? (
          <LocalPassPlay onExit={() => setMode('HOME')} />
        ) : mode === 'HOME' ? (
          <div className="w-full max-w-[1160px] mx-auto px-4 sm:px-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              {/* Right Hero Copy (RTL start) */}
              <div className="lg:col-span-6 space-y-6 text-center lg:text-right">
                <div className="text-xs sm:text-sm font-bold text-[#F2C96B]">
                  لعبة جماعية محلية · واي فاي أو نفس الجهاز · 2 إلى 8 أصدقاء
                </div>

                <h1 className="font-display text-4xl sm:text-5xl lg:text-[54px] font-bold leading-[1.2] text-[#FAF6EC] text-balance">
                  اجمع صحابك على الطاولة، وجرّب شكون اللي غايخسر
                </h1>

                <p className="text-base sm:text-lg text-[#FAF6EC]/80 leading-relaxed max-w-xl mx-auto lg:mx-0">
                  كل لاعب يختار شخصيته ويجلس في الطاولة. أسئلة ثقافية، رياضية، سياسية، فلسفية ومغربية باقتراحات متعددة. الأعلى نقاطاً يفوز ويختار أول ورقة عقاب للخاسر، ثم يليه باقي اللاعبين!
                </p>

                {/* Primary Actions */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center lg:justify-start gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      sound.unlock();
                      sound.playSelect();
                      setMode('CREATE_WIFI');
                    }}
                    className="min-h-[54px] px-7 py-3 rounded-2xl bg-[#D99B26] text-[#1B120C] font-display text-lg font-bold flex items-center justify-center gap-2 shadow-[0_12px_30px_rgba(217,155,38,0.35)] hover:bg-[#E8AC38] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Wifi className="w-5 h-5" />
                    <span>إنشاء طاولة واي فاي</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      sound.unlock();
                      sound.playSelect();
                      setMode('JOIN_WIFI');
                    }}
                    className="min-h-[54px] px-6 py-3 rounded-2xl bg-[#FAF6EC] text-[#18231F] font-display text-lg font-bold flex items-center justify-center gap-2 shadow-lg hover:bg-white transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <span>دخول برمز الطاولة</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-center lg:justify-start gap-5 pt-1 text-sm font-bold">
                  <button
                    type="button"
                    onClick={() => {
                      sound.unlock();
                      sound.playSelect();
                      setMode('PASS_PLAY');
                    }}
                    className="text-[#F2C96B] hover:underline flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Users className="w-4 h-4" />
                    <span>أو العبوا على نفس الجهاز</span>
                  </button>

                  {lastRoomHint && (
                    <button
                      type="button"
                      onClick={handleReconnectLastRoom}
                      className="text-[#5ED3B0] hover:underline cursor-pointer whitespace-nowrap tabular-nums"
                    >
                      العودة لطاولة {lastRoomHint}
                    </button>
                  )}
                </div>

                {/* Unboxed category metadata list */}
                <div className="pt-4 border-t border-[#FAF6EC]/12 flex flex-wrap items-center justify-center lg:justify-start gap-x-3 gap-y-1 text-xs font-semibold text-[#FAF6EC]/70">
                  {CATEGORIES.map((c, idx) => (
                    <React.Fragment key={c.id}>
                      <span>{c.label}</span>
                      {idx < CATEGORIES.length - 1 && <span aria-hidden="true">·</span>}
                    </React.Fragment>
                  ))}
                </div>
              </div>

              {/* Left Visual Tabletop Preview */}
              <div className="lg:col-span-6">
                <div className="relative rounded-[32px] border-2 border-[#D99B26]/55 overflow-hidden shadow-[0_30px_70px_rgba(0,0,0,0.55)] aspect-[4/3] bg-[#0E3F31]">
                  <img
                    src={TABLE_SURFACE_URL}
                    alt="طاولة اللعب المغربية"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div
                    className="absolute inset-0"
                    style={{
                      background:
                        'radial-gradient(circle at 50% 50%, rgba(11, 56, 43, 0.18) 0%, rgba(9, 28, 22, 0.65) 100%)',
                    }}
                    aria-hidden="true"
                  />

                  {/* Seated preview characters around the table */}
                  <div className="absolute top-[10%] left-1/2 -translate-x-1/2">
                    <CharacterAvatar characterId="tea_master" size="md" highlighted />
                  </div>
                  <div className="absolute bottom-[10%] left-1/2 -translate-x-1/2">
                    <CharacterAvatar characterId="atlas_lion" size="md" />
                  </div>
                  <div className="absolute top-1/2 right-[8%] -translate-y-1/2">
                    <CharacterAvatar characterId="philosopher" size="md" />
                  </div>
                  <div className="absolute top-1/2 left-[8%] -translate-y-1/2">
                    <CharacterAvatar characterId="gnawa" size="md" />
                  </div>

                  {/* Center fanned punishment card preview */}
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div className="relative w-32 h-44 sm:w-36 sm:h-48">
                      <div className="absolute inset-0 rounded-2xl bg-[#7A1E1A] border-2 border-[#D99B26] shadow-2xl -rotate-12 -translate-x-5" />
                      <div className="absolute inset-0 rounded-2xl bg-[#7A1E1A] border-2 border-[#D99B26] shadow-2xl rotate-12 translate-x-5" />
                      <div className="absolute inset-0 rounded-2xl bg-[#FAF6EC] border-2 border-[#D99B26] shadow-2xl p-3 flex flex-col items-center justify-center text-center text-[#18231F]">
                        <span className="text-[11px] font-bold text-[#B83227]">ورقة عقاب</span>
                        <span className="font-display text-lg font-bold leading-snug mt-1">
                          90+ سؤال
                        </span>
                        <span className="text-[11px] font-semibold text-[#4A2E1B] mt-1">
                          20 تحدي جاهز
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* CREATE_WIFI or JOIN_WIFI Form Card */
          <div className="w-full max-w-[560px] mx-auto px-4">
            <form
              onSubmit={mode === 'CREATE_WIFI' ? handleCreateWifiRoom : handleJoinWifiRoom}
              className="animate-deal-in bg-[#FAF6EC] text-[#18231F] rounded-3xl p-6 sm:p-7 shadow-[0_24px_60px_rgba(0,0,0,0.45)] border-2 border-[#D99B26]/70 space-y-5"
            >
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#18231F]/12">
                <h2 className="font-display text-2xl font-bold text-[#18231F]">
                  {mode === 'CREATE_WIFI' ? 'إنشاء طاولة عبر الواي فاي' : 'الانضمام إلى طاولة'}
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    sound.playSelect();
                    setMode('HOME');
                  }}
                  className="text-xs font-bold text-[#4A2E1B] hover:text-[#0F4C3A] flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <ArrowRight className="w-4 h-4" />
                  <span>رجوع</span>
                </button>
              </div>

              {mode === 'JOIN_WIFI' && (
                <div>
                  <label htmlFor="roomCode" className="block text-xs font-bold text-[#4A2E1B] mb-1.5">
                    رمز الطاولة (4 أرقام)
                  </label>
                  <input
                    id="roomCode"
                    type="text"
                    inputMode="numeric"
                    maxLength={4}
                    required
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    placeholder="مثال: 4821"
                    className="w-full px-4 py-3 rounded-2xl bg-white border-2 border-[#18231F]/15 text-center font-display text-3xl font-bold tracking-[0.25em] text-[#0F4C3A] tabular-nums focus:outline-none focus:border-[#0F4C3A]"
                  />
                </div>
              )}

              <div>
                <label htmlFor="playerName" className="block text-xs font-bold text-[#4A2E1B] mb-1.5">
                  اسمك على الطاولة
                </label>
                <input
                  id="playerName"
                  type="text"
                  maxLength={18}
                  required
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  placeholder="اكتب اسمك أو لقبك..."
                  className="w-full px-4 py-3 rounded-2xl bg-white border-2 border-[#18231F]/15 text-base font-bold text-[#18231F] focus:outline-none focus:border-[#0F4C3A]"
                />
              </div>

              <div>
                <div className="text-xs font-bold text-[#4A2E1B] mb-2">اختر شخصيتك</div>
                <div className="grid grid-cols-4 gap-2.5">
                  {CHARACTERS.map((char) => {
                    const active = selectedCharId === char.id;
                    return (
                      <button
                        key={char.id}
                        type="button"
                        onClick={() => {
                          sound.playSelect();
                          setSelectedCharId(char.id);
                        }}
                        className={`p-2 rounded-2xl flex flex-col items-center text-center transition-all cursor-pointer ${
                          active
                            ? 'bg-[#0F4C3A]/12 ring-2 ring-[#0F4C3A]'
                            : 'hover:bg-[#EAE3D2]'
                        }`}
                      >
                        <CharacterAvatar characterId={char.id} size="sm" highlighted={active} />
                        <span className="mt-1 text-xs font-bold text-[#18231F] truncate w-full">
                          {char.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="submit"
                disabled={!connected || (mode === 'JOIN_WIFI' && joinCode.length < 4)}
                className="w-full min-h-[52px] px-6 py-3 rounded-2xl bg-[#0F4C3A] text-[#FAF6EC] font-display text-lg font-bold shadow-lg hover:bg-[#14614B] disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                {!connected
                  ? 'جاري الاتصال بالخادم...'
                  : mode === 'CREATE_WIFI'
                    ? 'افتح الطاولة الآن'
                    : 'اجلس على الطاولة'}
              </button>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}
