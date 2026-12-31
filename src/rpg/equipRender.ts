import { ItemInstance, Rarity } from './types';

export interface EquipVisualRef {
  templateId?: string;
  color?: string;
  shape?: ItemInstance['shape'];
  rarity?: Rarity;
  upgradeLevel?: number;
}

const P = 2;
const INK = '#0c0c16';

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, fill: string) {
  ctx.fillStyle = fill;
  ctx.fillRect(Math.round(x) * P, Math.round(y) * P, Math.round(w) * P, Math.round(h) * P);
}

function pxBox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  outline: string | null = INK,
  shade?: string,
) {
  const rx = Math.round(x);
  const ry = Math.round(y);
  const rw = Math.round(w);
  const rh = Math.round(h);
  if (outline) {
    px(ctx, rx - 1, ry, rw + 2, rh, outline);
    px(ctx, rx, ry - 1, rw, rh + 2, outline);
  }
  px(ctx, rx, ry, rw, rh, fill);
  if (shade && rw >= 3) {
    px(ctx, rx + rw - 1, ry, 1, rh, shade);
  }
}

function shadeHex(hex: string, delta: number): string {
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!m) return hex;
  const clamp = (n: number) => Math.max(0, Math.min(255, n));
  return `#${clamp(parseInt(m[1], 16) + delta).toString(16).padStart(2, '0')}${clamp(parseInt(m[2], 16) + delta).toString(16).padStart(2, '0')}${clamp(parseInt(m[3], 16) + delta).toString(16).padStart(2, '0')}`;
}

export function equipRarityRank(rarity?: Rarity): number {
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

/**
 * Returns the highest rarity tier among all equipped pieces on a character or disciple.
 */
export function getHighestEquipTier(items: (EquipVisualRef | undefined)[]): number {
  let max = 0;
  for (const it of items) {
    if (!it) continue;
    const r = equipRarityRank(it.rarity);
    if (r > max) max = r;
  }
  return max;
}

/**
 * Draws a subtle rarity-escalating back aura (halo, flame wisps, golden sparks, orbiting pearls)
 * behind BOTH the Player and the Disciple so high-tier outfits look unmistakably extravagant.
 */
export function drawEquipRarityAura(
  ctx: CanvasRenderingContext2D,
  items: (EquipVisualRef | undefined)[],
  time: number,
  bodyY: number,
  compact = false,
) {
  const tier = getHighestEquipTier(items);
  if (tier < 3) return;
  const sc = compact ? 0.86 : 1;

  ctx.save();
  // Count how many Sacred / Mythic pieces are equipped to scale aura brilliance!
  const sacredCount = items.filter((i) => i?.rarity === 'tesoro_sagrado').length;
  const mythicCount = items.filter((i) => i?.rarity === 'mitico').length;

  if (tier === 6) {
    const pulse = 0.92 + Math.sin(time * 4.5) * 0.08;
    const r = (30 + Math.min(5, sacredCount) * 3.5) * sc * pulse;
    const g = ctx.createRadialGradient(0, (-22 + bodyY) * P, 4, 0, (-22 + bodyY) * P, r * 1.45);
    g.addColorStop(0, 'rgba(254, 240, 138, 0.34)');
    g.addColorStop(0.52, 'rgba(34, 211, 238, 0.22)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, (-22 + bodyY) * P, r * 1.45, 0, Math.PI * 2);
    ctx.fill();

    // Rotating celestial gold-cyan halo behind shoulders when wearing 2+ Sacred pieces (or any Sacred hat/coat)
    if (sacredCount >= 2 || items.some((i) => i?.rarity === 'tesoro_sagrado' && (i.templateId?.includes('abrigo') || i.templateId?.includes('sombrero')))) {
      ctx.save();
      ctx.translate(0, (-24 + bodyY) * P);
      ctx.strokeStyle = 'rgba(254, 240, 138, 0.72)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 21 * sc * pulse, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(34, 211, 238, 0.65)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.arc(0, 0, 26 * sc, time * 1.6, time * 1.6 + Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // Floating golden & cyan starlight motes
    const moteCount = 3 + Math.min(4, sacredCount);
    for (let i = 0; i < moteCount; i++) {
      const ang = time * 2.4 + (i * Math.PI * 2) / moteCount;
      const mx = Math.round(Math.cos(ang) * (15 + (i % 2) * 3) * sc);
      const my = Math.round(-22 + bodyY + Math.sin(ang * 1.5) * 10 * sc);
      px(ctx, mx, my, 2, 2, i % 2 === 0 ? '#fef08a' : '#67e8f9');
      px(ctx, mx, my, 1, 1, '#ffffff');
    }
  } else if (tier === 5) {
    const pulse = 0.9 + Math.sin(time * 7) * 0.1;
    const r = (26 + Math.min(4, mythicCount) * 3) * sc * pulse;
    const g = ctx.createRadialGradient(0, (-20 + bodyY) * P, 3, 0, (-20 + bodyY) * P, r * 1.35);
    g.addColorStop(0, 'rgba(244, 63, 94, 0.36)');
    g.addColorStop(0.55, 'rgba(251, 146, 60, 0.22)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, (-20 + bodyY) * P, r * 1.35, 0, Math.PI * 2);
    ctx.fill();

    // Rising mythic flame wisps
    const count = 3 + Math.min(3, mythicCount);
    for (let i = 0; i < count; i++) {
      const phase = (time * 2.6 + i * 0.41) % 1;
      const fx = Math.round(Math.sin(time * 5 + i * 2.1) * 12 * sc);
      const fy = Math.round(-5 + bodyY - phase * 26 * sc);
      px(ctx, fx, fy, 2, phase < 0.5 ? 3 : 2, i % 2 === 0 ? '#fb923c' : '#fb7185');
      if (phase < 0.45) px(ctx, fx, fy, 1, 1, '#fde047');
    }
  } else if (tier === 4) {
    // Legendary drifting golden sparks
    for (let i = 0; i < 3; i++) {
      const ang = time * 2.8 + i * 2.09;
      const gx = Math.round(Math.cos(ang) * 14 * sc);
      const gy = Math.round(-20 + bodyY + Math.sin(ang * 1.3) * 9 * sc);
      px(ctx, gx, gy, 2, 2, i === 0 ? '#ffffff' : '#fde047');
    }
  } else {
    // Epic subtle violet shimmer flecks
    const ex = Math.round(Math.sin(time * 3.8) * 11 * sc);
    const ey = Math.round(-18 + bodyY + Math.cos(time * 3.2) * 7 * sc);
    px(ctx, ex, ey, 1, 2, '#e879f9');
  }
  ctx.restore();
}

/**
 * Draws back amulet attachments: Raijin Drums, Mythic Blazing Heart halo, or Sacred Kraken orbiting Pearls.
 */
export function drawEquippedAmuletBack(
  ctx: CanvasRenderingContext2D,
  amuleto: EquipVisualRef | undefined,
  time: number,
  bodyY: number,
  forceDrums = false,
  compact = false,
) {
  if (!amuleto && !forceDrums) return;
  const r = equipRarityRank(amuleto?.rarity);
  const rad = compact ? 12 : 14;

  if (amuleto?.shape === 'tambores' || forceDrums) {
    for (let i = 0; i < 4; i++) {
      const a = -Math.PI * 0.9 + (i / 3) * Math.PI * 0.85;
      const dx = Math.round(Math.cos(a) * rad) - 2;
      const dy = Math.round(Math.sin(a) * rad) - 24 + bodyY;
      pxBox(ctx, dx - 2, dy - 2, 4, 4, '#0f172a', '#fde047');
      px(ctx, dx - 1, dy - 1, 2, 2, '#38bdf8');
    }
    return;
  }

  if (r >= 6) {
    // 4 Orbiting Sacred Pearls around the character/disciple!
    for (let i = 0; i < 4; i++) {
      const a = time * 2.8 + (i * Math.PI) / 2;
      const pxPos = Math.round(Math.cos(a) * (compact ? 13 : 16));
      const pyPos = Math.round(-22 + bodyY + Math.sin(a * 1.4) * 5);
      pxBox(ctx, pxPos - 1, pyPos - 1, 2, 2, i % 2 === 0 ? '#fef08a' : '#22d3ee', '#713f12');
    }
  } else if (r === 5) {
    // 2 Orbiting Flame Petals for Mythic Mera Amulet
    for (let i = 0; i < 2; i++) {
      const a = time * 4.2 + i * Math.PI;
      const pxPos = Math.round(Math.cos(a) * (compact ? 12 : 14));
      const pyPos = Math.round(-21 + bodyY + Math.sin(a) * 4);
      pxBox(ctx, pxPos - 1, pyPos - 1, 2, 2, '#fb923c', '#fde047');
    }
  }
}

/**
 * Draws the flowing cape / mantle back silhouette behind the character or disciple.
 */
export function drawEquippedCapeBack(
  ctx: CanvasRenderingContext2D,
  abrigo: EquipVisualRef | undefined,
  fallbackColor: string,
  moving: boolean,
  time: number,
  bodyY: number,
  forceShow = false,
) {
  const tier = equipRarityRank(abrigo?.rarity);
  const shouldDraw =
    forceShow ||
    abrigo?.shape === 'capa' ||
    abrigo?.shape === 'capa_justicia' ||
    tier >= 4;
  if (!shouldDraw) return;

  const wave = Math.round(Math.sin(time * 9 + (moving ? 4 : 0)) * (moving ? 2.5 : 1));
  const moveOff = moving ? 2 : 0;

  if (tier >= 6) {
    // Sagrado: Sweeping royal pearl-white & liquid-gold Emperor Mantle with abyssal cyan hem!
    pxBox(ctx, -12 - moveOff, -20 + bodyY, 8, 13, '#fef9c3', '#713f12', '#d97706');
    pxBox(ctx, -16 - moveOff + wave, -10 + bodyY, 10, 7, '#fef08a', '#713f12', '#22d3ee');
    px(ctx, -15 - moveOff + wave, -5 + bodyY, 9, 2, '#22d3ee');
    px(ctx, -14 - moveOff + wave, -4 + bodyY, 7, 1, '#e0f2fe');
    // Massive gilded shoulder wing-pauldron
    pxBox(ctx, -11, -22 + bodyY, 7, 3, '#fbbf24', '#713f12');
    px(ctx, -10, -22 + bodyY, 5, 1, '#ffffff');
    return;
  }

  if (tier === 5) {
    // Mythic blazing crimson-obsidian Commander Mantle with flame-tipped hem!
    const col = abrigo?.color || '#e11d48';
    pxBox(ctx, -12 - moveOff, -20 + bodyY, 8, 13, col, '#2b0612', '#4c0519');
    pxBox(ctx, -15 - moveOff + wave, -10 + bodyY, 9, 6, '#9f1239', '#2b0612', '#4c0519');
    // Glowing flame tongue hem
    px(ctx, -15 - moveOff + wave, -5 + bodyY, 3, 3, '#fb923c');
    px(ctx, -11 - moveOff + wave, -4 + bodyY, 3, 2, '#fde047');
    px(ctx, -8 - moveOff + wave, -6 + bodyY, 2, 2, '#fb923c');
    // Golden warlord pauldron
    pxBox(ctx, -10, -22 + bodyY, 6, 3, '#fb923c', '#2b0612');
    px(ctx, -9, -22 + bodyY, 4, 1, '#fde047');
    return;
  }

  const capeCol =
    abrigo?.shape === 'capa_justicia'
      ? '#f8fafc'
      : abrigo?.shape === 'capa'
        ? abrigo.color || fallbackColor
        : fallbackColor;
  const capeSh = shadeHex(capeCol, -36);
  const outline = tier >= 4 ? '#78350f' : tier === 3 ? '#3b0764' : INK;
  pxBox(ctx, -10 - moveOff, -19 + bodyY, 6, 12, capeCol, outline, capeSh);
  pxBox(ctx, -13 - moveOff - (moving ? 1 : 0) + wave, -10 + bodyY, 7, 6, capeCol, outline, capeSh);

  if (abrigo?.shape === 'capa_justicia') {
    pxBox(ctx, -10, -21 + bodyY, 6, 2, '#fbbf24', '#78350f');
    px(ctx, -12 - moveOff + wave, -5 + bodyY, 6, 1, '#fbbf24');
  } else if (tier >= 4) {
    pxBox(ctx, -9, -21 + bodyY, 5, 2, '#fde047', '#78350f');
    px(ctx, -12 - moveOff + wave, -5 + bodyY, 6, 1, '#fde047');
  } else if (tier === 3) {
    px(ctx, -12 - moveOff + wave, -5 + bodyY, 6, 1, '#e879f9');
  }
}

/**
 * Draws ornate torso chest trim, shoulder pauldrons & amulet medallion for BOTH Player and Disciple.
 */
export function drawEquippedTorsoExtras(
  ctx: CanvasRenderingContext2D,
  abrigo: EquipVisualRef | undefined,
  amuleto: EquipVisualRef | undefined,
  ty: number,
  time: number,
  hakiCoatTorso = false,
) {
  const aTier = equipRarityRank(abrigo?.rarity);
  if (!hakiCoatTorso) {
    if (aTier >= 6) {
      // Sacred breastplate filigree + shoulder pearl caps
      px(ctx, -5, ty + 1, 2, 6, '#fbbf24');
      px(ctx, 3, ty + 1, 2, 6, '#fbbf24');
      pxBox(ctx, -7, ty - 1, 3, 3, '#fef08a', '#713f12');
      pxBox(ctx, 4, ty - 1, 3, 3, '#fef08a', '#713f12');
      px(ctx, -4, ty + 7, 8, 1, '#22d3ee');
    } else if (aTier === 5) {
      // Mythic blazing lapels + spiked shoulder pauldrons
      px(ctx, -5, ty + 1, 1, 6, '#fde047');
      px(ctx, 4, ty + 1, 1, 6, '#fde047');
      pxBox(ctx, -7, ty - 1, 3, 3, '#fb923c', '#2b0612');
      pxBox(ctx, 4, ty - 1, 3, 3, '#fb923c', '#2b0612');
    } else if (aTier === 4) {
      px(ctx, -4, ty + 1, 1, 6, '#fde047');
      px(ctx, 3, ty + 1, 1, 6, '#fde047');
      px(ctx, -6, ty - 1, 2, 2, '#fbbf24');
      px(ctx, 4, ty - 1, 2, 2, '#fbbf24');
    } else if (aTier === 3) {
      px(ctx, -4, ty + 1, 1, 6, '#e879f9');
      px(ctx, 3, ty + 1, 1, 6, '#e879f9');
    } else if (abrigo?.shape === 'capa_justicia') {
      px(ctx, -6, ty - 1, 3, 2, '#fbbf24');
      px(ctx, 3, ty - 1, 3, 2, '#fbbf24');
    }
  }

  // Chest medallion glow (non-drum amulets)
  if (amuleto && amuleto.shape !== 'tambores') {
    const amTier = equipRarityRank(amuleto.rarity);
    const pulse = Math.sin(time * 5.2) > 0;
    if (amTier >= 6) {
      pxBox(ctx, -2, ty + 1, 4, 4, '#22d3ee', pulse ? '#ffffff' : '#fef08a');
      px(ctx, -1, ty + 2, 2, 2, '#ffffff');
    } else if (amTier === 5) {
      pxBox(ctx, -1, ty + 1, 3, 4, '#f43f5e', pulse ? '#fde047' : '#fb923c');
      px(ctx, 0, ty + 2, 1, 2, '#fef08a');
    } else {
      pxBox(ctx, -1, ty + 2, 3, 3, amuleto.color || '#fde047', pulse ? '#ffffff' : INK);
    }
  }
}

/**
 * Draws progressive rarity trims on front pant leg & boot (e.g., Sacred Hermes wings, Mythic flame sparks).
 */
export function drawEquippedLegBootExtras(
  ctx: CanvasRenderingContext2D,
  pantalon: EquipVisualRef | undefined,
  botas: EquipVisualRef | undefined,
  fLeg: number,
  by: number,
  hakiCoatFull = false,
) {
  if (hakiCoatFull) return;
  const pTier = equipRarityRank(pantalon?.rarity);
  const bTier = equipRarityRank(botas?.rarity);

  if (pTier >= 6) {
    px(ctx, 1 + fLeg, -9 + by, 2, 5, '#fef08a');
    px(ctx, 2 + fLeg, -7 + by, 1, 2, '#22d3ee');
  } else if (pTier === 5) {
    px(ctx, 2 + fLeg, -9 + by, 1, 5, '#fb923c');
  } else if (pTier >= 4) {
    px(ctx, 2 + fLeg, -9 + by, 1, 5, '#fde047');
  } else if (pTier >= 2) {
    px(ctx, 2 + fLeg, -9 + by, 1, 5, '#e2e8f0');
  }

  if (bTier >= 6) {
    // Luminous Hermes wings on boots + cyan sole!
    px(ctx, 0 + fLeg, -4 + by, 4, 1, '#fef08a');
    px(ctx, -2 + fLeg, -5 + by, 3, 2, '#67e8f9');
    px(ctx, -3 + fLeg, -6 + by, 2, 1, '#ffffff');
    px(ctx, 0 + fLeg, -1 + by, 5, 1, '#22d3ee');
  } else if (bTier === 5) {
    px(ctx, 0 + fLeg, -4 + by, 4, 1, '#fb923c');
    px(ctx, -2 + fLeg, -5 + by, 2, 2, '#fde047');
  } else if (bTier >= 4) {
    px(ctx, 0 + fLeg, -4 + by, 4, 1, '#fde047');
    px(ctx, -1 + fLeg, -4 + by, 1, 1, '#ffffff');
  } else if (bTier >= 2) {
    px(ctx, 0 + fLeg, -4 + by, 4, 1, botas?.color || '#38bdf8');
  }
}

/**
 * Draws every equipped sombrero / helm / crown with escalating extravagance for BOTH Player and Disciple.
 */
export function drawEquippedHat(
  ctx: CanvasRenderingContext2D,
  sombrero: EquipVisualRef,
  hx: number,
  hy: number,
  time: number,
) {
  const tier = equipRarityRank(sombrero.rarity);
  const hCol = sombrero.color || '#eab308';
  const hShade = shadeHex(hCol, -36);

  if (tier >= 6) {
    // Sagrado: Radiant tall Divine Sovereign Crown + levitating cyan halo!
    const floatY = Math.round(Math.sin(time * 4.2) * 0.8);
    px(ctx, hx + 1, hy - 10 + floatY, 7, 1, '#67e8f9');
    px(ctx, hx + 2, hy - 11 + floatY, 5, 1, '#fef08a');
    pxBox(ctx, hx - 2, hy - 2, 13, 3, '#fbbf24', '#713f12');
    // 5 royal spires
    pxBox(ctx, hx - 2, hy - 6, 2, 4, '#fef08a', '#713f12');
    pxBox(ctx, hx + 1, hy - 7, 2, 5, '#fde047', '#713f12');
    pxBox(ctx, hx + 3, hy - 9, 3, 7, '#ffffff', '#713f12');
    pxBox(ctx, hx + 6, hy - 7, 2, 5, '#fde047', '#713f12');
    pxBox(ctx, hx + 9, hy - 6, 2, 4, '#fef08a', '#713f12');
    // Center abyssal cyan jewel
    px(ctx, hx + 4, hy - 2, 2, 2, '#22d3ee');
    px(ctx, hx + 4, hy - 2, 1, 1, '#ffffff');
    return;
  }

  if (tier === 5) {
    // Mythic Horned Warlord Crown-Tricorn wreathed in ember flame!
    pxBox(ctx, hx - 3, hy - 1, 15, 2, '#4c0519', '#fb923c');
    pxBox(ctx, hx - 1, hy - 6, 11, 5, hCol || '#fb7185', '#2b0612');
    // Curved golden flame horns
    pxBox(ctx, hx - 3, hy - 6, 2, 5, '#fde047', '#4c0519');
    pxBox(ctx, hx + 10, hy - 6, 2, 5, '#fde047', '#4c0519');
    // Living flame crest
    const flick = Math.floor(time * 8) % 2;
    px(ctx, hx + 4, hy - 8 - flick, 2, 3, '#fb923c');
    px(ctx, hx + 4, hy - 9 - flick, 2, 1, '#fde047');
    px(ctx, hx + 4, hy - 3, 2, 2, '#fde047');
    return;
  }

  const trim = tier >= 4 ? '#fde047' : tier === 3 ? '#e879f9' : INK;
  if (sombrero.shape === 'tricornio') {
    pxBox(ctx, hx - 3, hy - 1, 15, 2, hShade, trim);
    pxBox(ctx, hx, hy - 5, 9, 4, hCol, trim);
    px(ctx, hx + 4, hy - 4, 2, 2, tier >= 4 ? '#ef4444' : '#fbbf24');
    if (tier >= 2) {
      // Captain plume / Emperor gold crest feather
      px(ctx, hx - 5, hy - 5, 4, 2, tier >= 4 ? '#fef08a' : '#f8fafc');
      px(ctx, hx - 6, hy - 3, 3, 2, tier >= 4 ? '#fbbf24' : '#e2e8f0');
    }
    if (tier >= 4) {
      px(ctx, hx + 2, hy - 7, 5, 2, '#fde047');
      px(ctx, hx + 4, hy - 8, 2, 1, '#ffffff');
    }
  } else if (sombrero.shape === 'gorra_marina') {
    pxBox(ctx, hx - 1, hy - 4, 11, 3, '#f8fafc', INK);
    pxBox(ctx, hx + 1, hy - 1, 11, 2, '#1e3a8a', INK);
    px(ctx, hx + 3, hy - 3, 3, 1, '#fbbf24');
  } else if (sombrero.shape === 'casco') {
    pxBox(ctx, hx - 1, hy - 5, 11, 5, hCol, trim, hShade);
    px(ctx, hx + 3, hy - 7, 3, 2, '#fbbf24');
    px(ctx, hx + 1, hy - 4, 2, 3, shadeHex(hCol, 42));
  } else {
    // Straw Hat
    pxBox(ctx, hx - 4, hy - 1, 17, 2, hCol, INK);
    pxBox(ctx, hx - 1, hy - 5, 11, 4, shadeHex(hCol, 18), trim, hShade);
    px(ctx, hx - 1, hy - 2, 11, 1, '#dc2626');
  }
}

export interface WeaponRenderOpts {
  arma?: EquipVisualRef;
  weaponShape: 'espada' | 'punos' | 'pistola' | 'pierna' | 'baston';
  wColor: string;
  wOutline: string;
  wShade: string;
  hakiCoatWeapon: boolean;
  isAttacking: boolean;
  atkProg: number;
  isMagmaArm?: boolean;
  armOutline?: string;
  isKRoomBlade?: boolean;
  time: number;
  compact?: boolean;
}

/**
 * Shared extravagant weapon renderer for BOTH Player & Disciple!
 * Every weapon shape scales dramatically in silhouette, detail, and energy accents across all 7 rarities.
 */
export function drawEquippedWeapon(ctx: CanvasRenderingContext2D, o: WeaponRenderOpts) {
  const { arma, weaponShape, wColor, wOutline, wShade, hakiCoatWeapon, isAttacking, atkProg, isMagmaArm, armOutline, isKRoomBlade, time } = o;
  const tier = equipRarityRank(arma?.rarity);
  const id = arma?.templateId || '';
  const upg = arma?.upgradeLevel || 0;
  const HAKI_OBS = '#160d26';
  const HAKI_RIM = '#e879f9';

  // Upgrade & rarity weapon energy sheen
  if (tier >= 5 || upg >= 7) {
    const glowColor =
      tier >= 6
        ? 'rgba(34,211,238,0.34)'
        : tier === 5
          ? 'rgba(251,146,60,0.36)'
          : upg >= 12
            ? 'rgba(251,191,36,0.38)'
            : 'rgba(56,189,248,0.3)';
    ctx.fillStyle = glowColor;
    const len = weaponShape === 'punos' ? 20 : tier >= 6 ? 56 : 44;
    ctx.fillRect(4, -7, len, 18);
  }

  if (isKRoomBlade) {
    pxBox(ctx, 1, 2, 5, 2, '#0f172a', INK);
    pxBox(ctx, 6, 1, 38, 3, '#38bdf8', '#e0f2fe');
    return;
  }

  // GARFIO DORADO
  if (arma?.shape === 'garfio') {
    pxBox(ctx, 1, 2, 5, 4, hakiCoatWeapon ? HAKI_OBS : '#b45309', wOutline);
    pxBox(ctx, 6, 0, 6, 2, hakiCoatWeapon ? HAKI_OBS : '#fbbf24', wOutline);
    pxBox(ctx, 11, 1, 2, 5, hakiCoatWeapon ? HAKI_OBS : '#fbbf24', wOutline);
    pxBox(ctx, 7, 5, 5, 2, hakiCoatWeapon ? '#a855f7' : '#fde047', wOutline);
    px(ctx, 10, 4, 2, 2, '#a855f7'); // poison drip
    return;
  }

  // NONOSAMA / POSEIDON ABYSSAL TRIDENT
  if (arma?.shape === 'nonosama') {
    if (tier >= 6 || id === 'sagrado_arma_baston') {
      // Majestic tall golden-and-pearl Poseidon Abyssal Trident!
      pxBox(ctx, 2, -16, 2, 34, hakiCoatWeapon ? HAKI_OBS : '#fbbf24', hakiCoatWeapon ? HAKI_RIM : '#713f12');
      px(ctx, 2, -15, 1, 32, hakiCoatWeapon ? '#e879f9' : '#fef9c3');
      // Winged trident crossbar & 3 prongs
      pxBox(ctx, -2, -16, 10, 2, hakiCoatWeapon ? HAKI_OBS : '#fef08a', hakiCoatWeapon ? HAKI_RIM : '#713f12');
      pxBox(ctx, -3, -22, 2, 7, hakiCoatWeapon ? HAKI_OBS : '#fef08a', hakiCoatWeapon ? HAKI_RIM : '#713f12');
      pxBox(ctx, 7, -22, 2, 7, hakiCoatWeapon ? HAKI_OBS : '#fef08a', hakiCoatWeapon ? HAKI_RIM : '#713f12');
      pxBox(ctx, 1, -26, 4, 10, hakiCoatWeapon ? '#a855f7' : '#22d3ee', hakiCoatWeapon ? HAKI_RIM : '#fef08a');
      px(ctx, 2, -25, 2, 7, '#e0f2fe');
      // Orbiting pulse spark
      if (Math.sin(time * 8) > 0) px(ctx, 2, -28, 2, 2, '#ffffff');
    } else {
      pxBox(ctx, 2, -12, 2, 28, hakiCoatWeapon ? HAKI_OBS : '#fde047', wOutline, wShade);
      pxBox(ctx, 1, -17, 4, 5, hakiCoatWeapon ? '#a855f7' : '#38bdf8', hakiCoatWeapon ? HAKI_RIM : '#fde047');
      px(ctx, 2, -16, 2, 2, hakiCoatWeapon ? '#f0abfc' : '#ffffff');
    }
    return;
  }

  // SWORDS (Espada: Katana / Curva / Yoru / Enma Mythic / Sovereign Sacred Greatsword!)
  if (weaponShape === 'espada' || arma?.shape === 'katana' || arma?.shape === 'curva') {
    if (tier >= 6) {
      // Sagrado: Massive Sovereign Pearl-Gold-Cyan Greatsword!
      pxBox(ctx, 0, 2, 4, 3, '#fbbf24', '#713f12');
      pxBox(ctx, 4, -1, 2, 9, '#fef08a', '#713f12');
      px(ctx, 4, 3, 2, 2, '#22d3ee');
      pxBox(ctx, 6, 1, 23, 4, hakiCoatWeapon ? HAKI_OBS : '#fef9c3', hakiCoatWeapon ? HAKI_RIM : '#713f12', hakiCoatWeapon ? '#3b0764' : '#fde047');
      px(ctx, 7, 2, 19, 2, hakiCoatWeapon ? '#e879f9' : '#22d3ee');
      px(ctx, 8, 1, 20, 1, '#ffffff');
      px(ctx, 28, 1, 3, 2, '#ffffff');
      if (Math.sin(time * 9) > 0) px(ctx, 22, -2, 2, 2, '#67e8f9');
    } else if (tier === 5) {
      // Mythic Enma of Crimson Flames!
      pxBox(ctx, 0, 2, 4, 3, '#4c0519', '#2b0612');
      pxBox(ctx, 4, 0, 2, 7, '#fbbf24', '#2b0612');
      pxBox(ctx, 6, 1, 21, 3, hakiCoatWeapon ? HAKI_OBS : '#fb7185', hakiCoatWeapon ? HAKI_RIM : '#2b0612', '#be123c');
      px(ctx, 6, 1, 19, 1, hakiCoatWeapon ? '#e879f9' : '#fde047');
      // Living flame licks rising along the mythic blade
      const f = Math.floor(time * 12) % 3;
      px(ctx, 9 + f, -2, 4, 3, '#fb923c');
      px(ctx, 16 - f, -3, 4, 4, '#fde047');
      px(ctx, 22, -1, 3, 2, '#fb923c');
    } else if (id === 'arma_oscura') {
      // Iconic giant Yoru cross-greatsword
      pxBox(ctx, 0, 2, 4, 3, '#18181b', INK);
      pxBox(ctx, 4, -2, 2, 11, '#fbbf24', INK);
      px(ctx, 4, 3, 2, 2, '#4ade80');
      pxBox(ctx, 6, 1, 21, 3, hakiCoatWeapon ? HAKI_OBS : '#18181b', hakiCoatWeapon ? HAKI_RIM : '#c084fc');
      px(ctx, 7, 1, 19, 1, '#e879f9');
    } else {
      pxBox(ctx, 1, 3, 4, 2, '#78350f', INK);
      pxBox(ctx, 5, 1, 1, 6, hakiCoatWeapon ? HAKI_RIM : tier >= 4 ? '#fde047' : '#fbbf24', INK);
      const bladeLen = tier >= 4 ? 19 : 16;
      if (arma?.shape === 'curva') {
        pxBox(ctx, 6, 2, 9, 2, wColor, wOutline, wShade);
        pxBox(ctx, 14, 1, bladeLen - 8, 2, wColor, wOutline, wShade);
        px(ctx, 15, 1, bladeLen - 9, 1, hakiCoatWeapon ? HAKI_RIM : '#f8fafc');
      } else {
        pxBox(ctx, 6, 2, bladeLen, 2, wColor, wOutline, wShade);
        px(ctx, 6, 2, bladeLen - 1, 1, hakiCoatWeapon ? HAKI_RIM : '#f8fafc');
      }
      if (tier >= 4) px(ctx, 7 + bladeLen, 0, 2, 2, '#fef08a');
    }
    return;
  }

  // GAUNTLETS (Punos / Fists)
  if (weaponShape === 'punos' || arma?.shape === 'guante') {
    if (tier >= 6) {
      // Sacred Leviathan Claw Gauntlet
      pxBox(ctx, 0, 0, 8, 7, hakiCoatWeapon ? HAKI_OBS : '#fef9c3', hakiCoatWeapon ? HAKI_RIM : '#713f12', '#fbbf24');
      px(ctx, 2, 2, 3, 3, '#22d3ee');
      px(ctx, 8, 0, 3, 2, '#fef08a');
      px(ctx, 8, 4, 3, 2, '#67e8f9');
    } else if (tier === 5) {
      // Mythic Hiken Blazing Gauntlet
      pxBox(ctx, 0, 0, 8, 7, hakiCoatWeapon ? HAKI_OBS : '#f43f5e', hakiCoatWeapon ? HAKI_RIM : '#2b0612', '#4c0519');
      px(ctx, 2, 1, 4, 2, '#fde047');
      px(ctx, 7, -2, 3, 3, '#fb923c');
      px(ctx, 8, 2, 4, 2, '#fde047');
    } else {
      pxBox(ctx, 0, 1, 6, 6, isMagmaArm ? '#dc2626' : hakiCoatWeapon ? HAKI_OBS : wColor, hakiCoatWeapon ? HAKI_RIM : armOutline || INK, wShade);
      px(ctx, 1, 2, 4, 1, hakiCoatWeapon ? HAKI_RIM : '#fde047');
    }
    if (isAttacking) {
      px(ctx, 10, -1, 4, 2, hakiCoatWeapon ? HAKI_RIM : '#ffffff');
      px(ctx, 11, 3, 5, 1, hakiCoatWeapon ? '#a855f7' : tier >= 6 ? '#22d3ee' : '#fde047');
      px(ctx, 10, 6, 4, 1, hakiCoatWeapon ? HAKI_RIM : '#ffffff');
    }
    return;
  }

  // RIFLES / CANNONS (Tirador)
  if (weaponShape === 'pistola' || arma?.shape === 'rifle') {
    if (tier >= 6) {
      // Celestial Poseidon Golden Twin-Cannon
      pxBox(ctx, 1, 2, 4, 4, '#fbbf24', '#713f12');
      pxBox(ctx, 5, 0, 15, 4, hakiCoatWeapon ? HAKI_OBS : '#fef9c3', hakiCoatWeapon ? HAKI_RIM : '#713f12', '#fbbf24');
      px(ctx, 7, 1, 10, 2, '#22d3ee');
      pxBox(ctx, 18, -1, 3, 6, '#fbbf24', '#713f12');
      px(ctx, 9, -2, 5, 2, '#67e8f9'); // floating scope
    } else if (tier === 5) {
      // Mythic Solar Rail-Cannon
      pxBox(ctx, 1, 2, 4, 4, '#4c0519', '#2b0612');
      pxBox(ctx, 5, 0, 14, 4, hakiCoatWeapon ? HAKI_OBS : '#fb7185', hakiCoatWeapon ? HAKI_RIM : '#2b0612', '#be123c');
      px(ctx, 7, 1, 9, 2, '#fde047');
      pxBox(ctx, 17, 0, 3, 4, '#fb923c', '#2b0612');
    } else {
      pxBox(ctx, 1, 3, 4, 3, '#78350f', INK);
      pxBox(ctx, 5, 1, tier >= 4 ? 13 : 11, 2, wColor, wOutline, wShade);
      pxBox(ctx, tier >= 4 ? 16 : 14, 1, 2, 3, hakiCoatWeapon ? '#a855f7' : '#fbbf24', wOutline);
      if (tier >= 2) px(ctx, 8, -1, 5, 2, '#1e293b'); // scope
    }
    if (isAttacking && atkProg < 0.45) {
      const mx = tier >= 5 ? 21 : 17;
      px(ctx, mx, -1, 5, 6, tier >= 6 ? '#22d3ee' : hakiCoatWeapon ? '#a855f7' : '#fde047');
      px(ctx, mx + 1, 1, 7, 2, '#ffffff');
    }
    return;
  }

  // BASTON (Weather Rod / Storm Scepter)
  if (weaponShape === 'baston' || arma?.shape === 'baston') {
    if (tier >= 5) {
      pxBox(ctx, 2, -11, 2, 26, hakiCoatWeapon ? HAKI_OBS : '#4c0519', hakiCoatWeapon ? HAKI_RIM : '#fb923c');
      pxBox(ctx, -1, -15, 8, 3, '#fbbf24', '#2b0612');
      pxBox(ctx, 1, -19, 4, 5, '#fb7185', '#fde047');
      px(ctx, 2, -18, 2, 2, '#ffffff');
    } else if (tier >= 4) {
      pxBox(ctx, 2, -10, 2, 24, '#fbbf24', '#713f12');
      pxBox(ctx, -1, -13, 8, 2, '#38bdf8', '#fde047');
      pxBox(ctx, 1, -16, 4, 4, '#fef08a', '#713f12');
    } else {
      pxBox(ctx, 2, -9, 2, 22, hakiCoatWeapon ? HAKI_OBS : '#0284c7', wOutline);
      px(ctx, 2, -2, 2, 7, hakiCoatWeapon ? '#7e22ce' : '#f97316');
      px(ctx, 2, 5, 2, 6, hakiCoatWeapon ? '#a855f7' : '#38bdf8');
      pxBox(ctx, 1, -13, 4, 4, wColor, hakiCoatWeapon ? HAKI_RIM : '#e0f2fe');
    }
    if (isAttacking) {
      px(ctx, 0, -21, 6, 2, hakiCoatWeapon ? HAKI_RIM : '#fde047');
      px(ctx, 5, -14, 3, 2, hakiCoatWeapon ? '#a855f7' : '#38bdf8');
    }
    return;
  }

  // PIERNA (Cocinero combat kick flash)
  if (weaponShape === 'pierna' && isAttacking) {
    px(ctx, 2, 2, 3, 3, tier >= 6 ? '#22d3ee' : hakiCoatWeapon ? '#9333ea' : '#f97316');
    px(ctx, 3, 3, 2, 2, hakiCoatWeapon ? HAKI_RIM : '#fef08a');
  }
}
