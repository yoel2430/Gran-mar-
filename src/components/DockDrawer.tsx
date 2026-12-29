import React, { useState } from 'react';
import {
  Anchor,
  ArrowLeftRight,
  Backpack,
  Compass,
  Flame,
  Hammer,
  Map,
  PawPrint,
  ScrollText,
  Send,
  Shield,
  ShoppingBag,
  Swords,
  Users,
  X,
} from 'lucide-react';
import {
  BOUNTY_RANKS,
  CLASS_DEFS,
  DEVIL_FRUITS,
  ISLAND_DEFS,
  ITEM_TEMPLATES,
  PET_DEFS,
  QUEST_DEFS,
  RARITY_COLORS,
  RARITY_LABELS,
  SHOP_ITEM_IDS,
  SLOT_LABELS,
  UPGRADE_RATES,
  computeDerivedStats,
  formatBerries,
  getBountyRank,
  getTotalBaseStats,
} from '../game/data';
import {
  BaseStats,
  CrewData,
  CrewEmblem,
  DockTab,
  EquipmentItem,
  EquipSlot,
  IslandId,
  PetId,
  PlayerSave,
  RemotePlayer,
} from '../game/types';
import { CrewSummary } from '../game/network';

interface Props {
  tab: DockTab;
  onChangeTab: (tab: DockTab) => void;
  onClose: () => void;
  player: PlayerSave;
  onSpendStat: (stat: keyof BaseStats) => void;
  onEquipItem: (item: EquipmentItem) => void;
  onUseItem: (item: EquipmentItem) => void;
  onSellItem: (item: EquipmentItem) => void;
  onUpgradeSlot: (slot: EquipSlot) => void;
  onBuyItem: (templateId: string) => void;
  onTurnInQuest: () => void;
  onBuyPet: (petId: PetId) => void;
  onSelectPet: (petId: PetId | null) => void;
  onUpgradeShip: (kind: 'speed' | 'hull') => void;
  onSetSailColor: (color: string) => void;
  onToggleShip: () => void;
  onFastSail: (islandId: IslandId) => void;
  onResetFruit: () => void;
  onCreateCrew: (name: string, motto: string, emblem: CrewEmblem) => void;
  onJoinCrew: (crewId: string) => void;
  onLeaveCrew: () => void;
  onCrewChat: (text: string) => void;
  onCrewDeposit: (berries: number, rubies: number) => void;
  onCrewWithdraw: (berries: number) => void;
  onRequestDuel: (targetId: string) => void;
  onRequestTrade: (targetId: string) => void;
  myCrew: CrewData | null;
  crews: CrewSummary[];
  remotePlayers: RemotePlayer[];
  onShip: boolean;
}

const TABS: { id: DockTab; label: string; icon: React.ReactNode }[] = [
  { id: 'stats', label: 'Stats', icon: <Shield className="w-3.5 h-3.5" /> },
  { id: 'inventario', label: 'Equipo', icon: <Backpack className="w-3.5 h-3.5" /> },
  { id: 'frutas', label: 'Fruta', icon: <Flame className="w-3.5 h-3.5" /> },
  { id: 'herrero', label: 'Herrero', icon: <Hammer className="w-3.5 h-3.5" /> },
  { id: 'tienda', label: 'Tienda', icon: <ShoppingBag className="w-3.5 h-3.5" /> },
  { id: 'misiones', label: 'Misiones', icon: <ScrollText className="w-3.5 h-3.5" /> },
  { id: 'barco', label: 'Barco', icon: <Anchor className="w-3.5 h-3.5" /> },
  { id: 'mascotas', label: 'Mascotas', icon: <PawPrint className="w-3.5 h-3.5" /> },
  { id: 'tripulacion', label: 'Tripulación', icon: <Users className="w-3.5 h-3.5" /> },
  { id: 'social', label: 'PvP/Comercio', icon: <Swords className="w-3.5 h-3.5" /> },
  { id: 'mapa', label: 'Islas', icon: <Map className="w-3.5 h-3.5" /> },
];

const EQUIP_SLOTS: EquipSlot[] = ['arma', 'sombrero', 'camisa', 'pantalon', 'botas', 'accesorio'];
const SAIL_COLORS = ['#2563eb', '#b91c1c', '#0f766e', '#7c3aed', '#d97706', '#1e293b'];

export const DockDrawer: React.FC<Props> = ({
  tab,
  onChangeTab,
  onClose,
  player,
  onSpendStat,
  onEquipItem,
  onUseItem,
  onSellItem,
  onUpgradeSlot,
  onBuyItem,
  onTurnInQuest,
  onBuyPet,
  onSelectPet,
  onUpgradeShip,
  onSetSailColor,
  onToggleShip,
  onFastSail,
  onResetFruit,
  onCreateCrew,
  onJoinCrew,
  onLeaveCrew,
  onCrewChat,
  onCrewDeposit,
  onCrewWithdraw,
  onRequestDuel,
  onRequestTrade,
  myCrew,
  crews,
  remotePlayers,
  onShip,
}) => {
  const [selectedUpgradeSlot, setSelectedUpgradeSlot] = useState<EquipSlot>('arma');
  const [crewName, setCrewName] = useState('');
  const [crewMotto, setCrewMotto] = useState('¡El tesoro del Gran Mar será nuestro!');
  const [crewBg, setCrewBg] = useState('#1e3a8a');
  const [crewSymbol, setCrewSymbol] = useState<CrewEmblem['symbol']>('calavera');
  const [chatText, setChatText] = useState('');
  const [depositAmt, setDepositAmt] = useState(200);

  const totalStats = getTotalBaseStats(player);
  const derived = computeDerivedStats(player);
  const rank = getBountyRank(player.bounty);
  const stonesCount = player.inventory
    .filter((i) => i.kind === 'piedra_mejora')
    .reduce((sum, i) => sum + i.qty, 0);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/55 p-3 sm:p-5">
      <div className="w-full max-w-4xl max-h-[86vh] flex flex-col rounded-xl border border-[#d4a24c]/40 bg-[#0e1927] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/10 bg-[#132235]">
          <div className="flex items-center gap-3 min-w-0">
            <span className="font-display font-bold text-[#fbbf24] text-base truncate">
              {player.name} · Nv. {player.level}
            </span>
            <span className="text-xs text-[#cbd5e1] hidden sm:inline">
              {CLASS_DEFS[player.classId].name} · {rank.title}
            </span>
          </div>
          <div className="flex items-center gap-4 text-xs font-mono-num">
            <span className="text-[#fbbf24]">฿ {formatBerries(player.berries)}</span>
            <span className="text-[#f87171]">{player.rubies} Rubíes</span>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded hover:bg-white/10 text-[#cbd5e1] cursor-pointer"
              aria-label="Cerrar panel"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Tab Strip */}
        <div className="flex items-center gap-1 overflow-x-auto hud-scroll px-3 py-2 border-b border-white/10 bg-[#0b1520]">
          {TABS.map((t) => {
            const active = t.id === tab;
            return (
              <button
                type="button"
                key={t.id}
                onClick={() => onChangeTab(t.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#d4a24c] text-[#0b1520] font-semibold'
                    : 'text-[#cbd5e1] hover:bg-white/10'
                }`}
              >
                {t.icon}
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto hud-scroll p-5 text-sm">
          {/* STATS */}
          {tab === 'stats' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="rounded-lg border border-white/10 bg-[#0b1520] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-display font-bold text-[#fbbf24]">Estadísticas Base</h3>
                  <span className="text-xs font-mono-num text-[#38bdf8]">
                    Puntos disponibles: {player.statPoints}
                  </span>
                </div>
                {(
                  [
                    ['fuerza', 'Fuerza', 'Daño físico', '#ef4444'],
                    ['agilidad', 'Agilidad', 'Velocidad y evasión', '#22c55e'],
                    ['vitalidad', 'Vitalidad', 'HP máximo y defensa', '#eab308'],
                    ['espiritu', 'Espíritu', 'MP y daño elemental', '#38bdf8'],
                  ] as const
                ).map(([key, label, desc, color]) => (
                  <div key={key} className="flex items-center justify-between py-2 border-b border-white/5 last:border-0">
                    <div>
                      <div className="font-semibold text-sm flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: color }} />
                        {label}
                      </div>
                      <p className="text-[11px] text-[#94a3b8]">{desc}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono-num text-base font-bold text-[#f5efe1]">
                        {totalStats[key]}
                        {totalStats[key] > player.baseStats[key] && (
                          <span className="text-[11px] text-[#34d399] ml-1">
                            (+{totalStats[key] - player.baseStats[key]})
                          </span>
                        )}
                      </span>
                      <button
                        type="button"
                        disabled={player.statPoints <= 0}
                        onClick={() => onSpendStat(key)}
                        className="w-7 h-7 rounded bg-[#d4a24c] text-[#0b1520] font-bold disabled:opacity-30 cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-4">
                <div className="rounded-lg border border-white/10 bg-[#0b1520] p-4">
                  <h3 className="font-display font-bold text-[#fbbf24] mb-3">Atributos de Combate</h3>
                  <div className="grid grid-cols-2 gap-y-2 text-xs">
                    <span className="text-[#94a3b8]">HP Máximo</span>
                    <span className="font-mono-num text-right">{derived.maxHp}</span>
                    <span className="text-[#94a3b8]">MP Máximo</span>
                    <span className="font-mono-num text-right">{derived.maxMp}</span>
                    <span className="text-[#94a3b8]">Ataque Físico</span>
                    <span className="font-mono-num text-right">{derived.physAtk}</span>
                    <span className="text-[#94a3b8]">Daño Elemental</span>
                    <span className="font-mono-num text-right">{derived.elemAtk}</span>
                    <span className="text-[#94a3b8]">Defensa</span>
                    <span className="font-mono-num text-right">{derived.defense}</span>
                    <span className="text-[#94a3b8]">Crítico</span>
                    <span className="font-mono-num text-right">{Math.round(derived.critChance * 100)}%</span>
                    <span className="text-[#94a3b8]">Evasión</span>
                    <span className="font-mono-num text-right">{Math.round(derived.evasion * 100)}%</span>
                    <span className="text-[#94a3b8]">Vel. Ataque</span>
                    <span className="font-mono-num text-right">{derived.attackSpeed}x</span>
                  </div>
                </div>

                <div className="rounded-lg border border-white/10 bg-[#0b1520] p-4">
                  <h3 className="font-display font-bold text-[#fbbf24] mb-2">Rangos de Recompensa</h3>
                  <div className="space-y-1.5 text-xs">
                    {BOUNTY_RANKS.map((r) => {
                      const unlocked = player.bounty >= r.minBounty;
                      return (
                        <div key={r.title} className={`flex items-center justify-between ${unlocked ? 'text-[#f5efe1]' : 'text-[#64748b]'}`}>
                          <span>{r.title}</span>
                          <span className="font-mono-num">฿ {formatBerries(r.minBounty)}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* INVENTARIO & EQUIPO */}
          {tab === 'inventario' && (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
              <div className="md:col-span-5 space-y-2.5">
                <h3 className="font-display font-bold text-[#fbbf24]">Equipo Actual</h3>
                {EQUIP_SLOTS.map((slot) => {
                  const it = player.equipment[slot];
                  return (
                    <div
                      key={slot}
                      className="rounded-lg border px-3 py-2.5 bg-[#0b1520] flex items-center justify-between"
                      style={{ borderColor: it ? RARITY_COLORS[it.rarity] : 'rgba(255,255,255,0.12)' }}
                    >
                      <div className="min-w-0">
                        <div className="text-[11px] text-[#94a3b8]">{SLOT_LABELS[slot]}</div>
                        {it ? (
                          <div className="font-semibold text-xs truncate" style={{ color: RARITY_COLORS[it.rarity] }}>
                            {it.name} {it.upgradeLevel ? `+${it.upgradeLevel}` : ''}
                          </div>
                        ) : (
                          <div className="text-xs text-[#475569]">Vacío</div>
                        )}
                      </div>
                      {it && (
                        <span className="text-[10px] text-[#cbd5e1] shrink-0">
                          {RARITY_LABELS[it.rarity]}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="md:col-span-7 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-display font-bold text-[#fbbf24]">Mochila ({player.inventory.length})</h3>
                  <span className="text-xs text-[#38bdf8] font-mono-num">Piedras de Mejora: {stonesCount}</span>
                </div>
                {player.inventory.length === 0 ? (
                  <p className="text-xs text-[#64748b]">Tu mochila está vacía.</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {player.inventory.map((it) => (
                      <div
                        key={it.uid}
                        className="rounded-lg border bg-[#0b1520] p-3 flex flex-col justify-between gap-2"
                        style={{ borderColor: RARITY_COLORS[it.rarity] }}
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-xs font-semibold" style={{ color: RARITY_COLORS[it.rarity] }}>
                              {it.name} {it.upgradeLevel ? `+${it.upgradeLevel}` : ''}
                            </span>
                            {it.qty > 1 && <span className="font-mono-num text-[11px] text-[#cbd5e1]">x{it.qty}</span>}
                          </div>
                          <p className="text-[11px] text-[#94a3b8] mt-1">{it.description}</p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          {it.kind === 'equipo' && (
                            <button
                              type="button"
                              onClick={() => onEquipItem(it)}
                              className="flex-1 py-1 rounded bg-[#d4a24c] text-[#0b1520] text-[11px] font-bold cursor-pointer"
                            >
                              Equipar
                            </button>
                          )}
                          {(it.kind === 'pocion_hp' || it.kind === 'pocion_mp' || it.kind === 'fruta') && (
                            <button
                              type="button"
                              onClick={() => onUseItem(it)}
                              className="flex-1 py-1 rounded bg-[#0e7490] text-white text-[11px] font-semibold cursor-pointer"
                            >
                              {it.kind === 'fruta' ? 'Comer' : 'Usar'}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onSellItem(it)}
                            className="px-2.5 py-1 rounded bg-white/10 text-[#cbd5e1] text-[11px] hover:bg-white/20 cursor-pointer"
                          >
                            +{Math.round(it.price * 0.5)}B
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* FRUTAS DEL DIABLO */}
          {tab === 'frutas' && (
            <div className="space-y-4">
              {player.devilFruit ? (
                <div className="rounded-lg border border-[#f97316]/50 bg-[#1a1622] p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="text-xs text-[#fdba74] font-semibold">
                        Fruta Activa · Tipo {DEVIL_FRUITS[player.devilFruit].category}
                      </div>
                      <h3 className="font-display text-xl font-bold text-[#fbbf24]">
                        {DEVIL_FRUITS[player.devilFruit].name}
                      </h3>
                      <p className="text-xs text-[#cbd5e1] mt-1">{DEVIL_FRUITS[player.devilFruit].description}</p>
                      <p className="text-xs text-[#34d399] mt-1">Bonificación pasiva: {DEVIL_FRUITS[player.devilFruit].passiveBonus}</p>
                    </div>
                    <button
                      type="button"
                      onClick={onResetFruit}
                      className="px-3 py-1.5 rounded border border-red-400/50 text-red-300 text-xs hover:bg-red-500/15 cursor-pointer"
                    >
                      Remover poder
                    </button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {DEVIL_FRUITS[player.devilFruit].skills.map((sk) => (
                      <div key={sk.id} className="rounded-lg bg-[#0b1520] border border-white/10 p-3">
                        <div className="flex items-center justify-between text-xs font-bold">
                          <span style={{ color: sk.color }}>{sk.name}</span>
                          <span className="font-mono-num text-[#fbbf24]">Tecla {sk.key}</span>
                        </div>
                        <p className="text-[11px] text-[#94a3b8] mt-1">{sk.description}</p>
                        <p className="text-[10px] text-[#cbd5e1] font-mono-num mt-2">
                          MP: {sk.mpCost} · CD: {sk.cooldown}s
                        </p>
                      </div>
                    ))}
                  </div>
                  <p className="text-xs text-[#38bdf8] border-t border-white/10 pt-3">
                    Maldición del mar: al caer en aguas profundas sin tu barco perderás HP y MP rápidamente.
                  </p>
                </div>
              ) : (
                <div className="rounded-lg border border-white/10 bg-[#0b1520] p-5 text-center space-y-2">
                  <Flame className="w-8 h-8 mx-auto text-[#f97316]" />
                  <h3 className="font-display text-lg font-bold text-[#f5efe1]">Aún no has comido una Fruta del Diablo</h3>
                  <p className="text-xs text-[#94a3b8]">
                    Revisa tu Mochila (tienes una Fruta Mera de inicio) o compra Logia, Paramecia o Zoan en la Tienda.
                  </p>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {Object.values(DEVIL_FRUITS).map((df) => {
                  const bagItem = player.inventory.find((i) => i.fruitId === df.id);
                  return (
                    <div key={df.id} className="rounded-lg border border-white/10 bg-[#0b1520] p-3.5 flex flex-col justify-between gap-2">
                      <div>
                        <div className="text-xs font-bold" style={{ color: df.glowColor }}>{df.name}</div>
                        <div className="text-[11px] text-[#94a3b8]">{df.category} · {df.passiveBonus}</div>
                      </div>
                      {bagItem ? (
                        <button
                          type="button"
                          onClick={() => onUseItem(bagItem)}
                          className="w-full py-1.5 rounded bg-[#ea580c] text-white text-xs font-semibold cursor-pointer"
                        >
                          Comer desde mochila
                        </button>
                      ) : (
                        <span className="text-[11px] text-[#64748b]">Disponible en Tienda</span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* HERRERO */}
          {tab === 'herrero' && (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
              <div className="md:col-span-5 space-y-2">
                <h3 className="font-display font-bold text-[#fbbf24]">Selecciona equipo a mejorar</h3>
                {EQUIP_SLOTS.map((slot) => {
                  const it = player.equipment[slot];
                  const active = selectedUpgradeSlot === slot;
                  return (
                    <button
                      type="button"
                      key={slot}
                      disabled={!it}
                      onClick={() => setSelectedUpgradeSlot(slot)}
                      className={`w-full text-left rounded-lg border px-3 py-2.5 cursor-pointer disabled:opacity-40 ${
                        active ? 'bg-[#1a2e45] border-[#fbbf24]' : 'bg-[#0b1520] border-white/10'
                      }`}
                    >
                      <div className="text-[11px] text-[#94a3b8]">{SLOT_LABELS[slot]}</div>
                      <div className="text-xs font-semibold" style={{ color: it ? RARITY_COLORS[it.rarity] : '#64748b' }}>
                        {it ? `${it.name} +${it.upgradeLevel || 0}` : 'Vacío'}
                      </div>
                    </button>
                  );
                })}
              </div>
              <div className="md:col-span-7 rounded-lg border border-[#d4a24c]/30 bg-[#0b1520] p-5 flex flex-col justify-between gap-4">
                {(() => {
                  const item = player.equipment[selectedUpgradeSlot];
                  if (!item) return <p className="text-xs text-[#94a3b8]">Equipa un objeto primero.</p>;
                  const cur = item.upgradeLevel || 0;
                  const next = cur + 1;
                  const rate = UPGRADE_RATES[next];
                  if (!rate) {
                    return (
                      <div className="text-center py-8">
                        <Hammer className="w-10 h-10 mx-auto text-[#fbbf24] mb-2" />
                        <h3 className="font-display text-xl font-bold text-[#fbbf24]">{item.name} está al MÁXIMO (+10)</h3>
                      </div>
                    );
                  }
                  const canAfford = player.berries >= rate.berries && stonesCount >= rate.stones;
                  return (
                    <>
                      <div className="space-y-2">
                        <h3 className="font-display text-lg font-bold" style={{ color: RARITY_COLORS[item.rarity] }}>
                          {item.name} (+{cur} → +{next})
                        </h3>
                        <p className="text-xs text-[#94a3b8]">
                          Cada nivel aumenta +14% sus atributos. A partir de +5 tu arma brilla en azul y desde +8 brilla en dorado.
                        </p>
                        <div className="grid grid-cols-3 gap-3 pt-3 text-center">
                          <div className="rounded bg-[#132235] p-3">
                            <div className="text-[10px] text-[#94a3b8]">Probabilidad</div>
                            <div className="font-mono-num text-lg font-bold text-[#34d399]">
                              {Math.round(rate.chance * 100)}%
                            </div>
                          </div>
                          <div className="rounded bg-[#132235] p-3">
                            <div className="text-[10px] text-[#94a3b8]">Berries</div>
                            <div className="font-mono-num text-lg font-bold text-[#fbbf24]">
                              {formatBerries(rate.berries)}
                            </div>
                          </div>
                          <div className="rounded bg-[#132235] p-3">
                            <div className="text-[10px] text-[#94a3b8]">Piedras ({stonesCount})</div>
                            <div className="font-mono-num text-lg font-bold text-[#38bdf8]">
                              {rate.stones}
                            </div>
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onUpgradeSlot(selectedUpgradeSlot)}
                        className="w-full py-3 rounded-lg bg-[#d4a24c] hover:bg-[#e5b55e] text-[#0b1520] font-display font-bold text-sm disabled:opacity-35 cursor-pointer"
                      >
                        Forjar Mejora +{next}
                      </button>
                    </>
                  );
                })()}
              </div>
            </div>
          )}

          {/* TIENDA */}
          {tab === 'tienda' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {SHOP_ITEM_IDS.map((id) => {
                const tpl = ITEM_TEMPLATES[id];
                const afford = player.berries >= tpl.price;
                return (
                  <div
                    key={id}
                    className="rounded-lg border bg-[#0b1520] p-3.5 flex flex-col justify-between gap-2.5"
                    style={{ borderColor: RARITY_COLORS[tpl.rarity] }}
                  >
                    <div>
                      <div className="text-xs font-bold" style={{ color: RARITY_COLORS[tpl.rarity] }}>
                        {tpl.name}
                      </div>
                      <div className="text-[10px] text-[#94a3b8] mt-0.5">
                        {RARITY_LABELS[tpl.rarity]} · Nv. {tpl.levelReq}
                      </div>
                      <p className="text-[11px] text-[#cbd5e1] mt-1.5">{tpl.description}</p>
                    </div>
                    <button
                      type="button"
                      disabled={!afford}
                      onClick={() => onBuyItem(id)}
                      className="w-full py-1.5 rounded bg-[#d4a24c] text-[#0b1520] text-xs font-bold font-mono-num disabled:opacity-35 cursor-pointer"
                    >
                      Comprar · ฿ {formatBerries(tpl.price)}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {/* MISIONES */}
          {tab === 'misiones' && (
            <div className="space-y-3">
              {QUEST_DEFS.map((q) => {
                const qp = player.questProgress[q.id];
                const isActive = player.activeQuestId === q.id;
                const progress = qp?.progress || 0;
                const done = qp?.completed;
                const turnedIn = qp?.turnedIn;
                return (
                  <div
                    key={q.id}
                    className={`rounded-lg border p-4 flex flex-wrap items-center justify-between gap-3 ${
                      isActive ? 'bg-[#15263a] border-[#fbbf24]' : 'bg-[#0b1520] border-white/10'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="font-display font-bold text-sm text-[#f5efe1]">
                        {q.title}{' '}
                        <span className="font-sans text-[11px] font-normal text-[#94a3b8]">
                          ({turnedIn ? 'Completada' : isActive ? `${Math.min(progress, q.required)}/${q.required}` : 'Siguiente'})
                        </span>
                      </div>
                      <p className="text-xs text-[#cbd5e1] mt-1">{q.description}</p>
                      <p className="text-[11px] text-[#fbbf24] font-mono-num mt-1">
                        Recompensa: {q.rewardExp} EXP · ฿ {q.rewardBerries} · +{q.rewardRubies} Rubíes · +{q.rewardBounty} Se Busca
                      </p>
                    </div>
                    {isActive && done && !turnedIn && (
                      <button
                        type="button"
                        onClick={onTurnInQuest}
                        className="px-4 py-2 rounded-lg bg-[#22c55e] text-[#052e16] text-xs font-bold cursor-pointer"
                      >
                        Entregar Misión
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* BARCO */}
          {tab === 'barco' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="rounded-lg border border-white/10 bg-[#0b1520] p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-lg font-bold text-[#fbbf24]">Tu Barco Pirata</h3>
                  <span className="text-xs font-mono-num text-[#38bdf8]">Nivel {player.ship.level}</span>
                </div>
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-[#94a3b8]">Velocidad (Nivel {player.ship.speedTier}/5)</span>
                    <span className="font-mono-num">{16 + (player.ship.speedTier - 1) * 3.8} nudos</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#94a3b8]">Resistencia del Casco (Nivel {player.ship.hullTier}/5)</span>
                    <span className="font-mono-num">{player.ship.maxHp} HP</span>
                  </div>
                </div>
                <div>
                  <p className="text-xs text-[#94a3b8] mb-2">Color de las velas</p>
                  <div className="flex items-center gap-2">
                    {SAIL_COLORS.map((c) => (
                      <button
                        type="button"
                        key={c}
                        onClick={() => onSetSailColor(c)}
                        className={`w-7 h-7 rounded-full border-2 cursor-pointer ${player.ship.sailColor === c ? 'border-white scale-110' : 'border-transparent'}`}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onToggleShip();
                    onClose();
                  }}
                  className="w-full py-2.5 rounded-lg bg-[#d4a24c] text-[#0b1520] font-bold text-xs cursor-pointer"
                >
                  {onShip ? 'Desembarcar del Barco' : 'Invocar / Abordar Barco (B)'}
                </button>
              </div>
              <div className="rounded-lg border border-white/10 bg-[#0b1520] p-5 space-y-3">
                <h3 className="font-display text-lg font-bold text-[#fbbf24]">Astilleros del Puerto</h3>
                <button
                  type="button"
                  disabled={player.ship.speedTier >= 5 || player.berries < player.ship.speedTier * 550}
                  onClick={() => onUpgradeShip('speed')}
                  className="w-full p-3.5 rounded-lg border border-white/10 bg-[#132235] flex items-center justify-between text-xs disabled:opacity-40 cursor-pointer"
                >
                  <span className="font-semibold">Mejorar Velas (+Velocidad)</span>
                  <span className="font-mono-num text-[#fbbf24]">฿ {player.ship.speedTier * 550}</span>
                </button>
                <button
                  type="button"
                  disabled={player.ship.hullTier >= 5 || player.berries < player.ship.hullTier * 600}
                  onClick={() => onUpgradeShip('hull')}
                  className="w-full p-3.5 rounded-lg border border-white/10 bg-[#132235] flex items-center justify-between text-xs disabled:opacity-40 cursor-pointer"
                >
                  <span className="font-semibold">Reforzar Casco (+HP)</span>
                  <span className="font-mono-num text-[#fbbf24]">฿ {player.ship.hullTier * 600}</span>
                </button>
              </div>
            </div>
          )}

          {/* MASCOTAS */}
          {tab === 'mascotas' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {Object.values(PET_DEFS).map((pet) => {
                const owned = player.ownedPets.includes(pet.id);
                const active = player.activePet === pet.id;
                const afford = pet.priceBerries > 0 ? player.berries >= pet.priceBerries : player.rubies >= pet.priceRubies;
                return (
                  <div key={pet.id} className={`rounded-lg border p-4 bg-[#0b1520] space-y-2.5 ${active ? 'border-[#fbbf24]' : 'border-white/10'}`}>
                    <div className="flex items-center justify-between">
                      <span className="font-display font-bold text-sm" style={{ color: pet.primaryColor }}>
                        {pet.name}
                      </span>
                      <span className="text-[11px] text-[#34d399]">{pet.bonusLabel}</span>
                    </div>
                    <p className="text-xs text-[#cbd5e1]">{pet.description}</p>
                    <p className="text-[11px] text-[#94a3b8]">Auto-recoge botín a {pet.lootRange}m</p>
                    {owned ? (
                      <button
                        type="button"
                        onClick={() => onSelectPet(active ? null : pet.id)}
                        className={`w-full py-1.5 rounded text-xs font-bold cursor-pointer ${active ? 'bg-white/10 text-white' : 'bg-[#d4a24c] text-[#0b1520]'}`}
                      >
                        {active ? 'Descansar Mascota' : 'Invocar Compañero'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={!afford}
                        onClick={() => onBuyPet(pet.id)}
                        className="w-full py-1.5 rounded bg-[#0e7490] text-white text-xs font-bold disabled:opacity-35 cursor-pointer"
                      >
                        Adoptar · {pet.priceBerries > 0 ? `฿ ${formatBerries(pet.priceBerries)}` : `${pet.priceRubies} Rubíes`}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* TRIPULACIONES */}
          {tab === 'tripulacion' && (
            myCrew ? (
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                <div className="md:col-span-5 space-y-3">
                  <div className="rounded-lg border border-[#d4a24c]/40 bg-[#0b1520] p-4 space-y-2">
                    <div className="flex items-center gap-3">
                      <div
                        className="w-11 h-11 rounded border-2 flex items-center justify-center font-display font-bold text-lg"
                        style={{ backgroundColor: myCrew.emblem.bg, borderColor: myCrew.emblem.border }}
                      >
                        {myCrew.emblem.symbol === 'calavera' ? '☠' : myCrew.emblem.symbol === 'ancla' ? '⚓' : myCrew.emblem.symbol === 'espadas' ? '⚔' : myCrew.emblem.symbol === 'sol' ? '☀' : '♛'}
                      </div>
                      <div>
                        <h3 className="font-display font-bold text-base text-[#fbbf24]">{myCrew.name}</h3>
                        <p className="text-[11px] text-[#94a3b8]">{myCrew.motto}</p>
                      </div>
                    </div>
                    <div className="pt-2 border-t border-white/10 text-xs space-y-1">
                      <div className="flex justify-between">
                        <span className="text-[#94a3b8]">Cofre Berries</span>
                        <span className="font-mono-num text-[#fbbf24]">฿ {formatBerries(myCrew.treasuryBerries)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#94a3b8]">Cofre Rubíes</span>
                        <span className="font-mono-num text-[#f87171]">{myCrew.treasuryRubies}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 pt-1">
                      <input
                        type="number"
                        min={1}
                        value={depositAmt}
                        onChange={(e) => setDepositAmt(Math.max(0, Number(e.target.value) || 0))}
                        className="w-24 px-2 py-1 rounded bg-[#09121c] border border-white/15 text-xs font-mono-num"
                      />
                      <button
                        type="button"
                        onClick={() => onCrewDeposit(Math.min(player.berries, depositAmt), 0)}
                        className="flex-1 py-1 rounded bg-[#d4a24c] text-[#0b1520] text-xs font-bold cursor-pointer"
                      >
                        Depositar
                      </button>
                      {myCrew.captainId === player.id && (
                        <button
                          type="button"
                          onClick={() => onCrewWithdraw(depositAmt)}
                          className="px-2.5 py-1 rounded bg-white/10 text-xs cursor-pointer"
                        >
                          Retirar
                        </button>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={onLeaveCrew}
                      className="w-full py-1 rounded text-[11px] text-red-300 hover:bg-red-500/15 cursor-pointer"
                    >
                      Abandonar Tripulación
                    </button>
                  </div>

                  <div className="rounded-lg border border-white/10 bg-[#0b1520] p-3 space-y-1.5">
                    <div className="text-xs font-semibold text-[#d4a24c]">Miembros ({myCrew.members.length})</div>
                    {myCrew.members.map((m) => (
                      <div key={m.id} className="flex items-center justify-between text-xs">
                        <span>{m.name} · Nv.{m.level}</span>
                        <span className="text-[#94a3b8]">{m.rank}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="md:col-span-7 flex flex-col rounded-lg border border-white/10 bg-[#0b1520] h-[340px]">
                  <div className="px-3.5 py-2 border-b border-white/10 text-xs font-semibold text-[#d4a24c]">
                    Chat interno de tripulación
                  </div>
                  <div className="flex-1 overflow-y-auto hud-scroll p-3 space-y-2 text-xs">
                    {myCrew.messages.map((msg) => (
                      <div key={msg.id}>
                        <span className="font-semibold text-[#fbbf24]">{msg.senderName}: </span>
                        <span className="text-[#e2e8f0]">{msg.text}</span>
                      </div>
                    ))}
                  </div>
                  <form
                    className="p-2.5 border-t border-white/10 flex gap-2"
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!chatText.trim()) return;
                      onCrewChat(chatText.trim());
                      setChatText('');
                    }}
                  >
                    <input
                      value={chatText}
                      onChange={(e) => setChatText(e.target.value)}
                      placeholder="Escribe a tu banda pirata..."
                      className="flex-1 px-3 py-1.5 rounded bg-[#09121c] border border-white/15 text-xs focus:outline-none focus:border-[#fbbf24]"
                    />
                    <button type="submit" className="px-3 py-1.5 rounded bg-[#d4a24c] text-[#0b1520] cursor-pointer">
                      <Send className="w-3.5 h-3.5" />
                    </button>
                  </form>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="rounded-lg border border-white/10 bg-[#0b1520] p-4 space-y-3">
                  <h3 className="font-display font-bold text-[#fbbf24]">Fundar Tripulación Pirata</h3>
                  <input
                    value={crewName}
                    onChange={(e) => setCrewName(e.target.value)}
                    placeholder="Nombre de la banda (mín. 3 letras)"
                    maxLength={24}
                    className="w-full px-3 py-2 rounded bg-[#09121c] border border-white/15 text-xs"
                  />
                  <input
                    value={crewMotto}
                    onChange={(e) => setCrewMotto(e.target.value)}
                    placeholder="Lema de tu tripulación"
                    maxLength={70}
                    className="w-full px-3 py-2 rounded bg-[#09121c] border border-white/15 text-xs"
                  />
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-[#94a3b8]">Emblema:</span>
                    {(['calavera', 'ancla', 'espadas', 'sol', 'corona'] as const).map((sym) => (
                      <button
                        type="button"
                        key={sym}
                        onClick={() => setCrewSymbol(sym)}
                        className={`px-2 py-1 rounded border cursor-pointer ${crewSymbol === sym ? 'border-[#fbbf24] bg-[#1a2e45]' : 'border-white/10'}`}
                      >
                        {sym === 'calavera' ? '☠' : sym === 'ancla' ? '⚓' : sym === 'espadas' ? '⚔' : sym === 'sol' ? '☀' : '♛'}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-2">
                    {SAIL_COLORS.map((c) => (
                      <button
                        type="button"
                        key={c}
                        onClick={() => setCrewBg(c)}
                        className={`w-6 h-6 rounded border-2 cursor-pointer ${crewBg === c ? 'border-white' : 'border-transparent'}`}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    disabled={crewName.trim().length < 3}
                    onClick={() => onCreateCrew(crewName.trim(), crewMotto.trim(), { bg: crewBg, symbol: crewSymbol, border: '#fbbf24' })}
                    className="w-full py-2 rounded bg-[#d4a24c] text-[#0b1520] font-bold text-xs disabled:opacity-40 cursor-pointer"
                  >
                    Crear Banda Pirata
                  </button>
                </div>

                <div className="rounded-lg border border-white/10 bg-[#0b1520] p-4 space-y-2.5">
                  <h3 className="font-display font-bold text-[#fbbf24]">Tripulaciones Activas ({crews.length})</h3>
                  {crews.length === 0 ? (
                    <p className="text-xs text-[#64748b]">No hay otras tripulaciones aún. ¡Funda la primera!</p>
                  ) : (
                    crews.map((c) => (
                      <div key={c.id} className="rounded border border-white/10 bg-[#132235] p-3 flex items-center justify-between gap-2">
                        <div className="text-xs">
                          <div className="font-bold text-[#f5efe1]">{c.name}</div>
                          <div className="text-[11px] text-[#94a3b8]">Cap. {c.captainName} · {c.memberCount} miembros</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onJoinCrew(c.id)}
                          className="px-3 py-1 rounded bg-[#0e7490] text-white text-xs font-semibold cursor-pointer"
                        >
                          Unirse
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )
          )}

          {/* SOCIAL: PvP & COMERCIO */}
          {tab === 'social' && (
            <div className="space-y-3">
              <div className="text-xs text-[#cbd5e1]">
                Jugadores conectados en tiempo real en este servidor ({remotePlayers.length}). Abre una segunda pestaña para probar duelos 1v1 e intercambio seguro.
              </div>
              {remotePlayers.length === 0 ? (
                <div className="rounded-lg border border-white/10 bg-[#0b1520] p-6 text-center text-xs text-[#94a3b8]">
                  Aún no hay otros piratas conectados en este instante.
                </div>
              ) : (
                remotePlayers.map((rp) => (
                  <div key={rp.id} className="rounded-lg border border-white/10 bg-[#0b1520] p-3.5 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="font-semibold text-sm text-[#f5efe1]">
                        {rp.name} · Nv.{rp.level}
                      </div>
                      <div className="text-[11px] text-[#94a3b8]">
                        {CLASS_DEFS[rp.classId].name} · Recompensa ฿ {formatBerries(rp.bounty)}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onRequestDuel(rp.id)}
                        className="flex items-center gap-1 px-3 py-1.5 rounded bg-[#b91c1c] text-white text-xs font-semibold cursor-pointer"
                      >
                        <Swords className="w-3.5 h-3.5" />
                        Duelo 1v1
                      </button>
                      <button
                        type="button"
                        onClick={() => onRequestTrade(rp.id)}
                        className="flex items-center gap-1 px-3 py-1.5 rounded bg-[#d4a24c] text-[#0b1520] text-xs font-bold cursor-pointer"
                      >
                        <ArrowLeftRight className="w-3.5 h-3.5" />
                        Comerciar
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* MAPA / ISLAS */}
          {tab === 'mapa' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {ISLAND_DEFS.map((isl) => (
                <div key={isl.id} className="rounded-lg border border-white/10 bg-[#0b1520] p-4 flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-center justify-between">
                      <h3 className="font-display font-bold text-[#fbbf24] text-sm">{isl.name}</h3>
                      <Compass className="w-4 h-4 text-[#38bdf8]" />
                    </div>
                    <p className="text-[11px] text-[#cbd5e1] mt-1">{isl.subtitle}</p>
                    <p className="text-[11px] text-[#94a3b8] mt-1">{isl.levelRange}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onFastSail(isl.id);
                      onClose();
                    }}
                    className="w-full py-2 rounded bg-[#0e7490] hover:bg-[#0891b2] text-white text-xs font-semibold cursor-pointer"
                  >
                    Zarpar al Muelle
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
