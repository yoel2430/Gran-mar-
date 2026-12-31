import React from 'react';
import {
  CLASSES,
  DEVIL_FRUITS,
  RARITY_COLORS,
  RARITY_NAMES,
  SLOT_NAMES,
  computeDerived,
  computePower,
} from '../../rpg/data';
import { BaseStats, ItemInstance, PlayerData } from '../../rpg/types';
import { FruitIconCanvas } from './RpgModals';
import { ItemIconCanvas } from './ItemIconCanvas';

export type InspectableItem = Omit<ItemInstance, 'uid' | 'qty'> & {
  uid?: string;
  qty?: number;
};

const STAT_LABELS: Record<keyof BaseStats, string> = {
  fuerza: 'Fuerza (STR)',
  agilidad: 'Agilidad (AGI)',
  vitalidad: 'Vitalidad (VIT)',
  espiritu: 'Espíritu (INT)',
};

export function getItemStatLines(it: InspectableItem): { label: string; value: string; accent?: string }[] {
  const mult = 1 + (it.upgradeLevel || 0) * 0.14;
  const lines: { label: string; value: string; accent?: string }[] = [];

  if (it.atk) lines.push({ label: 'Ataque', value: `+${Math.round(it.atk * mult)}`, accent: '#fb923c' });
  if (it.def) lines.push({ label: 'Defensa', value: `+${Math.round(it.def * mult)}`, accent: '#60a5fa' });
  if (it.hp) lines.push({ label: 'HP Máx', value: `+${Math.round(it.hp * mult)}`, accent: '#4ade80' });
  if (it.mp) lines.push({ label: 'MP Máx', value: `+${Math.round(it.mp * mult)}`, accent: '#38bdf8' });

  if (it.stats) {
    (['fuerza', 'agilidad', 'vitalidad', 'espiritu'] as (keyof BaseStats)[]).forEach((k) => {
      const raw = it.stats?.[k];
      if (raw) {
        lines.push({
          label: STAT_LABELS[k],
          value: `+${Math.round(raw * mult)}`,
          accent: '#f8fafc',
        });
      }
    });
  }

  if (it.atkPct) lines.push({ label: 'Daño Físico', value: `+${Math.round(it.atkPct * 100)}%`, accent: '#fde047' });
  if (it.magAtkPct) lines.push({ label: 'Daño Mágico', value: `+${Math.round(it.magAtkPct * 100)}%`, accent: '#fde047' });
  if (it.spiritPct) lines.push({ label: 'Espíritu Total', value: `+${Math.round(it.spiritPct * 100)}%`, accent: '#c084fc' });
  if (it.strDefPct) lines.push({ label: 'Fuerza y Def.', value: `+${Math.round(it.strDefPct * 100)}%`, accent: '#fbbf24' });
  if (it.speedPct) lines.push({ label: 'Vel. Movimiento/Atq', value: `+${Math.round(it.speedPct * 100)}%`, accent: '#67e8f9' });
  if (it.critPct) lines.push({ label: 'Prob. Crítico', value: `+${Math.round(it.critPct * 100)}%`, accent: '#fde047' });
  if (it.poison) lines.push({ label: 'Efecto Especial', value: 'Veneno al golpear', accent: '#a855f7' });

  if (it.healAmt) {
    lines.push({
      label: it.kind === 'pocion_mp' ? 'Restaura MP' : 'Restaura HP',
      value: `+${it.healAmt}`,
      accent: it.kind === 'pocion_mp' ? '#38bdf8' : '#4ade80',
    });
  }
  if (it.staminaAmt) {
    lines.push({
      label: 'Estamina Grumete',
      value: `+${it.staminaAmt}`,
      accent: '#f59e0b',
    });
  }
  return lines;
}

export function getShortEquipSummary(it: InspectableItem): string {
  const mult = 1 + (it.upgradeLevel || 0) * 0.14;
  const parts: string[] = [];
  if (it.atk) parts.push(`+${Math.round(it.atk * mult)} Atq`);
  if (it.def) parts.push(`+${Math.round(it.def * mult)} Def`);
  if (it.hp) parts.push(`+${Math.round(it.hp * mult)} HP`);
  if (it.mp) parts.push(`+${Math.round(it.mp * mult)} MP`);
  if (it.stats?.fuerza) parts.push(`+${Math.round(it.stats.fuerza * mult)} FUE`);
  if (it.stats?.agilidad) parts.push(`+${Math.round(it.stats.agilidad * mult)} AGI`);
  if (it.stats?.vitalidad) parts.push(`+${Math.round(it.stats.vitalidad * mult)} VIT`);
  if (it.stats?.espiritu) parts.push(`+${Math.round(it.stats.espiritu * mult)} ESP`);
  if (it.critPct) parts.push(`+${Math.round(it.critPct * 100)}% Crít`);
  if (it.speedPct) parts.push(`+${Math.round(it.speedPct * 100)}% Vel`);
  if (it.atkPct) parts.push(`+${Math.round(it.atkPct * 100)}% Daño`);
  if (it.magAtkPct) parts.push(`+${Math.round(it.magAtkPct * 100)}% Mag`);
  return parts.slice(0, 3).join(' · ');
}

function fmtDelta(val: number, suffix = ''): string {
  return `${val > 0 ? '+' : ''}${val}${suffix}`;
}

export const ItemTooltipOverlay: React.FC<{
  item: InspectableItem;
  player: PlayerData;
  isEquipped: boolean;
  pos: { x: number; y: number };
}> = ({ item, player, isEquipped, pos }) => {
  const rarityCol = RARITY_COLORS[item.rarity];
  const statLines = getItemStatLines(item);
  const wrongClass = Boolean(item.slot === 'arma' && item.classReq && item.classReq !== player.classId);
  const lowLevel = player.level < (item.levelReq || 1);
  const currentInSlot = item.slot ? player.equipment[item.slot] : undefined;

  // Simulate equipping this item on the player to show EXACT real character stat deltas
  let deltas: { label: string; delta: number; suffix?: string }[] = [];
  let powerDelta = 0;
  if (item.kind === 'equipo' && item.slot && !isEquipped) {
    const baseDerived = computeDerived(player);
    const basePower = computePower(player);
    const simItem: ItemInstance = {
      ...item,
      uid: item.uid || 'sim_item',
      qty: item.qty || 1,
    };
    const simPlayer: PlayerData = {
      ...player,
      equipment: {
        ...player.equipment,
        [item.slot]: simItem,
      },
    };
    const nextDerived = computeDerived(simPlayer);
    const nextPower = computePower(simPlayer);
    powerDelta = nextPower - basePower;

    const candidates: { label: string; delta: number; suffix?: string }[] = [
      { label: 'Poder', delta: powerDelta },
      { label: 'Atq Físico', delta: nextDerived.physAtk - baseDerived.physAtk },
      { label: 'Atq Mágico', delta: nextDerived.magAtk - baseDerived.magAtk },
      { label: 'Defensa', delta: nextDerived.defense - baseDerived.defense },
      { label: 'HP Máx', delta: nextDerived.maxHp - baseDerived.maxHp },
      { label: 'MP Máx', delta: nextDerived.maxMp - baseDerived.maxMp },
      { label: 'Crítico', delta: Math.round((nextDerived.critChance - baseDerived.critChance) * 100), suffix: '%' },
      { label: 'Evasión', delta: Number(((nextDerived.evasion - baseDerived.evasion) * 100).toFixed(1)), suffix: '%' },
      { label: 'Velocidad', delta: nextDerived.moveSpeed - baseDerived.moveSpeed },
    ];
    deltas = candidates.filter((c) => Math.abs(c.delta) > 0);
  }

  // Clamp tooltip cleanly within viewport
  const cardW = 286;
  const estH = 290 + (deltas.length > 0 ? 90 : 0);
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 720;
  let left = pos.x + 16;
  let top = pos.y + 16;
  if (left + cardW > vw - 12) left = Math.max(12, pos.x - cardW - 14);
  if (top + estH > vh - 12) top = Math.max(12, vh - estH - 12);

  const fruitMeta = item.fruitId ? DEVIL_FRUITS[item.fruitId] : null;

  return (
    <div
      className="fixed z-50 pointer-events-none rounded-xl border-2 bg-[#07111d]/98 shadow-2xl p-3 text-xs space-y-2.5"
      style={{
        left,
        top,
        width: cardW,
        borderColor: rarityCol,
        boxShadow:
          item.rarity === 'tesoro_sagrado'
            ? '0 14px 36px rgba(0,0,0,0.82), 0 0 26px rgba(254,240,138,0.45), inset 0 0 22px rgba(34,211,238,0.16)'
            : item.rarity === 'mitico'
              ? '0 14px 36px rgba(0,0,0,0.82), 0 0 24px rgba(244,63,94,0.42), inset 0 0 18px rgba(251,146,60,0.14)'
              : `0 12px 32px rgba(0,0,0,0.72), 0 0 18px ${rarityCol}33`,
      }}
    >
      {/* Header */}
      <div className="flex items-start gap-2.5">
        <div
          className="w-13 h-13 rounded-lg border flex items-center justify-center shrink-0 bg-[#050b12]"
          style={{ borderColor: `${rarityCol}99` }}
        >
          {item.fruitId ? (
            <FruitIconCanvas fruitId={item.fruitId} size={44} />
          ) : (
            <ItemIconCanvas item={item} size={44} />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="font-display font-bold text-sm leading-tight" style={{ color: rarityCol }}>
            {item.name}
            {item.upgradeLevel ? <span className="text-[#fde047]"> +{item.upgradeLevel}</span> : null}
          </div>
          <div className="flex flex-wrap items-center gap-1.5 mt-0.5 text-[11px] font-semibold">
            <span style={{ color: rarityCol }}>{RARITY_NAMES[item.rarity]}</span>
            {item.slot && <span className="text-[#94a3b8]">· {SLOT_NAMES[item.slot]}</span>}
            {isEquipped && (
              <span className="px-1.5 py-0.2 rounded bg-[#052e16] text-[#4ade80] border border-[#4ade80]/40 text-[10px]">
                EQUIPADO
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Requirements */}
      {item.kind === 'equipo' && (
        <div className="flex flex-wrap gap-2 text-[11px] font-bold">
          <span className={lowLevel ? 'text-[#f87171]' : 'text-[#cbd5e1]'}>
            Nivel req.: {item.levelReq || 1}
          </span>
          {item.slot === 'arma' && item.classReq && (
            <span className={wrongClass ? 'text-[#f87171]' : 'text-[#4ade80]'}>
              · Solo {CLASSES[item.classReq].name}
            </span>
          )}
        </div>
      )}

      {/* Direct Bonus Stats */}
      {statLines.length > 0 && (
        <div className="rounded-lg bg-[#0d1c2f] border border-white/10 p-2 space-y-1">
          <div className="text-[10.5px] font-bold uppercase tracking-wider text-[#94a3b8]">
            {item.upgradeLevel ? `Estadísticas del objeto (+${item.upgradeLevel} incluido)` : 'Estadísticas que otorga'}
          </div>
          <div className="grid grid-cols-1 gap-0.5">
            {statLines.map((ln, idx) => (
              <div key={idx} className="flex items-center justify-between gap-2 font-mono-num">
                <span className="text-[#cbd5e1]">{ln.label}</span>
                <span className="font-bold" style={{ color: ln.accent || '#4ade80' }}>
                  {ln.value}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Devil Fruit passive */}
      {fruitMeta && (
        <div className="rounded-lg bg-[#1b1230] border border-[#a78bfa]/40 p-2 text-[11.5px] text-[#ddd6fe]">
          <div className="font-bold text-[#f0abfc]">{fruitMeta.type}</div>
          <div className="mt-0.5">{fruitMeta.passive}</div>
        </div>
      )}

      {/* Live Comparison vs Currently Equipped */}
      {item.kind === 'equipo' && item.slot && !isEquipped && (
        <div className="rounded-lg bg-[#091522] border border-[#38bdf8]/35 p-2 space-y-1">
          <div className="flex items-center justify-between gap-2 text-[10.5px] font-bold">
            <span className="text-[#7dd3fc] uppercase tracking-wider">
              {currentInSlot ? `Comparado vs ${currentInSlot.name}` : 'Al equipar (ranura vacía)'}
            </span>
          </div>
          {deltas.length === 0 ? (
            <div className="text-[11px] text-[#94a3b8]">Sin cambios en estadísticas finales.</div>
          ) : (
            <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 font-mono-num text-[11px]">
              {deltas.map((c) => (
                <div key={c.label} className="flex items-center justify-between gap-1">
                  <span className="text-[#94a3b8] truncate">{c.label}</span>
                  <span className={`font-bold ${c.delta > 0 ? 'text-[#4ade80]' : 'text-[#f87171]'}`}>
                    {fmtDelta(c.delta, c.suffix)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Description & Price */}
      <div className="text-[11px] text-[#94a3b8] leading-snug">{item.desc}</div>
      {item.price > 0 && (
        <div className="flex justify-between text-[11px] font-mono-num pt-1 border-t border-white/10">
          <span className="text-[#64748b]">Valor base</span>
          <span className="text-[#fbbf24] font-bold">฿ {item.price.toLocaleString('es-ES')}</span>
        </div>
      )}
    </div>
  );
};
