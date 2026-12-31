import React, { useEffect, useRef, useState } from 'react';
import {
  Clock,
  Compass,
  Flag,
  MessageSquare,
  Moon,
  Send,
  Shield,
  Skull,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
  Swords,
  Users,
  X,
} from 'lucide-react';
import { CLASSES, GameClockState, ZONE_MAP } from '../../rpg/data';
import type {
  ChatChannel,
  ChatMessage,
  CrewFull,
  CrewSummary,
  NextWorldBossInfo,
  PartyState,
  PlayerData,
  RemotePlayerState,
  WorldEventState,
  ZoneId,
} from '../../rpg/types';

export type OnlineTab = 'eventos' | 'chat' | 'jugadores' | 'grupo' | 'tripulacion';

interface OnlinePanelProps {
  open: boolean;
  initialTab?: OnlineTab;
  onClose: () => void;
  connected: boolean;
  onReconnect?: () => void;
  myId: string;
  player: PlayerData;
  currentZoneId: ZoneId;
  remotePlayers: RemotePlayerState[];
  worldEvents: WorldEventState[];
  nextWorldBoss?: NextWorldBossInfo | null;
  krakenActive?: boolean;
  krakenTimerSec?: number;
  krakenZoneName?: string;
  gameClock?: GameClockState;
  chatMessages: ChatMessage[];
  party: PartyState | null;
  crews: CrewSummary[];
  myCrew: CrewFull | null;
  onSendChat: (channel: ChatChannel, text: string) => void;
  onSendEmote: (emote: string) => void;
  onInviteParty: (targetId: string) => void;
  onLeaveParty: () => void;
  onRequestDuel: (targetId: string) => void;
  onRequestTrade: (targetId: string) => void;
  onCreateCrew: (name: string, motto: string) => void;
  onJoinCrew: (crewId: string) => void;
  onLeaveCrew: () => void;
  onCrewChat: (text: string) => void;
}

const EMOTES = ['👋', '😂', '⚔️', '🔥', '🏴‍☠️', '❤️'];

function formatCountdown(endsAt: number, now: number): string {
  const sec = Math.max(0, Math.floor((endsAt - now) / 1000));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export const OnlinePanel: React.FC<OnlinePanelProps> = (props) => {
  const { open, onClose, initialTab = 'eventos' } = props;
  const [tab, setTab] = useState<OnlineTab>(initialTab);
  const [channel, setChannel] = useState<ChatChannel>('global');
  const [chatText, setChatText] = useState('');
  const [crewName, setCrewName] = useState('');
  const [crewMotto, setCrewMotto] = useState('');
  const [crewChatText, setCrewChatText] = useState('');
  const [now, setNow] = useState(() => Date.now());
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open && initialTab) setTab(initialTab);
  }, [open, initialTab]);

  useEffect(() => {
    if (!open) return;
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [open]);

  useEffect(() => {
    if (tab === 'chat') {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [props.chatMessages.length, tab, channel]);

  if (!open) return null;

  const filteredMsgs = props.chatMessages.filter((m) => {
    if (channel === 'global') return m.channel === 'global';
    if (channel === 'zona') return m.channel === 'zona' && (!m.zoneId || m.zoneId === props.currentZoneId);
    return m.channel === 'grupo';
  });

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = chatText.trim();
    if (!clean) return;
    props.onSendChat(channel, clean);
    setChatText('');
  };

  const tabs: { id: OnlineTab; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'eventos', label: 'Eventos', icon: <Sparkles className="w-3.5 h-3.5" />, badge: props.worldEvents.length },
    { id: 'chat', label: 'Chat', icon: <MessageSquare className="w-3.5 h-3.5" /> },
    { id: 'jugadores', label: 'Jugadores', icon: <Users className="w-3.5 h-3.5" />, badge: props.remotePlayers.length + 1 },
    { id: 'grupo', label: 'Grupo', icon: <Shield className="w-3.5 h-3.5" />, badge: props.party?.members.length },
    { id: 'tripulacion', label: 'Tripulación', icon: <Flag className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-[2px] flex items-center justify-center p-3">
      <div className="naval-card w-full max-w-3xl max-h-[86vh] flex flex-col overflow-hidden text-[#f8fafc]">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 bg-[#091522] border-b border-[#d4a24c]/30">
          <div className="flex items-center gap-2.5">
            <Users className="w-5 h-5 text-[#38bdf8]" />
            <div>
              <div className="font-display font-bold text-base text-[#fef3c7] leading-tight">
                Comunidad y Eventos Online
              </div>
              <div className="text-xs text-[#94a3b8] flex items-center gap-2">
                <span>
                  {props.connected
                    ? `${props.remotePlayers.length + 1} pirata(s) en línea · ${props.worldEvents.length} eventos activos`
                    : 'Reconectando al servidor del Gran Mar...'}
                </span>
                {!props.connected && props.onReconnect && (
                  <button
                    type="button"
                    onClick={props.onReconnect}
                    className="px-1.5 py-0.5 rounded bg-[#38bdf8]/20 text-[#7dd3fc] border border-[#38bdf8]/40 text-[10px] font-bold hover:bg-[#38bdf8]/30 cursor-pointer"
                  >
                    Reintentar
                  </button>
                )}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded hover:bg-white/10 text-[#cbd5e1] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 overflow-x-auto px-3 py-2 bg-[#0a1420] border-b border-white/10">
          {tabs.map((t) => (
            <button
              type="button"
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-bold whitespace-nowrap cursor-pointer ${
                tab === t.id ? 'bg-[#d4a24c] text-[#091522]' : 'text-[#cbd5e1] hover:bg-white/10'
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
              {t.badge !== undefined && t.badge > 0 && (
                <span className="px-1.5 py-0.2 rounded bg-black/25 font-mono-num text-[11px]">{t.badge}</span>
              )}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 hud-scroll text-[13px]">
          {tab === 'eventos' && (
            <div className="space-y-3">
              <div className="rounded border border-[#fbbf24]/30 bg-[#1a1609]/70 px-3 py-2 text-xs text-[#fde68a] space-y-1">
                <div>
                  Los <strong>Jefes Especiales</strong> aparecen automáticamente cada <strong>20 minutos</strong> en cualquier <strong>zona de combate</strong> (no se pueden invocar) y otorgan botín Épico/Legendario, piedras y Polvo Protector.
                </div>
                <div className="text-[11.5px] text-[#f5efe1]">
                  Rotación: <span className="text-[#f472b6] font-bold">Doflamingo</span> → <span className="text-[#e0f2fe] font-bold">Barba Blanca</span> → <span className="text-[#c084fc] font-bold">Barba Negra</span> → <span className="text-[#38bdf8] font-bold">Kaido</span> → <span className="text-[#fbbf24] font-bold">Big Mom</span>
                </div>
                {props.nextWorldBoss && (
                  <div className="text-[11.5px] text-[#67e8f9] font-mono-num">
                    Próximo Jefe Especial: <strong className="text-[#fde047]">{props.nextWorldBoss.title}</strong> en{' '}
                    <strong>{formatCountdown(props.nextWorldBoss.spawnsAt, now)}</strong>
                  </div>
                )}
              </div>
              <div className="rounded border border-[#fef08a]/40 bg-[#1a1506]/75 px-3 py-2 text-xs text-[#fef9c3] space-y-1">
                <div>
                  <strong className="text-[#fef08a]">Kraken Abisal (Coloso · Cada 1 hora):</strong>{' '}
                  Suelta los <strong>8 materiales especiales</strong> para forjar{' '}
                  <strong className="text-[#fef08a]">Tesoro Sagrado</strong> y <strong>+15 Rubíes</strong> (fuente principal junto a los <strong>2 Rubíes diarios</strong>).
                </div>
                <div className="text-[11.5px] font-mono-num">
                  {props.krakenActive ? (
                    <span className="text-[#e879f9] font-bold">
                      ¡ACTIVO AHORA en {props.krakenZoneName || 'Ruta Marina'}!
                    </span>
                  ) : (
                    <span className="text-[#fde047]">
                      Próxima aparición en{' '}
                      <strong>
                        {Math.floor((props.krakenTimerSec ?? 3600) / 60)}m{' '}
                        {String((props.krakenTimerSec ?? 3600) % 60).padStart(2, '0')}s
                      </strong>
                    </span>
                  )}
                </div>
              </div>
              {props.gameClock && (
                <div className="rounded border border-[#38bdf8]/40 bg-[#071626]/85 px-3 py-2 text-xs flex flex-wrap items-center justify-between gap-2 text-[#e0f2fe]">
                  <div className="flex items-center gap-2 font-mono-num">
                    {props.gameClock.phase === 'dia' && <Sun className="w-4 h-4 text-[#fde047]" />}
                    {props.gameClock.phase === 'noche' && <Moon className="w-4 h-4 text-[#a5b4fc]" />}
                    {props.gameClock.phase === 'alba' && <Sunrise className="w-4 h-4 text-[#fdba74]" />}
                    {props.gameClock.phase === 'ocaso' && <Sunset className="w-4 h-4 text-[#fb7185]" />}
                    <span className="font-bold text-sm">{props.gameClock.formatted}</span>
                    <span className="text-[11px] font-sans uppercase text-[#94a3b8]">
                      Horario del Mundo · {props.gameClock.phaseLabel}
                    </span>
                  </div>
                  <div className="text-[11px] text-[#94a3b8] flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-[#38bdf8]" />
                    <span>1 día del juego = 1 hora real · listo para eventos por hora</span>
                  </div>
                </div>
              )}
              {props.worldEvents.length === 0 ? (
                <div className="text-center py-8 text-[#94a3b8]">No hay eventos activos en este instante.</div>
              ) : (
                props.worldEvents.map((ev) => {
                  const isBoss = ev.kind === 'world_boss';
                  const isExp = ev.kind === 'expedition';
                  const hpPct = ev.maxHp > 0 ? Math.max(0, Math.min(100, (ev.hp / ev.maxHp) * 100)) : 100;
                  const alreadyClaimed = ev.claimedIds?.includes(props.myId);
                  return (
                    <div
                      key={ev.id}
                      className="rounded-lg border p-3 bg-[#0a1420] space-y-2"
                      style={{ borderColor: ev.accent }}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="flex items-start gap-2.5">
                          <div
                            className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 border"
                            style={{ background: `${ev.color}33`, borderColor: ev.accent }}
                          >
                            {isBoss ? (
                              <Skull className="w-5 h-5" style={{ color: ev.accent }} />
                            ) : isExp ? (
                              <Swords className="w-5 h-5" style={{ color: ev.accent }} />
                            ) : (
                              <Compass className="w-5 h-5" style={{ color: ev.accent }} />
                            )}
                          </div>
                          <div>
                            <div className="font-bold text-sm" style={{ color: ev.accent }}>
                              {ev.title}
                            </div>
                            <div className="text-xs text-[#cbd5e1]">{ev.subtitle}</div>
                            <div className="text-xs text-[#94a3b8] mt-0.5">
                              Zona de combate: <strong className="text-[#fef08a]">{ev.zoneName}</strong> · Nv. {ev.level} · Expira en{' '}
                              <span className="font-mono-num text-[#67e8f9]">{formatCountdown(ev.endsAt, now)}</span>
                            </div>
                          </div>
                        </div>
                        <span className="px-2.5 py-1 rounded text-[11px] font-bold border border-[#d4a24c]/50 bg-[#0b1929] text-[#fde68a] shrink-0">
                          {props.currentZoneId === ev.zoneId ? 'En tu zona' : `📍 ${ev.zoneName}`}
                        </span>
                      </div>

                      {ev.kind !== 'excursion' && (
                        <div>
                          <div className="flex justify-between text-[11.5px] font-mono-num text-[#cbd5e1] mb-0.5">
                            <span>HP Compartido</span>
                            <span>
                              {ev.hp.toLocaleString('es-ES')} / {ev.maxHp.toLocaleString('es-ES')}
                            </span>
                          </div>
                          <div className="h-2.5 rounded bg-[#1e293b] overflow-hidden">
                            <div className="h-full transition-all" style={{ width: `${hpPct}%`, background: ev.color }} />
                          </div>
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#cbd5e1] pt-1 border-t border-white/10">
                        <span className="font-mono-num">
                          Recompensa: ฿ {ev.rewardBerries.toLocaleString('es-ES')}
                          {ev.rewardRubies > 0 ? ` · ${ev.rewardRubies} Rubíes` : ''} · {ev.rewardExp} XP · Equipo aleatorio
                        </span>
                        {alreadyClaimed ? (
                          <span className="text-[#4ade80] font-bold">Reclamado ✓</span>
                        ) : (
                          <span className="text-[#94a3b8]">{ev.participantsCount} participante(s)</span>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {tab === 'chat' && (
            <div className="flex flex-col h-[52vh] gap-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex gap-1">
                  {(['global', 'zona', 'grupo'] as ChatChannel[]).map((ch) => (
                    <button
                      type="button"
                      key={ch}
                      onClick={() => setChannel(ch)}
                      className={`px-3 py-1 rounded text-xs font-bold uppercase cursor-pointer ${
                        channel === ch ? 'bg-[#0284c7] text-white' : 'bg-white/10 text-[#cbd5e1]'
                      }`}
                    >
                      {ch}
                    </button>
                  ))}
                </div>
                <div className="flex gap-1">
                  {EMOTES.map((em) => (
                    <button
                      type="button"
                      key={em}
                      onClick={() => props.onSendEmote(em)}
                      className="w-7 h-7 rounded bg-white/10 hover:bg-white/20 text-sm cursor-pointer"
                      title="Enviar emote"
                    >
                      {em}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex-1 overflow-y-auto rounded border border-white/10 bg-[#060d16] p-2.5 space-y-1.5 hud-scroll">
                {filteredMsgs.length === 0 ? (
                  <div className="text-xs text-[#64748b] text-center py-6">
                    No hay mensajes aún en el canal {channel}. ¡Saluda a los demás piratas!
                  </div>
                ) : (
                  filteredMsgs.map((m) => (
                    <div key={m.id} className="text-xs leading-snug">
                      <span className="text-[#38bdf8] font-bold">[{m.channel.toUpperCase()}]</span>{' '}
                      <span className="text-[#fbbf24] font-bold">
                        {m.senderName} <span className="text-[#94a3b8] font-normal">(Nv.{m.senderLevel})</span>:
                      </span>{' '}
                      <span className="text-[#f1f5f9]">{m.text}</span>
                    </div>
                  ))
                )}
                <div ref={chatEndRef} />
              </div>

              <form onSubmit={handleChatSubmit} className="flex gap-2">
                <input
                  value={chatText}
                  onChange={(e) => setChatText(e.target.value)}
                  maxLength={220}
                  placeholder={`Escribir en #${channel}...`}
                  className="flex-1 rounded border border-white/15 bg-[#0a1420] px-3 py-2 text-xs text-white focus:outline-none focus:border-[#d4a24c]"
                />
                <button
                  type="submit"
                  className="px-3.5 py-2 rounded bg-[#d4a24c] text-[#091522] font-bold text-xs flex items-center gap-1 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  Enviar
                </button>
              </form>
            </div>
          )}

          {tab === 'jugadores' && (
            <div className="space-y-2">
              <div className="rounded border border-[#38bdf8]/40 bg-[#0b1f33] px-3 py-2 flex items-center justify-between">
                <div>
                  <div className="font-bold text-[#fef08a]">
                    {props.player.name} <span className="text-xs text-[#38bdf8]">(Tú)</span>
                  </div>
                  <div className="text-xs text-[#cbd5e1]">
                    Nv.{props.player.level} · {CLASSES[props.player.classId].name} · {ZONE_MAP[props.currentZoneId]?.name}
                  </div>
                </div>
                <span className="text-xs font-mono-num text-[#4ade80]">En línea</span>
              </div>

              {props.remotePlayers.length === 0 ? (
                <div className="text-center py-6 text-xs text-[#94a3b8]">
                  Aún no hay otros jugadores conectados. Comparte la URL del juego para jugar en grupo, comerciar y vencer Jefes Mundiales juntos.
                </div>
              ) : (
                props.remotePlayers.map((rp) => {
                  const sameZone = rp.zoneId === props.currentZoneId;
                  return (
                    <div
                      key={rp.id}
                      className={`rounded border px-3 py-2 flex flex-wrap items-center justify-between gap-2 ${
                        sameZone ? 'border-[#38bdf8]/45 bg-[#0b1f33]/70' : 'border-white/10 bg-[#0a1420]'
                      }`}
                    >
                      <div>
                        <div className="font-bold text-white flex items-center gap-1.5">
                          <span>{rp.name}</span>
                          {rp.crewName && <span className="text-xs text-[#fbbf24]">[{rp.crewName}]</span>}
                          {sameZone && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#0284c7]/30 text-[#7dd3fc] border border-[#38bdf8]/50">
                              Misma zona
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-[#94a3b8]">
                          Nv.{rp.level} · {CLASSES[rp.classId]?.name || rp.classId} · {ZONE_MAP[rp.zoneId]?.name || rp.zoneId}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <button
                          type="button"
                          onClick={() => props.onInviteParty(rp.id)}
                          className="px-2.5 py-1 rounded bg-[#0284c7] text-white text-xs font-bold cursor-pointer"
                        >
                          Grupo
                        </button>
                        <button
                          type="button"
                          onClick={() => props.onRequestDuel(rp.id)}
                          title={sameZone ? 'Retar a duelo PvP' : 'Debes estar en la misma zona para duelar'}
                          className={`px-2.5 py-1 rounded text-white text-xs font-bold cursor-pointer ${
                            sameZone ? 'bg-[#dc2626]' : 'bg-[#7f1d1d]/60'
                          }`}
                        >
                          Duelo
                        </button>
                        <button
                          type="button"
                          onClick={() => props.onRequestTrade(rp.id)}
                          className="px-2.5 py-1 rounded bg-[#d97706] text-white text-xs font-bold cursor-pointer"
                        >
                          Comerciar
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {tab === 'grupo' && (
            <div className="space-y-3">
              {!props.party ? (
                <div className="text-center py-8 text-xs text-[#94a3b8]">
                  No estás en un grupo. Invita a otro jugador desde la pestaña <strong>Jugadores</strong> para formar equipo de hasta 4 piratas.
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between">
                    <div className="font-bold text-[#fbbf24]">Miembros del Grupo ({props.party.members.length}/4)</div>
                    <button
                      type="button"
                      onClick={props.onLeaveParty}
                      className="px-3 py-1 rounded bg-[#7f1d1d] text-white text-xs font-bold cursor-pointer"
                    >
                      Salir del grupo
                    </button>
                  </div>
                  <div className="space-y-2">
                    {props.party.members.map((m) => (
                      <div key={m.id} className="rounded border border-white/10 bg-[#0a1420] px-3 py-2 flex items-center justify-between">
                        <div>
                          <div className="font-bold text-white">
                            {m.name} {m.id === props.party?.leaderId && <span className="text-[#fbbf24] text-xs">★ Líder</span>}
                          </div>
                          <div className="text-xs text-[#94a3b8]">
                            Nv.{m.level} · {CLASSES[m.classId]?.name || m.classId} · {ZONE_MAP[m.zoneId]?.name || m.zoneId}
                          </div>
                        </div>
                        <div className="text-xs font-mono-num text-[#4ade80]">
                          HP {m.hp}/{m.maxHp}
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}

          {tab === 'tripulacion' && (
            <div className="space-y-3">
              {props.myCrew ? (
                <>
                  <div className="rounded-lg border border-[#d4a24c]/40 bg-[#0a1420] p-3 flex items-center justify-between">
                    <div>
                      <div className="font-bold text-base text-[#fef08a]">{props.myCrew.name}</div>
                      <div className="text-xs text-[#cbd5e1]">{props.myCrew.motto}</div>
                      <div className="text-xs text-[#94a3b8] mt-1">
                        Capitán: {props.myCrew.captainName} · {props.myCrew.members.length} miembro(s)
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={props.onLeaveCrew}
                      className="px-3 py-1.5 rounded bg-[#7f1d1d] text-white text-xs font-bold cursor-pointer"
                    >
                      Salir
                    </button>
                  </div>
                  <div className="rounded border border-white/10 bg-[#060d16] p-2.5 max-h-40 overflow-y-auto space-y-1 hud-scroll">
                    {props.myCrew.messages.map((m) => (
                      <div key={m.id} className="text-xs">
                        <strong className="text-[#fbbf24]">{m.senderName}:</strong> {m.text}
                      </div>
                    ))}
                  </div>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!crewChatText.trim()) return;
                      props.onCrewChat(crewChatText.trim());
                      setCrewChatText('');
                    }}
                    className="flex gap-2"
                  >
                    <input
                      value={crewChatText}
                      onChange={(e) => setCrewChatText(e.target.value)}
                      placeholder="Mensaje para tu tripulación..."
                      className="flex-1 rounded border border-white/15 bg-[#0a1420] px-3 py-1.5 text-xs text-white"
                    />
                    <button type="submit" className="px-3 py-1.5 rounded bg-[#d4a24c] text-[#091522] text-xs font-bold cursor-pointer">
                      Enviar
                    </button>
                  </form>
                </>
              ) : (
                <div className="space-y-3">
                  <div className="rounded border border-white/10 bg-[#0a1420] p-3 space-y-2">
                    <div className="font-bold text-[#fbbf24]">Fundar nueva tripulación</div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        value={crewName}
                        onChange={(e) => setCrewName(e.target.value)}
                        placeholder="Nombre de la banda (mín. 3)"
                        className="rounded border border-white/15 bg-[#060d16] px-2.5 py-1.5 text-xs text-white"
                      />
                      <input
                        value={crewMotto}
                        onChange={(e) => setCrewMotto(e.target.value)}
                        placeholder="Lema pirata"
                        className="rounded border border-white/15 bg-[#060d16] px-2.5 py-1.5 text-xs text-white"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (crewName.trim().length < 3) return;
                        props.onCreateCrew(crewName.trim(), crewMotto.trim());
                        setCrewName('');
                        setCrewMotto('');
                      }}
                      className="px-3 py-1.5 rounded bg-[#d4a24c] text-[#091522] text-xs font-bold cursor-pointer"
                    >
                      Crear Tripulación
                    </button>
                  </div>
                  <div className="space-y-1.5">
                    <div className="font-bold text-xs text-[#94a3b8]">Tripulaciones activas ({props.crews.length})</div>
                    {props.crews.map((c) => (
                      <div key={c.id} className="rounded border border-white/10 bg-[#0a1420] px-3 py-2 flex items-center justify-between">
                        <div>
                          <div className="font-bold text-white">{c.name}</div>
                          <div className="text-xs text-[#94a3b8]">
                            Capitán: {c.captainName} · {c.memberCount} miembro(s)
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => props.onJoinCrew(c.id)}
                          className="px-2.5 py-1 rounded bg-[#0284c7] text-white text-xs font-bold cursor-pointer"
                        >
                          Unirse
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
