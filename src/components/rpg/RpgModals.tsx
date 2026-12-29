import React, { useEffect, useRef, useState } from 'react';
import {
  Anchor,
  Backpack,
  Crown,
  Download,
  Hammer,
  Map,
  PawPrint,
  ScrollText,
  Shield,
  ShoppingBag,
  Sparkles,
  Swords,
  Upload,
  X,
} from 'lucide-react';
import {
  ALLY_TEMPLATES,
  AWAKENINGS,
  AWAKENING_REQ_BERRIES,
  AWAKENING_REQ_LEVEL,
  BOUNTY_RANKS,
  CLASSES,
  DEVIL_FRUITS,
  FRUIT_ORDER,
  INV_MAX,
  ITEM_TEMPLATES,
  KNOCK_UP_STREAM_MAX_X,
  KNOCK_UP_STREAM_MIN_X,
  MAX_PLAYER_LEVEL,
  MAX_SKILL_LEVEL,
  PETS,
  QUESTS,
  RARITY_COLORS,
  RARITY_NAMES,
  SHIP_TIERS,
  SHOP_IDS,
  SKILL_REQ_LEVELS,
  SLOT_NAMES,
  WORLD_WIDTH,
  COMBAT_ZONES,
  ZONES,
  computeDerived,
  computePower,
  ENEMIES,
  getBountyRank,
  getSkillMultipliers,
  getSkillProgress,
  getTotalStats,
  skillMasteryReq,
  skillUpgradeCost,
  upgradeConfig,
} from '../../rpg/data';
import { drawDevilFruitIcon } from '../../rpg/sprites';
import { ItemIconCanvas } from './ItemIconCanvas';
import { InspectableItem, ItemTooltipOverlay, getShortEquipSummary } from './ItemTooltipCard';
import { classifySkillVfx, getMasteryVisualPalette } from '../../rpg/skillVfx';
import {
  AllyRole,
  BaseStats,
  DevilFruitId,
  EquipSlot,
  ItemInstance,
  ModalTab,
  PetId,
  PlayerData,
  ShipTier,
  ZoneId,
} from '../../rpg/types';

export const FruitIconCanvas: React.FC<{ fruitId: DevilFruitId; size?: number; className?: string }> = ({
  fruitId,
  size = 32,
  className = '',
}) => {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, size, size);
    drawDevilFruitIcon(ctx, fruitId, size / 2, size / 2, size * 0.92);
  }, [fruitId, size]);
  return <canvas ref={ref} width={size} height={size} className={className} />;
};

interface Props {
  tab: ModalTab;
  onChangeTab: (t: ModalTab) => void;
  onClose: () => void;
  player: PlayerData;
  playerX: number;
  seaKingActive: boolean;
  seaKingTimerSec: number;
  wildFruitActive?: boolean;
  wildFruitZoneName?: string;
  wildFruitTimerSec?: number;
  onSpendStat: (s: keyof BaseStats) => void;
  onUpgradeSkill: (skillId: string) => void;
  onEquip: (it: ItemInstance) => void;
  onUse: (it: ItemInstance) => void;
  onSell: (it: ItemInstance) => void;
  onEquipToAlly: (allyId: string, it: ItemInstance) => void;
  onUpgrade: (slot: EquipSlot, useProtector: boolean, stoneKind?: 'piedra_mejora' | 'piedra_mejora_2' | 'piedra_mejora_3') => void;
  onBuy: (tplId: string) => void;
  onClaimQuest: () => void;
  onSelectQuest: (questId: string) => void;
  onClaimDaily: () => void;
  onNewDaily: () => void;
  onBuyShip: (tier: ShipTier) => void;
  onToggleShip: () => void;
  onBuyPet: (id: PetId) => void;
  onSelectPet: (id: PetId | null) => void;
  onRecruitAlly: (role: AllyRole) => void;
  onUnlockHaki: () => void;
  onAwakenFruit: () => void;
  onTravel: (zoneId: ZoneId) => void;
  onSpawnSeaKing: () => void;
  onSpawnWildFruit?: () => void;
  onExportJson: () => void;
  onImportJson: (txt: string) => void;
  onBackMenu: () => void;
}

const SLOTS: EquipSlot[] = ['arma', 'sombrero', 'abrigo', 'pantalon', 'botas', 'amuleto'];

export const RpgModals: React.FC<Props> = (props) => {
  const { tab, onChangeTab, onClose, player } = props;
  const [upgSlot, setUpgSlot] = useState<EquipSlot>('arma');
  const [useProt, setUseProt] = useState(true);
  const [stoneTier, setStoneTier] = useState<'piedra_mejora' | 'piedra_mejora_2' | 'piedra_mejora_3'>('piedra_mejora');
  const [importTxt, setImportTxt] = useState('');
  const [shopView, setShopView] = useState<'productos' | 'frutas'>('productos');
  const [shopOnlyMyClass, setShopOnlyMyClass] = useState(true);
  const [questZoneId, setQuestZoneId] = useState<ZoneId>(
    COMBAT_ZONES.some((z) => z.id === player.zoneId) ? player.zoneId : COMBAT_ZONES[0].id,
  );
  const [hoveredItem, setHoveredItem] = useState<{
    item: InspectableItem;
    isEquipped: boolean;
    pos: { x: number; y: number };
  } | null>(null);

  const showTip = (e: React.MouseEvent, item: InspectableItem, isEquipped = false) => {
    setHoveredItem({ item, isEquipped, pos: { x: e.clientX, y: e.clientY } });
  };
  const moveTip = (e: React.MouseEvent) => {
    setHoveredItem((prev) => (prev ? { ...prev, pos: { x: e.clientX, y: e.clientY } } : null));
  };
  const hideTip = () => setHoveredItem(null);

  useEffect(() => {
    setHoveredItem(null);
  }, [tab]);

  const totals = getTotalStats(player);
  const d = computeDerived(player);
  const playerPower = computePower(player);
  const rank = getBountyRank(player.bounty);
  const stones1 = player.inventory.filter((i) => i.kind === 'piedra_mejora').reduce((s, i) => s + i.qty, 0);
  const stones2 = player.inventory.filter((i) => i.kind === 'piedra_mejora_2').reduce((s, i) => s + i.qty, 0);
  const stones3 = player.inventory.filter((i) => i.kind === 'piedra_mejora_3').reduce((s, i) => s + i.qty, 0);
  const dusts = player.inventory.filter((i) => i.kind === 'polvo_protector').reduce((s, i) => s + i.qty, 0);
  const awakeningStones = player.inventory.filter((i) => i.kind === 'piedra_despertar').reduce((s, i) => s + i.qty, 0);
  const dropHistory = player.dropHistory || [];
  const isCurrentFruitAwakened = Boolean(player.devilFruit && player.awakenedFruits?.includes(player.devilFruit));

  const tabs: { id: ModalTab; label: string; icon: React.ReactNode }[] = [
    { id: 'inventario', label: 'Mochila (B)', icon: <Backpack className="w-3.5 h-3.5" /> },
    { id: 'stats', label: 'Stats (C)', icon: <Shield className="w-3.5 h-3.5" /> },
    { id: 'habilidades', label: 'Habilidades (V)', icon: <Swords className="w-3.5 h-3.5" /> },
    { id: 'despertar', label: 'Despertar', icon: <Crown className="w-3.5 h-3.5" /> },
    { id: 'herrero', label: 'Herrero', icon: <Hammer className="w-3.5 h-3.5" /> },
    { id: 'misiones', label: 'Misiones', icon: <ScrollText className="w-3.5 h-3.5" /> },
    { id: 'tienda', label: 'Tienda', icon: <ShoppingBag className="w-3.5 h-3.5" /> },
    { id: 'astillero', label: 'Barco', icon: <Anchor className="w-3.5 h-3.5" /> },
    { id: 'mascotas', label: 'Mascotas/IA', icon: <PawPrint className="w-3.5 h-3.5" /> },
    { id: 'mapa', label: 'Mapa (M)', icon: <Map className="w-3.5 h-3.5" /> },
    { id: 'guardado', label: 'Guardado', icon: <Download className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/68 p-3">
      <div className="w-full max-w-5xl max-h-[90vh] flex flex-col rounded-2xl naval-card overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 bg-[#13263a]/95 border-b border-[#d4a24c]/30">
          <div className="font-display font-bold text-[#fbbf24] text-base">
            {player.name} · Nv.{player.level} · {CLASSES[player.classId].name} · {rank.title}
          </div>
          <div className="flex items-center gap-3 text-sm font-mono-num">
            <span className="text-[#fbbf24]">฿ {player.berries.toLocaleString('es-ES')}</span>
            <span className="text-[#f87171]">{player.rubies} Rubíes</span>
            <button type="button" onClick={onClose} className="p-1.5 rounded hover:bg-white/10 text-[#cbd5e1] cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex gap-1 overflow-x-auto px-3 py-2 bg-[#0a1420] border-b border-white/10">
          {tabs.map((t) => (
            <button
              type="button"
              key={t.id}
              onClick={() => onChangeTab(t.id)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded text-[13px] font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                tab === t.id ? 'bg-[#d4a24c] text-[#091522] font-bold' : 'text-[#cbd5e1] hover:bg-white/10'
              }`}
            >
              {t.icon}
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-4 text-[13px] hud-scroll">
          {/* INVENTARIO 30 SLOTS + 6 EQUIP */}
          {tab === 'inventario' && (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-4 space-y-2">
                <div className="font-display font-bold text-[#fbbf24]">Equipo (6 Ranuras)</div>
                {SLOTS.map((slot) => {
                  const it = player.equipment[slot];
                  const shortStats = it ? getShortEquipSummary(it) : '';
                  return (
                    <div
                      key={slot}
                      onMouseEnter={it ? (e) => showTip(e, it, true) : undefined}
                      onMouseMove={it ? moveTip : undefined}
                      onMouseLeave={it ? hideTip : undefined}
                      onClick={it ? (e) => showTip(e, it, true) : undefined}
                      className={`rounded border px-2.5 py-2 bg-[#0a1420] flex justify-between items-center gap-2.5 transition ${
                        it ? 'cursor-help hover:brightness-115' : ''
                      }`}
                      style={{ borderColor: it ? RARITY_COLORS[it.rarity] : 'rgba(255,255,255,0.12)' }}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className="w-10 h-10 rounded border flex items-center justify-center shrink-0 bg-[#060d16]"
                          style={{ borderColor: it ? `${RARITY_COLORS[it.rarity]}66` : 'rgba(255,255,255,0.08)' }}
                        >
                          {it ? (
                            <ItemIconCanvas item={it} size={34} />
                          ) : (
                            <span className="text-[10px] text-[#475569] uppercase">{slot.slice(0, 3)}</span>
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs text-[#94a3b8]">{SLOT_NAMES[slot]}</div>
                          <div className="font-semibold truncate" style={{ color: it ? RARITY_COLORS[it.rarity] : '#475569' }}>
                            {it ? `${it.name}${it.upgradeLevel ? ` +${it.upgradeLevel}` : ''}` : 'Vacío'}
                          </div>
                          {shortStats && (
                            <div className="text-[10.5px] font-mono-num text-[#4ade80] truncate">{shortStats}</div>
                          )}
                        </div>
                      </div>
                      {it && <span className="text-xs text-[#cbd5e1] shrink-0">{RARITY_NAMES[it.rarity]}</span>}
                    </div>
                  );
                })}
                {player.devilFruit && (() => {
                  const df = DEVIL_FRUITS[player.devilFruit];
                  return (
                    <div className="rounded-lg border bg-[#1a131a] p-2.5 flex items-start gap-2.5" style={{ borderColor: isCurrentFruitAwakened ? '#fbbf24' : RARITY_COLORS[df.rarity] }}>
                      <FruitIconCanvas fruitId={df.id} size={40} className="shrink-0" />
                      <div className="min-w-0">
                        <div className="text-xs text-[#fdba74]">{df.type} · {RARITY_NAMES[df.rarity]}</div>
                        <div className="font-bold text-[#fbbf24] leading-tight flex items-center gap-1">
                          {isCurrentFruitAwakened && <Crown className="w-3.5 h-3.5 text-[#fde047] shrink-0" />}
                          <span>{df.name}</span>
                        </div>
                        {isCurrentFruitAwakened && (
                          <div className="text-[11.5px] font-black text-[#67e8f9] tracking-wide mt-0.5">
                            [DESPERTADA] · {AWAKENINGS[df.id].tag}
                          </div>
                        )}
                        <div className="text-xs text-[#cbd5e1] mt-0.5">{df.passive}</div>
                      </div>
                    </div>
                  );
                })()}
              </div>

              <div className="md:col-span-8 space-y-2">
                <div className="flex flex-wrap justify-between items-center gap-2 font-display font-bold text-[#fbbf24]">
                  <span>Mochila ({player.inventory.length} / {INV_MAX})</span>
                  <span className="font-sans text-xs font-normal text-[#7dd3fc]">
                    Pasa el cursor sobre cualquier objeto para ver sus estadísticas y comparar
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
                  {Array.from({ length: INV_MAX }).map((_, idx) => {
                    const it = player.inventory[idx];
                    if (!it) {
                      return <div key={idx} className="h-24 rounded border border-white/10 bg-[#08101a]" />;
                    }
                    const shortStats = it.kind === 'equipo' ? getShortEquipSummary(it) : '';
                    return (
                      <div
                        key={it.uid}
                        onMouseEnter={(e) => showTip(e, it, false)}
                        onMouseMove={moveTip}
                        onMouseLeave={hideTip}
                        className="min-h-24 rounded border bg-[#0b1623] p-1.5 flex flex-col justify-between gap-1 cursor-help transition hover:brightness-115"
                        style={{ borderColor: RARITY_COLORS[it.rarity] }}
                      >
                        <div className="flex items-start gap-2" onClick={(e) => showTip(e, it, false)}>
                          <div
                            className="w-9 h-9 rounded border flex items-center justify-center shrink-0 bg-[#060d16]"
                            style={{ borderColor: `${RARITY_COLORS[it.rarity]}66` }}
                          >
                            {it.fruitId ? (
                              <FruitIconCanvas fruitId={it.fruitId} size={30} className="shrink-0" />
                            ) : (
                              <ItemIconCanvas item={it} size={30} />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="font-bold text-xs leading-tight truncate" style={{ color: RARITY_COLORS[it.rarity] }}>
                              {it.name}
                            </div>
                            {it.slot === 'arma' && it.classReq && (
                              <div
                                className={`text-[11px] font-bold mt-0.5 ${
                                  it.classReq === player.classId ? 'text-[#4ade80]' : 'text-[#f87171]'
                                }`}
                              >
                                {CLASSES[it.classReq].name}
                              </div>
                            )}
                            {shortStats && (
                              <div className="text-[10px] font-mono-num text-[#7dd3fc] truncate mt-0.5">
                                {shortStats}
                              </div>
                            )}
                            {it.qty > 1 && <div className="text-[11.5px] text-[#94a3b8]">x{it.qty}</div>}
                            {it.upgradeLevel ? <div className="text-[11.5px] text-[#fbbf24]">+{it.upgradeLevel}</div> : null}
                          </div>
                        </div>
                        <div className="flex flex-col gap-1">
                          {it.kind === 'equipo' && (() => {
                            const wrongClass = Boolean(it.slot === 'arma' && it.classReq && it.classReq !== player.classId);
                            return (
                              <button
                                type="button"
                                disabled={wrongClass}
                                onClick={() => props.onEquip(it)}
                                className={`py-0.5 rounded text-[11.5px] font-bold ${
                                  wrongClass
                                    ? 'bg-white/10 text-[#f87171] cursor-not-allowed opacity-70'
                                    : 'bg-[#d4a24c] text-[#091522] cursor-pointer'
                                }`}
                              >
                                {wrongClass && it.classReq ? `Solo ${CLASSES[it.classReq].name}` : 'Equipar'}
                              </button>
                            );
                          })()}
                          {it.slot === 'arma' && player.allies.length > 0 && (() => {
                            const compatibleAlly = player.allies.find((a) => {
                              const expected = a.role === 'espadachin' ? 'espadachin' : 'tirador';
                              return !it.classReq || it.classReq === expected;
                            });
                            if (!compatibleAlly) return null;
                            return (
                              <button
                                type="button"
                                onClick={() => props.onEquipToAlly(compatibleAlly.id, it)}
                                className="py-0.5 rounded bg-[#15803d] text-white text-[11.5px] cursor-pointer truncate px-1"
                              >
                                Dar a {compatibleAlly.name.split(' ')[0]}
                              </button>
                            );
                          })()}
                          {(it.kind === 'pocion_hp' ||
                            it.kind === 'pocion_mp' ||
                            it.kind === 'fruta' ||
                            it.kind === 'plano_maxim' ||
                            it.kind === 'piedra_despertar') && (
                            <button type="button" onClick={() => props.onUse(it)} className="py-0.5 rounded bg-[#0e7490] text-white text-[11.5px] font-bold cursor-pointer">
                              {it.kind === 'fruta' ? 'Comer' : it.kind === 'plano_maxim' ? 'Construir' : it.kind === 'piedra_despertar' ? 'Despertar' : 'Usar'}
                            </button>
                          )}
                          <button type="button" onClick={() => props.onSell(it)} className="py-0.5 rounded bg-white/10 text-[11.5px] text-[#cbd5e1] cursor-pointer">
                            Vender
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Historial de Drops */}
                <div className="pt-3 border-t border-white/10 space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="font-display font-bold text-[#fbbf24]">Historial de Drops de Jefes ({dropHistory.length})</span>
                    <span className="text-xs text-[#94a3b8]">Drops &lt; 20% marcados como RARO</span>
                  </div>
                  {dropHistory.length === 0 ? (
                    <div className="rounded border border-white/10 bg-[#08101a] px-3 py-2 text-xs text-[#64748b]">
                      Aún no has obtenido botines de Jefes del Grand Line.
                    </div>
                  ) : (
                    <div className="max-h-40 overflow-y-auto rounded border border-white/10 bg-[#08101a] divide-y divide-white/5">
                      {dropHistory.map((h) => (
                        <div key={h.id} className={`flex items-center justify-between gap-2 px-3 py-1.5 text-xs ${h.isRare ? 'bg-[#2a2009]/65' : ''}`}>
                          <div className="flex items-center gap-2 min-w-0">
                            {h.isRare && (
                              <span className="px-1.5 py-0.5 rounded bg-[#d4a24c] text-[#091522] font-black text-[11.5px] shrink-0">
                                RARO
                              </span>
                            )}
                            <span className="font-bold truncate" style={{ color: RARITY_COLORS[h.rarity] }}>
                              {h.itemName}
                            </span>
                            <span className="text-[#94a3b8] truncate">· {h.bossName}</span>
                          </div>
                          <div className="flex items-center gap-2 font-mono-num shrink-0">
                            <span className={h.isRare ? 'text-[#fbbf24] font-bold' : 'text-[#cbd5e1]'}>{h.chancePct}%</span>
                            <span className="text-[#64748b]">{h.timeLabel}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* STATS & HAKI */}
          {tab === 'stats' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-lg border border-white/10 bg-[#0a1420] p-4 space-y-3">
                <div className="flex justify-between items-center">
                  <span className="font-display font-bold text-[#fbbf24]">Estadísticas (Nv.{player.level}/{MAX_PLAYER_LEVEL})</span>
                  <span className="text-[#38bdf8] font-mono-num">Puntos: {player.statPoints}</span>
                </div>
                <div className="rounded-lg border border-[#4ade80]/40 bg-[#052e16]/45 px-3 py-2 flex items-center justify-between">
                  <span className="text-[13px] font-bold text-[#86efac]">Poder de Combate</span>
                  <span className="font-mono-num font-black text-base text-[#fde047]">{playerPower.toLocaleString('es-ES')}</span>
                </div>
                {(
                  [
                    { k: 'fuerza' as const, label: 'Fuerza (STR)', hint: '+3 Atq Físico · +0.5% Daño Crítico' },
                    { k: 'agilidad' as const, label: 'Agilidad (AGI)', hint: '+2 Defensa · +0.3% Evasión · +0.2% Vel. Atq' },
                    { k: 'vitalidad' as const, label: 'Vitalidad (VIT)', hint: '+25 HP Máx · +0.5 Regen HP/s' },
                    { k: 'espiritu' as const, label: 'Espíritu (INT/ENE)', hint: '+15 MP Máx · +3.5% Daño Hab/Fruta' },
                  ]
                ).map((item) => (
                  <div key={item.k} className="flex items-center justify-between border-b border-white/5 pb-2 gap-2">
                    <div>
                      <div className="font-semibold">{item.label}</div>
                      <div className="text-[11.5px] text-[#94a3b8]">{item.hint}</div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-mono-num font-bold text-sm">{totals[item.k]}</span>
                      <button
                        type="button"
                        disabled={player.statPoints <= 0}
                        onClick={() => props.onSpendStat(item.k)}
                        className="w-7 h-7 rounded bg-[#d4a24c] text-[#091522] font-bold disabled:opacity-30 cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </div>
                ))}
                <div className="grid grid-cols-2 gap-1.5 pt-2 text-xs font-mono-num text-[#cbd5e1]">
                  <span>HP Máx: {d.maxHp}</span>
                  <span>MP Máx: {d.maxMp}</span>
                  <span>Atq Físico: {d.physAtk}</span>
                  <span>Atq Mágico: {d.magAtk}</span>
                  <span>Defensa: {d.defense}</span>
                  <span>Regen HP: {d.hpRegen}/s</span>
                  <span>Prob. Crít: {Math.round(d.critChance * 100)}%</span>
                  <span>Daño Crít: {Math.round(d.critDmgMult * 100)}%</span>
                  <span>Evasión: {(d.evasion * 100).toFixed(1)}%</span>
                  <span>Daño Hab: x{d.skillDmgMult.toFixed(2)}</span>
                </div>
              </div>
              <div className="space-y-3">
                <div className="rounded-lg border border-[#a855f7]/40 bg-[#0a1420] p-4 space-y-2">
                  <div className="flex items-center gap-2 font-display font-bold text-[#c084fc]">
                    <Sparkles className="w-4 h-4" />
                    Haki (Maestro Ray · Nv. 25)
                  </div>
                  <p className="text-[13px] text-[#cbd5e1]">
                    Armadura (H): +45% daño físico y golpea Logias.<br />
                    Observación (G): Esquiva automáticamente 3 ataques.
                  </p>
                  {player.hakiUnlocked ? (
                    <div className="text-[#4ade80] font-bold">Desbloqueado</div>
                  ) : (
                    <button
                      type="button"
                      disabled={player.level < 25}
                      onClick={props.onUnlockHaki}
                      className="px-3 py-1.5 rounded bg-[#9333ea] text-white font-bold disabled:opacity-40 cursor-pointer"
                    >
                      {player.level >= 25 ? 'Entrenar con Maestro Ray' : `Requiere Nivel 25 (actual ${player.level})`}
                    </button>
                  )}
                </div>
                <div className="rounded-lg border border-white/10 bg-[#0a1420] p-4 space-y-1.5">
                  <div className="font-display font-bold text-[#fbbf24]">Rango Pirata (Bounty)</div>
                  {BOUNTY_RANKS.map((r) => (
                    <div key={r.title} className={`flex justify-between ${player.bounty >= r.min ? 'text-white font-semibold' : 'text-[#64748b]'}`}>
                      <span>{r.title} (+{Math.round(r.bonusPct * 100)}% Atq)</span>
                      <span className="font-mono-num">฿ {r.min.toLocaleString('es-ES')}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* MAESTRÍA DE HABILIDADES (NV. 1 - 10) */}
          {tab === 'habilidades' && (() => {
            const cls = CLASSES[player.classId];
            const fruit = player.devilFruit ? DEVIL_FRUITS[player.devilFruit] : null;
            const allSkills = [
              ...cls.skills.map((s) => ({ sk: s, source: cls.name, isFruit: false })),
              ...(fruit ? fruit.skills.map((s) => ({ sk: s, source: fruit.name, isFruit: true })) : []),
            ];
            return (
              <div className="space-y-4">
                <div className="rounded-xl border border-[#fbbf24]/40 bg-[#0a1c2e] p-3.5 text-[13px] text-[#cbd5e1]">
                  <div className="font-display font-bold text-[#fbbf24] text-sm mb-1">
                    Maestría de Habilidades (Nv. 1 al Nv. {MAX_SKILL_LEVEL})
                  </div>
                  Golpea enemigos con una habilidad para ganar <span className="text-[#4ade80] font-bold">+10 Maestría</span> (<span className="text-[#fde047] font-bold">x2 contra Jefes</span>).
                  Cada nivel aumenta <span className="text-[#38bdf8] font-bold">+15% Daño</span>, <span className="text-[#38bdf8] font-bold">+5% Área</span>, <span className="text-[#38bdf8] font-bold">-3% Cooldown</span> y evoluciona su <span className="text-[#f0abfc] font-bold">color, partículas y pose del personaje</span> (hasta <span className="text-[#fde047] font-bold">Nv.10 Soberano</span>).
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {allSkills.map(({ sk, source, isFruit }) => {
                    const sp = getSkillProgress(player, sk.id);
                    const mult = getSkillMultipliers(sp.level);
                    const isMax = sp.level >= MAX_SKILL_LEVEL;
                    const reqXp = skillMasteryReq(sp.level);
                    const pct = isMax ? 100 : Math.min(100, (sp.xp / reqXp) * 100);
                    const nextLvl = sp.level + 1;
                    const reqCharLvl = SKILL_REQ_LEVELS[nextLvl] || 70;
                    const cost = skillUpgradeCost(nextLvl);
                    const readyMastery = !isMax && sp.xp >= reqXp;
                    const canUpgrade = readyMastery && player.level >= reqCharLvl && player.berries >= cost;
                    const vfxMeta = classifySkillVfx(sk.id);
                    const isBlueMera = isFruit && player.devilFruit === 'mera' && Boolean(player.awakenedFruits?.includes('mera'));
                    const pal = getMasteryVisualPalette(sk.color, vfxMeta.secondary, sp.level, isFruit && Boolean(player.devilFruit && player.awakenedFruits?.includes(player.devilFruit)), isBlueMera);
                    const nextPal = !isMax
                      ? getMasteryVisualPalette(sk.color, vfxMeta.secondary, nextLvl, isFruit && Boolean(player.devilFruit && player.awakenedFruits?.includes(player.devilFruit)), isBlueMera)
                      : null;
                    return (
                      <div
                        key={sk.id}
                        className={`rounded-xl border p-3.5 space-y-2 ${
                          isMax ? 'border-[#fde047] bg-[#2a2009]/55' : readyMastery ? 'border-[#4ade80] bg-[#0a231c]' : 'border-white/15 bg-[#0a1420]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="font-bold text-xs flex items-center gap-1.5" style={{ color: pal.primary }}>
                              <span className="px-1.5 py-0.5 rounded bg-black/50 font-mono text-xs text-white border border-white/20">{sk.key}</span>
                              {sk.name}
                            </div>
                            <div className="text-[11.5px] text-[#94a3b8] mt-0.5">{source} · {isFruit ? 'Fruta del Diablo' : 'Clase'} · <span style={{ color: pal.accent }}>{pal.tierLabel}</span></div>
                          </div>
                          <span className={`font-mono-num text-[13px] font-black px-2 py-0.5 rounded ${isMax ? 'bg-[#fde047] text-[#091522]' : 'bg-[#15283d] text-[#38bdf8]'}`}>
                            {isMax ? 'Nv.10 MÁX' : `Nv.${sp.level}/${MAX_SKILL_LEVEL}`}
                          </span>
                        </div>
                        <div className="text-xs text-[#cbd5e1]">{sk.desc}</div>
                        {/* Visual Evolution Swatch & Bonus */}
                        <div className="rounded-lg bg-black/35 border border-white/10 px-2.5 py-1.5 flex items-center justify-between gap-2 text-[11.5px]">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="inline-block w-3.5 h-3.5 rounded-full border border-white/60 shrink-0" style={{ backgroundColor: pal.primary }} />
                            <span className="inline-block w-2.5 h-2.5 rounded-full border border-white/40 shrink-0" style={{ backgroundColor: pal.accent }} />
                            <span className="text-[#e2e8f0] truncate">{pal.featureSummary}</span>
                          </div>
                          {nextPal && (
                            <div className="flex items-center gap-1 shrink-0 text-[#94a3b8]">
                              <span>→</span>
                              <span className="inline-block w-3.5 h-3.5 rounded-full border border-white/70" style={{ backgroundColor: nextPal.primary }} title={`Color Nv.${nextLvl}: ${nextPal.tierLabel}`} />
                            </div>
                          )}
                        </div>
                        {/* Mastery bar */}
                        <div className="space-y-0.5">
                          <div className="h-2.5 rounded bg-black/65 overflow-hidden relative">
                            <div
                              className="h-full bar-gloss"
                              style={{ width: `${pct}%`, backgroundColor: isMax ? '#fde047' : readyMastery ? '#22c55e' : pal.primary }}
                            />
                          </div>
                          <div className="flex justify-between text-[11.5px] font-mono-num text-[#94a3b8]">
                            <span>Maestría: {isMax ? 'COMPLETA' : `${sp.xp} / ${reqXp} (${Math.round(pct)}%)`}</span>
                            <span className="text-[#fde68a]">+{Math.round((mult.dmgMult - 1) * 100)}% Daño · +{Math.round((mult.sizeMult - 1) * 100)}% Área · +{pal.extraParticles} Partículas</span>
                          </div>
                        </div>
                        {!isMax && (
                          <div className="flex items-center justify-between gap-2 pt-1 border-t border-white/10">
                            <div className="text-[11.5px] font-mono-num text-[#94a3b8]">
                              Pide: <span className={player.level >= reqCharLvl ? 'text-[#4ade80]' : 'text-[#fca5a5]'}>Nv.{reqCharLvl}</span> ·{' '}
                              <span className={player.berries >= cost ? 'text-[#fbbf24]' : 'text-[#fca5a5]'}>฿ {cost.toLocaleString('es-ES')}</span>
                            </div>
                            <button
                              type="button"
                              disabled={!canUpgrade}
                              onClick={() => props.onUpgradeSkill(sk.id)}
                              className={`px-2.5 py-1 rounded font-bold text-xs cursor-pointer disabled:opacity-35 ${
                                canUpgrade ? 'bg-[#16a34a] text-white hover:bg-[#15803d]' : 'bg-white/10 text-[#cbd5e1]'
                              }`}
                            >
                              [+] Subir a Nv.{nextLvl}
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          {/* HERRERO (+1..+15) */}
          {tab === 'herrero' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                {SLOTS.map((s) => {
                  const it = player.equipment[s];
                  return (
                    <button
                      type="button"
                      key={s}
                      disabled={!it}
                      onClick={() => setUpgSlot(s)}
                      className={`w-full text-left p-2 rounded border cursor-pointer disabled:opacity-40 flex items-center gap-2.5 ${
                        upgSlot === s ? 'bg-[#1a314a] border-[#fbbf24]' : 'bg-[#0a1420] border-white/10'
                      }`}
                    >
                      <div className="w-9 h-9 rounded border border-white/10 bg-[#060d16] flex items-center justify-center shrink-0">
                        {it ? <ItemIconCanvas item={it} size={30} /> : null}
                      </div>
                      <div className="min-w-0">
                        <span className="text-xs text-[#94a3b8] block">{SLOT_NAMES[s]}</span>
                        <span style={{ color: it ? RARITY_COLORS[it.rarity] : '#475569' }} className="font-semibold truncate block">
                          {it ? `${it.name} +${it.upgradeLevel || 0}` : 'Vacío'}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
              <div className="rounded-lg border border-[#d4a24c]/35 bg-[#0a1420] p-4 flex flex-col justify-between gap-4">
                {(() => {
                  const it = player.equipment[upgSlot];
                  if (!it) return <p>Equipa un objeto.</p>;
                  const cur = it.upgradeLevel || 0;
                  if (cur >= 15) return <p className="text-[#fbbf24] font-bold">¡Nivel máximo +15 alcanzado!</p>;
                  const cfg = upgradeConfig(cur + 1);
                  const stoneBonus = stoneTier === 'piedra_mejora_3' ? 0.25 : stoneTier === 'piedra_mejora_2' ? 0.12 : 0;
                  const activeStoneCount = stoneTier === 'piedra_mejora_3' ? stones3 : stoneTier === 'piedra_mejora_2' ? stones2 : stones1;
                  const effectiveChance = Math.min(1, cfg.chance + stoneBonus);
                  const can = player.berries >= cfg.berries && activeStoneCount >= cfg.stones;
                  return (
                    <>
                      <div className="space-y-2">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 rounded-lg border bg-[#060d16] flex items-center justify-center shrink-0" style={{ borderColor: RARITY_COLORS[it.rarity] }}>
                            <ItemIconCanvas item={it} size={40} />
                          </div>
                          <h3 className="font-display text-base font-bold" style={{ color: RARITY_COLORS[it.rarity] }}>
                            {it.name} (+{cur} → +{cur + 1})
                          </h3>
                        </div>
                        <p className="text-[13px] text-[#94a3b8]">
                          Desde +7 el arma emite un aura brillante. Desde +12 el brillo es dorado legendario.
                          Tras +5 un fallo baja 1 nivel salvo que uses Polvo Protector.
                        </p>
                        <div className="grid grid-cols-3 gap-1.5 pt-1">
                          {(
                            [
                              { kind: 'piedra_mejora', label: 'Piedra Nv.1', bonus: '+0%', count: stones1 },
                              { kind: 'piedra_mejora_2', label: 'Piedra Nv.2', bonus: '+12%', count: stones2 },
                              { kind: 'piedra_mejora_3', label: 'Piedra Nv.3', bonus: '+25%', count: stones3 },
                            ] as const
                          ).map((st) => (
                            <button
                              type="button"
                              key={st.kind}
                              onClick={() => setStoneTier(st.kind)}
                              className={`p-1.5 rounded border text-xs font-bold cursor-pointer ${
                                stoneTier === st.kind
                                  ? 'bg-[#1e3a5f] border-[#fbbf24] text-[#fbbf24]'
                                  : 'bg-[#08101a] border-white/10 text-[#cbd5e1]'
                              }`}
                            >
                              {st.label}
                              <div className="text-[11.5px] font-mono-num text-[#4ade80]">{st.bonus} · x{st.count}</div>
                            </button>
                          ))}
                        </div>
                        <div className="grid grid-cols-3 gap-2 pt-2 text-center font-mono-num">
                          <div className="p-2 rounded bg-[#13263a]">
                            <div className="text-xs text-[#94a3b8]">Éxito</div>
                            <div className="text-[#4ade80] font-bold text-sm">{Math.round(effectiveChance * 100)}%</div>
                          </div>
                          <div className="p-2 rounded bg-[#13263a]">
                            <div className="text-xs text-[#94a3b8]">Berries</div>
                            <div className="text-[#fbbf24] font-bold text-sm">{cfg.berries}</div>
                          </div>
                          <div className="p-2 rounded bg-[#13263a]">
                            <div className="text-xs text-[#94a3b8]">Piedras ({activeStoneCount})</div>
                            <div className="text-[#38bdf8] font-bold text-sm">{cfg.stones}</div>
                          </div>
                        </div>
                        <label className="flex items-center gap-2 pt-2 text-[13px] text-[#c084fc] cursor-pointer">
                          <input type="checkbox" checked={useProt} onChange={(e) => setUseProt(e.target.checked)} />
                          Usar Polvo Protector (Disponibles: {dusts})
                        </label>
                      </div>
                      <button
                        type="button"
                        disabled={!can}
                        onClick={() => props.onUpgrade(upgSlot, useProt && dusts > 0, stoneTier)}
                        className="w-full py-2.5 rounded-lg bg-[#d4a24c] text-[#091522] font-bold disabled:opacity-35 cursor-pointer"
                      >
                        Refinar a +{cur + 1}
                      </button>
                    </>
                  );
                })()}
              </div>
            </div>
          )}

          {/* MISIONES & TABLÓN DIARIO */}
          {tab === 'misiones' && (() => {
            const selZone = COMBAT_ZONES.find((z) => z.id === questZoneId) || COMBAT_ZONES[0];
            const zoneQuests = QUESTS.filter((q) => q.zoneId === selZone.id);
            const zoneBoss = ENEMIES[selZone.bossId];
            const underpowered = selZone.minPower > 0 && playerPower < selZone.minPower;
            return (
              <div className="space-y-4">
                {player.dailyQuest && (
                  <div className="rounded-lg border border-[#38bdf8]/50 bg-[#0c2238] p-3.5 flex flex-wrap justify-between items-center gap-3">
                    <div>
                      <div className="text-xs text-[#38bdf8] font-bold uppercase">Contrato Diario (Tablón)</div>
                      <div className="font-bold text-sm text-[#f5efe1]">{player.dailyQuest.title}</div>
                      <div className="text-[13px] text-[#cbd5e1]">{player.dailyQuest.desc} ({player.dailyProgress}/{player.dailyQuest.required})</div>
                    </div>
                    {player.dailyDone ? (
                      <button type="button" onClick={props.onClaimDaily} className="px-3 py-1.5 rounded bg-[#4ade80] text-[#052e16] font-bold cursor-pointer">
                        Cobrar Recompensa
                      </button>
                    ) : (
                      <button type="button" onClick={props.onNewDaily} className="px-3 py-1.5 rounded bg-white/10 text-[#cbd5e1] cursor-pointer">
                        Nuevo Contrato
                      </button>
                    )}
                  </div>
                )}

                {/* Selector de Isla */}
                <div className="flex gap-1.5 overflow-x-auto pb-1">
                  {COMBAT_ZONES.map((z) => {
                    const zQs = QUESTS.filter((q) => q.zoneId === z.id);
                    const doneCount = zQs.filter((q) => player.questStates[q.id]?.claimed).length;
                    const active = z.id === selZone.id;
                    return (
                      <button
                        type="button"
                        key={z.id}
                        onClick={() => setQuestZoneId(z.id)}
                        className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                          active ? 'bg-[#d4a24c] text-[#091522] border-[#fbbf24]' : 'bg-[#0a1420] text-[#cbd5e1] border-white/15 hover:border-[#d4a24c]'
                        }`}
                      >
                        {z.name} <span className="font-mono-num opacity-80">({doneCount}/{zQs.length})</span>
                      </button>
                    );
                  })}
                </div>

                {/* Ficha de Lore de la Isla */}
                <div className="rounded-xl border border-[#d4a24c]/45 bg-[#0e1e31] p-3.5 space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-display font-bold text-sm text-[#fbbf24]">
                      Historia: {selZone.name} · <span className="font-sans text-[13px] text-[#93c5fd]">{selZone.levelRange}</span>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded font-mono-num text-xs font-bold ${
                        underpowered ? 'bg-[#7c2d12] text-[#fed7aa]' : 'bg-[#052e16] text-[#86efac]'
                      }`}
                    >
                      {selZone.minPower > 0
                        ? `${underpowered ? 'Poder bajo' : 'Apto'} · ${selZone.minPower.toLocaleString('es-ES')} Poder`
                        : 'Apto · Zona Inicial'}
                    </span>
                  </div>
                  <p className="text-[13px] text-[#e2e8f0] leading-relaxed">{selZone.lore}</p>
                  {zoneBoss && (
                    <div className="text-xs text-[#fca5a5] font-semibold">
                      Jefe de Isla: {zoneBoss.name} (Nv.{zoneBoss.level}){zoneBoss.isLogia ? ' · Usuario Logia (Haki H)' : ''}
                    </div>
                  )}
                </div>

                {/* Cadena de Misiones de la Isla */}
                <div className="space-y-2">
                  {zoneQuests.map((q, idx) => {
                    const st = player.questStates[q.id];
                    const active = player.activeQuestId === q.id;
                    const claimed = Boolean(st?.claimed);
                    return (
                      <div
                        key={q.id}
                        className={`rounded-lg border p-3 flex flex-wrap justify-between items-center gap-3 ${
                          active ? 'bg-[#152b42] border-[#fbbf24]' : claimed ? 'bg-[#081512] border-[#4ade80]/30' : 'bg-[#0a1420] border-white/10'
                        }`}
                      >
                        <div className="flex-1 min-w-[200px] space-y-0.5">
                          <div className="font-bold text-[#f5efe1] flex items-center gap-1.5">
                            <span className="text-xs font-mono-num px-1.5 py-0.5 rounded bg-black/40 text-[#93c5fd]">Cap. {idx + 1}</span>
                            <span>{q.title}</span>
                            <span className={`text-xs font-normal ${claimed ? 'text-[#4ade80]' : active ? 'text-[#fde047]' : 'text-[#94a3b8]'}`}>
                              · {claimed ? 'Completada' : active ? `${st?.progress || 0}/${q.required}` : 'Disponible'}
                            </span>
                          </div>
                          {q.lore && <div className="text-xs italic text-[#94a3b8]">{q.lore}</div>}
                          <div className="text-[13px] text-[#cbd5e1]">{q.desc}</div>
                          <div className="text-xs text-[#fbbf24] font-mono-num">
                            +{q.exp.toLocaleString('es-ES')} EXP · ฿{q.berries.toLocaleString('es-ES')} · +{q.rubies} Rubíes · +{q.bounty.toLocaleString('es-ES')} Wanted
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {active && st?.done && !claimed && (
                            <button type="button" onClick={props.onClaimQuest} className="px-3 py-1.5 rounded bg-[#fbbf24] text-[#091522] font-bold cursor-pointer">
                              Entregar
                            </button>
                          )}
                          {!active && !claimed && (
                            <button type="button" onClick={() => props.onSelectQuest(q.id)} className="px-3 py-1.5 rounded bg-[#0e7490] text-white font-bold text-xs cursor-pointer">
                              Activar
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          {/* TIENDA Y ENCICLOPEDIA DE FRUTAS */}
          {tab === 'tienda' && (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setShopView('productos')}
                  className={`px-3 py-1 rounded text-xs font-bold cursor-pointer ${shopView === 'productos' ? 'bg-[#d4a24c] text-[#091522]' : 'bg-white/10 text-[#cbd5e1]'}`}
                >
                  Mercancía Naval
                </button>
                <button
                  type="button"
                  onClick={() => setShopView('frutas')}
                  className={`px-3 py-1 rounded text-xs font-bold cursor-pointer ${shopView === 'frutas' ? 'bg-[#d4a24c] text-[#091522]' : 'bg-white/10 text-[#cbd5e1]'}`}
                >
                  Catálogo de Frutas del Diablo ({FRUIT_ORDER.length})
                </button>
              </div>

              <div className="rounded-lg border border-[#a78bfa]/35 bg-[#1a1330]/80 px-3 py-2 text-xs text-[#ddd6fe]">
                Las Frutas del Diablo no se venden en tiendas: brotan cada 10 minutos bajo árboles místicos en islas aleatorias o como drop raro de Jefes (2%–5%).
              </div>

              {shopView === 'productos' ? (
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => setShopOnlyMyClass(true)}
                      className={`px-2.5 py-1 rounded font-bold cursor-pointer ${
                        shopOnlyMyClass ? 'bg-[#0e7490] text-white' : 'bg-white/10 text-[#cbd5e1]'
                      }`}
                    >
                      Mi clase ({CLASSES[player.classId].name})
                    </button>
                    <button
                      type="button"
                      onClick={() => setShopOnlyMyClass(false)}
                      className={`px-2.5 py-1 rounded font-bold cursor-pointer ${
                        !shopOnlyMyClass ? 'bg-[#0e7490] text-white' : 'bg-white/10 text-[#cbd5e1]'
                      }`}
                    >
                      Todas las armas
                    </button>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
                    {SHOP_IDS.filter((id) => {
                      if (!shopOnlyMyClass) return true;
                      const tpl = ITEM_TEMPLATES[id];
                      return !(tpl.slot === 'arma' && tpl.classReq && tpl.classReq !== player.classId);
                    }).map((id) => {
                      const tpl = ITEM_TEMPLATES[id];
                      const wrongClass = Boolean(tpl.slot === 'arma' && tpl.classReq && tpl.classReq !== player.classId);
                      const shortStats = tpl.kind === 'equipo' ? getShortEquipSummary(tpl) : '';
                      return (
                        <div
                          key={id}
                          onMouseEnter={(e) => showTip(e, tpl, false)}
                          onMouseMove={moveTip}
                          onMouseLeave={hideTip}
                          className="rounded-lg border bg-[#0a1420] p-2.5 flex flex-col justify-between gap-2 cursor-help transition hover:brightness-115"
                          style={{ borderColor: RARITY_COLORS[tpl.rarity] }}
                        >
                          <div className="flex items-start gap-2.5" onClick={(e) => showTip(e, tpl, false)}>
                            <div className="w-10 h-10 rounded border flex items-center justify-center shrink-0 bg-[#060d16]" style={{ borderColor: `${RARITY_COLORS[tpl.rarity]}66` }}>
                              {tpl.fruitId ? (
                                <FruitIconCanvas fruitId={tpl.fruitId} size={34} className="shrink-0" />
                              ) : (
                                <ItemIconCanvas item={{ kind: tpl.kind, rarity: tpl.rarity, slot: tpl.slot, shape: tpl.shape, color: tpl.color, templateId: id, fruitId: tpl.fruitId, upgradeLevel: tpl.upgradeLevel }} size={34} />
                              )}
                            </div>
                            <div className="min-w-0">
                              <div className="font-bold text-[13px] leading-tight" style={{ color: RARITY_COLORS[tpl.rarity] }}>{tpl.name}</div>
                              {tpl.slot === 'arma' && tpl.classReq && (
                                <div className={`text-[11.5px] font-bold mt-0.5 ${wrongClass ? 'text-[#f87171]' : 'text-[#4ade80]'}`}>
                                  Clase: {CLASSES[tpl.classReq].name}
                                </div>
                              )}
                              {shortStats && (
                                <div className="text-[11px] font-mono-num text-[#4ade80] mt-0.5">
                                  {shortStats}
                                </div>
                              )}
                              <div className="text-xs text-[#94a3b8] mt-0.5">{tpl.desc}</div>
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={player.berries < tpl.price}
                            onClick={() => props.onBuy(id)}
                            className="w-full py-1 rounded bg-[#d4a24c] text-[#091522] font-bold font-mono-num text-xs disabled:opacity-35 cursor-pointer"
                          >
                            ฿ {tpl.price}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {FRUIT_ORDER.map((fid) => {
                    const df = DEVIL_FRUITS[fid];
                    const active = player.devilFruit === fid;
                    return (
                      <div
                        key={fid}
                        className="rounded-lg border bg-[#0a1420] p-3 flex items-start gap-3"
                        style={{ borderColor: active ? '#fbbf24' : RARITY_COLORS[df.rarity] }}
                      >
                        <FruitIconCanvas fruitId={fid} size={46} className="shrink-0" />
                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-xs" style={{ color: RARITY_COLORS[df.rarity] }}>
                              {df.name}
                            </span>
                            <span className="text-xs text-[#cbd5e1] shrink-0">
                              {df.type} · {RARITY_NAMES[df.rarity]}
                            </span>
                          </div>
                          <div className="text-xs text-[#4ade80]">Pasiva: {df.passive}</div>
                          <div className="text-xs text-[#cbd5e1]">
                            <span className="text-[#fbbf24] font-bold">K:</span> {df.skills[0].name} ·{' '}
                            <span className="text-[#fbbf24] font-bold">L:</span> {df.skills[1].name}
                          </div>
                          <div className="text-xs text-[#94a3b8]">{df.desc}</div>
                          <div className="pt-1 flex items-center justify-between">
                            {active ? (
                              <span className="text-xs font-bold text-[#fbbf24]">Fruta Activa</span>
                            ) : (
                              <span className="text-xs text-[#c4b5fd] font-semibold">
                                Solo drop de Jefe o árbol místico
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ASTILLERO / BARCOS */}
          {tab === 'astillero' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                {([1, 2, 3, 4] as ShipTier[]).map((tier) => {
                  const s = SHIP_TIERS[tier];
                  const owned = player.shipTier >= tier;
                  const lockedByPlan = Boolean(s.requiresPlan && !player.maximUnlocked);
                  return (
                    <div key={tier} className={`rounded-lg border p-4 bg-[#0a1420] space-y-2 ${player.shipTier === tier ? 'border-[#fbbf24]' : lockedByPlan ? 'border-[#38bdf8]/35' : 'border-white/10'}`}>
                      <div className="font-display font-bold text-[#fbbf24]">{s.name}</div>
                      <div className="text-[13px] text-[#cbd5e1]">Velocidad: {s.speed} · Casco: {s.maxHp} HP</div>
                      {owned ? (
                        <div className="text-[#4ade80] font-bold text-[13px]">{player.shipTier === tier ? 'Activo' : 'Superado'}</div>
                      ) : lockedByPlan ? (
                        <div className="text-xs text-[#7dd3fc] font-semibold leading-tight">
                          Requiere Plano: Arca Maxim (Drop de Dios Enel en Skypiea · 10%)
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={player.berries < s.cost}
                          onClick={() => props.onBuyShip(tier)}
                          className="w-full py-1.5 rounded bg-[#0e7490] text-white font-bold disabled:opacity-35 cursor-pointer"
                        >
                          {s.cost === 0 ? 'Equipar' : `Construir · ฿ ${s.cost}`}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
              <button type="button" onClick={() => { props.onToggleShip(); onClose(); }} className="w-full py-2.5 rounded-lg bg-[#d4a24c] text-[#091522] font-bold cursor-pointer">
                Invocar / Subir o Bajar del Barco (E)
              </button>
            </div>
          )}

          {/* MASCOTAS Y TRIPULACIÓN IA */}
          {tab === 'mascotas' && (
            <div className="space-y-5">
              <div>
                <div className="font-display font-bold text-[#fbbf24] mb-2">Mascotas (Auto-recogen Berries)</div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {(Object.keys(PETS) as PetId[]).map((id) => {
                    const pet = PETS[id];
                    const owned = player.ownedPets.includes(id);
                    const active = player.activePet === id;
                    return (
                      <div key={id} className={`rounded-lg border p-3 bg-[#0a1420] space-y-2 ${active ? 'border-[#fbbf24]' : 'border-white/10'}`}>
                        <div className="font-bold" style={{ color: pet.color }}>{pet.name}</div>
                        <div className="text-[13px] text-[#4ade80]">{pet.bonusLabel}</div>
                        <div className="text-xs text-[#94a3b8]">{pet.desc}</div>
                        {owned ? (
                          <button type="button" onClick={() => props.onSelectPet(active ? null : id)} className="w-full py-1 rounded bg-[#d4a24c] text-[#091522] font-bold cursor-pointer">
                            {active ? 'Guardar' : 'Equipar'}
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={pet.priceBerries > 0 ? player.berries < pet.priceBerries : player.rubies < pet.priceRubies}
                            onClick={() => props.onBuyPet(id)}
                            className="w-full py-1 rounded bg-[#0e7490] text-white font-bold disabled:opacity-35 cursor-pointer"
                          >
                            {pet.priceBerries > 0 ? `฿ ${pet.priceBerries}` : `${pet.priceRubies} Rubíes`}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="font-display font-bold text-[#fbbf24] mb-2">Tripulación (Aliados IA · {player.allies.length}/2)</div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {(['espadachin', 'tirador_medico'] as AllyRole[]).map((role) => {
                    const tpl = ALLY_TEMPLATES[role];
                    const hired = player.allies.find((a) => a.role === role);
                    return (
                      <div key={role} className="rounded-lg border border-white/10 bg-[#0a1420] p-3 flex justify-between items-center gap-3">
                        <div>
                          <div className="font-bold text-[#f5efe1]">{tpl.name}</div>
                          <div className="text-[13px] text-[#94a3b8]">{tpl.desc}</div>
                          {hired?.equippedWeapon && <div className="text-xs text-[#38bdf8]">Arma: {hired.equippedWeapon.name}</div>}
                        </div>
                        {hired ? (
                          <span className="text-[#4ade80] font-bold">Activo</span>
                        ) : (
                          <button
                            type="button"
                            disabled={player.berries < tpl.costBerries || player.allies.length >= 2}
                            onClick={() => props.onRecruitAlly(role)}
                            className="px-3 py-1.5 rounded bg-[#15803d] text-white font-bold disabled:opacity-35 cursor-pointer"
                          >
                            Reclutar ฿{tpl.costBerries}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* MAPA MUNDI POR ZONAS (M) */}
          {tab === 'mapa' && (
            <div className="space-y-4">
              <div className="text-[13px] text-[#7dd3fc] flex flex-wrap items-center justify-between gap-2">
                <span>
                  El mundo está dividido en <span className="text-[#86efac] font-bold">Zonas Seguras (solo NPCs)</span> y <span className="text-[#fca5a5] font-bold">Zonas de Combate (solo enemigos)</span> conectadas por portales.
                </span>
                <span className="font-mono-num text-[#fde047] font-bold">Tu Nv.{player.level} · Poder {playerPower.toLocaleString('es-ES')}</span>
              </div>

              <div className="overflow-x-auto pb-1">
                <div className="flex items-center gap-1.5 min-w-[980px] rounded-lg border border-white/15 bg-[#07263a] p-2.5">
                  {ZONES.map((z, idx) => {
                    const locked = player.level < z.minLevel;
                    const isHere = player.zoneId === z.id;
                    return (
                      <React.Fragment key={z.id}>
                        <button
                          type="button"
                          onClick={() => {
                            props.onTravel(z.id);
                            if (!locked) onClose();
                          }}
                          className={`min-w-[106px] px-2.5 py-2 rounded border text-center cursor-pointer transition hover:brightness-110 ${
                            isHere
                              ? 'border-[#fde047] ring-2 ring-[#fde047]/60'
                              : locked
                                ? 'border-[#ef4444]/60 opacity-70'
                                : z.id === 'mar_abierto'
                                  ? 'border-[#38bdf8]/65'
                                  : z.isSafeZone
                                    ? 'border-[#4ade80]/50'
                                    : 'border-[#fb923c]/50'
                          }`}
                          style={{
                            backgroundColor:
                              z.id === 'mar_abierto' ? '#0c2a42' : z.isSafeZone ? '#0c2f24' : '#2a161b',
                          }}
                        >
                          <div className="text-[11.5px] font-bold text-white truncate max-w-[116px]">{z.name.split(' · ')[0]}</div>
                          <div
                            className={`text-[11px] font-bold ${
                              z.id === 'mar_abierto'
                                ? 'text-[#7dd3fc]'
                                : z.isSafeZone
                                  ? 'text-[#86efac]'
                                  : 'text-[#fca5a5]'
                            }`}
                          >
                            {z.id === 'mar_abierto' ? 'MAR / BARCO' : z.isSafeZone ? 'SEGURA' : z.levelRange}
                          </div>
                          {locked && <div className="text-[11px] text-[#f87171] font-mono-num">Nv.{z.minLevel}</div>}
                        </button>
                        {idx < ZONES.length - 1 && (
                          <span className="text-[#38bdf8] text-sm font-black shrink-0">⇄</span>
                        )}
                      </React.Fragment>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {ZONES.map((z) => {
                  const locked = player.level < z.minLevel;
                  const isHere = player.zoneId === z.id;
                  const okPower = z.isSafeZone || z.minPower === 0 || playerPower >= z.minPower;
                  return (
                    <button
                      type="button"
                      key={z.id}
                      onClick={() => {
                        props.onTravel(z.id);
                        if (!locked) onClose();
                      }}
                      className={`text-left rounded-lg border bg-[#0a1420] p-3 cursor-pointer flex flex-col gap-1.5 transition ${
                        isHere
                          ? 'border-[#fde047] bg-[#162334]'
                          : locked
                            ? 'border-[#ef4444]/55 hover:border-[#f87171]'
                            : z.id === 'mar_abierto'
                              ? 'border-[#38bdf8]/55 bg-[#091f33] hover:border-[#7dd3fc]'
                              : z.isSafeZone
                                ? 'border-[#4ade80]/35 hover:border-[#4ade80]'
                                : 'border-[#fb923c]/40 hover:border-[#fbbf24]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className={`font-display font-bold flex items-center gap-1.5 ${z.id === 'mar_abierto' ? 'text-[#7dd3fc]' : 'text-[#fbbf24]'}`}>
                            {z.name}
                            {isHere && <span className="text-[11.5px] text-[#fde047] font-sans">(Aquí)</span>}
                          </div>
                          <div className="text-xs text-[#94a3b8]">
                            {z.id === 'mar_abierto'
                              ? 'Ruta de Barcos · Rey Marino y Piratas'
                              : z.isSafeZone
                                ? `Zona Segura · ${z.npcs.length} NPCs`
                                : `${z.levelRange} · ${QUESTS.filter((q) => q.zoneId === z.id).length} misiones`}
                          </div>
                        </div>
                        <span
                          className={`px-1.5 py-0.5 rounded font-mono-num text-[11.5px] font-bold shrink-0 ${
                            locked
                              ? 'bg-[#450a0a] text-[#fca5a5]'
                              : z.id === 'mar_abierto'
                                ? 'bg-[#0c4a6e] text-[#bae6fd]'
                                : z.isSafeZone
                                  ? 'bg-[#052e16] text-[#86efac]'
                                  : okPower
                                    ? 'bg-[#052e16] text-[#86efac]'
                                    : 'bg-[#7c2d12] text-[#fed7aa]'
                          }`}
                        >
                          {locked ? `Requiere Nv.${z.minLevel}` : z.id === 'mar_abierto' ? 'Mar Abierto' : z.isSafeZone ? 'Segura' : okPower ? 'Combate' : 'Poder bajo'}
                        </span>
                      </div>
                      {!z.isSafeZone && z.id !== 'mar_abierto' && (
                        <div className="text-xs font-mono-num text-[#cbd5e1]">
                          Poder rec.: <span className={okPower ? 'text-[#4ade80] font-bold' : 'text-[#fb923c] font-bold'}>{z.minPower.toLocaleString('es-ES')}</span>
                        </div>
                      )}
                      <p className="text-xs text-[#94a3b8] line-clamp-2 leading-snug">{z.lore}</p>
                    </button>
                  );
                })}
              </div>

              <div className="rounded-lg border border-[#ef4444]/40 bg-[#2a1215] p-3 flex flex-wrap justify-between items-center gap-3">
                <div>
                  <div className="font-bold text-[#fca5a5]">Evento Mundial: Rey Marino</div>
                  <div className="text-[13px] text-[#cbd5e1]">
                    {props.seaKingActive ? '¡Activo ahora en Mar Abierto (Ruta de Barcos)!' : `Próxima aparición en Mar Abierto en ${Math.floor(props.seaKingTimerSec / 60)}m ${props.seaKingTimerSec % 60}s`}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => { props.onTravel('mar_abierto'); onClose(); }}
                    className="px-3 py-1.5 rounded bg-[#0284c7] hover:bg-[#0369a1] text-white font-bold cursor-pointer"
                  >
                    Zarpar a Mar Abierto
                  </button>
                  <button
                    type="button"
                    onClick={() => { props.onSpawnSeaKing(); onClose(); }}
                    className="px-3 py-1.5 rounded bg-[#b91c1c] hover:bg-[#991b1b] text-white font-bold cursor-pointer"
                  >
                    Invocar Rey Marino Ahora
                  </button>
                </div>
              </div>

              <div className="rounded-lg border border-[#a78bfa]/45 bg-[#1b1230] p-3 flex flex-wrap justify-between items-center gap-3">
                <div>
                  <div className="font-bold text-[#ddd6fe]">Evento Salvaje: Árbol de Fruta del Diablo</div>
                  <div className="text-[13px] text-[#cbd5e1]">
                    {props.wildFruitActive
                      ? `¡Una fruta brotó en ${props.wildFruitZoneName || 'alguna isla'}! Encuéntrala bajo el árbol brillante.`
                      : `Próximo brote en ${Math.floor((props.wildFruitTimerSec ?? 600) / 60)}m ${(props.wildFruitTimerSec ?? 600) % 60}s`}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => { props.onSpawnWildFruit?.(); onClose(); }}
                  className="px-3 py-1.5 rounded bg-[#7c3aed] hover:bg-[#6d28d9] text-white font-bold cursor-pointer"
                >
                  Hacer Brotar Fruta Ahora
                </button>
              </div>
            </div>
          )}

          {/* DESPERTAR DE FRUTAS (SABIO VEGAPUNK) */}
          {tab === 'despertar' && (() => {
            const fid = player.devilFruit;
            const df = fid ? DEVIL_FRUITS[fid] : null;
            const awk = fid ? AWAKENINGS[fid] : null;
            const okLevel = player.level >= AWAKENING_REQ_LEVEL;
            const okFruit = Boolean(fid);
            const okStone = awakeningStones >= 1;
            const okBerries = player.berries >= AWAKENING_REQ_BERRIES;
            const canRitual = okLevel && okFruit && okStone && okBerries && !isCurrentFruitAwakened;

            return (
              <div className="space-y-4">
                <div className="rounded-xl border border-[#38bdf8]/45 bg-[#0a1c2e] p-4 flex flex-col md:flex-row gap-4 justify-between items-start md:items-center">
                  <div className="space-y-1">
                    <div className="font-display font-bold text-[#67e8f9] text-sm flex items-center gap-1.5">
                      <Crown className="w-4 h-4 text-[#fde047]" />
                      Sabio Vegapunk · Ritual de Despertar (Awakening)
                    </div>
                    <p className="text-[13px] text-[#cbd5e1]">
                      Despierta tu Fruta del Diablo para potenciar K y L (+45% daño) y desbloquear su Definitiva / Transformación en la tecla <span className="font-bold text-[#fde047]">[Z]</span>.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={!canRitual}
                    onClick={props.onAwakenFruit}
                    className="px-4 py-2.5 rounded-lg bg-[#d4a24c] text-[#091522] font-display font-bold text-xs disabled:opacity-35 cursor-pointer shrink-0 hover:brightness-110 transition"
                  >
                    {isCurrentFruitAwakened ? 'FRUTA YA [DESPERTADA]' : 'Completar Ritual'}
                  </button>
                </div>

                {/* Requisitos */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 text-[13px]">
                  <div className={`rounded-lg border p-2.5 ${okLevel ? 'border-[#4ade80]/60 bg-[#052e16]/50' : 'border-white/10 bg-[#08101a]'}`}>
                    <div className="text-xs text-[#94a3b8]">Nivel Requerido</div>
                    <div className={`font-mono-num font-bold ${okLevel ? 'text-[#4ade80]' : 'text-[#fca5a5]'}`}>
                      {player.level} / {AWAKENING_REQ_LEVEL}
                    </div>
                  </div>
                  <div className={`rounded-lg border p-2.5 ${okFruit ? 'border-[#4ade80]/60 bg-[#052e16]/50' : 'border-white/10 bg-[#08101a]'}`}>
                    <div className="text-xs text-[#94a3b8]">Fruta Equipada</div>
                    <div className={`font-bold truncate ${okFruit ? 'text-[#4ade80]' : 'text-[#fca5a5]'}`}>
                      {df ? df.name : 'Ninguna'}
                    </div>
                  </div>
                  <div className={`rounded-lg border p-2.5 ${okStone ? 'border-[#4ade80]/60 bg-[#052e16]/50' : 'border-white/10 bg-[#08101a]'}`}>
                    <div className="text-xs text-[#94a3b8]">Piedra de Despertar</div>
                    <div className={`font-mono-num font-bold ${okStone ? 'text-[#4ade80]' : 'text-[#fca5a5]'}`}>
                      {awakeningStones} / 1
                    </div>
                  </div>
                  <div className={`rounded-lg border p-2.5 ${okBerries ? 'border-[#4ade80]/60 bg-[#052e16]/50' : 'border-white/10 bg-[#08101a]'}`}>
                    <div className="text-xs text-[#94a3b8]">Berries</div>
                    <div className={`font-mono-num font-bold ${okBerries ? 'text-[#4ade80]' : 'text-[#fca5a5]'}`}>
                      ฿ {player.berries.toLocaleString('es-ES')} / 500k
                    </div>
                  </div>
                </div>

                {/* Vista previa de la fruta actual */}
                {awk && df && (
                  <div className="rounded-xl border border-[#fbbf24]/50 bg-[#121c2a] p-3.5 flex items-start gap-3">
                    <FruitIconCanvas fruitId={df.id} size={48} className="shrink-0" />
                    <div className="space-y-1 text-[13px]">
                      <div className="font-display font-bold text-[#fde047] flex items-center gap-1.5">
                        {df.name} [{awk.tag}]
                        {isCurrentFruitAwakened && <span className="text-xs font-sans font-black text-[#4ade80]">[DESPERTADA]</span>}
                      </div>
                      <div className="text-[#cbd5e1]"><span className="text-[#38bdf8] font-bold">K / L:</span> {awk.skillUpgradeDesc}</div>
                      <div className="text-[#cbd5e1]"><span className="text-[#fde047] font-bold">Definitiva [Z]:</span> {awk.zName} — {awk.zDesc}</div>
                      <div className="text-[#94a3b8]"><span className="text-[#c084fc] font-bold">Sprite 2D:</span> {awk.visualDesc}</div>
                    </div>
                  </div>
                )}

                {/* Catálogo compacto de Evoluciones */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {FRUIT_ORDER.map((id) => {
                    const a = AWAKENINGS[id];
                    const done = Boolean(player.awakenedFruits?.includes(id));
                    return (
                      <div key={id} className={`rounded-lg border p-2.5 flex items-start gap-2.5 ${done ? 'border-[#fbbf24] bg-[#2a2009]/55' : 'border-white/10 bg-[#08101a]'}`}>
                        <FruitIconCanvas fruitId={id} size={30} className="shrink-0" />
                        <div className="min-w-0 text-xs space-y-0.5">
                          <div className="font-bold flex items-center gap-1" style={{ color: a.accentColor }}>
                            {done && <Crown className="w-3 h-3 text-[#fde047]" />}
                            {DEVIL_FRUITS[id].name} [{a.tag}]
                          </div>
                          <div className="text-[#fde047] font-semibold">Z: {a.zName}</div>
                          <div className="text-[#94a3b8]">{a.skillUpgradeDesc}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          {/* GUARDADO JSON */}
          {tab === 'guardado' && (
            <div className="space-y-3 max-w-xl">
              <div className="text-xs text-[#4ade80]">Guardado automático activo en localStorage.</div>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={props.onExportJson} className="px-3.5 py-2 rounded bg-[#d4a24c] text-[#091522] font-bold flex items-center gap-1.5 cursor-pointer">
                  <Download className="w-4 h-4" /> Exportar JSON
                </button>
                <button type="button" onClick={props.onBackMenu} className="px-3.5 py-2 rounded bg-white/10 text-white cursor-pointer">
                  Volver al Menú Principal
                </button>
              </div>
              <textarea
                value={importTxt}
                onChange={(e) => setImportTxt(e.target.value)}
                placeholder="Pega JSON aquí para restaurar partida..."
                className="w-full h-24 rounded bg-[#09121c] border border-white/15 p-2 font-mono text-[13px]"
              />
              <button
                type="button"
                onClick={() => {
                  if (importTxt.trim()) props.onImportJson(importTxt.trim());
                }}
                className="px-4 py-1.5 rounded bg-[#0e7490] text-white font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" /> Importar JSON
              </button>
            </div>
          )}
        </div>
      </div>
      {hoveredItem && (
        <ItemTooltipOverlay
          item={hoveredItem.item}
          player={player}
          isEquipped={hoveredItem.isEquipped}
          pos={hoveredItem.pos}
        />
      )}
    </div>
  );
};
