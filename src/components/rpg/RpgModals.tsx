import React, { useEffect, useRef, useState } from 'react';
import {
  Anchor,
  Backpack,
  Crown,
  Download,
  Flame,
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
  ARMADURA_STAGES,
  AWAKENINGS,
  AWAKENING_REQ_BERRIES,
  AWAKENING_REQ_LEVEL,
  BOUNTY_RANKS,
  CLASSES,
  DEVIL_FRUITS,
  DISCIPLE_CLASSES,
  DISCIPLE_EQUIP_SLOTS,
  DISCIPLE_SKILLS,
  DISCIPLE_TIER_META,
  FRUIT_ORDER,
  INV_MAX,
  ITEM_TEMPLATES,
  KRAKEN_MATERIAL_IDS,
  KNOCK_UP_STREAM_MAX_X,
  KNOCK_UP_STREAM_MIN_X,
  MAX_PLAYER_LEVEL,
  MAX_SKILL_LEVEL,
  MYTHIC_RECIPES,
  PETS,
  QUESTS,
  RARITY_COLORS,
  RARITY_NAMES,
  SACRED_RECIPES,
  SHIP_TIERS,
  SHOP_IDS,
  SKILL_REQ_LEVELS,
  SLOT_NAMES,
  WORLD_WIDTH,
  COMBAT_ZONES,
  ZONES,
  computeDerived,
  computeDiscipleDerived,
  computePower,
  discipleEquipSlotFromItemSlot,
  ENEMIES,
  formatPowerCompact,
  getArmaduraProgress,
  getBountyRank,
  getDiscipleGearReqOk,
  getDiscipleUpgradeCost,
  getSkillMultipliers,
  getSkillProgress,
  getTotalStats,
  ISLAND_PROGRESSION,
  ZONE_MAP,
  getIslandQuestProgress,
  getZoneUnlockStatus,
  formatFruitBonusStats,
  skillMasteryReq,
  skillUpgradeCost,
  upgradeConfig,
} from '../../rpg/data';
import { drawDevilFruitIcon } from '../../rpg/sprites';
import { drawChibiPlayer, drawDiscipleSprite } from '../../rpg/pixelSprites';
import { ItemIconCanvas } from './ItemIconCanvas';
import { InspectableItem, ItemTooltipOverlay, getShortEquipSummary } from './ItemTooltipCard';
import { WorldMapChart } from './WorldMapChart';
import { classifySkillVfx, getMasteryVisualPalette } from '../../rpg/skillVfx';
import {
  BaseStats,
  DevilFruitId,
  DiscipleEquipSlot,
  DiscipleMode,
  DiscipleState,
  DiscipleStats,
  EquipSlot,
  HudState,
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

const DisciplePreviewCanvas: React.FC<{
  disciple: DiscipleState;
  hakiActive?: boolean;
  furiaActive?: boolean;
  phoenixActive?: boolean;
}> = ({ disciple, hakiActive, furiaActive, phoenixActive }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    let raf = 0;
    const start = performance.now();
    const loop = (now: number) => {
      const t = (now - start) / 1000;
      ctx.clearRect(0, 0, c.width, c.height);
      const dd = computeDiscipleDerived(disciple, hakiActive, furiaActive);
      const cyc = t % 3.2;
      const isSwinging = cyc > 2.45 && cyc < 2.95;
      const swingProg = isSwinging ? (cyc - 2.45) / 0.5 : 0;
      const showPhoenix = Boolean(disciple.devilFruit === 'tori' && (phoenixActive || cyc > 1.35 && cyc < 2.4));
      drawDiscipleSprite(ctx, {
        name: disciple.name,
        classType: disciple.classType,
        tier: disciple.tier || 'NORMAL',
        x: c.width / 2,
        y: c.height - 18,
        facing: 1,
        moving: cyc > 0.65 && cyc < 1.85,
        swinging: isSwinging,
        swingProgress: swingProg,
        hpRatio: dd.maxHp > 0 ? disciple.hp / dd.maxHp : 1,
        time: t,
        hakiActive,
        furiaActive,
        devilFruit: disciple.devilFruit || null,
        phoenixActive: showPhoenix,
        equipment: disciple.equipment,
      });
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [disciple, hakiActive, furiaActive, phoenixActive]);
  return <canvas ref={ref} width={164} height={144} className="block mx-auto" />;
};

function getRarityBoxStyle(rarity: import('../../rpg/types').Rarity | undefined) {
  if (!rarity) return { borderColor: 'rgba(255,255,255,0.12)' };
  const c = RARITY_COLORS[rarity];
  if (rarity === 'tesoro_sagrado') {
    return {
      borderColor: '#fef08a',
      boxShadow: 'inset 0 0 18px rgba(34,211,238,0.18), 0 0 14px rgba(254,240,138,0.34)',
    };
  }
  if (rarity === 'mitico') {
    return {
      borderColor: '#fb7185',
      boxShadow: 'inset 0 0 14px rgba(244,63,94,0.18), 0 0 12px rgba(251,146,60,0.28)',
    };
  }
  if (rarity === 'legendario') {
    return {
      borderColor: '#fbbf24',
      boxShadow: '0 0 10px rgba(251,191,36,0.22)',
    };
  }
  if (rarity === 'epico') {
    return {
      borderColor: c,
      boxShadow: '0 0 8px rgba(192,132,252,0.18)',
    };
  }
  return { borderColor: c };
}

const PlayerPreviewCanvas: React.FC<{
  player: PlayerData;
  isFruitAwakened?: boolean;
}> = ({ player, isFruitAwakened }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    let raf = 0;
    const start = performance.now();
    const loop = (now: number) => {
      const t = (now - start) / 1000;
      ctx.clearRect(0, 0, c.width, c.height);
      // Soft ocean showcase spotlight beneath feet
      const sg = ctx.createRadialGradient(c.width / 2, c.height - 24, 6, c.width / 2, c.height - 24, 58);
      sg.addColorStop(0, 'rgba(56,189,248,0.22)');
      sg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = sg;
      ctx.fillRect(0, 0, c.width, c.height);

      const cyc = t % 3.6;
      const isSwinging = cyc > 2.75 && cyc < 3.25;
      const swingTimer = isSwinging ? Math.max(0.01, (3.25 - cyc) * 0.56) : 0;
      drawChibiPlayer(ctx, player, {
        x: c.width / 2,
        y: c.height - 20,
        facing: 1,
        walkPhase: t * 8,
        moving: cyc > 0.8 && cyc < 2.0,
        vy: 0,
        squashX: 1,
        squashY: 1,
        swingTimer,
        combo: 1,
        invulnTimer: 0,
        armaduraActive: false,
        observacionCharges: 0,
        awakened: false,
        fruitAwakened: Boolean(isFruitAwakened),
        zActiveFruit: null,
        inWater: false,
        groundY: c.height - 20,
        time: t,
      });
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [player, isFruitAwakened]);
  return <canvas ref={ref} width={176} height={138} className="block mx-auto" />;
};

interface Props {
  tab: ModalTab;
  activeNpcRole?: import('../../rpg/types').NpcDef['role'] | null;
  onChangeTab: (t: ModalTab) => void;
  onClose: () => void;
  player: PlayerData;
  playerX: number;
  seaKingActive: boolean;
  seaKingTimerSec: number;
  seaKingZoneId?: ZoneId;
  seaKingZoneName?: string;
  wildFruitActive?: boolean;
  wildFruitZoneName?: string;
  wildFruitTimerSec?: number;
  onSpendStat: (s: keyof BaseStats) => void;
  onUpgradeSkill: (skillId: string) => void;
  onEquip: (it: ItemInstance) => void;
  onUse: (it: ItemInstance) => void;
  onSell: (it: ItemInstance) => void;
  onUpgrade: (slot: EquipSlot, useProtector: boolean, stoneKind?: 'piedra_mejora' | 'piedra_mejora_2' | 'piedra_mejora_3') => void;
  onBuy: (tplId: string) => void;
  onClaimQuest: (questId?: string) => void;
  onSelectQuest: (questId: string) => void;
  onClaimDaily: () => void;
  onNewDaily: () => void;
  onBuyShip: (tier: ShipTier) => void;
  onToggleShip: () => void;
  onBuyPet: (id: PetId) => void;
  onSelectPet: (id: PetId | null) => void;
  onUnlockHaki: () => void;
  onAwakenFruit: () => void;
  onSetDiscipleMode: (mode: DiscipleMode) => void;
  onUpgradeDiscipleStat: (stat: keyof DiscipleStats) => void;
  onFeedDisciple: (it: ItemInstance) => void;
  onEquipToDisciple: (it: ItemInstance) => void;
  onUnequipFromDisciple: (slot: DiscipleEquipSlot) => void;
  onActivateDuoFusion: () => void;
  onToggleDiscipleAutoStat: () => void;
  onFeedFruitToDisciple: (it: ItemInstance) => void;
  discipleHud?: HudState['disciple'];
  onEnterRaid?: () => void;
  onCraftMythic?: (recipeId: string) => void;
  onCraftSacred?: (recipeId: string) => void;
  cloudAccount?: { uid: string; nameKey: string; displayName: string } | null;
  cloudSaveStatus?: 'idle' | 'saving' | 'saved' | 'error';
  onSaveCloudNow?: () => void;
  onLogoutAccount?: () => void;
  onExportJson: () => void;
  onImportJson: (txt: string) => void;
  onBackMenu: () => void;
}

const SLOTS: EquipSlot[] = ['arma', 'sombrero', 'abrigo', 'pantalon', 'botas', 'amuleto'];

export const RpgModals: React.FC<Props> = (props) => {
  const { tab, onChangeTab, onClose, player } = props;
  const [upgSlot, setUpgSlot] = useState<EquipSlot>('arma');
  const [forgeMode, setForgeMode] = useState<'refinar' | 'mitico' | 'sagrado'>('refinar');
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
    if (tab === 'misiones') {
      const activeQ = player.activeQuestId ? QUESTS.find((q) => q.id === player.activeQuestId) : null;
      if (activeQ && COMBAT_ZONES.some((z) => z.id === activeQ.zoneId)) {
        setQuestZoneId(activeQ.zoneId);
      }
    }
  }, [tab, player.activeQuestId]);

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

  const isNpcRoleForTab = (id: ModalTab): boolean => {
    const r = props.activeNpcRole;
    if (id === 'misiones') return r === 'misiones' || r === 'tablon';
    if (id === 'herrero') return r === 'herrero';
    if (id === 'tienda') return r === 'tienda';
    if (id === 'astillero') return r === 'astillero';
    if (id === 'despertar') return r === 'vegapunk';
    if (id === 'raid') return r === 'raid';
    return true;
  };

  const allTabs: { id: ModalTab; label: string; icon: React.ReactNode }[] = [
    { id: 'inventario', label: 'Mochila (B)', icon: <Backpack className="w-3.5 h-3.5" /> },
    { id: 'stats', label: 'Stats (C)', icon: <Shield className="w-3.5 h-3.5" /> },
    { id: 'habilidades', label: 'Habilidades (V)', icon: <Swords className="w-3.5 h-3.5" /> },
    { id: 'despertar', label: 'Despertar', icon: <Crown className="w-3.5 h-3.5" /> },
    { id: 'herrero', label: 'Herrero', icon: <Hammer className="w-3.5 h-3.5" /> },
    { id: 'raid', label: 'Raid (Ace)', icon: <Flame className="w-3.5 h-3.5" /> },
    { id: 'misiones', label: 'Misiones', icon: <ScrollText className="w-3.5 h-3.5" /> },
    { id: 'tienda', label: 'Tienda', icon: <ShoppingBag className="w-3.5 h-3.5" /> },
    { id: 'astillero', label: 'Barco', icon: <Anchor className="w-3.5 h-3.5" /> },
    { id: 'mascotas', label: 'Mascotas', icon: <PawPrint className="w-3.5 h-3.5" /> },
    { id: 'grumete', label: 'Grumete', icon: <Sparkles className="w-3.5 h-3.5" /> },
    { id: 'mapa', label: 'Mapa (M)', icon: <Map className="w-3.5 h-3.5" /> },
    { id: 'guardado', label: 'Guardado', icon: <Download className="w-3.5 h-3.5" /> },
  ];
  const tabs = allTabs.filter((t) => isNpcRoleForTab(t.id));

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
                <div className="rounded-xl border border-white/15 bg-gradient-to-b from-[#0b1929] to-[#060f19] p-2 text-center">
                  <PlayerPreviewCanvas player={player} isFruitAwakened={isCurrentFruitAwakened} />
                  <div className="text-[11px] font-semibold text-[#94a3b8] -mt-1">
                    Vista en vivo · {CLASSES[player.classId].name}
                  </div>
                </div>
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
                      style={getRarityBoxStyle(it?.rarity)}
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
                          {it && it.levelReq > player.level && (
                            <div className="text-[10px] font-bold text-[#f87171]">Req. Nv.{it.levelReq}</div>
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
                        style={getRarityBoxStyle(it.rarity)}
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
                            {it.levelReq > 1 && (
                              <div
                                className={`text-[10.5px] font-mono-num font-bold mt-0.5 ${
                                  player.level >= it.levelReq ? 'text-[#86efac]' : 'text-[#f87171]'
                                }`}
                              >
                                Req. Nv.{it.levelReq}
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
                            const tooLowLvl = Boolean(it.levelReq && player.level < it.levelReq);
                            const wrongClass = Boolean(it.slot === 'arma' && it.classReq && it.classReq !== player.classId);
                            const blocked = tooLowLvl || wrongClass;
                            return (
                              <button
                                type="button"
                                disabled={blocked}
                                title={
                                  tooLowLvl
                                    ? `Requiere Nivel ${it.levelReq} (eres Nv.${player.level})`
                                    : wrongClass && it.classReq
                                      ? `Exclusivo de ${CLASSES[it.classReq].name}`
                                      : 'Equipar objeto'
                                }
                                onClick={() => props.onEquip(it)}
                                className={`py-0.5 rounded text-[11px] font-bold ${
                                  blocked
                                    ? 'bg-white/10 text-[#f87171] cursor-not-allowed opacity-75'
                                    : 'bg-[#d4a24c] text-[#091522] cursor-pointer'
                                }`}
                              >
                                {tooLowLvl
                                  ? `Req. Nv.${it.levelReq}`
                                  : wrongClass && it.classReq
                                    ? `Solo ${CLASSES[it.classReq].name}`
                                    : 'Equipar'}
                              </button>
                            );
                          })()}
                          {it.kind === 'equipo' && player.disciple && discipleEquipSlotFromItemSlot(it.slot) && (() => {
                            const req = getDiscipleGearReqOk(player.disciple, it);
                            return (
                              <button
                                type="button"
                                disabled={!req.ok}
                                title={req.reason || `Equipar en ${player.disciple.name}`}
                                onClick={() => props.onEquipToDisciple(it)}
                                className={`py-0.5 rounded text-[10.5px] font-bold truncate px-1 ${
                                  req.ok
                                    ? 'bg-[#0369a1] text-white cursor-pointer hover:brightness-110'
                                    : 'bg-white/5 text-[#64748b] cursor-not-allowed'
                                }`}
                              >
                                Dar a Grumete
                              </button>
                            );
                          })()}
                          {it.kind === 'fruta' && player.disciple && (
                            <button
                              type="button"
                              title={`Dar ${it.name} a ${player.disciple.name}`}
                              onClick={() => props.onFeedFruitToDisciple(it)}
                              className="py-0.5 rounded text-[10.5px] font-bold truncate px-1 bg-[#6d28d9] text-white cursor-pointer hover:brightness-110"
                            >
                              Dar a {player.disciple.name}
                            </button>
                          )}
                          {(it.kind === 'pocion_hp' ||
                            it.kind === 'pocion_mp' ||
                            it.kind === 'fruta' ||
                            it.kind === 'plano_maxim' ||
                            it.kind === 'piedra_despertar' ||
                            it.kind === 'contrato_grumete' ||
                            it.kind === 'contrato_legendario_d' ||
                            it.kind === 'contrato_legendario_haki' ||
                            it.kind === 'brazalete_vinculo' ||
                            it.kind === 'comida_grumete') && (() => {
                              const tooLowLvl = Boolean(it.levelReq && player.level < it.levelReq);
                              return (
                                <button
                                  type="button"
                                  disabled={tooLowLvl}
                                  onClick={() => props.onUse(it)}
                                  className={`py-0.5 rounded text-[11.5px] font-bold ${
                                    tooLowLvl
                                      ? 'bg-white/10 text-[#f87171] cursor-not-allowed opacity-75'
                                      : 'bg-[#0e7490] text-white cursor-pointer'
                                  }`}
                                >
                                  {tooLowLvl
                                    ? `Req. Nv.${it.levelReq}`
                                    : it.kind === 'fruta'
                                      ? 'Comer'
                                      : it.kind === 'plano_maxim'
                                        ? 'Construir'
                                        : it.kind === 'piedra_despertar'
                                          ? 'Despertar'
                                          : it.kind === 'contrato_grumete' ||
                                              it.kind === 'contrato_legendario_d' ||
                                              it.kind === 'contrato_legendario_haki'
                                            ? 'Reclutar'
                                            : it.kind === 'brazalete_vinculo'
                                                ? 'Fusionar'
                                                : it.kind === 'comida_grumete'
                                                  ? 'Alimentar'
                                                  : 'Usar'}
                                </button>
                              );
                            })()}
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
                {(() => {
                  const hProg = getArmaduraProgress(player.armaduraXp);
                  const hDef = hProg.stageDef;
                  return (
                    <div className="rounded-lg border border-[#a855f7]/55 bg-gradient-to-br from-[#190a2b] via-[#0d0e1f] to-[#0a1420] p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 font-display font-bold text-[#d8b4fe]">
                          <Sparkles className="w-4 h-4 text-[#c084fc]" />
                          Haki (Maestro Ray · Nv. 25)
                        </div>
                        {player.hakiUnlocked && (
                          <span className="text-[11px] font-mono-num font-bold px-2 py-0.5 rounded bg-[#581c87]/70 border border-[#c084fc]/60 text-[#f0abfc]">
                            Etapa {hDef.roman} · Nv.{hProg.level}/100
                          </span>
                        )}
                      </div>

                      {player.hakiUnlocked ? (
                        <div className="space-y-2.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-bold text-[#e879f9]">
                              Armadura (H): {hDef.name}
                            </span>
                            <span className="text-[#c084fc] font-semibold">
                              {hDef.coverageLabel}
                            </span>
                          </div>
                          <div className="space-y-1">
                            <div className="h-2.5 w-full rounded-full bg-black/60 border border-[#a855f7]/35 overflow-hidden">
                              <div
                                className="h-full bg-gradient-to-r from-[#7e22ce] via-[#a855f7] to-[#e879f9] transition-all"
                                style={{ width: `${hProg.pctToNextStage}%` }}
                              />
                            </div>
                            <div className="flex justify-between text-[11px] font-mono-num text-[#cbd5e1]">
                              <span>
                                {hProg.isMaxLevel
                                  ? '¡Maestría máxima alcanzada!'
                                  : `XP etapa: ${hProg.xpInStage.toLocaleString('es-ES')} / ${hProg.xpForNextStage.toLocaleString('es-ES')}`}
                              </span>
                              <span className="text-[#e879f9] font-bold">{hProg.pctToNextStage}%</span>
                            </div>
                          </div>
                          <div className="grid grid-cols-2 gap-1.5 text-[11.5px] bg-black/35 rounded p-2 border border-white/10">
                            <span className="text-[#e9d5ff]">Daño: <strong className="text-[#fde047]">+{Math.round((hDef.dmgMult - 1) * 100)}%</strong></span>
                            <span className="text-[#e9d5ff]">Defensa: <strong className="text-[#86efac]">-{Math.round(hDef.dmgReduction * 100)}% rec.</strong></span>
                            <span className="text-[#e9d5ff]">Rompe Guardia: <strong className="text-[#7dd3fc]">x{hDef.guardBreakMult.toFixed(2)}</strong></span>
                            <span className="text-[#e9d5ff]">Pen. Def: <strong className="text-[#f0abfc]">+{Math.round(hDef.defPen * 100)}%</strong></span>
                          </div>
                          <div className="space-y-1 pt-1 border-t border-white/10">
                            <div className="text-[10.5px] uppercase tracking-wider text-[#94a3b8] font-bold">
                              Evolución de Armadura (entrena peleando con H activo)
                            </div>
                            {ARMADURA_STAGES.map((st) => {
                              const unlocked = hProg.stage >= st.stage;
                              const isCurrent = hProg.stage === st.stage;
                              return (
                                <div
                                  key={st.stage}
                                  className={`flex items-center justify-between text-[11px] px-2 py-1 rounded ${
                                    isCurrent
                                      ? 'bg-[#581c87]/55 border border-[#c084fc]/60 text-white font-semibold'
                                      : unlocked
                                        ? 'text-[#d8b4fe]/90'
                                        : 'text-[#64748b]'
                                  }`}
                                >
                                  <span>{st.roman}. {st.name} · {st.coverageLabel}</span>
                                  <span className="font-mono-num shrink-0 ml-2">+{Math.round((st.dmgMult - 1) * 100)}% / -{Math.round(st.dmgReduction * 100)}%</span>
                                </div>
                              );
                            })}
                          </div>
                          <p className="text-[11.5px] text-[#7dd3fc] pt-1 border-t border-white/10">
                            Observación (G): Esquiva automáticamente 3 ataques.
                          </p>
                        </div>
                      ) : (
                        <>
                          <p className="text-[13px] text-[#cbd5e1]">
                            Armadura (H): Comienza imbuyendo solo tu arma (+12% daño, -5% daño rec.) y evoluciona entrenando hasta Cuerpo Completo (Koka) y Ryuo Púrpura.<br />
                            Observación (G): Esquiva automáticamente 3 ataques.
                          </p>
                          {props.activeNpcRole === 'ray' ? (
                            <button
                              type="button"
                              disabled={player.level < 25}
                              onClick={props.onUnlockHaki}
                              className="px-3 py-1.5 rounded bg-[#9333ea] text-white font-bold disabled:opacity-40 cursor-pointer"
                            >
                              {player.level >= 25 ? 'Entrenar con Maestro Ray' : `Requiere Nivel 25 (actual ${player.level})`}
                            </button>
                          ) : (
                            <div className="rounded border border-[#a855f7]/35 bg-[#1e1033]/70 px-3 py-2 text-xs text-[#d8b4fe] font-semibold">
                              Visita y habla [E] con <strong className="text-white">Maestro Ray</strong> en Villa Payaso · Puerto (Nv.25+) para desbloquear el Haki.
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  );
                })()}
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

          {/* HERRERO (+1..+15 & FORJA MÍTICA RAID) */}
          {tab === 'herrero' && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setForgeMode('refinar')}
                  className={`px-3.5 py-2 rounded-lg border text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                    forgeMode === 'refinar'
                      ? 'bg-[#d4a24c] text-[#091522] border-[#fbbf24]'
                      : 'bg-[#0a1420] text-[#cbd5e1] border-white/15 hover:border-[#fbbf24]/50'
                  }`}
                >
                  <Hammer className="w-3.5 h-3.5" /> Refinar (+1 a +15)
                </button>
                <button
                  type="button"
                  onClick={() => setForgeMode('mitico')}
                  className={`px-3.5 py-2 rounded-lg border text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                    forgeMode === 'mitico'
                      ? 'bg-[#fb7185] text-[#1f050d] border-[#fda4af]'
                      : 'bg-[#0a1420] text-[#fda4af] border-[#fb7185]/40 hover:border-[#fb7185]'
                  }`}
                >
                  <Flame className="w-3.5 h-3.5" /> Forja Mítica (Raid)
                </button>
                <button
                  type="button"
                  onClick={() => setForgeMode('sagrado')}
                  className={`px-3.5 py-2 rounded-lg border text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                    forgeMode === 'sagrado'
                      ? 'bg-[#fef08a] text-[#1c1402] border-[#fde047]'
                      : 'bg-[#0a1420] text-[#fef08a] border-[#fef08a]/40 hover:border-[#fef08a]'
                  }`}
                >
                  <Crown className="w-3.5 h-3.5" /> Forja Sagrada (Kraken)
                </button>
              </div>

              {forgeMode === 'refinar' ? (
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
              ) : forgeMode === 'mitico' ? (
                <div className="space-y-3">
                  <div className="rounded-lg border border-[#fb7185]/45 bg-[#2a0914]/60 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="text-[#ffe4e6]">
                      La <strong className="text-[#fb7185]">Forja Mítica</strong> es la única forma de conseguir equipo <strong className="text-[#fb7185]">Mítico</strong>. Reúne materiales en la Raid de Marineford hablando con <strong>Ace</strong>.
                    </div>
                    <div className="flex flex-wrap gap-2 font-mono-num">
                      {(['esencia_llamas', 'nucleo_guerra', 'fragmento_mitico'] as const).map((matId) => {
                        const qty = player.inventory.filter((i) => i.templateId === matId).reduce((s, i) => s + i.qty, 0);
                        const matTpl = ITEM_TEMPLATES[matId];
                        return (
                          <span key={matId} className="px-2 py-1 rounded border border-[#fb7185]/40 bg-[#0a1420] text-[#fed7aa]">
                            {matTpl?.name || matId}: <strong>x{qty}</strong>
                          </span>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {MYTHIC_RECIPES.map((rec) => {
                      const tpl = ITEM_TEMPLATES[rec.resultTemplateId];
                      if (!tpl) return null;
                      const matChecks = rec.materials.map((m) => {
                        const have = player.inventory.filter((i) => i.templateId === m.templateId).reduce((s, i) => s + i.qty, 0);
                        return {
                          ...m,
                          have,
                          ok: have >= m.qty,
                          name: ITEM_TEMPLATES[m.templateId]?.name || m.templateId,
                        };
                      });
                      const hasBerries = player.berries >= rec.berries;
                      const canCraft = hasBerries && matChecks.every((c) => c.ok);
                      return (
                        <div
                          key={rec.id}
                          className="rounded-lg border border-[#fb7185]/45 bg-[#0a1420] p-3 flex flex-col justify-between gap-2.5"
                        >
                          <div className="flex items-start gap-3">
                            <div className="w-11 h-11 rounded-lg border border-[#fb7185] bg-[#1a0710] flex items-center justify-center shrink-0">
                              <ItemIconCanvas item={tpl} size={34} />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="font-bold text-sm" style={{ color: RARITY_COLORS.mitico }}>
                                  {tpl.name}
                                </span>
                                <span className="text-[10px] font-black uppercase px-1.5 py-0.5 rounded bg-[#fb7185]/20 text-[#fda4af] border border-[#fb7185]/50">
                                  {RARITY_NAMES.mitico}
                                </span>
                              </div>
                              <div className="text-[11px] text-[#94a3b8] mt-0.5">
                                {tpl.slot ? SLOT_NAMES[tpl.slot] : 'Equipo'}
                                {tpl.classReq ? ` · ${CLASSES[tpl.classReq].name}` : ' · Todas las clases'}
                                {tpl.levelReq ? ` · Nv.${tpl.levelReq}` : ''}
                              </div>
                              <div className="text-[11px] text-[#cbd5e1] mt-1">{rec.desc}</div>
                            </div>
                          </div>

                          <div className="space-y-1 text-xs font-mono-num">
                            {matChecks.map((m) => (
                              <div key={m.templateId} className="flex justify-between">
                                <span className="text-[#cbd5e1]">{m.name}</span>
                                <span className={m.ok ? 'text-[#4ade80] font-bold' : 'text-[#f87171] font-bold'}>
                                  {m.have}/{m.qty}
                                </span>
                              </div>
                            ))}
                            <div className="flex justify-between border-t border-white/10 pt-1">
                              <span className="text-[#94a3b8]">Costo de forja</span>
                              <span className={hasBerries ? 'text-[#fbbf24] font-bold' : 'text-[#f87171] font-bold'}>
                                ฿ {rec.berries.toLocaleString('es-ES')}
                              </span>
                            </div>
                          </div>

                          <button
                            type="button"
                            disabled={!canCraft}
                            onClick={() => props.onCraftMythic?.(rec.id)}
                            className="w-full py-2 rounded-lg bg-[#fb7185] text-[#1f050d] font-bold text-xs disabled:opacity-35 cursor-pointer hover:bg-[#fda4af]"
                          >
                            Forjar Mítico
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  <div className="rounded-lg border border-[#fef08a]/40 bg-[#1c1907]/70 px-3 py-2 text-xs text-[#fef9c3]">
                    ¿Buscas la rareza suprema <strong style={{ color: RARITY_COLORS.tesoro_sagrado }}>{RARITY_NAMES.tesoro_sagrado}</strong>? Cambia a la pestaña <strong>Forja Sagrada (Kraken)</strong> para forjar el set completo con los 8 materiales del Kraken Abisal.
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="rounded-lg border border-[#fef08a]/50 bg-[#1c1604]/80 p-3 space-y-2.5 text-xs">
                    <div className="text-[#fef9c3]">
                      La <strong className="text-[#fef08a]">Forja Sagrada</strong> es la única forma de crear el set completo{' '}
                      <strong style={{ color: RARITY_COLORS.tesoro_sagrado }}>{RARITY_NAMES.tesoro_sagrado}</strong>. Derrota al{' '}
                      <strong className="text-[#e879f9]">Kraken Abisal</strong> (aparece cada <strong>1 hora</strong> en las rutas marinas) para conseguir sus <strong>8 materiales especiales</strong>.
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono-num">
                      {KRAKEN_MATERIAL_IDS.map((matId) => {
                        const qty = player.inventory.filter((i) => i.templateId === matId).reduce((s, i) => s + i.qty, 0);
                        const matTpl = ITEM_TEMPLATES[matId];
                        return (
                          <div
                            key={matId}
                            className="rounded border border-[#fef08a]/30 bg-[#0a1420] px-2 py-1.5 flex items-center gap-2"
                          >
                            {matTpl && (
                              <div className="w-7 h-7 rounded border border-white/10 bg-[#060d16] flex items-center justify-center shrink-0">
                                <ItemIconCanvas item={matTpl} size={22} />
                              </div>
                            )}
                            <div className="min-w-0">
                              <div className="text-[10.5px] font-bold truncate" style={{ color: matTpl?.color || '#fef08a' }}>
                                {matTpl?.name || matId}
                              </div>
                              <div className={qty > 0 ? 'text-[11px] text-[#4ade80] font-bold' : 'text-[11px] text-[#94a3b8]'}>
                                x{qty}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {SACRED_RECIPES.map((rec) => {
                      const tpl = ITEM_TEMPLATES[rec.resultTemplateId];
                      if (!tpl) return null;
                      const matChecks = rec.materials.map((m) => {
                        const have = player.inventory.filter((i) => i.templateId === m.templateId).reduce((s, i) => s + i.qty, 0);
                        return {
                          ...m,
                          have,
                          ok: have >= m.qty,
                          name: ITEM_TEMPLATES[m.templateId]?.name || m.templateId,
                          color: ITEM_TEMPLATES[m.templateId]?.color || '#fef08a',
                        };
                      });
                      const hasBerries = player.berries >= rec.berries;
                      const canCraft = hasBerries && matChecks.every((c) => c.ok);
                      return (
                        <div
                          key={rec.id}
                          className="rounded-lg border border-[#fef08a]/50 bg-[#0d1420] p-3 flex flex-col justify-between gap-2.5"
                        >
                          <div className="flex items-start gap-3">
                            <div className="w-11 h-11 rounded-lg border border-[#fef08a] bg-[#211a05] flex items-center justify-center shrink-0">
                              <ItemIconCanvas item={tpl} size={34} />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="font-bold text-sm" style={{ color: RARITY_COLORS.tesoro_sagrado }}>
                                  {tpl.name}
                                </span>
                                <span className="text-[10px] font-black uppercase px-1.5 py-0.5 rounded bg-[#fef08a]/20 text-[#fef08a] border border-[#fef08a]/60">
                                  {RARITY_NAMES.tesoro_sagrado}
                                </span>
                              </div>
                              <div className="text-[11px] text-[#94a3b8] mt-0.5">
                                {tpl.slot ? SLOT_NAMES[tpl.slot] : 'Equipo'}
                                {tpl.classReq ? ` · ${CLASSES[tpl.classReq].name}` : ' · Todas las clases'}
                                {tpl.levelReq ? ` · Nv.${tpl.levelReq}` : ''}
                              </div>
                              <div className="text-[11px] text-[#fef9c3] mt-1">{rec.desc}</div>
                              <div className="flex flex-wrap gap-x-2 gap-y-0.5 text-[10.5px] font-mono-num text-[#fde047] mt-1">
                                {tpl.atk ? <span>+{tpl.atk} ATQ</span> : null}
                                {tpl.def ? <span>+{tpl.def} DEF</span> : null}
                                {tpl.hp ? <span>+{tpl.hp} HP</span> : null}
                                {tpl.mp ? <span>+{tpl.mp} MP</span> : null}
                                {tpl.critPct ? <span>+{Math.round(tpl.critPct * 100)}% Crít</span> : null}
                                {tpl.speedPct ? <span>+{Math.round(tpl.speedPct * 100)}% Vel</span> : null}
                              </div>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[11px] font-mono-num">
                            {matChecks.map((m) => (
                              <div key={m.templateId} className="flex justify-between gap-1">
                                <span className="truncate" style={{ color: m.color }}>
                                  {m.name}
                                </span>
                                <span className={m.ok ? 'text-[#4ade80] font-bold shrink-0' : 'text-[#f87171] font-bold shrink-0'}>
                                  {m.have}/{m.qty}
                                </span>
                              </div>
                            ))}
                          </div>

                          <div className="flex justify-between border-t border-white/10 pt-1 text-xs font-mono-num">
                            <span className="text-[#94a3b8]">Costo de forja</span>
                            <span className={hasBerries ? 'text-[#fbbf24] font-bold' : 'text-[#f87171] font-bold'}>
                              ฿ {rec.berries.toLocaleString('es-ES')}
                            </span>
                          </div>

                          <button
                            type="button"
                            disabled={!canCraft}
                            onClick={() => props.onCraftSacred?.(rec.id)}
                            className="w-full py-2 rounded-lg bg-[#fef08a] text-[#1c1402] font-black text-xs disabled:opacity-35 cursor-pointer hover:bg-[#fde047]"
                          >
                            Forjar Tesoro Sagrado
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* RAID DE MARINEFORD (ACE) */}
          {tab === 'raid' && (
            <div className="space-y-4">
              <div className="rounded-xl border-2 border-[#fb923c]/60 bg-[#230c06]/90 p-5 space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl border border-[#fb923c] bg-[#431407] flex items-center justify-center shrink-0">
                    <Flame className="w-6 h-6 text-[#fb923c]" />
                  </div>
                  <div>
                    <h3 className="font-display text-lg font-bold text-[#fed7aa]">
                      Portgas D. Ace · Raid de Marineford
                    </h3>
                    <p className="text-xs text-[#fdba74]">
                      5 oleadas crecientes en la arena cerrada de Marineford
                    </p>
                  </div>
                </div>

                <p className="text-sm text-[#f5efe1] leading-relaxed">
                  Al aceptar, te teletransportaré a la arena de la Raid para enfrentar 5 oleadas intensas de Marines y Comandantes.
                  Los enemigos sueltan equipamiento (hasta <strong>Legendario</strong>) y recolectables exclusivos necesarios para forjar equipo <strong style={{ color: RARITY_COLORS.mitico }}>Mítico</strong> con el Herrero.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                  {(['esencia_llamas', 'nucleo_guerra', 'fragmento_mitico'] as const).map((matId) => {
                    const tpl = ITEM_TEMPLATES[matId];
                    const qty = player.inventory.filter((i) => i.templateId === matId).reduce((s, i) => s + i.qty, 0);
                    return (
                      <div key={matId} className="rounded-lg border border-[#fb923c]/35 bg-[#0a1420] p-2.5 flex items-center gap-2.5">
                        {tpl && (
                          <div className="w-9 h-9 rounded border border-white/10 bg-[#060d16] flex items-center justify-center shrink-0">
                            <ItemIconCanvas item={tpl} size={28} />
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#fed7aa] truncate">{tpl?.name || matId}</div>
                          <div className="text-xs font-mono-num text-[#4ade80]">En mochila: x{qty}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="rounded-lg border border-white/10 bg-[#0a1420]/80 px-3 py-2 text-xs text-[#cbd5e1]">
                  Nota: El equipo <strong style={{ color: RARITY_COLORS.mitico }}>Mítico</strong> no cae en enemigos ni tiendas; solo se crea en la <strong>Forja Mítica</strong> del Herrero. El set <strong style={{ color: RARITY_COLORS.tesoro_sagrado }}>Tesoro Sagrado</strong> se forja exclusivamente en la <strong>Forja Sagrada</strong> con los 8 materiales que suelta el <strong>Kraken Abisal</strong> (cada 1 hora).
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => props.onEnterRaid?.()}
                    className="px-5 py-2.5 rounded-lg bg-[#fb923c] text-[#1c0a03] font-black text-sm hover:bg-[#fdba74] cursor-pointer flex items-center gap-2"
                  >
                    <Flame className="w-4 h-4" /> Entrar a la Raid de Marineford
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2.5 rounded-lg bg-white/10 text-[#cbd5e1] font-bold text-sm hover:bg-white/15 cursor-pointer"
                  >
                    Más tarde
                  </button>
                </div>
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
                    const ready = Boolean(st?.done && !claimed);
                    return (
                      <div
                        key={q.id}
                        className={`rounded-lg border p-3 flex flex-wrap justify-between items-center gap-3 ${
                          ready
                            ? 'bg-[#1f2a14] border-[#4ade80]'
                            : active
                              ? 'bg-[#152b42] border-[#fbbf24]'
                              : claimed
                                ? 'bg-[#081512] border-[#4ade80]/30'
                                : 'bg-[#0a1420] border-white/10'
                        }`}
                      >
                        <div className="flex-1 min-w-[200px] space-y-1">
                          <div className="font-bold text-[#f5efe1] flex items-center gap-1.5 flex-wrap">
                            <span className="text-xs font-mono-num px-1.5 py-0.5 rounded bg-black/40 text-[#93c5fd]">Cap. {idx + 1}</span>
                            {q.type === 'buscar' && (
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#064e3b] border border-[#34d399]/60 text-[#6ee7b7]">
                                BÚSQUEDA
                              </span>
                            )}
                            {q.type === 'cofres' && (
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#422006] border border-[#f59e0b]/50 text-[#fde68a]">
                                COFRES
                              </span>
                            )}
                            {q.type === 'jefe' && (
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#450a0a] border border-[#ef4444]/60 text-[#fca5a5]">
                                JEFE
                              </span>
                            )}
                            {q.type === 'matar' && (
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#1e293b] border border-white/20 text-[#cbd5e1]">
                                CAZA
                              </span>
                            )}
                            <span>{q.title}</span>
                            <span className={`text-xs font-normal ${claimed ? 'text-[#4ade80]' : ready ? 'text-[#4ade80] font-semibold' : active ? 'text-[#fde047]' : 'text-[#94a3b8]'}`}>
                              · {claimed ? 'Completada' : ready ? 'Lista para entregar' : active ? `${st?.progress || 0}/${q.required}` : st?.progress ? `${st.progress}/${q.required}` : 'Disponible'}
                            </span>
                          </div>
                          {q.lore && <div className="text-xs italic text-[#94a3b8]">{q.lore}</div>}
                          <div className="text-[13px] text-[#cbd5e1]">{q.desc}</div>
                          {q.type === 'buscar' && (
                            <div className="text-xs text-[#6ee7b7] flex items-center gap-2 flex-wrap bg-[#06241d]/80 border border-[#34d399]/30 rounded px-2 py-1">
                              <span>
                                {q.questItemIcon || '✦'} Drop: <b>{q.questItemName || 'Objeto de misión'}</b> ({Math.round((q.dropChance ?? 0.55) * 100)}% prob.)
                              </span>
                              <span className="text-[#a7f3d0]/80">
                                · Enemigo: {ENEMIES[q.targetId]?.name || q.targetId}
                              </span>
                              <span className="font-mono-num ml-auto text-[#34d399] font-bold">
                                {st?.progress || 0}/{q.required}
                              </span>
                            </div>
                          )}
                          <div className="text-xs text-[#fbbf24] font-mono-num">
                            +{q.exp.toLocaleString('es-ES')} EXP · ฿{q.berries.toLocaleString('es-ES')}
                            {q.rubies > 0 ? ` · +${q.rubies} Rubíes` : ''} · +{q.bounty.toLocaleString('es-ES')} Wanted
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {ready && (
                            <button type="button" onClick={() => props.onClaimQuest(q.id)} className="px-3 py-1.5 rounded bg-[#fbbf24] text-[#091522] font-bold cursor-pointer">
                              Entregar
                            </button>
                          )}
                          {!active && !claimed && !ready && (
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
                    const statTags = formatFruitBonusStats(fid);
                    return (
                      <div
                        key={fid}
                        className="rounded-lg border bg-[#0a1420] p-3 flex items-start gap-3"
                        style={{ borderColor: active ? '#fbbf24' : RARITY_COLORS[df.rarity] }}
                      >
                        <FruitIconCanvas fruitId={fid} size={50} className="shrink-0" />
                        <div className="flex-1 min-w-0 space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-xs" style={{ color: RARITY_COLORS[df.rarity] }}>
                              {df.name}
                            </span>
                            <span className="text-[11px] text-[#cbd5e1] shrink-0">
                              {df.type} · {RARITY_NAMES[df.rarity]}
                            </span>
                          </div>
                          {statTags.length > 0 && (
                            <div className="flex flex-wrap gap-1">
                              {statTags.map((tag) => (
                                <span
                                  key={tag}
                                  className="px-1.5 py-0.5 rounded bg-[#052e16]/85 border border-[#4ade80]/35 text-[10.5px] font-bold font-mono-num text-[#86efac]"
                                >
                                  {tag}
                                </span>
                              ))}
                            </div>
                          )}
                          {df.debuff && (
                            <div className="text-[11.5px] flex items-center gap-1.5 flex-wrap">
                              <span
                                className="px-1.5 py-0.5 rounded text-[10px] font-black border"
                                style={{
                                  borderColor: `${df.debuff.color}88`,
                                  color: df.debuff.color,
                                  backgroundColor: 'rgba(6, 15, 28, 0.9)',
                                }}
                              >
                                DEBUFF: {df.debuff.name}
                              </span>
                              <span className="text-[#cbd5e1]">{df.debuff.desc}</span>
                            </div>
                          )}
                          <div className="text-[11.5px] text-[#7dd3fc]">Pasiva: {df.passive}</div>
                          <div className="text-[11.5px] text-[#cbd5e1]">
                            <span className="text-[#fbbf24] font-bold">K:</span> {df.skills[0].name} ·{' '}
                            <span className="text-[#fbbf24] font-bold">L:</span> {df.skills[1].name}
                          </div>
                          <div className="pt-0.5 flex items-center justify-between">
                            {active ? (
                              <span className="text-xs font-bold text-[#fbbf24]">Fruta Activa</span>
                            ) : (
                              <span className="text-[11px] text-[#c4b5fd] font-semibold">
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

          {/* MASCOTAS (Los aliados NPC se eliminaron; la Tripulación es el Clan/Guild Online) */}
          {tab === 'mascotas' && (
            <div className="space-y-4">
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
              <div className="rounded-lg border border-[#38bdf8]/30 bg-[#081523] p-3 text-xs text-[#cbd5e1] flex flex-wrap items-center justify-between gap-2">
                <span>
                  ¿Buscas compañeros de <strong className="text-[#38bdf8]">Tripulación (Clan/Guild Online)</strong>? Abre el panel <strong className="text-[#fde047]">Online</strong> en la esquina superior derecha.
                </span>
                <button
                  type="button"
                  onClick={() => onChangeTab('grumete')}
                  className="px-3 py-1 rounded bg-[#0284c7] text-white font-bold cursor-pointer hover:brightness-110"
                >
                  Ir a mi Grumete Aprendiz
                </button>
              </div>
            </div>
          )}

          {/* DISCÍPULO / GRUMETE APRENDIZ (ĐỆ TỬ NRO + LEGENDARIOS) */}
          {tab === 'grumete' && (() => {
            const disc = player.disciple;
            if (!disc) {
              return (
                <div className="space-y-4">
                  <div className="rounded-xl border border-[#38bdf8]/45 bg-[#08182a] p-5 space-y-3">
                    <div className="font-display text-lg font-bold text-[#fbbf24] flex items-center gap-2">
                      <Sparkles className="w-5 h-5 text-[#38bdf8]" />
                      Grumete Aprendiz (Sistema Discípulo)
                    </div>
                    <p className="text-[13px] text-[#cbd5e1] leading-relaxed">
                      Aún no has reclutado a tu Grumete Aprendiz. Luchará a tu lado, compartirá el 25% de tu Potencial, usará sus propias 4 habilidades según su Poder y podrá fusionarse contigo en <strong className="text-[#fde047]">Formación Dúo Pirata</strong>.
                    </p>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
                      <div className="rounded-lg border border-[#38bdf8]/45 bg-[#0a1420] p-3 space-y-1">
                        <div className="text-xs font-black text-[#bae6fd]">GRUMETE NORMAL</div>
                        <p className="text-xs text-[#94a3b8]">
                          Se obtiene únicamente al derrotar a <strong className="text-white">Dios Enel</strong> en <span className="text-[#38bdf8]">Skypiea</span> (<strong className="text-[#fde047]">40% de probabilidad</strong> de soltar el <span className="text-[#fde047]">Contrato de Grumete</span>).
                        </p>
                      </div>
                      <div className="rounded-lg border border-[#fbbf24]/60 bg-[#261a08] p-3 space-y-1">
                        <div className="text-xs font-black text-[#fef08a]">LEGENDARIO · LINAJE D.</div>
                        <p className="text-xs text-[#fde68a]/85">
                          +25% EXP, +15% stats base, regenera HP/Estamina en combate y 45% en Fusión Dúo. Cae de los <strong className="text-white">Jefes Especiales</strong> (rotación cada 20 min).
                        </p>
                      </div>
                      <div className="rounded-lg border border-[#22c55e]/60 bg-[#052614] p-3 space-y-1">
                        <div className="text-xs font-black text-[#86efac]">LEGENDARIO · HAKI DEL REY</div>
                        <p className="text-xs text-[#bbf7d0]/85">
                          +25% EXP, +20% Crítico/ATQ y <em>Furia Conquistadora</em> (&lt;35% HP). Cae de Akainu (8%) o de los <strong className="text-white">Jefes Especiales</strong> (Doflamingo, Barba Blanca, Barba Negra, Kaido, Big Mom).
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => onChangeTab('mapa')}
                        className="px-4 py-2 rounded-lg bg-[#d4a24c] text-[#091522] font-bold text-xs cursor-pointer hover:brightness-110"
                      >
                        Ver Mapa (Skypiea · Enel)
                      </button>
                      <button
                        type="button"
                        onClick={() => onChangeTab('inventario')}
                        className="px-4 py-2 rounded-lg border border-white/20 bg-white/5 text-white font-bold text-xs cursor-pointer hover:bg-white/10"
                      >
                        Revisar Mochila
                      </button>
                    </div>
                  </div>
                </div>
              );
            }

            const tier = disc.tier || 'NORMAL';
            const tierMeta = DISCIPLE_TIER_META[tier];
            const clsInfo = DISCIPLE_CLASSES[disc.classType];
            const dHud = props.discipleHud;
            const dd = computeDiscipleDerived(disc, dHud?.hakiActive, dHud?.furiaActive);
            const skills = DISCIPLE_SKILLS[disc.classType];
            const foods = player.inventory.filter((i) => i.kind === 'comida_grumete');
            const bracelets = player.inventory.filter((i) => i.kind === 'brazalete_vinculo').reduce((s, i) => s + i.qty, 0);
            const now = Date.now();
            const duoActiveSec = Math.max(0, Math.ceil(((disc.duoActiveUntil || 0) - now) / 1000));
            const duoCdSec = Math.max(0, Math.ceil(((disc.duoCooldownUntil || 0) - now) / 1000));
            const gearCandidates = player.inventory.filter(
              (it) => it.kind === 'equipo' && discipleEquipSlotFromItemSlot(it.slot) !== null,
            );
            const statRows: { k: keyof DiscipleStats; label: string; hint: string; val: number }[] = [
              { k: 'maxHp', label: 'HP Máx', hint: `+${clsInfo.growth.hp} por mejora`, val: disc.stats.maxHp },
              { k: 'maxStamina', label: 'Estamina Máx', hint: `+${clsInfo.growth.stamina} por mejora`, val: disc.stats.maxStamina },
              { k: 'atk', label: 'Ataque Base', hint: `+${clsInfo.growth.atk} por mejora`, val: disc.stats.atk },
              { k: 'def', label: 'Defensa Base', hint: `+${clsInfo.growth.def} por mejora`, val: disc.stats.def },
              { k: 'crit', label: 'Prob. Crítico', hint: `+${clsInfo.growth.crit}% por mejora (máx 80%)`, val: disc.stats.crit },
            ];
            const modeOpts: { mode: DiscipleMode; label: string }[] = [
              { mode: 'FOLLOW', label: 'Seguir' },
              { mode: 'PROTECT', label: 'Proteger' },
              { mode: 'ATTACK', label: 'Atacar' },
              { mode: 'HIDE', label: 'En Barco' },
            ];

            const fruitsInBag = player.inventory.filter((i) => i.kind === 'fruta' && i.fruitId);
            const discFruitDef = disc.devilFruit ? DEVIL_FRUITS[disc.devilFruit] : null;
            const respawnSec = disc.respawnUntil && disc.respawnUntil > now ? Math.ceil((disc.respawnUntil - now) / 1000) : 0;
            const autoStatOn = disc.autoStat !== false;

            return (
              <div className="space-y-4">
                {respawnSec > 0 && (
                  <div className="rounded-xl border-2 border-[#ef4444]/80 bg-[#450a0a]/65 px-4 py-2.5 flex items-center justify-between gap-2 text-sm">
                    <span className="font-bold text-[#fecaca]">
                      {disc.name} cayó en combate y se está recuperando...
                    </span>
                    <span className="font-mono-num font-black text-[#fca5a5] px-2.5 py-0.5 rounded bg-black/40 border border-[#ef4444]/50">
                      Reaparece en {respawnSec}s
                    </span>
                  </div>
                )}

                {/* Header card with live animated canvas */}
                <div
                  className="rounded-xl border-2 bg-[#081523] p-4 grid grid-cols-1 md:grid-cols-12 gap-4 items-center"
                  style={{ borderColor: tierMeta.borderColor }}
                >
                  <div className="md:col-span-3 rounded-lg bg-[#040c16] border border-white/10 py-1.5 text-center">
                    <DisciplePreviewCanvas
                      disciple={disc}
                      hakiActive={dHud?.hakiActive}
                      furiaActive={dHud?.furiaActive}
                      phoenixActive={dHud?.phoenixActive}
                    />
                    <span
                      className="inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-black border"
                      style={{ backgroundColor: tierMeta.badgeBg, color: tierMeta.badgeText, borderColor: `${tierMeta.borderColor}88` }}
                    >
                      {tierMeta.shortBadge}
                    </span>
                  </div>

                  <div className="md:col-span-9 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="font-display text-lg font-bold text-white leading-tight">
                          {disc.name}{' '}
                          <span className="text-xs font-sans font-semibold text-[#94a3b8]">
                            · {clsInfo.name} ({clsInfo.styleRef})
                          </span>
                        </h3>
                        <div className="text-xs font-semibold" style={{ color: tierMeta.badgeText }}>
                          {tierMeta.title} — {tierMeta.passiveTitle}
                        </div>
                      </div>
                      <div className="flex gap-2 font-mono-num text-xs">
                        <div className="rounded-lg border border-[#fbbf24]/50 bg-[#2a1d06] px-2.5 py-1.5 text-center">
                          <div className="text-[10px] text-[#fde68a]">Poder</div>
                          <div className="font-black text-[#fde047]">{Math.round(disc.power).toLocaleString('es-ES')}</div>
                        </div>
                        <div className="rounded-lg border border-[#38bdf8]/50 bg-[#0b2239] px-2.5 py-1.5 text-center">
                          <div className="text-[10px] text-[#bae6fd]">Potencial</div>
                          <div className="font-black text-[#38bdf8]">{Math.round(disc.potential).toLocaleString('es-ES')}</div>
                        </div>
                      </div>
                    </div>

                    <p className="text-xs text-[#cbd5e1]">{tierMeta.passiveDesc}</p>

                    {/* HP / Stamina Bars */}
                    <div className="grid grid-cols-2 gap-2">
                      <div className="h-5 rounded bg-black/75 border border-white/10 overflow-hidden relative">
                        <div className="h-full bg-[#16a34a]" style={{ width: `${Math.min(100, (disc.hp / Math.max(1, dd.maxHp)) * 100)}%` }} />
                        <span className="absolute inset-0 flex items-center justify-center font-mono-num text-[11px] font-bold text-white hud-text-shadow">
                          HP {Math.round(disc.hp)} / {dd.maxHp}
                        </span>
                      </div>
                      <div className="h-5 rounded bg-black/75 border border-white/10 overflow-hidden relative">
                        <div
                          className="h-full"
                          style={{
                            width: `${Math.min(100, (disc.stamina / Math.max(1, dd.maxStamina)) * 100)}%`,
                            backgroundColor: disc.stamina <= 0 ? '#ef4444' : '#f59e0b',
                          }}
                        />
                        <span className="absolute inset-0 flex items-center justify-center font-mono-num text-[11px] font-bold text-white hud-text-shadow">
                          {disc.stamina <= 0 ? '¡HAMBRE! Alimenta ahora' : `Estamina ${Math.round(disc.stamina)} / ${dd.maxStamina}`}
                        </span>
                      </div>
                    </div>

                    {/* Modes + Duo Fusion */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="flex flex-wrap gap-1.5">
                        {modeOpts.map((m) => {
                          const active = disc.mode === m.mode;
                          const cd = dHud?.modeCd || 0;
                          return (
                            <button
                              key={m.mode}
                              type="button"
                              disabled={!active && cd > 0}
                              onClick={() => props.onSetDiscipleMode(m.mode)}
                              className={`px-3 py-1.5 rounded text-xs font-bold border cursor-pointer disabled:opacity-45 ${
                                active
                                  ? 'bg-[#d4a24c] text-[#091522] border-[#fde047]'
                                  : 'bg-[#0c1d2e] text-[#cbd5e1] border-white/15 hover:border-[#38bdf8]'
                              }`}
                            >
                              {!active && cd > 0 ? `${m.label} (${cd.toFixed(0)}s)` : m.label}
                            </button>
                          );
                        })}
                      </div>

                      <button
                        type="button"
                        disabled={duoActiveSec > 0 || duoCdSec > 0 || bracelets <= 0}
                        onClick={props.onActivateDuoFusion}
                        className="px-3.5 py-1.5 rounded-lg font-bold text-xs border cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed bg-[#1e3a5f] text-[#fef08a] hover:brightness-115"
                        style={{ borderColor: tierMeta.borderColor }}
                        title="Requiere 1x Brazalete de Vínculo (5 min duración, 10 min CD)"
                      >
                        {duoActiveSec > 0
                          ? `Dúo Activo (${Math.floor(duoActiveSec / 60)}:${String(duoActiveSec % 60).padStart(2, '0')})`
                          : duoCdSec > 0
                            ? `Dúo CD (${Math.floor(duoCdSec / 60)}:${String(duoCdSec % 60).padStart(2, '0')})`
                            : `Formación Dúo +${Math.round(tierMeta.duoShare * 100)}% (${bracelets})`}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Stats + Food + Derived */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="rounded-xl border border-white/15 bg-[#0a1420] p-3.5 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="font-display font-bold text-[#fbbf24]">Atributos (Auto-Decisión)</div>
                      <button
                        type="button"
                        onClick={props.onToggleDiscipleAutoStat}
                        className={`px-2.5 py-1 rounded text-[11px] font-black border cursor-pointer ${
                          autoStatOn
                            ? 'bg-[#052e16] text-[#86efac] border-[#22c55e]/70'
                            : 'bg-white/5 text-[#cbd5e1] border-white/20'
                        }`}
                      >
                        {autoStatOn ? 'AUTO: ON' : 'AUTO: OFF'}
                      </button>
                    </div>
                    {autoStatOn && (
                      <div className="text-[11px] text-[#86efac]/90 bg-[#052e16]/35 border border-[#22c55e]/30 rounded px-2 py-1">
                        {disc.lastAutoStatNote
                          ? `Última subida automática: ${disc.lastAutoStatNote}`
                          : `${disc.name} subirá automáticamente su stat favorita según su clase (${clsInfo.shortName}).`}
                      </div>
                    )}
                    {statRows.map((row) => {
                      const cost = getDiscipleUpgradeCost(disc, row.k);
                      const can = disc.potential >= cost && (row.k !== 'crit' || row.val < 80);
                      return (
                        <div key={row.k} className="flex items-center justify-between gap-2 border-b border-white/5 pb-1.5">
                          <div>
                            <div className="font-semibold text-white text-xs">{row.label}</div>
                            <div className="text-[11px] text-[#94a3b8]">{row.hint}</div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="font-mono-num font-bold text-xs text-[#fde047]">{row.val}</span>
                            <button
                              type="button"
                              disabled={!can}
                              onClick={() => props.onUpgradeDiscipleStat(row.k)}
                              className="px-2 py-1 rounded bg-[#d4a24c] text-[#091522] font-mono-num font-bold text-[11px] disabled:opacity-35 cursor-pointer"
                            >
                              + ({formatPowerCompact(cost)})
                            </button>
                          </div>
                        </div>
                      );
                    })}
                    <div className="grid grid-cols-3 gap-1.5 pt-1 text-[11px] font-mono-num text-[#cbd5e1]">
                      <span>ATQ Total: <strong className="text-[#fb923c]">{dd.atk}</strong></span>
                      <span>DEF Total: <strong className="text-[#60a5fa]">{dd.def}</strong></span>
                      <span>Crít: <strong className="text-[#fde047]">{dd.crit}%</strong></span>
                    </div>
                  </div>

                  {/* Devil Fruit + Food & 4 Skills */}
                  <div className="space-y-3">
                    <div
                      className="rounded-xl border p-3.5 space-y-2 bg-[#0a1420]"
                      style={{ borderColor: discFruitDef ? `${discFruitDef.auraColor}88` : 'rgba(255,255,255,0.15)' }}
                    >
                      <div className="font-display font-bold text-[#fbbf24]">Fruta del Diablo del Grumete</div>
                      {discFruitDef ? (
                        <div className="flex items-start gap-3 rounded-lg bg-[#060f19] border border-white/10 p-2.5">
                          <FruitIconCanvas fruitId={discFruitDef.id} size={42} className="shrink-0" />
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-bold text-sm" style={{ color: discFruitDef.auraColor }}>
                                {discFruitDef.name}
                              </span>
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/10 text-[#cbd5e1] font-semibold">
                                {discFruitDef.type}
                              </span>
                            </div>
                            <div className="text-[11px] text-[#7dd3fc] font-semibold">
                              {formatFruitBonusStats(discFruitDef.id).join(' · ') || discFruitDef.passive}
                            </div>
                            {discFruitDef.debuff && (
                              <div className="text-[10.5px] font-bold" style={{ color: discFruitDef.debuff.color }}>
                                Debuff al atacar: {discFruitDef.debuff.name} ({discFruitDef.debuff.shortLabel})
                              </div>
                            )}
                          </div>
                        </div>
                      ) : (
                        <div className="text-xs text-[#94a3b8]">
                          {disc.name} aún no ha comido una Fruta del Diablo. Dale una de tu mochila para potenciar sus stats, aura y ataques con debuff.
                        </div>
                      )}
                      {fruitsInBag.length > 0 ? (
                        <div className="flex flex-wrap gap-2 pt-1">
                          {fruitsInBag.map((f) => {
                            const df = DEVIL_FRUITS[f.fruitId!];
                            return (
                              <button
                                key={f.uid}
                                type="button"
                                onClick={() => props.onFeedFruitToDisciple(f)}
                                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-bold cursor-pointer hover:brightness-115 bg-[#060f19]"
                                style={{ borderColor: df.auraColor, color: df.auraColor }}
                              >
                                <FruitIconCanvas fruitId={df.id} size={22} />
                                <span>Dar {df.name.split(' ')[0]}{f.qty > 1 ? ` x${f.qty}` : ''}</span>
                              </button>
                            );
                          })}
                        </div>
                      ) : (
                        !discFruitDef && (
                          <div className="text-[11px] text-[#64748b]">No tienes Frutas del Diablo en la mochila.</div>
                        )
                      )}
                    </div>

                    <div className="rounded-xl border border-white/15 bg-[#0a1420] p-3.5 space-y-2">
                      <div className="font-display font-bold text-[#fbbf24]">Alimentación (Estamina)</div>
                      {foods.length === 0 ? (
                        <div className="text-xs text-[#94a3b8]">
                          No tienes comida en la mochila. Compra <strong className="text-white">Onigiri, Carne Gigante o Banquete</strong> en la Tienda.
                        </div>
                      ) : (
                        <div className="flex flex-wrap gap-2">
                          {foods.map((f) => (
                            <button
                              key={f.uid}
                              type="button"
                              onClick={() => props.onFeedDisciple(f)}
                              className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-[#f59e0b]/60 bg-[#2a1d06] text-xs font-bold text-[#fde68a] cursor-pointer hover:brightness-115"
                            >
                              <ItemIconCanvas item={f} size={22} />
                              <span>{f.name} (+{f.staminaAmt || 35}) · x{f.qty}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="rounded-xl border border-white/15 bg-[#0a1420] p-3.5 space-y-2">
                      <div className="font-display font-bold text-[#fbbf24]">4 Habilidades (Por Poder)</div>
                      <div className="space-y-1.5">
                        {skills.map((sk) => {
                          const unlocked = disc.power >= sk.powerReq;
                          const missing = Math.max(0, sk.powerReq - disc.power);
                          return (
                            <div
                              key={sk.id}
                              className={`rounded-lg border px-2.5 py-2 flex items-center justify-between gap-2 ${
                                unlocked ? 'border-[#4ade80]/50 bg-[#052e16]/35' : 'border-white/10 bg-[#071019] opacity-75'
                              }`}
                            >
                              <div className="min-w-0">
                                <div className="text-xs font-bold" style={{ color: unlocked ? sk.color : '#94a3b8' }}>
                                  H{sk.slot} · {sk.name}
                                </div>
                                <div className="text-[11px] text-[#cbd5e1] truncate">{sk.desc}</div>
                              </div>
                              <span
                                className={`text-[10.5px] font-mono-num font-bold shrink-0 px-1.5 py-0.5 rounded ${
                                  unlocked ? 'bg-[#166534] text-[#bbf7d0]' : 'bg-white/10 text-[#fca5a5]'
                                }`}
                              >
                                {unlocked ? 'ACTIVA' : `Faltan ${formatPowerCompact(missing)}`}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>

                {/* 5 Equipment Slots + Compatible Inventory */}
                <div className="rounded-xl border border-white/15 bg-[#0a1420] p-3.5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-display font-bold text-[#fbbf24]">Equipamiento del Grumete (5 Ranuras)</span>
                    <span className="text-xs text-[#94a3b8]">Pasa el cursor sobre cualquier pieza para ver sus stats</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    {DISCIPLE_EQUIP_SLOTS.map(({ key, label }) => {
                      const it = disc.equipment?.[key];
                      return (
                        <div
                          key={key}
                          onMouseEnter={it ? (e) => showTip(e, it, true) : undefined}
                          onMouseMove={it ? moveTip : undefined}
                          onMouseLeave={it ? hideTip : undefined}
                          className={`rounded-lg border p-2 bg-[#060f19] flex flex-col justify-between gap-1.5 min-h-[96px] ${
                            it ? 'cursor-help' : ''
                          }`}
                          style={getRarityBoxStyle(it?.rarity)}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <div className="w-8 h-8 rounded border border-white/10 bg-[#040a12] flex items-center justify-center shrink-0">
                              {it ? <ItemIconCanvas item={it} size={26} /> : <span className="text-[9px] text-[#475569] uppercase">{key.slice(0, 3)}</span>}
                            </div>
                            <div className="min-w-0">
                              <div className="text-[10px] text-[#94a3b8]">{label}</div>
                              <div className="text-[11px] font-bold truncate" style={{ color: it ? RARITY_COLORS[it.rarity] : '#475569' }}>
                                {it ? `${it.name}${it.upgradeLevel ? ` +${it.upgradeLevel}` : ''}` : 'Vacío'}
                              </div>
                            </div>
                          </div>
                          {it ? (
                            <button
                              type="button"
                              onClick={() => props.onUnequipFromDisciple(key)}
                              className="w-full py-0.5 rounded bg-white/10 hover:bg-white/20 text-[10.5px] font-bold text-[#e2e8f0] cursor-pointer"
                            >
                              Quitar
                            </button>
                          ) : (
                            <span className="text-[10px] text-[#475569] text-center">Sin equipar</span>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {gearCandidates.length > 0 && (
                    <div className="pt-2 border-t border-white/10 space-y-1.5">
                      <div className="text-xs font-bold text-[#7dd3fc]">Equipo compatible en tu Mochila ({gearCandidates.length}):</div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-2">
                        {gearCandidates.map((it) => {
                          const req = getDiscipleGearReqOk(disc, it);
                          return (
                            <div
                              key={it.uid}
                              onMouseEnter={(e) => showTip(e, it, false)}
                              onMouseMove={moveTip}
                              onMouseLeave={hideTip}
                              className="rounded border bg-[#060f19] p-1.5 flex flex-col justify-between gap-1 cursor-help"
                              style={getRarityBoxStyle(it.rarity)}
                            >
                              <div className="flex items-center gap-1.5 min-w-0">
                                <ItemIconCanvas item={it} size={24} />
                                <div className="min-w-0">
                                  <div className="text-[10.5px] font-bold truncate" style={{ color: RARITY_COLORS[it.rarity] }}>
                                    {it.name}
                                  </div>
                                  <div className="text-[9.5px] font-mono-num text-[#7dd3fc] truncate">
                                    {getShortEquipSummary(it)}
                                  </div>
                                </div>
                              </div>
                              <button
                                type="button"
                                disabled={!req.ok}
                                title={req.reason}
                                onClick={() => props.onEquipToDisciple(it)}
                                className="w-full py-0.5 rounded bg-[#0284c7] text-white text-[10.5px] font-bold disabled:opacity-35 disabled:bg-white/10 cursor-pointer"
                              >
                                {req.ok ? 'Equipar' : 'Bloqueado'}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })()}

          {/* MAPA MUNDI POR ZONAS (M) */}
          {tab === 'mapa' && (
            <div className="space-y-4">
              {/* Nautical header & legend */}
              <div className="rounded-lg border border-[#b45309]/45 bg-[#071c2d] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[12.5px]">
                <div className="text-[#bae6fd] flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span>
                    Progresión por <span className="text-[#fde68a] font-bold">Misiones de Historia</span> — tu nivel nunca bloquea ninguna isla.
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11.5px] text-[#86efac]">
                    <span className="h-2 w-2 rounded-full bg-[#4ade80]" /> Completada
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11.5px] text-[#7dd3fc]">
                    <span className="h-2 w-2 rounded-full bg-[#38bdf8]" /> Ruta Marina
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11.5px] text-[#fca5a5]">
                    <span className="h-2 w-2 rounded-full bg-[#ef4444]" /> Bloqueada
                  </span>
                </div>
                <span className="font-mono-num text-[#fde047] font-bold text-[12.5px]">
                  Nv.{player.level} · Poder {playerPower.toLocaleString('es-ES')}
                </span>
              </div>

              {/* Illustrated interactive Grand Line Nautical Chart */}
              <WorldMapChart
                player={player}
                seaKingActive={props.seaKingActive}
                seaKingZoneId={props.seaKingZoneId}
                wildFruitActive={props.wildFruitActive}
                wildFruitZoneName={props.wildFruitZoneName}
              />

              {/* Grouped 7-Island Quest Progression Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                {ISLAND_PROGRESSION.map((isl, idx) => {
                  const safeZ = ZONE_MAP[isl.safeZoneId];
                  const combatZ = ZONE_MAP[isl.combatZoneId];
                  const seaZ = isl.nextSeaZoneId ? ZONE_MAP[isl.nextSeaZoneId] : undefined;
                  const unlock = getZoneUnlockStatus(player, isl.safeZoneId);
                  const prog = getIslandQuestProgress(player, isl.combatZoneId);
                  const seaUnlock = seaZ ? getZoneUnlockStatus(player, seaZ.id) : null;
                  const isHere =
                    player.zoneId === isl.safeZoneId ||
                    player.zoneId === isl.combatZoneId ||
                    (seaZ && (player.zoneId === seaZ.id || (seaZ.id === 'mar_1' && player.zoneId === 'mar_abierto')));
                  const bossName = combatZ?.bossId ? ENEMIES[combatZ.bossId]?.name : undefined;
                  const recPower = combatZ?.minPower || 0;
                  const okPower = recPower === 0 || playerPower >= recPower;
                  const pct = prog.total > 0 ? Math.min(100, Math.round((prog.claimed / prog.total) * 100)) : 100;

                  return (
                    <div
                      key={isl.id}
                      className={`rounded-xl border p-3 flex flex-col gap-2.5 transition ${
                        isHere
                          ? 'border-[#fde047] bg-[#132234] shadow-[0_0_18px_rgba(253,224,71,0.16)]'
                          : !unlock.unlocked
                            ? 'border-[#ef4444]/40 bg-[#0b131e]/85 opacity-90'
                            : prog.allClaimed
                              ? 'border-[#4ade80]/45 bg-[#091c1a]'
                              : 'border-[#fbbf24]/40 bg-[#0a1624]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-mono-num text-[11px] font-bold px-1.5 py-0.5 rounded bg-white/10 text-[#fde68a]">
                              {idx + 1}/7
                            </span>
                            <span className={`font-display font-bold text-[15px] ${unlock.unlocked ? 'text-[#fde68a]' : 'text-[#cbd5e1]'}`}>
                              {isl.label}
                            </span>
                            {isHere && (
                              <span className="text-[10.5px] font-bold px-1.5 py-0.5 rounded bg-[#fde047]/20 text-[#fde047]">
                                Aquí
                              </span>
                            )}
                          </div>
                          <div className="text-[11.5px] text-[#94a3b8] mt-0.5 truncate">
                            {bossName ? (
                              <>Jefe: <span className="text-[#fca5a5] font-semibold">{bossName}</span></>
                            ) : (
                              combatZ?.levelRange
                            )}
                            {recPower > 0 && (
                              <> · Poder rec. <span className={`font-mono-num font-bold ${okPower ? 'text-[#86efac]' : 'text-[#fb923c]'}`}>{recPower.toLocaleString('es-ES')}</span></>
                            )}
                          </div>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded text-[10.5px] font-bold shrink-0 ${
                            !unlock.unlocked
                              ? 'bg-[#450a0a] text-[#fca5a5]'
                              : prog.allClaimed
                                ? 'bg-[#052e16] text-[#86efac]'
                                : 'bg-[#451a03] text-[#fde68a]'
                          }`}
                        >
                          {!unlock.unlocked ? '🔒 Bloqueada' : prog.allClaimed ? 'Completada' : 'En curso'}
                        </span>
                      </div>

                      {/* Quest Progress Bar */}
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-[#cbd5e1]">
                            {unlock.unlocked
                              ? prog.allClaimed
                                ? 'Todas las misiones reclamadas'
                                : prog.readyToClaim > 0
                                  ? `${prog.readyToClaim} misión(es) lista(s) para entregar`
                                  : `Misiones de ${isl.label}`
                              : unlock.message}
                          </span>
                          <span className="font-mono-num font-bold text-[#fde047] shrink-0 ml-2">
                            {prog.claimed}/{prog.total}
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                          <div
                            className={`h-full transition-all ${
                              !unlock.unlocked
                                ? 'bg-[#ef4444]/60'
                                : prog.allClaimed
                                  ? 'bg-[#4ade80]'
                                  : 'bg-[#fbbf24]'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>

                      {/* Zone status badges (travel naturally via docks and portals!) */}
                      <div className="flex flex-wrap gap-1.5 pt-0.5">
                        {safeZ && (
                          <span
                            className={`flex-1 min-w-[92px] text-center px-2 py-1 rounded text-[11px] font-bold border ${
                              player.zoneId === safeZ.id
                                ? 'bg-[#14532d] border-[#fde047] text-[#fef08a]'
                                : unlock.unlocked
                                  ? 'bg-[#0c2f24]/80 border-[#4ade80]/35 text-[#86efac]'
                                  : 'bg-[#111827] border-[#475569]/40 text-[#64748b]'
                            }`}
                          >
                            {player.zoneId === safeZ.id ? '⚓ Aquí (Puerto)' : unlock.unlocked ? '⚓ Puerto' : '🔒 Puerto'}
                          </span>
                        )}
                        {combatZ && (
                          <span
                            className={`flex-1 min-w-[92px] text-center px-2 py-1 rounded text-[11px] font-bold border ${
                              player.zoneId === combatZ.id
                                ? 'bg-[#7f1d1d] border-[#fde047] text-[#fef08a]'
                                : unlock.unlocked
                                  ? 'bg-[#2a161b]/80 border-[#fb923c]/35 text-[#fdba74]'
                                  : 'bg-[#111827] border-[#475569]/40 text-[#64748b]'
                            }`}
                          >
                            {player.zoneId === combatZ.id ? '⚔ Aquí (Combate)' : unlock.unlocked ? '⚔ Combate' : '🔒 Combate'}
                          </span>
                        )}
                        {seaZ && seaUnlock && (
                          <span
                            title={seaUnlock.unlocked ? seaZ.name : seaUnlock.message}
                            className={`flex-1 min-w-[92px] text-center px-2 py-1 rounded text-[11px] font-bold border ${
                              player.zoneId === seaZ.id || (seaZ.id === 'mar_1' && player.zoneId === 'mar_abierto')
                                ? 'bg-[#075985] border-[#fde047] text-[#fef08a]'
                                : seaUnlock.unlocked
                                  ? 'bg-[#0c2a42]/80 border-[#38bdf8]/40 text-[#bae6fd]'
                                  : 'bg-[#111827] border-[#475569]/40 text-[#64748b]'
                            }`}
                          >
                            {player.zoneId === seaZ.id || (seaZ.id === 'mar_1' && player.zoneId === 'mar_abierto')
                              ? '🌊 Aquí (Mar)'
                              : seaUnlock.unlocked
                                ? '🌊 Ruta Marina'
                                : '🔒 Mar'}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Styled Event Strips */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                {(() => {
                  const skTarget = props.seaKingZoneId || 'mar_1';
                  const skUnlock = getZoneUnlockStatus(player, skTarget);
                  return (
                    <div className="rounded-xl border border-[#ef4444]/45 bg-gradient-to-r from-[#2c1014] via-[#1f131b] to-[#0b1929] p-3.5 flex flex-wrap justify-between items-center gap-3 shadow-lg">
                      <div className="min-w-0 flex-1">
                        <div className="font-display font-bold text-[#fca5a5] text-[14px] flex items-center gap-1.5">
                          <span className={`inline-block h-2 w-2 rounded-full ${props.seaKingActive ? 'bg-[#ef4444] animate-pulse' : 'bg-[#64748b]'}`} />
                          Evento Mundial: Rey Marino
                        </div>
                        <div className="text-[12.5px] text-[#cbd5e1] mt-0.5">
                          {props.seaKingActive
                            ? `¡Activo en ${props.seaKingZoneName || 'Ruta Marina'}!${!skUnlock.unlocked ? ` (${skUnlock.message})` : ''}`
                            : `Próxima aparición en ${Math.floor(props.seaKingTimerSec / 60)}m ${props.seaKingTimerSec % 60}s`}
                        </div>
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded text-[11px] font-bold border shrink-0 ${
                          props.seaKingActive
                            ? 'bg-[#7f1d1d]/80 border-[#ef4444] text-[#fecaca]'
                            : 'bg-[#0b1929] border-white/15 text-[#94a3b8]'
                        }`}
                      >
                        {props.seaKingActive ? '¡Navega a buscarlo!' : 'En espera'}
                      </span>
                    </div>
                  );
                })()}

                <div className="rounded-xl border border-[#a78bfa]/45 bg-gradient-to-r from-[#1f1336] via-[#17122b] to-[#0a1a2b] p-3.5 flex flex-wrap justify-between items-center gap-3 shadow-lg">
                  <div className="min-w-0 flex-1">
                    <div className="font-display font-bold text-[#ddd6fe] text-[14px] flex items-center gap-1.5">
                      <span className={`inline-block h-2 w-2 rounded-full ${props.wildFruitActive ? 'bg-[#c084fc] animate-pulse' : 'bg-[#64748b]'}`} />
                      Árbol de Fruta del Diablo
                    </div>
                    <div className="text-[12.5px] text-[#cbd5e1] mt-0.5">
                      {props.wildFruitActive
                        ? `¡Una fruta brotó en ${props.wildFruitZoneName || 'alguna isla'}! Navega y búscala bajo el árbol brillante.`
                        : `Próximo brote en ${Math.floor((props.wildFruitTimerSec ?? 600) / 60)}m ${(props.wildFruitTimerSec ?? 600) % 60}s`}
                    </div>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded text-[11px] font-bold border shrink-0 ${
                      props.wildFruitActive
                        ? 'bg-[#4c1d95]/80 border-[#c084fc] text-[#f5d0fe]'
                        : 'bg-[#0b1929] border-white/15 text-[#94a3b8]'
                    }`}
                  >
                    {props.wildFruitActive ? '¡Disponible!' : 'En crecimiento'}
                  </span>
                </div>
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
                    <FruitIconCanvas fruitId={df.id} size={52} className="shrink-0" />
                    <div className="space-y-1.5 text-[13px] min-w-0 flex-1">
                      <div className="font-display font-bold text-[#fde047] flex items-center gap-1.5 flex-wrap">
                        {df.name} [{awk.tag}]
                        {isCurrentFruitAwakened && <span className="text-xs font-sans font-black text-[#4ade80]">[DESPERTADA]</span>}
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {formatFruitBonusStats(df.id).map((tag) => (
                          <span
                            key={tag}
                            className="px-1.5 py-0.5 rounded bg-[#052e16]/85 border border-[#4ade80]/35 text-[11px] font-bold font-mono-num text-[#86efac]"
                          >
                            {tag}
                          </span>
                        ))}
                        {df.debuff && (
                          <span
                            className="px-1.5 py-0.5 rounded text-[11px] font-bold border bg-[#060f1c]"
                            style={{ borderColor: `${df.debuff.color}88`, color: df.debuff.color }}
                          >
                            Debuff: {df.debuff.name}
                          </span>
                        )}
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

          {/* GUARDADO NUBE Y JSON */}
          {tab === 'guardado' && (
            <div className="space-y-4 max-w-xl">
              {props.cloudAccount ? (
                <div className="rounded-xl border border-[#4ade80]/40 bg-[#072116]/75 p-4 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-sm font-bold text-[#4ade80]">
                      Cuenta en la nube: {props.cloudAccount.displayName}
                    </div>
                    <span className="text-xs font-mono-num text-[#bae6fd]">
                      {props.cloudSaveStatus === 'saving'
                        ? 'Guardando...'
                        : props.cloudSaveStatus === 'error'
                          ? 'Error al guardar'
                          : 'Sincronizado ✓'}
                    </span>
                  </div>
                  <p className="text-xs text-[#cbd5e1]">
                    Tu personaje se guarda automáticamente en la base de datos. Puedes iniciar sesión desde cualquier dispositivo con tu nombre único y contraseña.
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => props.onSaveCloudNow?.()}
                      className="px-3.5 py-2 rounded bg-[#0e7490] hover:bg-[#0891b2] text-white font-bold text-xs cursor-pointer"
                    >
                      Guardar en la Nube ahora
                    </button>
                    <button
                      type="button"
                      onClick={() => props.onLogoutAccount?.()}
                      className="px-3.5 py-2 rounded bg-[#7f1d1d] hover:bg-[#991b1b] text-[#fecaca] font-bold text-xs cursor-pointer"
                    >
                      Cerrar Sesión
                    </button>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-[#fb7185]/45 bg-[#2a0b12]/70 p-3 text-xs text-[#fecdd3]">
                  Sesión online requerida. Vuelve al Menú Principal para iniciar sesión con tu cuenta.
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={props.onBackMenu} className="px-3.5 py-2 rounded bg-white/10 hover:bg-white/15 text-white text-xs font-bold cursor-pointer">
                  Volver al Menú Principal
                </button>
              </div>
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
