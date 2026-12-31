import { RARITY_COLORS } from './data';
import { drawDevilFruitIcon } from './sprites';
import { ItemInstance, Rarity } from './types';

const INK = '#0a0f1c';

function shade(hex: string, delta: number): string {
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!m) return hex;
  const c = (n: number) => Math.max(0, Math.min(255, n));
  return `#${c(parseInt(m[1], 16) + delta).toString(16).padStart(2, '0')}${c(parseInt(m[2], 16) + delta).toString(16).padStart(2, '0')}${c(parseInt(m[3], 16) + delta).toString(16).padStart(2, '0')}`;
}

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string, s: number) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x * s), Math.round(y * s), Math.max(1, Math.round(w * s)), Math.max(1, Math.round(h * s)));
}

function box(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, fill: string, outline: string, s: number) {
  px(ctx, x - 1, y, w + 2, h, outline, s);
  px(ctx, x, y - 1, w, h + 2, outline, s);
  px(ctx, x, y, w, h, fill, s);
}

/**
 * Draws a crisp 16x16 virtual-pixel icon matching the exact in-game visual design
 * of every weapon, hat, coat, pants, boots, amulet, potion, stone, and Devil Fruit.
 */
export function drawItemIcon(
  ctx: CanvasRenderingContext2D,
  item: Pick<ItemInstance, 'kind' | 'slot' | 'shape' | 'color' | 'rarity' | 'fruitId' | 'upgradeLevel' | 'templateId'>,
  size: number,
) {
  ctx.clearRect(0, 0, size, size);
  ctx.imageSmoothingEnabled = false;

  if (item.fruitId) {
    drawDevilFruitIcon(ctx, item.fruitId, size / 2, size / 2, size * 0.92, item.rarity === 'legendario');
    return;
  }

  const s = size / 16;
  const col = item.color || RARITY_COLORS[item.rarity as Rarity] || '#94a3b8';
  const dark = shade(col, -42);
  const hi = shade(col, 44);
  const rareGlow =
    item.rarity === 'tesoro_sagrado' ||
    item.rarity === 'mitico' ||
    item.rarity === 'legendario' ||
    item.rarity === 'epico' ||
    item.rarity === 'raro' ||
    (item.upgradeLevel || 0) >= 7;

  if (rareGlow) {
    const g = ctx.createRadialGradient(size / 2, size / 2, size * 0.08, size / 2, size / 2, size * 0.48);
    const glowCol = (item.upgradeLevel || 0) >= 12 ? '#fde047' : RARITY_COLORS[item.rarity as Rarity] || col;
    g.addColorStop(0, `${glowCol}55`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }

  // Consumables & materials
  if (item.kind === 'pocion_hp' || item.kind === 'pocion_mp') {
    const liq = item.kind === 'pocion_hp' ? '#ef4444' : '#3b82f6';
    const liqHi = item.kind === 'pocion_hp' ? '#fca5a5' : '#93c5fd';
    box(ctx, 6, 2, 4, 2, '#92400e', INK, s);
    box(ctx, 5, 4, 6, 2, '#e2e8f0', INK, s);
    box(ctx, 4, 6, 8, 7, liq, INK, s);
    px(ctx, 5, 7, 2, 4, liqHi, s);
    px(ctx, 9, 11, 2, 1, shade(liq, -45), s);
    return;
  }
  if (item.kind === 'piedra_mejora' || item.kind === 'piedra_mejora_2' || item.kind === 'piedra_mejora_3') {
    box(ctx, 5, 3, 6, 10, col, INK, s);
    box(ctx, 3, 6, 10, 4, col, INK, s);
    px(ctx, 6, 4, 2, 5, '#ffffff', s);
    px(ctx, 8, 8, 3, 4, dark, s);
    return;
  }
  if (item.kind === 'polvo_protector') {
    box(ctx, 4, 5, 8, 8, '#7e22ce', INK, s);
    box(ctx, 6, 3, 4, 2, '#fde047', INK, s);
    px(ctx, 5, 6, 3, 3, '#e9d5ff', s);
    px(ctx, 10, 2, 2, 2, '#fde047', s);
    px(ctx, 2, 4, 2, 2, '#c084fc', s);
    return;
  }
  if (item.kind === 'plano_maxim') {
    box(ctx, 3, 4, 10, 8, '#fef3c7', '#92400e', s);
    px(ctx, 5, 6, 6, 1, '#0284c7', s);
    px(ctx, 4, 8, 8, 1, '#d97706', s);
    px(ctx, 6, 10, 4, 1, '#0284c7', s);
    box(ctx, 11, 3, 2, 10, '#ca8a04', INK, s);
    return;
  }
  if (item.kind === 'piedra_despertar') {
    box(ctx, 4, 4, 8, 8, '#ec4899', '#fde047', s);
    px(ctx, 6, 2, 4, 2, '#fde047', s);
    px(ctx, 6, 12, 4, 2, '#fde047', s);
    px(ctx, 6, 6, 4, 4, '#ffffff', s);
    return;
  }
  if (item.kind === 'material_raid') {
    box(ctx, 5, 4, 6, 8, col, '#fde047', s);
    px(ctx, 6, 2, 4, 2, '#fb923c', s);
    px(ctx, 6, 5, 2, 4, '#fef08a', s);
    px(ctx, 8, 8, 2, 3, dark, s);
    return;
  }
  if (item.kind === 'material_kraken') {
    const id = item.templateId || '';
    if (id === 'ventosa_abisal') {
      box(ctx, 3, 4, 10, 8, '#9333ea', INK, s);
      box(ctx, 5, 6, 6, 4, '#f5d0fe', '#4c1d95', s);
      px(ctx, 7, 7, 2, 2, '#581c87', s);
    } else if (id === 'escamas_marea_negra') {
      box(ctx, 4, 3, 8, 7, '#0f766e', INK, s);
      px(ctx, 5, 10, 6, 3, '#115e59', s);
      px(ctx, 5, 4, 4, 2, '#5eead4', s);
      px(ctx, 6, 7, 4, 1, '#2dd4bf', s);
    } else if (id === 'tinta_primordial') {
      box(ctx, 6, 2, 4, 2, '#4338ca', INK, s);
      box(ctx, 4, 5, 8, 8, '#1e1b4b', '#818cf8', s);
      px(ctx, 5, 6, 2, 4, '#a5b4fc', s);
      px(ctx, 8, 9, 3, 2, '#6366f1', s);
    } else if (id === 'pico_titan') {
      box(ctx, 3, 4, 6, 5, '#e7e5e4', INK, s);
      box(ctx, 7, 6, 5, 5, '#d6d3d1', INK, s);
      box(ctx, 10, 9, 3, 4, '#a8a29e', INK, s);
      px(ctx, 4, 5, 3, 2, '#ffffff', s);
    } else if (id === 'ojo_del_abismo') {
      box(ctx, 2, 5, 12, 6, '#fbbf24', '#451a03', s);
      px(ctx, 4, 4, 8, 8, '#fde047', s);
      px(ctx, 4, 7, 8, 2, '#09090b', s);
      px(ctx, 5, 5, 2, 2, '#ffffff', s);
    } else if (id === 'nucleo_remolino') {
      box(ctx, 4, 4, 8, 8, '#0284c7', '#e0f2fe', s);
      px(ctx, 5, 5, 6, 2, '#7dd3fc', s);
      px(ctx, 5, 9, 6, 2, '#38bdf8', s);
      px(ctx, 6, 7, 4, 2, '#ffffff', s);
    } else if (id === 'sangre_leviatan') {
      box(ctx, 5, 2, 6, 2, '#fde047', INK, s);
      box(ctx, 4, 5, 8, 8, '#be123c', '#fda4af', s);
      px(ctx, 5, 6, 2, 4, '#ffe4e6', s);
      px(ctx, 8, 9, 2, 3, '#881337', s);
    } else {
      // perla_sagrada
      px(ctx, 7, 1, 2, 2, '#fef08a', s);
      px(ctx, 7, 13, 2, 2, '#fef08a', s);
      px(ctx, 1, 7, 2, 2, '#fef08a', s);
      px(ctx, 13, 7, 2, 2, '#fef08a', s);
      box(ctx, 4, 4, 8, 8, '#fef08a', '#ca8a04', s);
      px(ctx, 5, 5, 3, 3, '#ffffff', s);
      px(ctx, 9, 9, 2, 2, '#fde047', s);
    }
    return;
  }

  // Equipment slots
  switch (item.slot) {
    case 'arma': {
      if (item.shape === 'rifle') {
        box(ctx, 2, 8, 4, 4, '#78350f', INK, s);
        box(ctx, 4, 6, 10, 3, col, INK, s);
        px(ctx, 12, 6, 2, 2, '#fbbf24', s);
        px(ctx, 5, 6, 6, 1, '#f8fafc', s);
      } else if (item.shape === 'guante') {
        box(ctx, 4, 4, 8, 7, col, INK, s);
        box(ctx, 3, 9, 4, 4, dark, INK, s);
        px(ctx, 5, 5, 5, 2, hi, s);
        px(ctx, 4, 11, 8, 2, '#fbbf24', s);
      } else if (item.shape === 'garfio') {
        box(ctx, 2, 9, 5, 4, '#b45309', INK, s);
        box(ctx, 6, 3, 6, 2, '#fbbf24', INK, s);
        box(ctx, 11, 4, 2, 5, '#fbbf24', INK, s);
        box(ctx, 7, 8, 5, 2, '#fde047', INK, s);
        px(ctx, 7, 3, 4, 1, '#ffffff', s);
      } else if (item.shape === 'baston') {
        box(ctx, 7, 3, 2, 11, '#0284c7', INK, s);
        px(ctx, 7, 7, 2, 3, '#f97316', s);
        box(ctx, 6, 1, 4, 3, col, '#e0f2fe', s);
        px(ctx, 7, 2, 2, 1, '#ffffff', s);
      } else if (item.shape === 'nonosama') {
        box(ctx, 7, 3, 2, 12, '#fde047', INK, s);
        box(ctx, 5, 1, 6, 4, '#38bdf8', '#fde047', s);
        px(ctx, 7, 2, 2, 2, '#ffffff', s);
      } else if (item.shape === 'greba') {
        box(ctx, 4, 3, 5, 8, col, INK, s);
        box(ctx, 4, 10, 9, 3, dark, INK, s);
        px(ctx, 5, 4, 2, 5, hi, s);
        px(ctx, 9, 9, 4, 2, '#fde047', s);
      } else if (item.shape === 'curva') {
        // Curved pirate saber / Yoru
        box(ctx, 2, 11, 3, 3, '#78350f', INK, s);
        box(ctx, 4, 9, 3, 3, '#fbbf24', INK, s);
        box(ctx, 6, 7, 4, 3, col, INK, s);
        box(ctx, 9, 4, 4, 4, col, INK, s);
        box(ctx, 11, 2, 3, 3, hi, INK, s);
      } else {
        // Straight katana
        box(ctx, 2, 11, 3, 3, '#78350f', INK, s);
        box(ctx, 4, 9, 3, 2, '#fbbf24', INK, s);
        for (let i = 0; i < 6; i++) {
          px(ctx, 6 + i, 8 - i, 2, 2, i >= 4 ? '#ffffff' : col, s);
          px(ctx, 5 + i, 8 - i, 1, 1, INK, s);
        }
      }
      return;
    }

    case 'sombrero': {
      if (item.shape === 'gorra_marina') {
        box(ctx, 3, 5, 10, 4, '#f8fafc', INK, s);
        box(ctx, 4, 9, 10, 2, '#1e3a8a', INK, s);
        px(ctx, 6, 6, 4, 2, '#fbbf24', s);
      } else if (item.shape === 'casco') {
        box(ctx, 3, 4, 10, 7, col, INK, s);
        px(ctx, 4, 5, 3, 5, hi, s);
        box(ctx, 5, 2, 6, 2, '#fbbf24', INK, s);
        px(ctx, 4, 9, 8, 2, dark, s);
      } else if (item.shape === 'tricornio') {
        box(ctx, 1, 8, 14, 3, dark, '#fbbf24', s);
        box(ctx, 4, 4, 8, 4, col, INK, s);
        px(ctx, 7, 5, 2, 2, '#fbbf24', s);
        px(ctx, 5, 4, 2, 1, hi, s);
      } else {
        // Straw hat
        box(ctx, 1, 8, 14, 3, col, INK, s);
        box(ctx, 4, 4, 8, 4, hi, INK, s);
        px(ctx, 4, 7, 8, 2, '#dc2626', s);
      }
      return;
    }

    case 'abrigo': {
      if (item.shape === 'capa_justicia') {
        box(ctx, 2, 3, 12, 10, '#f8fafc', '#1e3a8a', s);
        px(ctx, 1, 3, 3, 2, '#fbbf24', s);
        px(ctx, 12, 3, 3, 2, '#fbbf24', s);
        px(ctx, 6, 5, 4, 6, '#1e3a8a', s);
      } else if (item.shape === 'capa') {
        box(ctx, 3, 3, 10, 10, col, INK, s);
        px(ctx, 2, 8, 2, 5, dark, s);
        px(ctx, 12, 8, 2, 5, dark, s);
        px(ctx, 6, 3, 4, 2, '#fde047', s);
        px(ctx, 4, 5, 2, 6, hi, s);
      } else {
        // Vest / jacket
        box(ctx, 4, 3, 8, 10, col, INK, s);
        px(ctx, 7, 4, 2, 9, '#f8fafc', s);
        px(ctx, 4, 11, 8, 2, '#fbbf24', s);
        px(ctx, 2, 4, 2, 5, dark, s);
        px(ctx, 12, 4, 2, 5, dark, s);
      }
      return;
    }

    case 'pantalon': {
      box(ctx, 3, 2, 10, 3, '#fbbf24', INK, s);
      box(ctx, 3, 5, 4, 9, col, INK, s);
      box(ctx, 9, 5, 4, 9, dark, INK, s);
      px(ctx, 4, 5, 2, 7, hi, s);
      px(ctx, 7, 2, 2, 3, '#fef08a', s);
      return;
    }

    case 'botas': {
      box(ctx, 3, 3, 5, 8, col, INK, s);
      box(ctx, 3, 10, 10, 3, dark, INK, s);
      px(ctx, 3, 3, 5, 2, '#fde047', s);
      px(ctx, 4, 5, 2, 4, hi, s);
      return;
    }

    case 'amuleto': {
      if (item.shape === 'tambores') {
        box(ctx, 3, 3, 4, 4, '#0f172a', '#fde047', s);
        box(ctx, 9, 3, 4, 4, '#0f172a', '#fde047', s);
        box(ctx, 6, 9, 4, 4, '#0f172a', '#fde047', s);
        px(ctx, 4, 4, 2, 2, '#38bdf8', s);
        px(ctx, 10, 4, 2, 2, '#38bdf8', s);
        px(ctx, 7, 10, 2, 2, '#38bdf8', s);
      } else {
        px(ctx, 5, 2, 6, 1, '#fde047', s);
        px(ctx, 4, 3, 1, 4, '#fde047', s);
        px(ctx, 11, 3, 1, 4, '#fde047', s);
        box(ctx, 5, 6, 6, 6, col, '#fde047', s);
        px(ctx, 6, 7, 2, 2, '#ffffff', s);
      }
      return;
    }
  }
}
