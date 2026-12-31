import { RARITY_COLORS } from './data';
import { drawDevilFruitIcon } from './sprites';
import { ItemInstance, Rarity } from './types';

const INK = '#070b14';

export type RarityTier = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export function getRarityTier(rarity?: Rarity): RarityTier {
  switch (rarity) {
    case 'tesoro_sagrado':
      return 6;
    case 'mitico':
      return 5;
    case 'legendario':
      return 4;
    case 'epico':
      return 3;
    case 'raro':
      return 2;
    case 'poco_comun':
      return 1;
    default:
      return 0;
  }
}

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

function diamond(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string, s: number) {
  for (let dy = -r; dy <= r; dy++) {
    const span = r - Math.abs(dy);
    px(ctx, cx - span, cy + dy, span * 2 + 1, 1, color, s);
  }
}

function sparkle(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string, s: number) {
  px(ctx, cx - r, cy, r * 2 + 1, 1, color, s);
  px(ctx, cx, cy - r, 1, r * 2 + 1, color, s);
  px(ctx, cx, cy, 1, 1, '#ffffff', s);
}

function getTierPalette(rarity: Rarity, baseColor: string) {
  const tier = getRarityTier(rarity);
  if (tier === 6) {
    return {
      tier,
      main: '#fef9c3',
      hi: '#ffffff',
      dark: '#b45309',
      trim: '#fbbf24',
      trimHi: '#fffbeb',
      gem: '#22d3ee',
      gemHi: '#e0f2fe',
      outline: '#713f12',
      glow: '#fde047',
      glow2: '#22d3ee',
    };
  }
  if (tier === 5) {
    return {
      tier,
      main: baseColor || '#fb7185',
      hi: '#fecdd3',
      dark: '#4c0519',
      trim: '#fb923c',
      trimHi: '#fef08a',
      gem: '#fde047',
      gemHi: '#ffffff',
      outline: '#2b0612',
      glow: '#f43f5e',
      glow2: '#fb923c',
    };
  }
  if (tier === 4) {
    return {
      tier,
      main: baseColor || '#fbbf24',
      hi: '#fef08a',
      dark: shade(baseColor || '#fbbf24', -65),
      trim: '#fde047',
      trimHi: '#ffffff',
      gem: '#ef4444',
      gemHi: '#fecaca',
      outline: '#2c1502',
      glow: '#fbbf24',
      glow2: '#fde68a',
    };
  }
  if (tier === 3) {
    return {
      tier,
      main: baseColor || '#c084fc',
      hi: shade(baseColor || '#c084fc', 48),
      dark: shade(baseColor || '#c084fc', -58),
      trim: '#e879f9',
      trimHi: '#fae8ff',
      gem: '#38bdf8',
      gemHi: '#e0f2fe',
      outline: '#160826',
      glow: '#c084fc',
      glow2: '#a855f7',
    };
  }
  if (tier === 2) {
    return {
      tier,
      main: baseColor || '#38bdf8',
      hi: shade(baseColor || '#38bdf8', 46),
      dark: shade(baseColor || '#38bdf8', -50),
      trim: '#fbbf24',
      trimHi: '#fef08a',
      gem: '#7dd3fc',
      gemHi: '#ffffff',
      outline: INK,
      glow: '#38bdf8',
      glow2: '#0ea5e9',
    };
  }
  if (tier === 1) {
    return {
      tier,
      main: baseColor || '#4ade80',
      hi: shade(baseColor || '#4ade80', 42),
      dark: shade(baseColor || '#4ade80', -46),
      trim: '#d97706',
      trimHi: '#fde68a',
      gem: '#4ade80',
      gemHi: '#dcfce7',
      outline: INK,
      glow: '#4ade80',
      glow2: '#22c55e',
    };
  }
  return {
    tier,
    main: baseColor || '#cbd5e1',
    hi: shade(baseColor || '#cbd5e1', 36),
    dark: shade(baseColor || '#cbd5e1', -44),
    trim: '#94a3b8',
    trimHi: '#e2e8f0',
    gem: '#cbd5e1',
    gemHi: '#f8fafc',
    outline: INK,
    glow: '#94a3b8',
    glow2: '#cbd5e1',
  };
}

function drawRarityBackdrop(ctx: CanvasRenderingContext2D, size: number, pal: ReturnType<typeof getTierPalette>, upg: number, s: number) {
  const { tier } = pal;
  if (tier >= 2 || upg >= 7) {
    const cx = size / 2;
    const cy = size / 2;
    const r = tier >= 6 ? size * 0.52 : tier >= 5 ? size * 0.5 : tier >= 4 ? size * 0.48 : size * 0.44;
    const g = ctx.createRadialGradient(cx, cy, size * 0.05, cx, cy, r);
    const alpha = tier >= 6 ? '99' : tier >= 5 ? '88' : tier >= 4 ? '70' : tier >= 3 ? '58' : '44';
    g.addColorStop(0, `${upg >= 12 ? '#fde047' : pal.glow}${alpha}`);
    if (tier >= 5) g.addColorStop(0.55, `${pal.glow2}44`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }

  // Sacred divine celestial ring + corner rays
  if (tier === 6) {
    ctx.save();
    ctx.strokeStyle = 'rgba(254, 240, 138, 0.72)';
    ctx.lineWidth = Math.max(1, size * 0.032);
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size * 0.39, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(34, 211, 238, 0.65)';
    ctx.lineWidth = Math.max(1, size * 0.022);
    ctx.setLineDash([size * 0.08, size * 0.07]);
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size * 0.44, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Four cardinal rays
    px(ctx, 15, 0, 2, 4, '#fef08a', s);
    px(ctx, 15, 28, 2, 4, '#fef08a', s);
    px(ctx, 0, 15, 4, 2, '#67e8f9', s);
    px(ctx, 28, 15, 4, 2, '#67e8f9', s);
  } else if (tier === 5) {
    // Rising crimson-orange flame wisps behind mythic gear
    px(ctx, 4, 22, 3, 5, '#be123c', s);
    px(ctx, 5, 18, 2, 5, '#fb923c', s);
    px(ctx, 25, 20, 3, 6, '#e11d48', s);
    px(ctx, 26, 15, 2, 5, '#fde047', s);
    px(ctx, 13, 2, 2, 3, '#fb7185', s);
    px(ctx, 18, 3, 2, 2, '#fde047', s);
  } else if (tier === 4) {
    // Subtle golden sunburst corners
    sparkle(ctx, 5, 5, 2, '#fef08a', s);
    sparkle(ctx, 27, 26, 1, '#fbbf24', s);
  } else if (tier === 3) {
    sparkle(ctx, 26, 6, 1, '#f0abfc', s);
    px(ctx, 4, 25, 2, 2, '#c084fc', s);
  }
}

function drawRaritySparkleOverlay(ctx: CanvasRenderingContext2D, pal: ReturnType<typeof getTierPalette>, s: number) {
  if (pal.tier === 6) {
    // Orbiting sacred pearls & cyan glints
    sparkle(ctx, 4, 7, 2, '#fef08a', s);
    sparkle(ctx, 27, 6, 2, '#67e8f9', s);
    sparkle(ctx, 26, 26, 2, '#fef08a', s);
    sparkle(ctx, 6, 26, 1, '#ffffff', s);
  } else if (pal.tier === 5) {
    sparkle(ctx, 5, 8, 1, '#fde047', s);
    sparkle(ctx, 27, 8, 2, '#fb923c', s);
    px(ctx, 25, 25, 2, 2, '#fde047', s);
  } else if (pal.tier === 4) {
    sparkle(ctx, 26, 6, 2, '#ffffff', s);
    px(ctx, 5, 24, 1, 1, '#fef08a', s);
  } else if (pal.tier === 3) {
    px(ctx, 5, 6, 2, 2, '#e879f9', s);
  }
}

/**
 * Draws a razor-sharp 32x32 virtual-pixel icon matching the exact in-game visual design
 * of every weapon, hat, coat, pants, boots, amulet, potion, stone, Kraken material, and Devil Fruit.
 * Higher rarities progressively escalate from practical iron/cloth -> gilded royal -> blazing mythic -> divine sacred relics.
 */
export function drawItemIcon(
  ctx: CanvasRenderingContext2D,
  item: Pick<ItemInstance, 'kind' | 'slot' | 'shape' | 'color' | 'rarity' | 'fruitId' | 'upgradeLevel' | 'templateId'>,
  size: number,
) {
  ctx.clearRect(0, 0, size, size);
  ctx.imageSmoothingEnabled = false;

  if (item.fruitId) {
    drawDevilFruitIcon(
      ctx,
      item.fruitId,
      size / 2,
      size / 2,
      size * 0.92,
      item.rarity === 'legendario' || item.rarity === 'mitico' || item.rarity === 'tesoro_sagrado',
    );
    return;
  }

  const s = size / 32;
  const id = item.templateId || '';
  const col = item.color || RARITY_COLORS[item.rarity as Rarity] || '#94a3b8';
  const pal = getTierPalette(item.rarity as Rarity, col);
  const { tier, main, hi, dark, trim, trimHi, gem, gemHi, outline } = pal;
  const upg = item.upgradeLevel || 0;

  drawRarityBackdrop(ctx, size, pal, upg, s);

  // ============================================================
  // CONSUMABLES & MATERIALS (Crisp 32x32 upgrades)
  // ============================================================
  if (item.kind === 'pocion_hp' || item.kind === 'pocion_mp') {
    const liq = item.kind === 'pocion_hp' ? '#ef4444' : '#3b82f6';
    const liqHi = item.kind === 'pocion_hp' ? '#fca5a5' : '#93c5fd';
    const liqDark = shade(liq, -55);
    box(ctx, 12, 3, 8, 4, '#92400e', INK, s);
    px(ctx, 13, 3, 6, 1, '#d97706', s);
    box(ctx, 11, 7, 10, 4, '#e2e8f0', INK, s);
    px(ctx, 12, 8, 3, 2, '#ffffff', s);
    box(ctx, 8, 12, 16, 15, '#1e293b', INK, s);
    box(ctx, 9, 13, 14, 13, liq, liqDark, s);
    px(ctx, 10, 14, 4, 9, liqHi, s);
    px(ctx, 11, 15, 2, 5, '#ffffff', s);
    px(ctx, 18, 22, 4, 3, liqDark, s);
    px(ctx, 14, 18, 2, 2, '#ffffff', s);
    return;
  }

  if (item.kind === 'piedra_mejora' || item.kind === 'piedra_mejora_2' || item.kind === 'piedra_mejora_3') {
    box(ctx, 10, 4, 12, 24, main, outline, s);
    box(ctx, 6, 11, 20, 10, main, outline, s);
    px(ctx, 12, 6, 5, 11, hi, s);
    px(ctx, 13, 8, 2, 6, '#ffffff', s);
    px(ctx, 17, 16, 5, 9, dark, s);
    if (item.kind !== 'piedra_mejora') {
      diamond(ctx, 16, 16, 4, '#fef08a', s);
      px(ctx, 15, 15, 2, 2, '#ffffff', s);
    }
    if (item.kind === 'piedra_mejora_3') drawRaritySparkleOverlay(ctx, pal, s);
    return;
  }

  if (item.kind === 'polvo_protector') {
    box(ctx, 8, 10, 16, 17, '#6b21a8', '#2e1065', s);
    box(ctx, 11, 6, 10, 4, '#fbbf24', INK, s);
    px(ctx, 10, 12, 5, 7, '#e9d5ff', s);
    px(ctx, 11, 13, 2, 4, '#ffffff', s);
    px(ctx, 17, 20, 6, 5, '#4c1d95', s);
    sparkle(ctx, 24, 6, 2, '#fde047', s);
    sparkle(ctx, 5, 9, 1, '#e879f9', s);
    return;
  }

  if (item.kind === 'plano_maxim') {
    box(ctx, 5, 7, 22, 18, '#fef3c7', '#92400e', s);
    px(ctx, 8, 11, 14, 2, '#0284c7', s);
    px(ctx, 7, 15, 16, 2, '#d97706', s);
    px(ctx, 10, 19, 11, 2, '#0284c7', s);
    box(ctx, 23, 5, 4, 22, '#ca8a04', INK, s);
    px(ctx, 24, 6, 1, 20, '#fef08a', s);
    sparkle(ctx, 7, 5, 2, '#fde047', s);
    return;
  }

  if (item.kind === 'piedra_despertar') {
    diamond(ctx, 16, 16, 12, '#fde047', s);
    diamond(ctx, 16, 16, 9, '#ec4899', s);
    diamond(ctx, 16, 16, 5, '#f9a8d4', s);
    px(ctx, 14, 14, 4, 4, '#ffffff', s);
    drawRaritySparkleOverlay(ctx, pal, s);
    return;
  }

  if (item.kind === 'material_raid') {
    diamond(ctx, 16, 17, 10, outline, s);
    diamond(ctx, 16, 17, 8, main, s);
    px(ctx, 14, 6, 4, 5, '#fb923c', s);
    px(ctx, 15, 4, 2, 4, '#fde047', s);
    px(ctx, 12, 12, 4, 6, '#fef08a', s);
    px(ctx, 18, 18, 4, 5, dark, s);
    drawRaritySparkleOverlay(ctx, pal, s);
    return;
  }

  if (item.kind === 'material_kraken') {
    if (id === 'ventosa_abisal') {
      box(ctx, 6, 8, 20, 16, '#9333ea', INK, s);
      box(ctx, 10, 12, 12, 8, '#f5d0fe', '#4c1d95', s);
      box(ctx, 13, 14, 6, 4, '#581c87', '#c084fc', s);
      px(ctx, 9, 9, 6, 2, '#e9d5ff', s);
    } else if (id === 'escamas_marea_negra') {
      box(ctx, 8, 5, 16, 14, '#0f766e', INK, s);
      box(ctx, 10, 17, 12, 9, '#115e59', INK, s);
      px(ctx, 10, 7, 8, 4, '#5eead4', s);
      px(ctx, 12, 13, 8, 2, '#2dd4bf', s);
      px(ctx, 11, 20, 5, 2, '#99f6e4', s);
    } else if (id === 'tinta_primordial') {
      box(ctx, 12, 4, 8, 4, '#4338ca', INK, s);
      box(ctx, 8, 9, 16, 18, '#1e1b4b', '#818cf8', s);
      px(ctx, 10, 11, 4, 10, '#a5b4fc', s);
      px(ctx, 16, 18, 6, 6, '#4f46e5', s);
      sparkle(ctx, 22, 11, 1, '#e0e7ff', s);
    } else if (id === 'pico_titan') {
      box(ctx, 5, 7, 12, 10, '#f5f5f4', INK, s);
      box(ctx, 12, 12, 11, 10, '#d6d3d1', INK, s);
      box(ctx, 19, 18, 7, 9, '#a8a29e', INK, s);
      px(ctx, 7, 9, 6, 4, '#ffffff', s);
    } else if (id === 'ojo_del_abismo') {
      box(ctx, 4, 10, 24, 12, '#fbbf24', '#451a03', s);
      box(ctx, 8, 7, 16, 18, '#fde047', '#713f12', s);
      px(ctx, 8, 14, 16, 4, '#09090b', s);
      px(ctx, 14, 9, 4, 14, '#09090b', s);
      px(ctx, 10, 10, 4, 4, '#ffffff', s);
      drawRaritySparkleOverlay(ctx, pal, s);
    } else if (id === 'nucleo_remolino') {
      diamond(ctx, 16, 16, 11, '#0284c7', s);
      diamond(ctx, 16, 16, 8, '#38bdf8', s);
      px(ctx, 10, 10, 12, 3, '#e0f2fe', s);
      px(ctx, 10, 19, 12, 3, '#7dd3fc', s);
      px(ctx, 13, 14, 6, 4, '#ffffff', s);
      drawRaritySparkleOverlay(ctx, pal, s);
    } else if (id === 'sangre_leviatan') {
      box(ctx, 10, 4, 12, 4, '#fde047', INK, s);
      box(ctx, 8, 9, 16, 18, '#be123c', '#fda4af', s);
      px(ctx, 10, 11, 4, 10, '#ffe4e6', s);
      px(ctx, 17, 19, 5, 6, '#881337', s);
      drawRaritySparkleOverlay(ctx, pal, s);
    } else {
      // perla_sagrada
      diamond(ctx, 16, 16, 11, '#ca8a04', s);
      diamond(ctx, 16, 16, 9, '#fef08a', s);
      px(ctx, 10, 10, 6, 6, '#ffffff', s);
      px(ctx, 17, 17, 5, 5, '#67e8f9', s);
      drawRaritySparkleOverlay(ctx, pal, s);
    }
    return;
  }

  // ============================================================
  // EQUIPMENT SLOTS (Progressively Extravagant 32x32 Art)
  // ============================================================
  switch (item.slot) {
    case 'arma': {
      // 1) GARFIO (Crocodile Golden Hook)
      if (item.shape === 'garfio') {
        box(ctx, 4, 18, 9, 8, '#92400e', outline, s);
        px(ctx, 5, 19, 7, 2, '#d97706', s);
        box(ctx, 11, 16, 12, 4, '#fbbf24', outline, s);
        // Sculpted golden hook arc
        box(ctx, 14, 6, 12, 4, '#fbbf24', outline, s);
        box(ctx, 22, 9, 4, 10, '#f59e0b', outline, s);
        box(ctx, 10, 6, 5, 6, '#fef08a', outline, s);
        px(ctx, 15, 7, 10, 2, '#ffffff', s);
        // Poison green tip aura
        px(ctx, 9, 10, 3, 4, '#a855f7', s);
        px(ctx, 8, 12, 2, 2, '#e9d5ff', s);
        px(ctx, 15, 17, 4, 2, '#fde047', s);
        drawRaritySparkleOverlay(ctx, pal, s);
        return;
      }

      // 2) NONOSAMA / TRIDENTE SAGRADO
      if (item.shape === 'nonosama') {
        const isSacredTrident = id === 'sagrado_arma_baston' || tier === 6;
        if (isSacredTrident) {
          // Majestic Poseidon Abyssal Gold-and-Pearl Trident
          box(ctx, 14, 8, 4, 22, trim, outline, s);
          px(ctx, 15, 9, 2, 20, '#fef9c3', s);
          // Crossbar wings
          box(ctx, 6, 10, 20, 3, trim, outline, s);
          px(ctx, 7, 10, 18, 1, '#ffffff', s);
          // Outer curving prongs
          box(ctx, 5, 3, 3, 9, '#fef08a', outline, s);
          box(ctx, 24, 3, 3, 9, '#fef08a', outline, s);
          px(ctx, 6, 1, 2, 3, '#67e8f9', s);
          px(ctx, 24, 1, 2, 3, '#67e8f9', s);
          // Tall glowing central spearhead
          box(ctx, 13, 2, 6, 10, gem, '#fef08a', s);
          px(ctx, 15, 0, 2, 3, '#ffffff', s);
          px(ctx, 14, 4, 2, 5, '#e0f2fe', s);
          // Abyssal floating cyan orb at guard
          diamond(ctx, 16, 14, 3, '#22d3ee', s);
          px(ctx, 15, 13, 2, 2, '#ffffff', s);
          drawRaritySparkleOverlay(ctx, pal, s);
        } else {
          // Enel's Báculo Dorado Nonosama
          box(ctx, 14, 6, 4, 24, '#eab308', outline, s);
          px(ctx, 15, 7, 2, 22, '#fef08a', s);
          box(ctx, 10, 2, 12, 8, '#38bdf8', '#fde047', s);
          px(ctx, 12, 4, 8, 4, '#e0f2fe', s);
          px(ctx, 14, 5, 4, 2, '#ffffff', s);
          // Lightning arcs crackling off orb
          px(ctx, 6, 4, 4, 2, '#fde047', s);
          px(ctx, 22, 6, 4, 2, '#fde047', s);
          px(ctx, 12, 12, 8, 2, '#fbbf24', s);
          drawRaritySparkleOverlay(ctx, pal, s);
        }
        return;
      }

      // 3) RIFLE / CANNON (Escalates from Flintlock -> Star Cannon -> Solar Railgun -> Poseidon Celestial Cannon)
      if (item.shape === 'rifle') {
        if (tier >= 6) {
          // Celestial Poseidon Twin-Barrel Golden Cannon
          box(ctx, 3, 18, 8, 8, trim, outline, s);
          box(ctx, 6, 11, 20, 9, '#fef9c3', outline, s);
          px(ctx, 8, 12, 16, 2, '#ffffff', s);
          box(ctx, 10, 14, 14, 3, gem, '#0c4a6e', s);
          box(ctx, 24, 9, 5, 12, trim, outline, s);
          px(ctx, 26, 11, 3, 8, '#67e8f9', s);
          // Floating scope & halo ring
          box(ctx, 11, 6, 9, 4, '#22d3ee', trim, s);
          px(ctx, 12, 7, 4, 2, '#ffffff', s);
          px(ctx, 2, 12, 4, 3, '#fef08a', s);
        } else if (tier === 5) {
          // Mythic Solar Flame Rail-Cannon
          box(ctx, 3, 18, 8, 8, '#4c0519', outline, s);
          box(ctx, 7, 12, 19, 8, main, outline, s);
          px(ctx, 9, 13, 14, 2, '#fde047', s);
          px(ctx, 10, 16, 15, 2, '#fb923c', s);
          box(ctx, 24, 10, 5, 10, '#fde047', '#4c0519', s);
          px(ctx, 26, 13, 4, 4, '#ffffff', s);
          // Flame crest on barrel
          px(ctx, 15, 7, 5, 5, '#fb923c', s);
          px(ctx, 17, 5, 3, 4, '#fde047', s);
        } else if (tier >= 4) {
          // Golden Star Cannon
          box(ctx, 3, 18, 8, 7, '#78350f', outline, s);
          box(ctx, 7, 12, 18, 7, trim, outline, s);
          px(ctx, 8, 13, 16, 2, '#fef08a', s);
          box(ctx, 23, 10, 6, 9, '#f59e0b', outline, s);
          box(ctx, 12, 8, 8, 3, '#38bdf8', '#fde047', s);
          px(ctx, 16, 14, 3, 3, gem, s);
        } else if (tier >= 2) {
          // Ornate Marine Musket / Sniper Rifle
          box(ctx, 3, 18, 8, 7, '#78350f', outline, s);
          box(ctx, 7, 13, 20, 5, main, outline, s);
          px(ctx, 9, 13, 14, 2, hi, s);
          box(ctx, 11, 9, 8, 3, '#1e293b', trim, s);
          px(ctx, 25, 12, 4, 4, trim, s);
          if (tier === 3) px(ctx, 14, 14, 4, 2, '#f0abfc', s);
        } else {
          // Flintlock / Brass Carbine
          box(ctx, 4, 17, 8, 7, '#78350f', outline, s);
          box(ctx, 8, 13, 18, 5, main, outline, s);
          px(ctx, 10, 14, 12, 1, hi, s);
          if (tier === 1) px(ctx, 24, 13, 3, 4, '#d97706', s);
        }
        drawRaritySparkleOverlay(ctx, pal, s);
        return;
      }

      // 4) GUANTE (Gauntlets / Fists)
      if (item.shape === 'guante') {
        if (tier >= 6) {
          // Sacred Leviathan Claw Gauntlets
          box(ctx, 7, 8, 18, 15, '#fef9c3', outline, s);
          box(ctx, 5, 20, 12, 8, trim, outline, s);
          // Armored golden knuckles & claws
          px(ctx, 8, 4, 4, 6, '#fbbf24', s);
          px(ctx, 14, 3, 4, 7, '#fef08a', s);
          px(ctx, 20, 5, 4, 6, '#fbbf24', s);
          // Glowing cyan abyssal core in center
          diamond(ctx, 16, 15, 4, '#22d3ee', s);
          px(ctx, 15, 14, 2, 2, '#ffffff', s);
          px(ctx, 6, 22, 10, 2, '#67e8f9', s);
        } else if (tier === 5) {
          // Mythic Hiken Blazing Fists
          box(ctx, 7, 9, 18, 14, main, outline, s);
          box(ctx, 5, 20, 12, 8, '#4c0519', outline, s);
          px(ctx, 8, 10, 12, 4, '#fde047', s);
          px(ctx, 6, 21, 10, 2, '#fb923c', s);
          // Erupting flame spikes
          px(ctx, 7, 4, 4, 6, '#fb923c', s);
          px(ctx, 13, 2, 5, 8, '#fde047', s);
          px(ctx, 20, 5, 4, 5, '#f43f5e', s);
          px(ctx, 14, 15, 5, 4, '#ffffff', s);
        } else if (tier >= 4) {
          // King's Golden Lion Gauntlet
          box(ctx, 7, 8, 18, 14, trim, outline, s);
          box(ctx, 5, 19, 11, 8, '#92400e', outline, s);
          px(ctx, 9, 9, 10, 3, '#fef08a', s);
          diamond(ctx, 16, 15, 3, '#ef4444', s);
          px(ctx, 7, 21, 8, 2, '#fde047', s);
        } else if (tier >= 2) {
          // Spiked Steel / Titan Gauntlet
          box(ctx, 7, 9, 17, 13, main, outline, s);
          box(ctx, 6, 19, 10, 8, dark, outline, s);
          px(ctx, 8, 10, 11, 3, hi, s);
          px(ctx, 10, 6, 3, 4, '#e2e8f0', s);
          px(ctx, 16, 6, 3, 4, '#e2e8f0', s);
          px(ctx, 6, 21, 10, 2, trim, s);
        } else {
          // Wrapped Cloth / Iron Knuckles
          box(ctx, 8, 9, 16, 13, main, outline, s);
          box(ctx, 7, 19, 9, 7, dark, outline, s);
          px(ctx, 9, 10, 10, 3, hi, s);
          px(ctx, 9, 15, 14, 2, tier === 1 ? '#d97706' : '#94a3b8', s);
        }
        drawRaritySparkleOverlay(ctx, pal, s);
        return;
      }

      // 5) GREBA (Combat Boots / Kicking Greaves)
      if (item.shape === 'greba') {
        if (tier >= 6) {
          // Eternal Tide Winged Greaves
          box(ctx, 8, 5, 10, 18, '#fef9c3', outline, s);
          box(ctx, 8, 20, 18, 7, trim, outline, s);
          px(ctx, 10, 7, 3, 12, '#ffffff', s);
          px(ctx, 14, 9, 3, 8, '#22d3ee', s);
          // Luminous ankle wings
          px(ctx, 2, 7, 7, 3, '#67e8f9', s);
          px(ctx, 1, 11, 8, 3, '#e0f2fe', s);
          px(ctx, 4, 15, 5, 2, '#fef08a', s);
          px(ctx, 20, 21, 5, 3, '#22d3ee', s);
        } else if (tier === 5) {
          // Ifrit Infernal Flaming Greaves
          box(ctx, 8, 6, 10, 16, main, outline, s);
          box(ctx, 8, 20, 18, 7, '#4c0519', outline, s);
          px(ctx, 10, 8, 4, 10, '#fde047', s);
          px(ctx, 18, 19, 7, 4, '#fb923c', s);
          px(ctx, 2, 10, 6, 4, '#fb923c', s);
          px(ctx, 1, 5, 5, 5, '#fde047', s);
        } else if (tier >= 3) {
          box(ctx, 8, 6, 10, 16, main, outline, s);
          box(ctx, 8, 20, 18, 7, dark, outline, s);
          px(ctx, 10, 8, 3, 11, hi, s);
          px(ctx, 18, 19, 6, 3, trim, s);
          px(ctx, 3, 9, 5, 3, trim, s);
          px(ctx, 4, 12, 4, 2, hi, s);
        } else {
          box(ctx, 8, 7, 10, 15, main, outline, s);
          box(ctx, 8, 20, 17, 6, dark, outline, s);
          px(ctx, 10, 8, 3, 10, hi, s);
          if (tier >= 1) px(ctx, 18, 20, 6, 2, trim, s);
        }
        drawRaritySparkleOverlay(ctx, pal, s);
        return;
      }

      // 6) BASTON (Weather Rods / Storm Scepters)
      if (item.shape === 'baston') {
        if (tier >= 5) {
          // Mythic Tempest Crown Scepter
          box(ctx, 14, 10, 4, 19, '#4c0519', outline, s);
          px(ctx, 15, 11, 2, 17, '#fb923c', s);
          // Crescent flame halo around gem
          box(ctx, 7, 5, 18, 4, trim, outline, s);
          box(ctx, 6, 2, 4, 7, '#fde047', outline, s);
          box(ctx, 22, 2, 4, 7, '#fde047', outline, s);
          diamond(ctx, 16, 6, 4, '#fb7185', s);
          px(ctx, 15, 5, 2, 2, '#ffffff', s);
          px(ctx, 13, 15, 6, 3, '#fde047', s);
        } else if (tier === 4) {
          // Celestial Golden Sky Rod
          box(ctx, 14, 9, 4, 20, trim, outline, s);
          px(ctx, 15, 10, 2, 18, '#fef9c3', s);
          box(ctx, 8, 4, 16, 4, '#38bdf8', '#fde047', s);
          diamond(ctx, 16, 6, 4, '#fef08a', s);
          px(ctx, 15, 5, 2, 2, '#ffffff', s);
        } else if (tier >= 2) {
          // Clima-Tact / Storm Scepter
          box(ctx, 14, 8, 4, 21, '#0284c7', outline, s);
          px(ctx, 14, 15, 4, 6, '#f97316', s);
          diamond(ctx, 16, 6, 4, main, s);
          px(ctx, 15, 5, 2, 2, '#ffffff', s);
          if (tier === 3) {
            px(ctx, 7, 5, 5, 2, '#e879f9', s);
            px(ctx, 20, 5, 5, 2, '#e879f9', s);
          }
        } else {
          // Basic Wooden Weather Rod
          box(ctx, 14, 7, 4, 22, '#0284c7', outline, s);
          px(ctx, 14, 16, 4, 4, '#f97316', s);
          box(ctx, 12, 3, 8, 6, main, '#e0f2fe', s);
          px(ctx, 14, 4, 3, 2, '#ffffff', s);
        }
        drawRaritySparkleOverlay(ctx, pal, s);
        return;
      }

      // 7) KATANA & CURVA (Swords, Yoru, Enma, Sovereign Abyssal Blade)
      if (id === 'arma_oscura') {
        // Yoru: iconic giant cross-hilted dark violet greatsword
        box(ctx, 4, 23, 5, 5, '#1e1b4b', outline, s);
        box(ctx, 5, 16, 12, 3, '#fbbf24', outline, s);
        box(ctx, 10, 12, 3, 12, '#fbbf24', outline, s);
        px(ctx, 11, 16, 2, 2, '#4ade80', s);
        for (let i = 0; i < 16; i++) {
          px(ctx, 10 + i, 18 - i, 4, 4, i >= 12 ? '#e9d5ff' : i % 3 === 0 ? '#7e22ce' : '#18181b', s);
          px(ctx, 9 + i, 18 - i, 1, 2, '#c084fc', s);
        }
        drawRaritySparkleOverlay(ctx, pal, s);
        return;
      }

      if (tier >= 6) {
        // Sagrado: Massive Sovereign Abyssal Pearl-Gold Greatsword
        box(ctx, 4, 23, 5, 5, trim, outline, s);
        px(ctx, 3, 25, 3, 3, '#22d3ee', s);
        // Elaborate winged golden crossguard
        box(ctx, 4, 18, 12, 4, trim, outline, s);
        box(ctx, 8, 14, 4, 12, '#fef08a', outline, s);
        diamond(ctx, 10, 20, 2, '#22d3ee', s);
        // Radiant wide sovereign blade with cyan energy vein
        for (let i = 0; i < 17; i++) {
          const bx = 11 + i;
          const by = 18 - i;
          px(ctx, bx - 1, by - 1, 5, 5, outline, s);
          px(ctx, bx, by, 4, 4, i >= 13 ? '#ffffff' : '#fef9c3', s);
          if (i < 14) px(ctx, bx + 1, by + 1, 2, 2, '#22d3ee', s);
        }
        px(ctx, 25, 1, 4, 3, '#ffffff', s);
        drawRaritySparkleOverlay(ctx, pal, s);
        return;
      }

      if (tier === 5) {
        // Mythic Enma of Crimson Flames
        box(ctx, 4, 23, 5, 5, '#4c0519', outline, s);
        box(ctx, 6, 17, 9, 4, '#fbbf24', outline, s);
        px(ctx, 8, 18, 4, 2, '#fde047', s);
        for (let i = 0; i < 16; i++) {
          const bx = 10 + i;
          const by = 18 - i;
          px(ctx, bx - 1, by - 1, 4, 4, '#2b0612', s);
          px(ctx, bx, by, 3, 3, i >= 12 ? '#fef08a' : i % 2 === 0 ? '#fb7185' : '#be123c', s);
          if (i % 3 === 1 && i > 2) px(ctx, bx + 2, by - 2, 2, 2, '#fb923c', s);
        }
        drawRaritySparkleOverlay(ctx, pal, s);
        return;
      }

      if (item.shape === 'curva') {
        box(ctx, 4, 23, 5, 5, '#78350f', outline, s);
        box(ctx, 6, 18, 8, 4, trim, outline, s);
        if (tier >= 4) px(ctx, 9, 19, 2, 2, gem, s);
        for (let i = 0; i < 14; i++) {
          const curve = Math.floor(Math.sin((i / 14) * Math.PI) * 2.5);
          const bx = 10 + i;
          const by = 19 - i - curve;
          px(ctx, bx - 1, by - 1, 4, 4, outline, s);
          px(ctx, bx, by, 3, 3, i >= 11 ? '#ffffff' : main, s);
          px(ctx, bx, by, 2, 1, hi, s);
        }
        drawRaritySparkleOverlay(ctx, pal, s);
        return;
      }

      // Standard Katana escalating with rarity
      box(ctx, 4, 23, 5, 5, tier >= 3 ? dark : '#78350f', outline, s);
      box(ctx, 7, 18, 6, 4, tier >= 2 ? trim : '#fbbf24', outline, s);
      for (let i = 0; i < 15; i++) {
        const bx = 10 + i;
        const by = 18 - i;
        px(ctx, bx - 1, by - 1, 3, 3, outline, s);
        px(ctx, bx, by, 3, 3, i >= 12 ? '#ffffff' : main, s);
        px(ctx, bx, by, 2, 1, hi, s);
      }
      if (tier >= 2) px(ctx, 9, 19, 2, 2, gem, s);
      drawRaritySparkleOverlay(ctx, pal, s);
      return;
    }

    case 'sombrero': {
      if (tier >= 6) {
        // Sagrado: Radiant tall Divine Sovereign Crown with glowing cyan gem & levitating halo!
        px(ctx, 8, 3, 16, 2, '#67e8f9', s); // floating halo
        px(ctx, 10, 2, 12, 1, '#ffffff', s);
        box(ctx, 5, 19, 22, 6, trim, outline, s);
        // 5 tall gilded crown spires
        box(ctx, 4, 11, 4, 9, '#fef08a', outline, s);
        box(ctx, 10, 8, 4, 12, '#fde047', outline, s);
        box(ctx, 14, 5, 4, 15, '#ffffff', outline, s);
        box(ctx, 18, 8, 4, 12, '#fde047', outline, s);
        box(ctx, 24, 11, 4, 9, '#fef08a', outline, s);
        // Glowing abyssal center jewel & pearls
        diamond(ctx, 16, 21, 3, '#22d3ee', s);
        px(ctx, 15, 20, 2, 2, '#ffffff', s);
        px(ctx, 8, 21, 2, 2, '#e0f2fe', s);
        px(ctx, 22, 21, 2, 2, '#e0f2fe', s);
        drawRaritySparkleOverlay(ctx, pal, s);
        return;
      }

      if (tier === 5) {
        // Mythic Warlord Horned Crown-Tricorn wreathed in crimson flames
        box(ctx, 3, 17, 26, 6, '#4c0519', '#fb923c', s);
        box(ctx, 8, 9, 16, 9, main, outline, s);
        // Curved flame horns on both sides
        box(ctx, 3, 8, 4, 9, '#fde047', '#4c0519', s);
        box(ctx, 25, 8, 4, 9, '#fde047', '#4c0519', s);
        px(ctx, 14, 5, 4, 5, '#fb923c', s);
        px(ctx, 15, 3, 2, 4, '#fde047', s);
        diamond(ctx, 16, 17, 3, '#fde047', s);
        drawRaritySparkleOverlay(ctx, pal, s);
        return;
      }

      if (item.shape === 'gorra_marina') {
        box(ctx, 5, 9, 22, 9, '#f8fafc', outline, s);
        px(ctx, 7, 10, 18, 3, '#ffffff', s);
        box(ctx, 7, 18, 20, 4, '#1e3a8a', outline, s);
        box(ctx, 13, 11, 6, 4, '#fbbf24', '#78350f', s);
        px(ctx, 15, 12, 2, 2, '#fef08a', s);
        drawRaritySparkleOverlay(ctx, pal, s);
        return;
      }

      if (item.shape === 'casco') {
        box(ctx, 6, 8, 20, 15, main, outline, s);
        px(ctx, 8, 10, 5, 10, hi, s);
        box(ctx, 11, 4, 10, 4, trim, outline, s);
        px(ctx, 8, 18, 16, 4, dark, s);
        if (tier >= 2) diamond(ctx, 16, 13, 2, gem, s);
        drawRaritySparkleOverlay(ctx, pal, s);
        return;
      }

      if (item.shape === 'tricornio') {
        // Tricorn (progressively adds golden rim, plume, crown crest!)
        box(ctx, 2, 16, 28, 6, dark, tier >= 4 ? '#fef08a' : '#fbbf24', s);
        box(ctx, 8, 8, 16, 9, main, outline, s);
        px(ctx, 10, 9, 5, 3, hi, s);
        diamond(ctx, 16, 15, tier >= 4 ? 3 : 2, tier >= 4 ? '#ef4444' : '#fbbf24', s);
        if (tier >= 2) {
          // Captain white/gold plume
          px(ctx, 22, 6, 6, 3, tier >= 4 ? '#fef08a' : '#f8fafc', s);
          px(ctx, 24, 9, 5, 4, tier >= 4 ? '#fbbf24' : '#e2e8f0', s);
        }
        drawRaritySparkleOverlay(ctx, pal, s);
        return;
      }

      // Straw Hat
      box(ctx, 2, 17, 28, 6, main, outline, s);
      box(ctx, 8, 9, 16, 9, hi, outline, s);
      px(ctx, 8, 15, 16, 3, '#dc2626', s);
      px(ctx, 10, 10, 6, 2, '#fef9c3', s);
      return;
    }

    case 'abrigo': {
      if (tier >= 6) {
        // Sagrado: Royal Abyssal Emperor Mantle with huge gilded pauldrons & starlight trim
        box(ctx, 6, 6, 20, 22, '#fef9c3', outline, s);
        px(ctx, 13, 8, 6, 18, '#0c4a6e', s);
        // Oversized pearl-gold wing pauldrons
        box(ctx, 1, 5, 8, 6, trim, outline, s);
        box(ctx, 23, 5, 8, 6, trim, outline, s);
        px(ctx, 2, 6, 6, 2, '#ffffff', s);
        px(ctx, 24, 6, 6, 2, '#ffffff', s);
        // Glowing cyan clasp & hem crest
        diamond(ctx, 16, 11, 3, '#22d3ee', s);
        px(ctx, 15, 10, 2, 2, '#ffffff', s);
        px(ctx, 7, 24, 18, 3, '#22d3ee', s);
        px(ctx, 8, 25, 16, 1, '#fef08a', s);
        drawRaritySparkleOverlay(ctx, pal, s);
        return;
      }

      if (tier === 5) {
        // Mythic Flame-Hemmed Commander Mantle
        box(ctx, 6, 6, 20, 21, main, outline, s);
        box(ctx, 2, 6, 7, 5, '#fb923c', outline, s);
        box(ctx, 23, 6, 7, 5, '#fb923c', outline, s);
        px(ctx, 12, 7, 8, 16, '#4c0519', s);
        px(ctx, 6, 23, 20, 4, '#fb923c', s);
        px(ctx, 9, 25, 4, 3, '#fde047', s);
        px(ctx, 19, 24, 4, 4, '#fde047', s);
        diamond(ctx, 16, 12, 3, '#fde047', s);
        drawRaritySparkleOverlay(ctx, pal, s);
        return;
      }

      if (item.shape === 'capa_justicia') {
        box(ctx, 5, 6, 22, 21, '#f8fafc', '#1e3a8a', s);
        box(ctx, 1, 6, 7, 5, '#fbbf24', '#78350f', s);
        box(ctx, 24, 6, 7, 5, '#fbbf24', '#78350f', s);
        px(ctx, 12, 10, 8, 13, '#1e3a8a', s);
        px(ctx, 14, 12, 4, 9, '#f8fafc', s);
        px(ctx, 5, 24, 22, 2, '#fbbf24', s);
        drawRaritySparkleOverlay(ctx, pal, s);
        return;
      }

      if (item.shape === 'capa') {
        box(ctx, 6, 6, 20, 21, main, outline, s);
        px(ctx, 4, 16, 4, 11, dark, s);
        px(ctx, 24, 16, 4, 11, dark, s);
        box(ctx, 11, 5, 10, 4, trim, outline, s);
        px(ctx, 8, 10, 4, 13, hi, s);
        if (tier >= 3) {
          px(ctx, 6, 24, 20, 2, trim, s);
          diamond(ctx, 16, 9, 2, gem, s);
        }
        drawRaritySparkleOverlay(ctx, pal, s);
        return;
      }

      // Vest / Officer Jacket
      box(ctx, 8, 6, 16, 20, main, outline, s);
      px(ctx, 14, 8, 4, 17, '#f8fafc', s);
      px(ctx, 8, 22, 16, 4, tier >= 1 ? '#fbbf24' : '#94a3b8', s);
      px(ctx, 4, 8, 4, 10, dark, s);
      px(ctx, 24, 8, 4, 10, dark, s);
      if (tier >= 1) {
        px(ctx, 10, 11, 2, 2, '#fde047', s);
        px(ctx, 20, 11, 2, 2, '#fde047', s);
      }
      return;
    }

    case 'pantalon': {
      box(ctx, 6, 4, 20, 6, tier >= 2 ? trim : '#d97706', outline, s);
      box(ctx, 6, 10, 9, 18, main, outline, s);
      box(ctx, 17, 10, 9, 18, dark, outline, s);
      px(ctx, 8, 11, 3, 14, hi, s);
      diamond(ctx, 16, 7, 2, tier >= 6 ? '#22d3ee' : '#fef08a', s);
      if (tier >= 3) {
        // Ornate side stripes & knee plates
        px(ctx, 7, 12, 2, 14, trim, s);
        px(ctx, 23, 12, 2, 14, trim, s);
        box(ctx, 8, 17, 5, 4, trim, outline, s);
        box(ctx, 19, 17, 5, 4, trim, outline, s);
      }
      if (tier >= 6) {
        px(ctx, 9, 18, 3, 2, '#22d3ee', s);
        px(ctx, 20, 18, 3, 2, '#22d3ee', s);
        px(ctx, 6, 25, 9, 2, '#67e8f9', s);
        px(ctx, 17, 25, 9, 2, '#67e8f9', s);
      }
      drawRaritySparkleOverlay(ctx, pal, s);
      return;
    }

    case 'botas': {
      box(ctx, 7, 6, 10, 16, main, outline, s);
      box(ctx, 7, 20, 19, 7, dark, outline, s);
      px(ctx, 7, 6, 10, 4, tier >= 2 ? trim : '#d97706', s);
      px(ctx, 9, 10, 3, 9, hi, s);
      if (tier >= 6) {
        // Celestial Hermes wings + cyan sole trail
        px(ctx, 1, 6, 6, 3, '#67e8f9', s);
        px(ctx, 2, 10, 6, 3, '#ffffff', s);
        px(ctx, 4, 14, 4, 2, '#fef08a', s);
        px(ctx, 8, 25, 17, 2, '#22d3ee', s);
      } else if (tier >= 3) {
        px(ctx, 2, 9, 5, 3, trim, s);
        px(ctx, 3, 12, 4, 2, hi, s);
        px(ctx, 8, 25, 17, 2, trim, s);
      } else if (tier >= 1) {
        px(ctx, 4, 9, 3, 3, '#e0f2fe', s);
      }
      drawRaritySparkleOverlay(ctx, pal, s);
      return;
    }

    case 'amuleto': {
      if (item.shape === 'tambores') {
        // Enel's 4 iconic Raijin lightning drums
        const coords = [
          [7, 6],
          [19, 6],
          [7, 19],
          [19, 19],
        ];
        coords.forEach(([dx, dy]) => {
          box(ctx, dx, dy, 6, 6, '#0f172a', '#fde047', s);
          px(ctx, dx + 1, dy + 1, 4, 4, '#38bdf8', s);
          px(ctx, dx + 2, dy + 2, 2, 2, '#ffffff', s);
        });
        px(ctx, 13, 8, 6, 2, '#fde047', s);
        px(ctx, 13, 21, 6, 2, '#fde047', s);
        px(ctx, 9, 12, 2, 7, '#fde047', s);
        px(ctx, 21, 12, 2, 7, '#fde047', s);
        drawRaritySparkleOverlay(ctx, pal, s);
        return;
      }

      if (tier >= 6) {
        // Sacred Heart of the Kraken — pearl-gold eye core + orbiting pearls!
        px(ctx, 10, 4, 12, 2, '#fde047', s);
        px(ctx, 8, 6, 2, 6, '#fde047', s);
        px(ctx, 22, 6, 2, 6, '#fde047', s);
        diamond(ctx, 16, 17, 9, '#fbbf24', s);
        diamond(ctx, 16, 17, 6, '#22d3ee', s);
        px(ctx, 14, 15, 4, 4, '#ffffff', s);
        // Satellite sacred pearls
        px(ctx, 4, 16, 3, 3, '#fef08a', s);
        px(ctx, 25, 16, 3, 3, '#fef08a', s);
        drawRaritySparkleOverlay(ctx, pal, s);
        return;
      }

      if (tier === 5) {
        // Mythic Blazing Heart Medallion
        px(ctx, 10, 4, 12, 2, '#fb923c', s);
        px(ctx, 8, 6, 2, 6, '#fb923c', s);
        px(ctx, 22, 6, 2, 6, '#fb923c', s);
        diamond(ctx, 16, 17, 9, '#fde047', s);
        diamond(ctx, 16, 17, 6, '#f43f5e', s);
        px(ctx, 14, 14, 3, 4, '#fef08a', s);
        drawRaritySparkleOverlay(ctx, pal, s);
        return;
      }

      // Gold chain + sculpted jewel pendant
      px(ctx, 10, 4, 12, 2, '#fde047', s);
      px(ctx, 8, 6, 2, 7, '#fde047', s);
      px(ctx, 22, 6, 2, 7, '#fde047', s);
      diamond(ctx, 16, 18, tier >= 4 ? 8 : 6, trim, s);
      diamond(ctx, 16, 18, tier >= 4 ? 5 : 4, main, s);
      px(ctx, 14, 15, 3, 3, '#ffffff', s);
      drawRaritySparkleOverlay(ctx, pal, s);
      return;
    }
  }
}
