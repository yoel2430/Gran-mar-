export type SkillVfxKind =
  | 'air_slash'
  | 'flash_dash'
  | 'triple_slash'
  | 'heavy_punch'
  | 'bullet_barrage'
  | 'fire_kick'
  | 'heal_bloom'
  | 'storm_tempo'
  | 'gomu_gatling'
  | 'bara_festival'
  | 'gura_quake'
  | 'mera_sun'
  | 'hie_glacier'
  | 'goro_lightning'
  | 'magu_inferno'
  | 'suna_storm'
  | 'ope_gamma'
  | 'tori_phoenix'
  | 'z_ultimate';

export interface ActiveSkillVfx {
  id: number;
  kind: SkillVfxKind;
  x: number;
  y: number;
  facing: 1 | -1;
  color: string;
  secondaryColor: string;
  accentColor?: string;
  masteryLevel?: number;
  radius: number;
  life: number;
  maxLife: number;
  isAwk?: boolean;
  label?: string;
}

export interface MasteryVisualPalette {
  level: number;
  primary: string;
  secondary: string;
  accent: string;
  tierLabel: string;
  featureSummary: string;
  extraParticles: number;
  extraOrbs: number;
  poseTier: number; // 0: base, 1: recoil/glow, 2: halo/tilt, 3: levitate/wings, 4: sigil/arcs, 5: sovereign
}

function hexToRgb(hex: string): [number, number, number] {
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex.trim());
  if (!m) return [56, 189, 248];
  return [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)];
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      case b:
        h = (r - g) / d + 4;
        break;
    }
    h /= 6;
  }
  return [h * 360, s * 100, l * 100];
}

function hslToHex(h: number, s: number, l: number): string {
  const hn = ((h % 360) + 360) % 360;
  const sn = Math.max(0, Math.min(100, s)) / 100;
  const ln = Math.max(0, Math.min(100, l)) / 100;
  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const x = c * (1 - Math.abs(((hn / 60) % 2) - 1));
  const m = ln - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;
  if (hn < 60) [r, g, b] = [c, x, 0];
  else if (hn < 120) [r, g, b] = [x, c, 0];
  else if (hn < 180) [r, g, b] = [0, c, x];
  else if (hn < 240) [r, g, b] = [0, x, c];
  else if (hn < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  const toHex = (v: number) => Math.round((v + m) * 255).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function shiftHexColor(hex: string, hueShift: number, satBoost: number, lightBoost: number): string {
  const [r, g, b] = hexToRgb(hex);
  const [h, s, l] = rgbToHsl(r, g, b);
  return hslToHex(h + hueShift, Math.max(48, s + satBoost), Math.max(42, Math.min(84, l + lightBoost)));
}

const TIER_LABELS: Record<number, string> = {
  1: 'Base',
  2: 'Chispa II',
  3: 'Pulso III',
  4: 'Eco IV',
  5: 'Resonancia V',
  6: 'Ascensión VI',
  7: 'Tormenta VII',
  8: 'Supremacía VIII',
  9: 'Épica IX',
  10: 'Soberano MÁX',
};

const TIER_SUMMARIES: Record<number, string> = {
  1: 'Estilo base de la técnica',
  2: 'Tono renovado + más chispas',
  3: 'Anillo extra + impulso de carga',
  4: 'Eco doble + aura dorsal',
  5: 'Estrella de impacto + estela viva',
  6: 'Levitación al lanzar + alas de energía',
  7: 'Arcos eléctricos + múltiples capas',
  8: 'Sello rúnico giratorio + ráfaga aérea',
  9: 'Destello prismático + ecos dorados',
  10: 'Oro soberano + corona y explosión máxima',
};

/**
 * Computes a unique evolved color palette, particle budget, and pose tier
 * for ANY class skill or Devil Fruit skill at mastery level 1..10.
 */
export function getMasteryVisualPalette(
  baseColor: string,
  baseSecondary: string,
  skillLevel: number,
  isAwk = false,
  isBlueMera = false,
): MasteryVisualPalette {
  const lvl = Math.max(1, Math.min(10, Math.round(skillLevel || 1)));
  const effectiveBase = isBlueMera ? '#38bdf8' : baseColor;

  if (lvl >= 10) {
    return {
      level: 10,
      primary: '#fde047',
      secondary: '#ffffff',
      accent: shiftHexColor(effectiveBase, 145, 22, 10),
      tierLabel: TIER_LABELS[10],
      featureSummary: TIER_SUMMARIES[10],
      extraParticles: 48,
      extraOrbs: 9,
      poseTier: 5,
    };
  }

  // Distinct hue & energy shift on every single level step (1 -> 9)
  const hueStep = isAwk ? 20 : 16;
  const hueShift = (lvl - 1) * hueStep;
  const primary = lvl === 1 ? effectiveBase : shiftHexColor(effectiveBase, hueShift, (lvl - 1) * 3, (lvl - 1) * 1.4);
  const secondary =
    lvl === 1
      ? baseSecondary
      : shiftHexColor(baseSecondary, hueShift * 0.65 + 24, (lvl - 1) * 2.5, Math.min(16, (lvl - 1) * 1.8));
  const accent = shiftHexColor(effectiveBase, hueShift + 52, 18, 12);

  const poseTier = lvl >= 8 ? 4 : lvl >= 6 ? 3 : lvl >= 4 ? 2 : lvl >= 2 ? 1 : 0;

  return {
    level: lvl,
    primary,
    secondary,
    accent,
    tierLabel: TIER_LABELS[lvl] || `Nv.${lvl}`,
    featureSummary: TIER_SUMMARIES[lvl] || '',
    extraParticles: (lvl - 1) * 5,
    extraOrbs: Math.max(0, lvl - 1),
    poseTier,
  };
}

export function classifySkillVfx(skillId: string): {
  kind: SkillVfxKind;
  secondary: string;
  windup: number;
  release: number;
  isHeavy: boolean;
} {
  switch (skillId) {
    // Espadachín
    case 'esp_u':
      return { kind: 'air_slash', secondary: '#e0f2fe', windup: 0.14, release: 0.30, isHeavy: false };
    case 'esp_i':
      return { kind: 'flash_dash', secondary: '#bae6fd', windup: 0.14, release: 0.36, isHeavy: false };
    case 'esp_o':
      return { kind: 'triple_slash', secondary: '#4ade80', windup: 0.22, release: 0.46, isHeavy: true };
    case 'esp_p':
      return { kind: 'air_slash', secondary: '#fef08a', windup: 0.28, release: 0.50, isHeavy: true };

    // Pugilista
    case 'pug_u':
      return { kind: 'heavy_punch', secondary: '#fecaca', windup: 0.16, release: 0.28, isHeavy: false };
    case 'pug_i':
      return { kind: 'flash_dash', secondary: '#fca5a5', windup: 0.16, release: 0.34, isHeavy: false };
    case 'pug_o':
      return { kind: 'gura_quake', secondary: '#fed7aa', windup: 0.22, release: 0.42, isHeavy: true };
    case 'pug_p':
      return { kind: 'heavy_punch', secondary: '#fde047', windup: 0.30, release: 0.50, isHeavy: true };

    // Tirador
    case 'tir_u':
      return { kind: 'bullet_barrage', secondary: '#fef9c3', windup: 0.12, release: 0.26, isHeavy: false };
    case 'tir_i':
      return { kind: 'bullet_barrage', secondary: '#bbf7d0', windup: 0.16, release: 0.38, isHeavy: false };
    case 'tir_o':
      return { kind: 'mera_sun', secondary: '#fde047', windup: 0.20, release: 0.38, isHeavy: true };
    case 'tir_p':
      return { kind: 'bullet_barrage', secondary: '#fde047', windup: 0.28, release: 0.46, isHeavy: true };

    // Cocinero
    case 'coc_u':
      return { kind: 'fire_kick', secondary: '#fef08a', windup: 0.14, release: 0.32, isHeavy: false };
    case 'coc_i':
      return { kind: 'heal_bloom', secondary: '#bbf7d0', windup: 0.22, release: 0.36, isHeavy: false };
    case 'coc_o':
      return { kind: 'fire_kick', secondary: '#fdba74', windup: 0.16, release: 0.38, isHeavy: false };
    case 'coc_p':
      return { kind: 'fire_kick', secondary: '#fde047', windup: 0.26, release: 0.50, isHeavy: true };

    // Navegante
    case 'nav_u':
      return { kind: 'goro_lightning', secondary: '#e0f2fe', windup: 0.16, release: 0.32, isHeavy: false };
    case 'nav_i':
      return { kind: 'suna_storm', secondary: '#e0f2fe', windup: 0.18, release: 0.36, isHeavy: false };
    case 'nav_o':
      return { kind: 'heal_bloom', secondary: '#99f6e4', windup: 0.22, release: 0.38, isHeavy: false };
    case 'nav_p':
      return { kind: 'storm_tempo', secondary: '#fde047', windup: 0.30, release: 0.52, isHeavy: true };

    // Devil Fruits
    case 'df_gomu_k':
      return { kind: 'heavy_punch', secondary: '#fce7f3', windup: 0.16, release: 0.36, isHeavy: false };
    case 'df_gomu_l':
      return { kind: 'gomu_gatling', secondary: '#fbcfe8', windup: 0.22, release: 0.58, isHeavy: true };
    case 'df_bara_k':
      return { kind: 'bara_festival', secondary: '#e0f2fe', windup: 0.18, release: 0.44, isHeavy: false };
    case 'df_bara_l':
      return { kind: 'bara_festival', secondary: '#bae6fd', windup: 0.18, release: 0.36, isHeavy: false };
    case 'df_ope_k':
      return { kind: 'ope_gamma', secondary: '#a5f3fc', windup: 0.24, release: 0.48, isHeavy: true };
    case 'df_ope_l':
      return { kind: 'ope_gamma', secondary: '#bbf7d0', windup: 0.26, release: 0.52, isHeavy: true };
    case 'df_gura_k':
      return { kind: 'gura_quake', secondary: '#bae6fd', windup: 0.24, release: 0.46, isHeavy: true };
    case 'df_gura_l':
      return { kind: 'gura_quake', secondary: '#e0f2fe', windup: 0.30, release: 0.55, isHeavy: true };
    case 'df_mera_k':
      return { kind: 'mera_sun', secondary: '#fef08a', windup: 0.20, release: 0.40, isHeavy: false };
    case 'df_mera_l':
      return { kind: 'mera_sun', secondary: '#fef9c3', windup: 0.32, release: 0.56, isHeavy: true };
    case 'df_hie_k':
      return { kind: 'hie_glacier', secondary: '#e0f2fe', windup: 0.20, release: 0.46, isHeavy: true };
    case 'df_hie_l':
      return { kind: 'hie_glacier', secondary: '#cffafe', windup: 0.26, release: 0.50, isHeavy: true };
    case 'df_goro_k':
      return { kind: 'goro_lightning', secondary: '#bae6fd', windup: 0.22, release: 0.44, isHeavy: true };
    case 'df_goro_l':
      return { kind: 'goro_lightning', secondary: '#fef08a', windup: 0.34, release: 0.56, isHeavy: true };
    case 'df_magu_k':
      return { kind: 'magu_inferno', secondary: '#fde047', windup: 0.22, release: 0.42, isHeavy: true };
    case 'df_magu_l':
      return { kind: 'magu_inferno', secondary: '#fb923c', windup: 0.34, release: 0.58, isHeavy: true };
    case 'df_ushi_k':
      return { kind: 'heavy_punch', secondary: '#fef08a', windup: 0.20, release: 0.38, isHeavy: false };
    case 'df_ushi_l':
      return { kind: 'flash_dash', secondary: '#fca5a5', windup: 0.20, release: 0.42, isHeavy: true };
    case 'df_tori_k':
      return { kind: 'tori_phoenix', secondary: '#fde047', windup: 0.22, release: 0.44, isHeavy: false };
    case 'df_tori_l':
      return { kind: 'tori_phoenix', secondary: '#bae6fd', windup: 0.24, release: 0.48, isHeavy: true };
    case 'df_suna_k':
      return { kind: 'suna_storm', secondary: '#fef3c7', windup: 0.18, release: 0.38, isHeavy: false };
    case 'df_suna_l':
      return { kind: 'suna_storm', secondary: '#fde68a', windup: 0.28, release: 0.54, isHeavy: true };
    default:
      return { kind: 'heavy_punch', secondary: '#ffffff', windup: 0.18, release: 0.34, isHeavy: false };
  }
}

function drawJaggedBolt(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  segments: number,
  spread: number,
  seed: number,
) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  for (let i = 1; i < segments; i++) {
    const t = i / segments;
    const jx = Math.sin(seed * 17.3 + i * 9.1) * spread;
    const jy = Math.cos(seed * 11.7 + i * 6.4) * (spread * 0.25);
    ctx.lineTo(x1 + (x2 - x1) * t + jx, y1 + (y2 - y1) * t + jy);
  }
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function drawCrackedWeb(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  progress: number,
  color: string,
  secondary: string,
  extraBranches = 0,
) {
  const branches = 7 + extraBranches;
  const rNow = radius * Math.min(1, progress * 2.1);
  ctx.save();
  ctx.translate(cx, cy);

  ctx.strokeStyle = secondary;
  ctx.lineWidth = 3 * (1 - progress * 0.7);
  ctx.beginPath();
  ctx.arc(0, 0, rNow * 0.35, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, rNow * 0.65, 0, Math.PI * 2);
  ctx.stroke();
  if (extraBranches >= 4) {
    ctx.beginPath();
    ctx.arc(0, 0, rNow * 0.9, 0, Math.PI * 2);
    ctx.stroke();
  }

  for (let i = 0; i < branches; i++) {
    const a = (i / branches) * Math.PI * 2 + 0.18;
    const endX = Math.cos(a) * rNow;
    const endY = Math.sin(a) * rNow;
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 5 * (1 - progress * 0.6);
    drawJaggedBolt(ctx, 0, 0, endX, endY, 4, 14, i + 1);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.6 * (1 - progress * 0.6);
    drawJaggedBolt(ctx, 0, 0, endX, endY, 4, 14, i + 1);
  }
  ctx.restore();
}

function drawPolygon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  sides: number,
  rot: number,
) {
  ctx.beginPath();
  for (let i = 0; i < sides; i++) {
    const a = rot + (i / sides) * Math.PI * 2;
    const px = cx + Math.cos(a) * rx;
    const py = cy + Math.sin(a) * ry;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.stroke();
}

function drawStarBurst(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  points: number,
  rot: number,
  fill: string,
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.fillStyle = fill;
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const a = (i / (points * 2)) * Math.PI * 2;
    const r = i % 2 === 0 ? outerR : innerR;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * Draw charging magic/ki circle + mastery sigil + callout while player is locked in Stun Mode.
 */
export function drawCastOverlay(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  camX: number,
  color: string,
  secondary: string,
  skillName: string,
  phase: 'windup' | 'release',
  progress: number,
  isHeavy: boolean,
  time: number,
  masteryLevel = 1,
  accentColor?: string,
) {
  const mLvl = Math.max(1, Math.min(10, masteryLevel));
  const accent = accentColor || secondary;
  ctx.save();

  // Subtle focus vignette & radial anime speed lines for heavy skills OR high mastery (Nv.5+)
  if (isHeavy || mLvl >= 5) {
    const vigScale = isHeavy ? 1 : 0.45 + (mLvl - 5) * 0.1;
    const vigAlpha = (phase === 'windup' ? 0.24 * Math.min(1, progress * 1.4) : 0.20 * (1 - progress)) * vigScale;
    const vg = ctx.createRadialGradient(camX + w / 2, h / 2, Math.min(w, h) * 0.22, camX + w / 2, h / 2, Math.max(w, h) * 0.72);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, `rgba(4,9,20,${vigAlpha})`);
    ctx.fillStyle = vg;
    ctx.fillRect(camX - 80, -80, w + 160, h + 160);

    const lineCount = 12 + mLvl * 2;
    const lineAlpha = (phase === 'windup' ? 0.25 * progress : 0.34 * (1 - progress)) * (isHeavy ? 1 : 0.65);
    ctx.save();
    ctx.translate(x, y - 28);
    ctx.strokeStyle = phase === 'windup' ? secondary : color;
    ctx.globalAlpha = lineAlpha;
    for (let i = 0; i < lineCount; i++) {
      const a = (i / lineCount) * Math.PI * 2 + time * (phase === 'windup' ? 1.5 : 3.4);
      const r0 = 70 + (i % 3) * 32;
      const r1 = Math.max(w, h) * 0.75;
      ctx.lineWidth = i % 3 === 0 ? 3.5 : 1.8;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
      ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Rotating magic/ki ground circle under the character (gains rings & sacred polygon with mastery!)
  ctx.save();
  ctx.translate(x, y - 2);
  const circleR = (phase === 'windup' ? 30 + (1 - progress) * 28 : 42 + progress * 38) * (1 + (mLvl - 1) * 0.055);
  ctx.globalAlpha = phase === 'windup' ? 0.82 : 0.68 * (1 - progress);
  ctx.strokeStyle = color;
  ctx.lineWidth = 3 + mLvl * 0.16;
  ctx.beginPath();
  ctx.ellipse(0, 0, circleR, circleR * 0.28, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = secondary;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.ellipse(0, 0, circleR * 0.72, circleR * 0.2, 0, 0, Math.PI * 2);
  ctx.stroke();

  if (mLvl >= 3) {
    // Inner geometric mastery sigil (3 -> 8 sides as mastery grows!)
    const sides = Math.min(8, 2 + Math.ceil(mLvl / 1.5));
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    drawPolygon(ctx, 0, 0, circleR * 0.88, circleR * 0.24, sides, time * 2.8);
  }
  if (mLvl >= 7) {
    // Second counter-rotating outer sigil ring
    ctx.strokeStyle = mLvl >= 10 ? '#fde047' : '#ffffff';
    ctx.lineWidth = 2;
    drawPolygon(ctx, 0, 0, circleR * 1.12, circleR * 0.31, 6, -time * 3.2);
  }

  // Orbiting rune orbs scale from 4 to 14 with mastery!
  const runeCount = 4 + mLvl;
  for (let i = 0; i < runeCount; i++) {
    const a = time * (6 + mLvl * 0.5) + (i / runeCount) * Math.PI * 2;
    ctx.fillStyle = i % 3 === 0 ? '#ffffff' : i % 3 === 1 ? color : accent;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * circleR, Math.sin(a) * circleR * 0.28, 2.8 + mLvl * 0.18, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Rising charge pillar + mastery lightning arcs during windup
  if (phase === 'windup') {
    const pHalfW = 28 + mLvl * 2.6;
    const pg = ctx.createLinearGradient(x - pHalfW, y, x + pHalfW, y);
    pg.addColorStop(0, 'rgba(255,255,255,0)');
    pg.addColorStop(0.5, color);
    pg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.globalAlpha = Math.min(0.75, 0.28 + progress * 0.3 + mLvl * 0.02);
    ctx.fillStyle = pg;
    ctx.fillRect(x - pHalfW, y - 125 - progress * 48 - mLvl * 5, pHalfW * 2, 125 + progress * 48 + mLvl * 5);

    // Imploding aura ring(s)
    const ir = (64 + mLvl * 4) * (1 - progress * 0.68);
    ctx.globalAlpha = 0.78;
    ctx.strokeStyle = secondary;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(x, y - 28, ir, 0, Math.PI * 2);
    ctx.stroke();

    if (mLvl >= 4) {
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(x, y - 28, ir * 1.28, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (mLvl >= 6) {
      // Crackling energy arcs around hero during windup
      const arcCount = mLvl >= 10 ? 5 : 3;
      ctx.strokeStyle = mLvl >= 10 ? '#fde047' : accent;
      ctx.lineWidth = 2.2;
      for (let i = 0; i < arcCount; i++) {
        const a = time * 11 + i * ((Math.PI * 2) / arcCount);
        const rIn = 18;
        const rOut = 54 + mLvl * 3;
        drawJaggedBolt(
          ctx,
          x + Math.cos(a) * rIn,
          y - 28 + Math.sin(a) * rIn,
          x + Math.cos(a + 0.5) * rOut,
          y - 28 + Math.sin(a + 0.5) * rOut,
          4,
          10,
          time * 18 + i * 7,
        );
      }
    }
  }

  // Diegetic cast progress bar & skill name banner above hero with Mastery Level tag
  const barW = 78;
  const barY = y - 88 - (mLvl >= 6 ? 12 : 0);
  ctx.globalAlpha = phase === 'release' ? Math.max(0, 1 - progress * 0.85) : 1;
  ctx.font = '900 13px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  const popScale = phase === 'windup' ? 0.9 + progress * 0.16 : 1.08 + progress * 0.08 + mLvl * 0.012;
  ctx.save();
  ctx.translate(x, barY - 6);
  ctx.scale(popScale, popScale);
  const label = mLvl >= 10 ? `★ ¡${skillName.toUpperCase()}! MÁX ★` : `¡${skillName.toUpperCase()}! Nv.${mLvl}`;
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#090f1a';
  ctx.strokeText(label, 0, 0);
  ctx.fillStyle = mLvl >= 10 ? '#fde047' : phase === 'windup' ? secondary : color;
  ctx.fillText(label, 0, 0);
  ctx.restore();

  if (phase === 'windup') {
    ctx.fillStyle = 'rgba(9,15,26,0.85)';
    ctx.fillRect(x - barW / 2 - 1, barY, barW + 2, 7);
    ctx.fillStyle = color;
    ctx.fillRect(x - barW / 2, barY + 1, barW * progress, 5);
    ctx.strokeStyle = mLvl >= 10 ? '#fde047' : accent;
    ctx.lineWidth = 1.2;
    ctx.strokeRect(x - barW / 2 - 1, barY, barW + 2, 7);
  }

  ctx.restore();
}

export function drawSkillVfx(ctx: CanvasRenderingContext2D, vfx: ActiveSkillVfx, time: number) {
  const p = Math.min(1, Math.max(0, 1 - vfx.life / vfx.maxLife)); // 0 -> 1
  const alpha = Math.pow(1 - p, 0.72);
  const mLvl = Math.max(1, Math.min(10, vfx.masteryLevel || 1));
  const extra = mLvl - 1; // 0..9
  const { x, y, facing, color, secondaryColor, radius } = vfx;
  const accentColor = vfx.accentColor || secondaryColor;

  ctx.save();
  ctx.globalAlpha = alpha;

  // Inner switch draws the core skill shape scaled by mastery level
  ctx.save();
  switch (vfx.kind) {
    case 'air_slash': {
      const waveCount = 1 + Math.floor(extra / 2.6); // 1 -> 4 blades!
      for (let w = 0; w < waveCount; w++) {
        ctx.save();
        const delay = w * 0.08;
        const pw = Math.max(0, Math.min(1, (p - delay) / (1 - delay * 0.5)));
        const travel = facing * (45 + pw * (185 + extra * 10) - w * 28);
        ctx.translate(x + travel, y - 28 + (w - (waveCount - 1) / 2) * (mLvl >= 6 ? 12 : 6));
        ctx.scale(facing, 1);
        const scale = (0.7 + pw * 0.75) * (1 - w * 0.08);
        ctx.scale(scale, scale);

        const cMain = w % 2 === 0 ? color : accentColor;
        for (let layer = 0; layer < 2; layer++) {
          ctx.strokeStyle = layer === 0 ? cMain : secondaryColor;
          ctx.lineWidth = (layer === 0 ? 18 + extra * 0.8 : 8) * (1 - pw * 0.5);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.arc(-20, 0, Math.min(110, radius * 0.42), -Math.PI * 0.48, Math.PI * 0.48);
          ctx.stroke();
        }
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(-16, 0, Math.min(110, radius * 0.42) + 8, -Math.PI * 0.42, Math.PI * 0.42);
        ctx.stroke();
        ctx.fillStyle = w === 0 ? '#ffffff' : accentColor;
        const streakCount = 2 + Math.floor(extra / 2);
        for (let i = -streakCount; i <= streakCount; i++) {
          ctx.fillRect(-52 - pw * 40, i * 14, 22 + (i === 0 ? 14 : 0) + extra * 2, 3);
        }
        ctx.restore();
      }
      break;
    }

    case 'flash_dash': {
      ctx.translate(x, y - 28);
      const len = (220 + extra * 16) * Math.min(1, p * 2.1);
      const grad = ctx.createLinearGradient(-facing * len, 0, facing * 45, 0);
      grad.addColorStop(0, 'rgba(255,255,255,0)');
      grad.addColorStop(0.55, accentColor);
      grad.addColorStop(0.8, color);
      grad.addColorStop(1, secondaryColor);
      ctx.fillStyle = grad;
      const bandH = (36 + extra * 3) * (1 - p * 0.5);
      ctx.fillRect(facing > 0 ? -len : -45, -bandH / 2, len + 45, bandH);

      const lineSpan = 2 + Math.floor(extra / 2.2);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      for (let i = -lineSpan; i <= lineSpan; i++) {
        ctx.strokeStyle = i % 2 === 0 ? '#ffffff' : accentColor;
        ctx.beginPath();
        ctx.moveTo(-facing * len * 0.9, i * 9);
        ctx.lineTo(facing * (35 + p * 68), i * 9);
        ctx.stroke();
      }

      // Impact star flash (doubles & expands at high mastery!)
      drawStarBurst(ctx, facing * 32, 0, 28 + p * (44 + extra * 5), 5, 4 + Math.floor(extra / 3), p * 1.6, '#ffffff');
      if (mLvl >= 4) {
        drawStarBurst(ctx, facing * 32, 0, 18 + p * (36 + extra * 4), 4, 4, -p * 2.4, accentColor);
      }
      if (mLvl >= 7) {
        ctx.strokeStyle = mLvl >= 10 ? '#fde047' : accentColor;
        ctx.lineWidth = 3;
        drawJaggedBolt(ctx, -facing * len * 0.8, -14, facing * 48, 12, 7, 16, time * 20);
      }
      break;
    }

    case 'triple_slash': {
      ctx.translate(x, y - 28);
      const rNow = radius * (0.45 + p * 0.85);
      const bladeCount = 3 + Math.floor(extra / 2.5); // 3 -> 6 orbiting blades!
      for (let i = 0; i < bladeCount; i++) {
        ctx.save();
        ctx.rotate(i * ((Math.PI * 2) / bladeCount) + p * (6.5 + extra * 0.35) * facing);
        ctx.strokeStyle = i % 3 === 0 ? color : i % 3 === 1 ? secondaryColor : accentColor;
        ctx.lineWidth = (14 + extra * 0.7) * (1 - p * 0.55);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(0, 0, rNow, -0.7, 0.75);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 4 * (1 - p * 0.5);
        ctx.beginPath();
        ctx.arc(0, 0, rNow + 3, -0.55, 0.55);
        ctx.stroke();
        ctx.restore();
      }
      ctx.strokeStyle = color;
      ctx.lineWidth = 5 * (1 - p);
      ctx.beginPath();
      ctx.ellipse(0, 26, rNow * 1.1, rNow * 0.28, 0, 0, Math.PI * 2);
      ctx.stroke();
      if (mLvl >= 5) {
        ctx.strokeStyle = accentColor;
        ctx.lineWidth = 3 * (1 - p);
        ctx.beginPath();
        ctx.ellipse(0, 26, rNow * 1.38, rNow * 0.35, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      break;
    }

    case 'heavy_punch': {
      ctx.translate(x + facing * (34 + p * 45), y - 28);
      ctx.scale(facing, 1);

      const fistR = 26 + p * (30 + extra * 4);
      const fg = ctx.createRadialGradient(0, 0, 4, 0, 0, fistR);
      fg.addColorStop(0, '#ffffff');
      fg.addColorStop(0.45, color);
      fg.addColorStop(0.75, accentColor);
      fg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(0, 0, fistR, 0, Math.PI * 2);
      ctx.fill();

      // Concentric blast rings grow from 3 -> 6
      const rings = 3 + Math.floor(extra / 2.5);
      for (let i = 0; i < rings; i++) {
        const ringP = Math.min(1, p + i * 0.12);
        ctx.strokeStyle = i === 0 ? '#ffffff' : i % 2 === 0 ? accentColor : color;
        ctx.lineWidth = 6 * (1 - ringP * 0.62);
        ctx.beginPath();
        ctx.ellipse(i * 18, 0, 12 + ringP * 20, 26 + ringP * (64 + extra * 4), 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Impact spikes grow from 10 -> 19
      const spikes = 10 + extra;
      ctx.strokeStyle = secondaryColor;
      ctx.lineWidth = 3;
      for (let i = 0; i < spikes; i++) {
        const a = (i / spikes) * Math.PI * 2;
        ctx.strokeStyle = i % 2 === 0 ? secondaryColor : accentColor;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 18, Math.sin(a) * 18);
        ctx.lineTo(Math.cos(a) * (42 + p * (68 + extra * 5)), Math.sin(a) * (42 + p * (68 + extra * 5)));
        ctx.stroke();
      }
      break;
    }

    case 'bullet_barrage': {
      ctx.translate(x + facing * 26, y - 28);
      ctx.scale(facing, 1);
      const mR = (32 + extra * 2.8) * (1 - p * 0.45);
      drawStarBurst(ctx, 0, 0, mR, mR * 0.4, 8 + Math.floor(extra / 2), p * 2, color);
      if (mLvl >= 4) {
        drawStarBurst(ctx, 0, 0, mR * 0.72, mR * 0.25, 6, -p * 3, accentColor);
      }

      const span = 2 + Math.floor(extra / 2.2); // 5 -> 11 tracers
      for (let i = -span; i <= span; i++) {
        ctx.strokeStyle = i % 2 === 0 ? '#ffffff' : accentColor;
        ctx.lineWidth = i === 0 ? 4 : 2.6;
        const yOff = i * 9;
        const startX = 12 + p * (90 + extra * 8);
        ctx.beginPath();
        ctx.moveTo(startX, yOff);
        ctx.lineTo(startX + 120 + extra * 10, yOff);
        ctx.stroke();
      }
      break;
    }

    case 'fire_kick': {
      ctx.translate(x + facing * 18, y - 24);
      const rNow = 42 + p * (radius * 0.65);

      const fg = ctx.createRadialGradient(0, 0, 10, 0, 0, rNow);
      fg.addColorStop(0, '#fef08a');
      fg.addColorStop(0.5, color);
      fg.addColorStop(0.78, accentColor);
      fg.addColorStop(1, 'rgba(239,68,68,0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(0, 0, rNow, 0, Math.PI * 2);
      ctx.fill();

      const arcs = 4 + Math.floor(extra / 1.8); // 4 -> 9 flame arcs!
      for (let i = 0; i < arcs; i++) {
        ctx.save();
        ctx.rotate(time * (14 + extra * 0.6) + (i * Math.PI * 2) / arcs);
        ctx.strokeStyle = i % 3 === 0 ? '#fef08a' : i % 3 === 1 ? color : accentColor;
        ctx.lineWidth = 10 * (1 - p * 0.5);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(0, 0, rNow * (0.65 + (i % 2) * 0.2), -0.5, 1.15);
        ctx.stroke();
        ctx.restore();
      }
      break;
    }

    case 'heal_bloom': {
      const colW = 74 + p * (46 + extra * 6);
      const g = ctx.createLinearGradient(x - colW / 2, y, x + colW / 2, y);
      g.addColorStop(0, 'rgba(74,222,128,0)');
      g.addColorStop(0.35, accentColor);
      g.addColorStop(0.5, color);
      g.addColorStop(0.65, accentColor);
      g.addColorStop(1, 'rgba(74,222,128,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - colW / 2, y - 240 - extra * 10, colW, 244 + extra * 10);

      const ringCount = 3 + Math.floor(extra / 2.2);
      for (let i = 0; i < ringCount; i++) {
        const ringY = y - ((p * 180 + i * (190 / ringCount)) % 220);
        ctx.strokeStyle = i % 2 === 0 ? '#ffffff' : i % 3 === 1 ? secondaryColor : accentColor;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.ellipse(x, ringY, 44 + i * 10 + extra * 2, 12, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      const sparkles = 6 + extra;
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < sparkles; i++) {
        const sx = x + Math.sin(time * 5 + i * 1.4) * (38 + extra * 3);
        const sy = y - 20 - p * 160 - (i % 4) * 32;
        ctx.fillStyle = i % 2 === 0 ? '#ffffff' : accentColor;
        ctx.fillRect(sx - 5, sy - 1.5, 10, 3);
        ctx.fillRect(sx - 1.5, sy - 5, 3, 10);
      }
      break;
    }

    case 'storm_tempo': {
      const cloudY = y - 210;
      ctx.fillStyle = '#1e293b';
      const puffs = 3 + Math.floor(extra / 3);
      for (let i = -puffs; i <= puffs; i++) {
        ctx.beginPath();
        ctx.arc(x + i * 42, cloudY + Math.sin(i * 2) * 10, 42 + extra * 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
      const bolts = 2 + Math.floor(extra / 2); // 5 -> 13 lightning bolts
      for (let i = -bolts; i <= bolts; i++) {
        const lx = x + i * Math.max(36, 68 - extra * 3);
        ctx.strokeStyle = i % 2 === 0 ? color : accentColor;
        ctx.lineWidth = 8 * (1 - p * 0.5);
        drawJaggedBolt(ctx, lx, cloudY + 20, lx + Math.sin(time * 30 + i) * 18, y, 6, 22, time * 8 + i);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        drawJaggedBolt(ctx, lx, cloudY + 20, lx + Math.sin(time * 30 + i) * 18, y, 6, 22, time * 8 + i);
      }
      break;
    }

    case 'gomu_gatling': {
      ctx.translate(x + facing * 34, y - 28);
      ctx.scale(facing, 1);
      const count = 9 + extra; // 9 -> 18 overlapping rubber fists!
      for (let i = 0; i < count; i++) {
        const wave = (p * 4 + i * (1 / count) * 2.2) % 1;
        const fx = 24 + wave * (radius * (vfx.isAwk ? 1.15 : 0.85));
        const fy = Math.sin(i * 4.3 + time * 26) * (42 + extra * 2);
        const fr = (vfx.isAwk ? 24 : 13 + extra * 0.7) * (0.85 + Math.sin(wave * Math.PI) * 0.35);

        ctx.strokeStyle = vfx.isAwk ? '#f8fafc' : mLvl >= 6 ? accentColor : '#f4c69c';
        ctx.lineWidth = vfx.isAwk ? 12 : 6 + extra * 0.3;
        ctx.beginPath();
        ctx.moveTo(0, fy * 0.25);
        ctx.lineTo(fx, fy);
        ctx.stroke();

        ctx.fillStyle = vfx.isAwk ? '#111827' : i % 3 === 0 ? accentColor : color;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(fx, fy, fr, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      break;
    }

    case 'bara_festival': {
      ctx.translate(x, y - 28);
      const rNow = radius * (0.4 + p * 0.65);
      const count = 6 + extra; // 6 -> 15 whirling orbs
      for (let i = 0; i < count; i++) {
        const a = time * (12 + extra * 0.7) + (i / count) * Math.PI * 2;
        const ox = Math.cos(a) * rNow * 0.82;
        const oy = Math.sin(a) * rNow * 0.32;
        ctx.fillStyle = i % 3 === 0 ? color : i % 3 === 1 ? secondaryColor : accentColor;
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(ox, oy, 10 + extra * 0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        ctx.lineTo(Math.cos(a - 0.5) * rNow * 0.82, Math.sin(a - 0.5) * rNow * 0.32);
        ctx.stroke();
      }
      break;
    }

    case 'gura_quake': {
      drawCrackedWeb(ctx, x + facing * 55, y - 34, radius * 0.92, p, '#ffffff', color, extra);
      const ringR = radius * (0.28 + p * 1.05);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 8 * (1 - p);
      ctx.beginPath();
      ctx.arc(x + facing * 45, y - 28, ringR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = color;
      ctx.lineWidth = 5 * (1 - p);
      ctx.beginPath();
      ctx.arc(x + facing * 45, y - 28, ringR * 0.72, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = secondaryColor;
      ctx.lineWidth = 4 * (1 - p);
      ctx.beginPath();
      ctx.ellipse(x + facing * 45, y - 2, ringR * 1.15, ringR * 0.25, 0, 0, Math.PI * 2);
      ctx.stroke();
      if (mLvl >= 5) {
        ctx.strokeStyle = accentColor;
        ctx.lineWidth = 4 * (1 - p);
        ctx.beginPath();
        ctx.arc(x + facing * 45, y - 28, ringR * 1.25, 0, Math.PI * 2);
        ctx.stroke();
      }
      break;
    }

    case 'mera_sun': {
      const ox = x + facing * 36;
      const oy = y - 58 - p * 18;
      const rNow = radius * (0.38 + Math.sin(p * Math.PI * 0.7) * 0.52);
      const sg = ctx.createRadialGradient(ox, oy, rNow * 0.1, ox, oy, rNow);
      sg.addColorStop(0, '#ffffff');
      sg.addColorStop(0.3, secondaryColor);
      sg.addColorStop(0.65, color);
      sg.addColorStop(0.88, accentColor);
      sg.addColorStop(1, 'rgba(220,38,38,0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(ox, oy, rNow, 0, Math.PI * 2);
      ctx.fill();

      const ribbons = 6 + Math.floor(extra / 1.5);
      for (let i = 0; i < ribbons; i++) {
        ctx.save();
        ctx.translate(ox, oy);
        ctx.rotate(time * (9 + extra * 0.4) + (i / ribbons) * Math.PI * 2);
        ctx.strokeStyle = i % 3 === 0 ? secondaryColor : i % 3 === 1 ? color : accentColor;
        ctx.lineWidth = 7 * (1 - p * 0.5);
        ctx.beginPath();
        ctx.arc(0, 0, rNow * (0.62 + (i % 2) * 0.14), 0, 0.9);
        ctx.stroke();
        ctx.restore();
      }
      break;
    }

    case 'hie_glacier': {
      const pillars = 7 + Math.floor(extra / 2) * 2; // 7 -> 15 crystalline pillars!
      const half = Math.floor(pillars / 2);
      for (let i = 0; i < pillars; i++) {
        const offset = i - half;
        const px = x + offset * (radius * (0.9 / Math.max(3, half)));
        const hMax = (132 - Math.abs(offset) * 11 + extra * 5) * Math.min(1, p * 3.4);
        const pw = 22 + (i % 2) * 8;
        ctx.fillStyle = i % 3 === 0 ? color : i % 3 === 1 ? secondaryColor : accentColor;
        ctx.strokeStyle = '#e0f2fe';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(px - pw / 2, y);
        ctx.lineTo(px, y - Math.max(16, hMax));
        ctx.lineTo(px + pw / 2, y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.strokeStyle = secondaryColor;
      ctx.lineWidth = 5 * (1 - p);
      ctx.beginPath();
      ctx.ellipse(x, y - 2, radius * (0.3 + p * 0.85), 20, 0, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }

    case 'goro_lightning': {
      const tx = x + facing * 110;
      const beamW = 48 + extra * 4 + Math.sin(p * Math.PI) * 56;
      const bg = ctx.createLinearGradient(tx - beamW, 0, tx + beamW, 0);
      bg.addColorStop(0, 'rgba(56,189,248,0)');
      bg.addColorStop(0.35, accentColor);
      bg.addColorStop(0.46, color);
      bg.addColorStop(0.5, '#ffffff');
      bg.addColorStop(0.54, color);
      bg.addColorStop(0.65, accentColor);
      bg.addColorStop(1, 'rgba(56,189,248,0)');
      ctx.fillStyle = bg;
      ctx.fillRect(tx - beamW, y - 480, beamW * 2, 484);

      const bolts = 4 + Math.floor(extra / 1.8);
      for (let i = 0; i < bolts; i++) {
        ctx.strokeStyle = i % 3 === 0 ? '#ffffff' : i % 3 === 1 ? secondaryColor : accentColor;
        ctx.lineWidth = 5 * (1 - p * 0.4);
        drawJaggedBolt(
          ctx,
          tx + (i - (bolts - 1) / 2) * 24,
          y - 460,
          tx + (i - (bolts - 1) / 2) * 14,
          y,
          8,
          28,
          time * 15 + i * 3,
        );
      }
      ctx.strokeStyle = color;
      ctx.lineWidth = 6 * (1 - p);
      ctx.beginPath();
      ctx.ellipse(tx, y - 4, 65 + p * 140, 24, 0, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }

    case 'magu_inferno': {
      const cols = 5 + Math.floor(extra / 2); // 5 -> 9 volcanic columns!
      for (let i = 0; i < cols; i++) {
        const vx = x + facing * (20 + i * Math.max(38, 56 - extra * 2));
        const vh = (170 + extra * 8 - i * 14) * Math.sin(Math.min(1, p * 1.35) * Math.PI);
        const mg = ctx.createLinearGradient(vx, y, vx, y - Math.max(10, vh));
        mg.addColorStop(0, '#7f1d1d');
        mg.addColorStop(0.5, color);
        mg.addColorStop(0.8, accentColor);
        mg.addColorStop(1, secondaryColor);
        ctx.fillStyle = mg;
        ctx.beginPath();
        ctx.moveTo(vx - 22, y);
        ctx.lineTo(vx - 8, y - Math.max(10, vh));
        ctx.lineTo(vx + 8, y - Math.max(10, vh));
        ctx.lineTo(vx + 22, y);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = accentColor;
      ctx.fillRect(x + facing * 10 - (facing < 0 ? 280 + extra * 16 : 0), y - 6, 280 + extra * 16, 10);
      break;
    }

    case 'suna_storm': {
      const tx = x + facing * 62;
      const rings = 9 + Math.floor(extra / 1.5);
      for (let ring = 0; ring < rings; ring++) {
        const hFrac = ring / rings;
        const rw = 24 + hFrac * (86 + extra * 5) + Math.sin(time * 18 + ring) * 10;
        const ry = y - hFrac * (195 + extra * 10);
        ctx.strokeStyle = ring % 3 === 0 ? color : ring % 3 === 1 ? secondaryColor : accentColor;
        ctx.lineWidth = 8 * (1 - p * 0.45);
        ctx.beginPath();
        ctx.ellipse(tx + Math.sin(time * 12 + ring) * 12, ry, rw, 12, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      break;
    }

    case 'ope_gamma': {
      const rNow = Math.min(280, radius * (0.55 + p * 0.45));
      ctx.strokeStyle = color;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(x, y - 28, rNow, 0, Math.PI * 2);
      ctx.stroke();
      if (mLvl >= 4) {
        ctx.strokeStyle = accentColor;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(x, y - 28, rNow * 0.72, 0, Math.PI * 2);
        ctx.stroke();
      }
      const slashes = mLvl >= 8 ? 3 : mLvl >= 4 ? 2 : 1;
      for (let s = 0; s < slashes; s++) {
        ctx.save();
        ctx.translate(x, y - 28);
        ctx.rotate((s - (slashes - 1) / 2) * 0.65);
        ctx.strokeStyle = s === 0 ? secondaryColor : accentColor;
        ctx.lineWidth = 10 * (1 - p * 0.45);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-facing * rNow * 0.72, 64);
        ctx.lineTo(facing * rNow * 0.95, -80);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(-facing * rNow * 0.72, 64);
        ctx.lineTo(facing * rNow * 0.95, -80);
        ctx.stroke();
        ctx.restore();
      }
      break;
    }

    case 'tori_phoenix': {
      ctx.translate(x, y - 34);
      const wingSpan = 105 + p * (145 + extra * 12);
      const layers = mLvl >= 4 ? 3 : 2;
      // Central mythic blue-gold burst halo
      const halo = ctx.createRadialGradient(0, 0, 8, 0, 0, 75 + p * 85);
      halo.addColorStop(0, 'rgba(254, 240, 138, 0.72)');
      halo.addColorStop(0.45, 'rgba(34, 211, 238, 0.42)');
      halo.addColorStop(1, 'rgba(6, 182, 212, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, 75 + p * 85, 0, Math.PI * 2);
      ctx.fill();

      for (let lay = 0; lay < layers; lay++) {
        const sc = lay === 0 ? 1.05 : lay === 1 ? 0.8 : 0.58;
        for (const dir of [-1, 1]) {
          ctx.save();
          ctx.scale(dir * sc, sc);
          ctx.translate(0, lay * -18);
          const wg = ctx.createLinearGradient(0, 0, wingSpan, -75);
          wg.addColorStop(0, lay === 0 ? '#0284c7' : lay === 1 ? '#fde047' : '#ffffff');
          wg.addColorStop(0.48, lay === 0 ? color : '#38bdf8');
          wg.addColorStop(1, 'rgba(34,211,238,0)');
          ctx.fillStyle = wg;
          ctx.beginPath();
          ctx.moveTo(0, 12);
          ctx.quadraticCurveTo(wingSpan * 0.45, -88 - Math.sin(time * 18) * 22, wingSpan, -38);
          ctx.quadraticCurveTo(wingSpan * 0.72, -8, wingSpan * 0.84, 8);
          ctx.quadraticCurveTo(wingSpan * 0.52, 26, 0, 26);
          ctx.closePath();
          ctx.fill();

          // Golden flaming crest edge along wing sweep
          ctx.strokeStyle = lay === 0 ? '#fde047' : '#e0f2fe';
          ctx.lineWidth = Math.max(1.8, 3.8 * (1 - p * 0.55));
          ctx.beginPath();
          ctx.moveTo(0, 10);
          ctx.quadraticCurveTo(wingSpan * 0.45, -84 - Math.sin(time * 18) * 22, wingSpan * 0.94, -36);
          ctx.stroke();
          ctx.restore();
        }
      }

      // Scattered glowing cyan/gold phoenix feathers radiating outward
      const fCount = 10 + extra;
      for (let i = 0; i < fCount; i++) {
        const a = (i / fCount) * Math.PI * 2 + p * 0.6;
        const dist = 30 + p * (95 + (i % 3) * 32);
        ctx.save();
        ctx.translate(Math.cos(a) * dist, Math.sin(a) * dist * 0.62);
        ctx.rotate(a);
        ctx.fillStyle = i % 2 === 0 ? '#fde047' : '#bae6fd';
        ctx.beginPath();
        ctx.ellipse(0, 0, 7, 2.6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      break;
    }

    case 'z_ultimate': {
      const rNow = 60 + p * 420;
      ctx.strokeStyle = color;
      ctx.lineWidth = 14 * (1 - p * 0.6);
      ctx.beginPath();
      ctx.arc(x, y - 32, rNow, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 6 * (1 - p * 0.6);
      ctx.beginPath();
      ctx.arc(x, y - 32, rNow * 0.76, 0, Math.PI * 2);
      ctx.stroke();
      if (mLvl >= 5) {
        ctx.strokeStyle = accentColor;
        ctx.lineWidth = 5 * (1 - p * 0.6);
        ctx.beginPath();
        ctx.arc(x, y - 32, rNow * 1.15, 0, Math.PI * 2);
        ctx.stroke();
      }
      const pg = ctx.createLinearGradient(x - 80, 0, x + 80, 0);
      pg.addColorStop(0, 'rgba(255,255,255,0)');
      pg.addColorStop(0.5, color);
      pg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = pg;
      ctx.fillRect(x - 80, y - 560, 160, 560);
      break;
    }
  }
  ctx.restore();

  // === UNIVERSAL MASTERY EVOLUTION OVERLAYS (Nv.2 -> Nv.10 for EVERY skill!) ===
  if (mLvl >= 2) {
    const cx = x + (vfx.kind === 'air_slash' ? facing * (45 + p * 185) : facing * 18);
    const cy = y - 28;
    const orbR = Math.min(180, radius * 0.42 + p * 68);
    const orbCount = Math.min(10, mLvl - 1);

    // Orbiting evolved energy motes
    for (let i = 0; i < orbCount; i++) {
      const a = time * (7 + mLvl * 0.5) + p * 5.2 + (i / orbCount) * Math.PI * 2;
      const ox = cx + Math.cos(a) * orbR;
      const oy = cy + Math.sin(a) * orbR * 0.52;
      ctx.fillStyle = i % 3 === 0 ? '#ffffff' : i % 3 === 1 ? accentColor : color;
      ctx.beginPath();
      ctx.arc(ox, oy, (3.2 + mLvl * 0.35) * (1 - p * 0.55), 0, Math.PI * 2);
      ctx.fill();
    }

    // Expanding mastery shockwave ring from Nv.3+
    if (mLvl >= 3) {
      ctx.strokeStyle = accentColor;
      ctx.lineWidth = (3.5 + mLvl * 0.28) * (1 - p * 0.72);
      ctx.beginPath();
      ctx.ellipse(x, y - 4, radius * (0.25 + p * 0.9), radius * (0.08 + p * 0.22), 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Star-sigil flash behind impact from Nv.5+
    if (mLvl >= 5) {
      ctx.globalAlpha = alpha * 0.72;
      drawStarBurst(ctx, cx, cy, (22 + p * 54) * (1 + extra * 0.05), 6, 4 + Math.floor(extra / 2), p * 2.2, accentColor);
    }

    // Crackling mastery lightning arcs from Nv.7+
    if (mLvl >= 7) {
      ctx.globalAlpha = alpha * 0.85;
      ctx.strokeStyle = mLvl >= 10 ? '#fde047' : secondaryColor;
      ctx.lineWidth = 2.6;
      const arcs = mLvl >= 10 ? 5 : 3;
      for (let i = 0; i < arcs; i++) {
        const a = (i / arcs) * Math.PI * 2 + time * 9;
        drawJaggedBolt(
          ctx,
          cx + Math.cos(a) * 14,
          cy + Math.sin(a) * 14,
          cx + Math.cos(a) * orbR * 1.05,
          cy + Math.sin(a) * orbR * 0.65,
          4,
          14,
          time * 16 + i * 5,
        );
      }
    }

    // Sovereign golden halo crown flash at Nv.10!
    if (mLvl >= 10) {
      ctx.globalAlpha = alpha * 0.9;
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 5 * (1 - p * 0.6);
      drawPolygon(ctx, cx, cy, 38 + p * 98, 22 + p * 52, 8, p * 3.5);
      drawStarBurst(ctx, cx, cy, 24 + p * 78, 8, 8, -p * 2.8, '#ffffff');
    }
  }

  ctx.restore();
}
