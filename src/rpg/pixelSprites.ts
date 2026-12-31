import { CLASSES, DEVIL_FRUITS, RACE_META, getBountyRank } from './data';
import { DevilFruitId, EnemyDef, ItemInstance, NpcDef, PlayerData, RaceId, Rarity } from './types';

// ============================================================
// CRISP PIXELATED ANIME RPG SPRITE ENGINE (P = 2 virtual grid)
// ============================================================
const P = 2;
const INK = '#0c0c16';

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, fill: string) {
  ctx.fillStyle = fill;
  ctx.fillRect(Math.round(x) * P, Math.round(y) * P, Math.round(w) * P, Math.round(h) * P);
}

/** Crisp pixel-outlined rectangle with optional right-edge cel shade */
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

function uiRoundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string,
  stroke?: string,
  lw = 1,
) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.stroke();
  }
}

function shadeHex(hex: string, delta: number): string {
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!m) return hex;
  const clamp = (n: number) => Math.max(0, Math.min(255, n));
  const r = clamp(parseInt(m[1], 16) + delta);
  const g = clamp(parseInt(m[2], 16) + delta);
  const b = clamp(parseInt(m[3], 16) + delta);
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

function drawPixelLightning(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string,
  seed: number,
) {
  const steps = 6;
  for (let i = 0; i < steps; i++) {
    const t = i / steps;
    const jx = Math.round(Math.sin(seed * 11 + i * 7.3) * 2.5);
    const sx = Math.round(x1 + (x2 - x1) * t + jx);
    const sy = Math.round(y1 + (y2 - y1) * t);
    px(ctx, sx, sy, 2, 2, color);
    if (i % 2 === 0) px(ctx, sx + 1, sy, 1, 1, '#ffffff');
  }
}

/** Sharp mature anime eye pair facing right (facing mirrored via ctx.scale) */
function drawAnimeEyes(
  ctx: CanvasRenderingContext2D,
  hx: number,
  hy: number,
  iris: string,
  blink: boolean,
  fierce = true,
) {
  if (blink) {
    px(ctx, hx + 2, hy + 5, 2, 1, INK);
    px(ctx, hx + 6, hy + 5, 2, 1, INK);
    return;
  }
  if (fierce) {
    px(ctx, hx + 2, hy + 3, 2, 1, INK);
    px(ctx, hx + 4, hy + 4, 1, 1, INK);
    px(ctx, hx + 6, hy + 4, 1, 1, INK);
    px(ctx, hx + 7, hy + 3, 2, 1, INK);
  } else {
    px(ctx, hx + 2, hy + 3, 2, 1, INK);
    px(ctx, hx + 6, hy + 3, 2, 1, INK);
  }
  px(ctx, hx + 2, hy + 4, 2, 2, '#f8fafc');
  px(ctx, hx + 6, hy + 4, 2, 2, '#f8fafc');
  px(ctx, hx + 3, hy + 4, 1, 2, iris);
  px(ctx, hx + 7, hy + 4, 1, 2, iris);
  px(ctx, hx + 3, hy + 4, 1, 1, '#ffffff');
  px(ctx, hx + 7, hy + 4, 1, 1, '#ffffff');
}

export interface DrawPlayerOpts {
  x: number;
  y: number;
  facing: 1 | -1;
  walkPhase: number;
  moving: boolean;
  vy: number;
  squashX: number;
  squashY: number;
  swingTimer: number;
  swingDuration?: number;
  combo: number;
  invulnTimer: number;
  armaduraActive: boolean;
  armaduraStage?: number;
  observacionCharges: number;
  awakened: boolean;
  fruitAwakened: boolean;
  zActiveFruit: DevilFruitId | null;
  inWater: boolean;
  isSeparate?: boolean;
  groundY?: number;
  time: number;
  castPhase?: 'windup' | 'release' | null;
  castMasteryLevel?: number;
  castColor?: string;
  castSecondary?: string;
  castAccent?: string;
  castFlourishTimer?: number;
  emote?: string | null;
  phoenixFormTimer?: number;
}

export function drawChibiPlayer(ctx: CanvasRenderingContext2D, p: PlayerData, o: DrawPlayerOpts) {
  if (o.invulnTimer > 0 && Math.floor(o.invulnTimer * 18) % 2 === 0) return;

  const cls = CLASSES[p.classId];
  const arma = p.equipment.arma;
  const sombrero = p.equipment.sombrero;
  const abrigo = p.equipment.abrigo;
  const pantalon = p.equipment.pantalon;
  const botas = p.equipment.botas;
  const amuleto = p.equipment.amuleto;
  const weaponUpg = arma?.upgradeLevel || 0;
  const rank = getBountyRank(p.bounty);
  const fruit = p.devilFruit;
  const isAwk = Boolean(fruit && o.fruitAwakened);
  const isGear5 = o.zActiveFruit === 'gomu';
  const isAmaru = o.zActiveFruit === 'goro';
  const isOverload = o.zActiveFruit === 'bara' || o.zActiveFruit === 'ushi' || o.zActiveFruit === 'suna';
  const isUshi = fruit === 'ushi';
  const isTori = fruit === 'tori';
  const isBaraSplit = fruit === 'bara' && (Boolean(o.isSeparate) || o.swingTimer > 0.08);
  const style = p.avatarStyle || 'sombrero_paja';

  // Crisp 4-frame animation counters + lively breathing/sway when standing idle!
  const runFrame = o.moving ? Math.floor(o.walkPhase * 1.45) & 3 : 0;
  const airborne = !o.inWater && Math.abs(o.vy) > 45;
  const isAttacking = o.swingTimer > 0;
  const swingDur = Math.max(0.18, o.swingDuration ?? 0.28);
  const atkProg = isAttacking ? Math.max(0, Math.min(1, 1 - o.swingTimer / swingDur)) : 0;
  const comboStep = o.combo === 3 ? 3 : o.combo === 2 ? 2 : 1;
  const isIdle = !o.moving && !airborne && !isAttacking && !o.castPhase;
  const idleWave = Math.sin(o.time * 3.1 + (p.name?.length || 1));
  const idleSway = isIdle ? Math.sin(o.time * 1.7 + (p.name?.length || 1)) : 0;
  const breath = isIdle ? (idleWave > 0.35 ? -1 : idleWave < -0.55 ? 1 : 0) : o.moving || airborne ? 0 : 0;
  const idleHeadShift = isIdle ? Math.round(idleWave * 0.6) : 0;
  const strideTable = [
    { fLeg: 3, bLeg: -3, bodyY: 0, armSwing: -2 },
    { fLeg: 0, bLeg: 0, bodyY: -1, armSwing: 0 },
    { fLeg: -3, bLeg: 3, bodyY: 0, armSwing: 2 },
    { fLeg: 0, bLeg: 0, bodyY: -1, armSwing: 0 },
  ];
  const st = airborne
    ? { fLeg: 2, bLeg: -3, bodyY: -1, armSwing: -2 }
    : o.moving
      ? strideTable[runFrame]
      : { fLeg: idleWave > 0.6 ? 1 : 0, bLeg: 0, bodyY: breath, armSwing: Math.round(idleSway * 1.2) };

  const skin = isGear5 ? '#f8fafc' : isAmaru ? '#fef9c3' : isUshi ? '#d9a429' : '#f0be96';
  const skinShade = isGear5 ? '#cbd5e1' : isUshi ? '#a16207' : '#cc946a';
  const baseHair = isGear5
    ? '#f8fafc'
    : isAmaru
      ? '#fde047'
      : style === 'cazador_espadas'
        ? '#16a34a'
        : style === 'pierna_negra'
          ? '#facc15'
          : style === 'navegante_ladrona'
            ? '#f97316'
            : p.hairColor || '#1e293b';
  const hairShade = shadeHex(baseHair, -34);

  // Equipped loot visibly overrides base clothing colors so players SEE every item they equip!
  const coatColor = isGear5
    ? '#f8fafc'
    : abrigo?.color
      ? abrigo.color
      : style === 'cazador_espadas'
        ? '#15803d'
        : style === 'pierna_negra'
          ? '#111827'
          : style === 'navegante_ladrona'
            ? '#0284c7'
            : style === 'tirador_valiente'
              ? '#365314'
              : style === 'cirujano_muerte'
                ? '#0f172a'
                : style === 'sombrero_paja'
                  ? '#b91c1c'
                  : cls.color;
  const coatShade = shadeHex(coatColor, -34);
  const innerShirt =
    style === 'sombrero_paja'
      ? skin
      : style === 'pierna_negra'
        ? '#f8fafc'
        : style === 'cirujano_muerte'
          ? '#facc15'
          : '#e2e8f0';
  const sashColor =
    style === 'cazador_espadas'
      ? '#dc2626'
      : style === 'sombrero_paja'
        ? isGear5
          ? '#a855f7'
          : '#facc15'
        : style === 'navegante_ladrona'
          ? '#f97316'
          : cls.accent;
  const pantsColor = isGear5
    ? '#e2e8f0'
    : pantalon?.color
      ? pantalon.color
      : style === 'cazador_espadas'
        ? '#0f172a'
        : style === 'pierna_negra'
          ? '#0f172a'
          : '#1e3a8a';
  const pantsShade = shadeHex(pantsColor, -28);
  const bootColor = isGear5
    ? '#cbd5e1'
    : botas?.color
      ? botas.color
      : style === 'pierna_negra'
        ? '#0f172a'
        : '#451a03';

  ctx.save();
  ctx.translate(Math.round(o.x), Math.round(o.y));
  ctx.imageSmoothingEnabled = false;

  // Dynamic grounded pixel shadow
  if (!o.inWater) {
    const heightAbove = o.groundY !== undefined ? Math.max(0, o.groundY - o.y) : Math.max(0, -o.vy * 0.08);
    const shScale = Math.max(0.35, Math.min(1.45, (isAmaru ? 1.4 : 1) - heightAbove * 0.004));
    ctx.save();
    ctx.translate(0, heightAbove);
    ctx.fillStyle = `rgba(0,0,0,${Math.max(0.18, 0.42 * shScale)})`;
    ctx.fillRect(Math.round(-20 * shScale), -3, Math.round(40 * shScale), 6);
    ctx.restore();
  }

  // Overhead Bounty Rank + Name
  const nameY = isAmaru ? -114 : -76;
  ctx.textAlign = 'center';
  ctx.font = 'bold 9.5px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = '#091522';
  ctx.fillText(rank.title, 1, nameY - 11);
  ctx.fillStyle = rank.color;
  ctx.fillText(rank.title, 0, nameY - 12);
  ctx.font = 'bold 11.5px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = '#091522';
  ctx.fillText(isAwk ? `👑 ${p.name}` : p.name, 1, nameY + 1);
  ctx.fillStyle = isGear5 ? '#fef08a' : '#f8fafc';
  ctx.fillText(isAwk ? `👑 ${p.name}` : p.name, 0, nameY);

  // Floating comic Emote bubble above player (MMO social interaction!)
  if (o.emote) {
    const ebY = nameY - 34 + Math.round(Math.sin(o.time * 7) * 3);
    uiRoundRect(ctx, -20, ebY - 12, 40, 22, 8, '#f8fafc', '#0f172a', 2);
    ctx.textAlign = 'center';
    ctx.font = 'bold 14px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(o.emote, 0, ebY + 4);
  }

  const giantScale = isAmaru ? 1.45 : 1;
  const phoenixActive = Boolean(isTori && o.phoenixFormTimer && o.phoenixFormTimer > 0);
  if (phoenixActive) {
    const t = o.time;
    const flapSpeed = o.moving || Math.abs(o.vy) > 40 ? 13 : 8.5;
    const flap = Math.sin(t * flapSpeed);
    const hover = Math.sin(t * 5.2) * 4;
    const remSec = Math.ceil(o.phoenixFormTimer || 0);

    // Mini Phoenix transformation badge above overhead name
    ctx.save();
    ctx.font = 'bold 10px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    const bw = 64;
    uiRoundRect(ctx, -bw / 2, nameY - 31, bw, 15, 7, 'rgba(6, 78, 114, 0.88)', '#22d3ee', 1.4);
    ctx.fillStyle = '#fde047';
    ctx.fillText(`FÉNIX ${remSec}s`, 0, nameY - 20.5);
    ctx.restore();

    ctx.save();
    ctx.scale(o.facing * o.squashX, o.squashY);
    const pitch = Math.max(-0.28, Math.min(0.28, o.vy * 0.00055));
    ctx.translate(0, -34 + hover);
    ctx.rotate(pitch);

    // Radiant cyan-gold flame aura halo
    const phG = ctx.createRadialGradient(0, 0, 8, 0, 0, 62);
    phG.addColorStop(0, 'rgba(254, 240, 138, 0.55)');
    phG.addColorStop(0.45, 'rgba(34, 211, 238, 0.42)');
    phG.addColorStop(1, 'rgba(6, 182, 212, 0)');
    ctx.fillStyle = phG;
    ctx.beginPath();
    ctx.arc(0, 0, 62, 0, Math.PI * 2);
    ctx.fill();

    // Flowing twin phoenix tail ribbons trailing behind
    for (let r = 0; r < 2; r++) {
      const phase = t * 9 + r * 1.4;
      const ty = (r === 0 ? -2 : 5);
      ctx.strokeStyle = r === 0 ? '#22d3ee' : '#38bdf8';
      ctx.lineWidth = r === 0 ? 5.5 : 4.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-16, ty);
      ctx.bezierCurveTo(
        -32, ty + Math.sin(phase) * 9,
        -48, ty + Math.cos(phase * 0.9) * 14,
        -66, ty + Math.sin(phase + 1.2) * 11,
      );
      ctx.stroke();

      // Golden glowing feather eye at tail tip
      const tipX = -66;
      const tipY = ty + Math.sin(phase + 1.2) * 11;
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.ellipse(tipX, tipY, 5.5, 3, Math.sin(phase) * 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0284c7';
      ctx.beginPath();
      ctx.arc(tipX, tipY, 2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Helper for articulated sweeping flaming wing
    const drawPhoenixWing = (scaleX: number, scaleY: number, rotBase: number, alpha: number) => {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.rotate(rotBase);
      ctx.scale(scaleX, scaleY);

      // Outer blue flame wing sweep
      const wg = ctx.createLinearGradient(-4, 0, -48, -36);
      wg.addColorStop(0, '#0284c7');
      wg.addColorStop(0.55, '#22d3ee');
      wg.addColorStop(1, '#e0f2fe');
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.moveTo(-4, -2);
      ctx.quadraticCurveTo(-18, -30, -48, -32);
      ctx.quadraticCurveTo(-34, -18, -42, -13);
      ctx.quadraticCurveTo(-28, -9, -34, -1);
      ctx.quadraticCurveTo(-18, 2, -22, 8);
      ctx.quadraticCurveTo(-8, 8, -4, 4);
      ctx.closePath();
      ctx.fill();

      // Golden-yellow flame crest ridge along leading edge
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-4, -3);
      ctx.quadraticCurveTo(-18, -28, -46, -30);
      ctx.stroke();

      // Individual feather flame streaks
      ctx.strokeStyle = '#bae6fd';
      ctx.lineWidth = 1.6;
      for (let f = 0; f < 3; f++) {
        ctx.beginPath();
        ctx.moveTo(-12 - f * 6, -6 - f * 5);
        ctx.lineTo(-26 - f * 7, -14 - f * 7);
        ctx.stroke();
      }
      ctx.restore();
    };

    // Far wing (slightly darker / behind body)
    drawPhoenixWing(0.95, 0.9, -0.35 + flap * 0.62, 0.84);

    // Tucked golden talons
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4, 10);
    ctx.lineTo(-9, 17);
    ctx.moveTo(-9, 17);
    ctx.lineTo(-5, 19);
    ctx.moveTo(2, 10);
    ctx.lineTo(-2, 17);
    ctx.stroke();

    // Sleek mythical phoenix body
    const bg = ctx.createRadialGradient(4, -2, 3, -2, 2, 24);
    bg.addColorStop(0, '#fef08a');
    bg.addColorStop(0.32, '#38bdf8');
    bg.addColorStop(0.78, '#0284c7');
    bg.addColorStop(1, '#0c4a6e');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.ellipse(0, 1, 20, 11, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Golden flaming chest plumage
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.moveTo(8, -4);
    ctx.quadraticCurveTo(21, -2, 17, 7);
    ctx.quadraticCurveTo(8, 10, 4, 4);
    ctx.closePath();
    ctx.fill();

    // Raised graceful neck & phoenix head
    ctx.fillStyle = '#06b6d4';
    ctx.beginPath();
    ctx.moveTo(11, -6);
    ctx.quadraticCurveTo(18, -16, 25, -16);
    ctx.quadraticCurveTo(30, -14, 27, -7);
    ctx.quadraticCurveTo(22, -2, 14, 1);
    ctx.closePath();
    ctx.fill();

    // Sweeping golden head crest crown (3 flame feathers)
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.moveTo(20, -16);
    ctx.quadraticCurveTo(12, -28, 3, -25);
    ctx.quadraticCurveTo(11, -19, 17, -14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#22d3ee';
    ctx.beginPath();
    ctx.moveTo(22, -16);
    ctx.quadraticCurveTo(14, -33, 6, -32);
    ctx.quadraticCurveTo(13, -24, 19, -15);
    ctx.closePath();
    ctx.fill();

    // Sharp curved golden beak
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.moveTo(27, -13);
    ctx.lineTo(36, -10);
    ctx.lineTo(27, -7);
    ctx.closePath();
    ctx.fill();

    // Fierce glowing golden eye
    ctx.fillStyle = '#fef9c3';
    ctx.beginPath();
    ctx.arc(24, -12, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(24.7, -12, 1.1, 0, Math.PI * 2);
    ctx.fill();

    // Near sweeping foreground wing (brightest!)
    drawPhoenixWing(1.12, 1.08, -0.15 - flap * 0.68, 0.98);

    // Subtle rising flame wisps around body
    for (let i = 0; i < 4; i++) {
      const fx = -20 + i * 13 + Math.sin(t * 10 + i * 2) * 3;
      const fy = -8 + Math.cos(t * 8 + i * 1.7) * 8;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(253, 224, 71, 0.8)' : 'rgba(186, 230, 253, 0.85)';
      ctx.beginPath();
      ctx.arc(fx, fy, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
    ctx.restore();
    return;
  }
  ctx.scale(o.facing * o.squashX * giantScale, o.squashY * giantScale);

  const hakiStage = o.armaduraActive ? Math.max(1, Math.min(5, o.armaduraStage || 1)) : 0;
  const hakiCoatWeapon = hakiStage >= 1;
  const hakiCoatArms = hakiStage >= 2;
  const hakiCoatTorso = hakiStage >= 3;
  const hakiCoatFull = hakiStage >= 4;
  const hakiRyuo = hakiStage >= 5;
  const HAKI_OBS = '#160d26';
  const HAKI_OBS_SHADE = '#0c0617';
  const HAKI_RIM = hakiRyuo ? '#f0abfc' : hakiCoatFull ? '#e879f9' : '#c084fc';
  const HAKI_AURA = hakiStage >= 3 ? '#7e22ce' : '#9333ea';

  // Ambient Devil Fruit / Awakening glow
  if (fruit || o.awakened || isOverload) {
    const auraColor = isGear5
      ? '#f8fafc'
      : isAmaru
        ? '#fde047'
        : isOverload
          ? '#fbbf24'
          : isAwk && fruit === 'mera'
            ? '#38bdf8'
            : fruit
              ? DEVIL_FRUITS[fruit].auraColor
              : '#f472b6';
    const g = ctx.createRadialGradient(0, -34, 4, 0, -34, isAmaru || isGear5 ? 46 : 36);
    g.addColorStop(0, `${auraColor}48`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, -34, isAmaru || isGear5 ? 46 : 36, 0, Math.PI * 2);
    ctx.fill();
  }

  // Dedicated Purple Armament Haki Aura (layered visibly around the player, scales from Stage I -> V!)
  if (hakiStage > 0) {
    ctx.save();
    const auraR = 32 + hakiStage * 6;
    const pulse = 0.88 + Math.sin(o.time * (6 + hakiStage * 1.6)) * 0.12;
    const hg = ctx.createRadialGradient(0, -34, 4, 0, -34, auraR * pulse);
    hg.addColorStop(0, hakiRyuo ? 'rgba(240,171,252,0.52)' : hakiCoatFull ? 'rgba(192,132,252,0.44)' : 'rgba(168,85,247,0.34)');
    hg.addColorStop(0.55, `${HAKI_AURA}${hakiStage >= 4 ? '66' : '44'}`);
    hg.addColorStop(1, 'rgba(88,28,135,0)');
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.ellipse(0, -32, auraR * 0.85 * pulse, auraR * 1.15 * pulse, 0, 0, Math.PI * 2);
    ctx.fill();

    // Rising pixel-flame purple aura wisps around the body
    const wispCount = 3 + hakiStage * 2;
    for (let i = 0; i < wispCount; i++) {
      const seed = i * 1.93 + o.time * (3.5 + hakiStage * 0.8);
      const lift = (seed * 14) % (28 + hakiStage * 11);
      const wx = Math.sin(seed * 1.3 + i) * (12 + hakiStage * 3.5);
      const wy = -6 - lift;
      const wAlpha = Math.max(0.12, (1 - lift / (30 + hakiStage * 11)) * (0.48 + hakiStage * 0.08));
      ctx.globalAlpha = wAlpha;
      const wSize = hakiStage >= 4 ? 5 : 4;
      ctx.fillStyle = i % 3 === 0 ? HAKI_RIM : i % 2 === 0 ? '#a855f7' : HAKI_AURA;
      ctx.fillRect(Math.round(wx - wSize / 2), Math.round(wy - wSize), wSize, wSize + (hakiStage >= 3 ? 4 : 2));
    }

    // Ground purple energy base ring
    ctx.globalAlpha = 0.25 + hakiStage * 0.1;
    ctx.strokeStyle = HAKI_RIM;
    ctx.lineWidth = hakiStage >= 4 ? 2.5 : 1.5;
    ctx.beginPath();
    ctx.ellipse(0, -1, 14 + hakiStage * 3.5, 4 + hakiStage * 0.8, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Crackling dark-violet Haki lightning arcs (Stage III+)
    if (hakiStage >= 3) {
      ctx.globalAlpha = hakiStage >= 5 ? 0.92 : 0.72;
      const arcCount = hakiStage >= 5 ? 3 : hakiStage >= 4 ? 2 : 1;
      for (let a = 0; a < arcCount; a++) {
        const phase = Math.floor(o.time * 12) + a * 7;
        const side = phase % 2 === 0 ? 1 : -1;
        const ax = side * (12 + (phase % 9));
        const ay = -12 - ((phase * 7) % 34);
        ctx.strokeStyle = a === 0 ? HAKI_RIM : '#a855f7';
        ctx.lineWidth = hakiStage >= 5 ? 2 : 1.5;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(ax + side * 7, ay - 7);
        ctx.lineTo(ax + side * 2, ay - 13);
        ctx.lineTo(ax + side * 10, ay - 21);
        ctx.stroke();
      }
    }

    // Stage V (Ryuo Púrpura): Rotating emission halo rings!
    if (hakiRyuo) {
      ctx.globalAlpha = 0.7;
      ctx.strokeStyle = '#f0abfc';
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.ellipse(0, -33, 30, 42, 0, -o.time * 3.4, -o.time * 3.4 + Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
  }

  // Observation Haki crisp ring
  if (o.observacionCharges > 0) {
    ctx.save();
    ctx.strokeStyle = 'rgba(56,189,248,0.72)';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.ellipse(0, -32, 26, 36, 0, o.time * 3, o.time * 3 + Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Mastery-driven character cast state (evolves visibly from Nv.1 -> Nv.10!)
  const mCastLvl = o.castPhase ? Math.max(1, Math.min(10, o.castMasteryLevel || 1)) : 0;
  const mCastColor = o.castColor || cls.accent;
  const mCastSec = o.castSecondary || '#ffffff';
  const mCastAcc = o.castAccent || mCastSec;
  const mLiftPx =
    o.castPhase === 'release' && mCastLvl >= 6
      ? -Math.round((mCastLvl - 4) * 2.4 + Math.sin(o.time * 18) * 2.5)
      : o.castPhase === 'windup' && mCastLvl >= 8
        ? -Math.round(5 + Math.sin(o.time * 14) * 2)
        : o.castFlourishTimer && o.castFlourishTimer > 0
          ? -Math.round(Math.sin(Math.min(1, o.castFlourishTimer) * Math.PI) * 8)
          : 0;
  if (mLiftPx !== 0) {
    ctx.translate(0, mLiftPx);
  }

  // Dorsal Mastery Aura Ring / Sigil behind torso (Nv.4+ grows larger & faster per level!)
  if (o.castPhase && mCastLvl >= 4) {
    ctx.save();
    ctx.translate(0, -34);
    const sigilR = 20 + mCastLvl * 2.6;
    ctx.rotate(o.time * (3.2 + mCastLvl * 0.45));
    ctx.strokeStyle = mCastLvl >= 10 ? '#fde047' : mCastColor;
    ctx.lineWidth = mCastLvl >= 10 ? 3.2 : 2.2;
    ctx.globalAlpha = o.castPhase === 'release' ? 0.88 : 0.65;
    ctx.beginPath();
    ctx.arc(0, 0, sigilR, 0, Math.PI * 2);
    ctx.stroke();

    const spokes = Math.min(12, 3 + Math.floor(mCastLvl * 0.9));
    for (let i = 0; i < spokes; i++) {
      const a = (i / spokes) * Math.PI * 2;
      ctx.fillStyle = i % 2 === 0 ? mCastSec : mCastAcc;
      ctx.fillRect(Math.round(Math.cos(a) * sigilR) - 2, Math.round(Math.sin(a) * sigilR) - 2, 4, 4);
    }
    if (mCastLvl >= 8) {
      ctx.strokeStyle = mCastAcc;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      const sides = mCastLvl >= 10 ? 8 : 6;
      for (let i = 0; i < sides; i++) {
        const a = (i / sides) * Math.PI * 2 - o.time * 4;
        const rx = Math.cos(a) * (sigilR + 8);
        const ry = Math.sin(a) * (sigilR + 8);
        if (i === 0) ctx.moveTo(rx, ry);
        else ctx.lineTo(rx, ry);
      }
      ctx.closePath();
      ctx.stroke();
    }
    ctx.restore();
  }

  // Dynamic Mastery Energy Wings sprouting on release from Nv.6+!
  if (o.castPhase === 'release' && mCastLvl >= 6) {
    ctx.save();
    const flap = Math.round(Math.sin(o.time * 22) * 3);
    const span = 12 + (mCastLvl - 5) * 3;
    ctx.globalAlpha = 0.85;
    pxBox(ctx, -span - 4, -29 + flap, span, 4, mCastColor, mCastSec);
    pxBox(ctx, -span - 9, -24 + flap, span - 2, 4, mCastAcc, mCastSec);
    pxBox(ctx, -span - 1, -20 + flap, Math.max(6, span - 5), 3, mCastColor, '#ffffff');
    ctx.restore();
  }

  // Dynamic running / attacking / mastery-cast athletic lean & pose flourish
  if (o.castPhase === 'windup') {
    ctx.rotate(-0.08 - mCastLvl * 0.016);
  } else if (o.castPhase === 'release') {
    const recoilWave = Math.sin(o.time * 26) * (mCastLvl >= 8 ? 0.07 : 0.03);
    ctx.rotate(0.11 + mCastLvl * 0.014 + recoilWave);
  } else if (isAttacking) {
    // Dynamic 3-hit combo body lunge & counter-twist!
    const lungeCurve = Math.sin(atkProg * Math.PI);
    if (comboStep === 1) {
      ctx.translate(lungeCurve * 5, 0);
      ctx.rotate(0.11 * lungeCurve + 0.03);
    } else if (comboStep === 2) {
      ctx.translate(lungeCurve * 7, -1 * lungeCurve);
      ctx.rotate(-0.08 + atkProg * 0.24);
    } else {
      ctx.translate(lungeCurve * 13, -3 * lungeCurve);
      ctx.rotate(0.24 * lungeCurve + 0.05);
    }
  } else if (o.moving) {
    ctx.rotate(0.055);
  } else if (isIdle) {
    // Gentle anime breathing sway so standing characters feel alive!
    ctx.rotate(idleSway * 0.032);
  }

  const by = st.bodyY + (o.castPhase === 'windup' ? Math.min(3, Math.floor(mCastLvl / 3)) : 0);
  const baraLift = isBaraSplit ? 4 : 0;

  // === BACK PROPS (Raijin Drums, Phoenix Wings, Gear 5 Cloud Scarf, Flowing Cape, Sheathed Swords) ===
  if (amuleto?.shape === 'tambores' || isAmaru || (isAwk && fruit === 'goro')) {
    for (let i = 0; i < 4; i++) {
      const a = -Math.PI * 0.9 + (i / 3) * Math.PI * 0.85;
      const dx = Math.round(Math.cos(a) * 13) - 2;
      const dy = Math.round(Math.sin(a) * 13) - 24 + by;
      pxBox(ctx, dx - 2, dy - 2, 4, 4, '#0f172a', '#fde047');
      px(ctx, dx - 1, dy - 1, 2, 2, '#38bdf8');
    }
  }
  if (isTori) {
    const flap = Math.round(Math.sin(o.time * (isAwk ? 14 : 10)) * 4);
    const wingG = isAwk ? '#fde047' : '#e0f2fe';
    // Upper sweeping cyan-gold phoenix wing
    pxBox(ctx, -23, -32 + flap + by, 16, 4, '#22d3ee', wingG, '#0284c7');
    pxBox(ctx, -28, -28 + flap + by, 13, 4, '#38bdf8', '#fde047', '#0284c7');
    pxBox(ctx, -21, -24 + flap + by, 12, 3, '#06b6d4', wingG, '#0c4a6e');
    // Subtle lower flame feather tip
    pxBox(ctx, -16, -21 + Math.round(flap * 0.7) + by, 8, 2, '#fde047', '#e0f2fe');
  }
  if (isGear5) {
    const cw = Math.round(Math.sin(o.time * 6));
    pxBox(ctx, -12, -25 + by + cw, 5, 3, '#f8fafc', '#cbd5e1');
    pxBox(ctx, -8, -28 + by - cw, 4, 3, '#ffffff', '#cbd5e1');
    pxBox(ctx, 5, -26 + by + cw, 5, 3, '#f8fafc', '#cbd5e1');
  }

  // Animated flowing cape / coat tail
  if (
    abrigo?.shape === 'capa' ||
    abrigo?.shape === 'capa_justicia' ||
    style === 'cirujano_muerte' ||
    style === 'cazador_espadas' ||
    style === 'sombrero_paja'
  ) {
    const wave = Math.round(Math.sin(o.time * 9 + (o.moving ? 4 : 0)) * (o.moving ? 2 : 1));
    const capeCol = abrigo?.shape === 'capa_justicia' ? '#f8fafc' : abrigo?.shape === 'capa' ? abrigo.color || '#b91c1c' : coatColor;
    const capeSh = shadeHex(capeCol, -36);
    pxBox(ctx, -10 - (o.moving ? 2 : 0), -19 + by, 6, 12, capeCol, INK, capeSh);
    pxBox(ctx, -13 - (o.moving ? 3 : 0) + wave, -10 + by, 7, 6, capeCol, INK, capeSh);
    if (abrigo?.shape === 'capa_justicia') {
      pxBox(ctx, -10, -21 + by, 5, 2, '#fbbf24', INK);
    }
  }

  // Sheathed katanas at hip for Cazador de Espadas
  if (style === 'cazador_espadas') {
    pxBox(ctx, -13, -12 + by, 10, 2, '#f8fafc', INK);
    pxBox(ctx, -12, -10 + by, 10, 2, '#7f1d1d', INK);
  }
  // Long nodachi slung on back for Cirujano de la Muerte
  if (style === 'cirujano_muerte' && !isAttacking) {
    pxBox(ctx, -11, -35 + by, 2, 24, '#e2e8f0', INK);
    pxBox(ctx, -12, -26 + by, 4, 2, '#fbbf24', INK);
  }

  // === BACK LEG (darkened for crisp depth; Koka coated at Stage IV+) ===
  const kickPose = isAttacking && cls.weaponShape === 'pierna';
  const effBackLeg = hakiCoatFull ? HAKI_OBS_SHADE : pantsShade;
  const effLegOutline = hakiCoatFull ? HAKI_RIM : INK;
  pxBox(ctx, -4 + st.bLeg, -10 + by, 4, 7, effBackLeg, effLegOutline);
  pxBox(ctx, -4 + st.bLeg, -3 + by, 5, 3, hakiCoatFull ? HAKI_OBS : shadeHex(bootColor, -20), effLegOutline);

  // === FRONT LEG (dynamic 3-hit spinning flame kicks for Cocinero!) ===
  if (kickPose) {
    const kickLift = comboStep === 2 ? -17 : comboStep === 3 ? -20 : -13;
    const kickReach = comboStep === 3 ? 13 : comboStep === 2 ? 11 : 9;
    const kickExt = Math.round(Math.sin(atkProg * Math.PI) * (comboStep === 3 ? 5 : 3));
    const kickCol = hakiCoatFull ? HAKI_OBS : pantsColor;
    const kickTipCol = hakiCoatWeapon ? HAKI_OBS : comboStep === 3 ? '#ef4444' : '#f97316';
    const kickTipOutline = hakiCoatWeapon ? HAKI_RIM : '#fde047';
    pxBox(ctx, 2, kickLift + by, kickReach + kickExt, 4, kickCol, effLegOutline, hakiCoatFull ? HAKI_OBS_SHADE : pantsShade);
    pxBox(ctx, 2 + kickReach + kickExt - 1, kickLift - 2 + by, 5, 5, kickTipCol, kickTipOutline);
    px(ctx, 4 + kickReach + kickExt, kickLift - 1 + by, 3, 2, hakiCoatWeapon ? '#e879f9' : '#fef08a');
    px(ctx, 6 + kickExt, kickLift - 6 + by, 3, 2, hakiCoatWeapon ? '#9333ea' : '#ef4444');
    px(ctx, 9 + kickExt, kickLift - 8 + by, 4, 2, hakiCoatWeapon ? '#a855f7' : '#f97316');
    if (comboStep === 3) {
      px(ctx, 13 + kickExt, kickLift - 10 + by, 5, 3, hakiCoatWeapon ? '#f0abfc' : '#fde047');
      px(ctx, 16 + kickExt, kickLift - 6 + by, 4, 2, '#ffffff');
    } else {
      px(ctx, 13 + kickExt, kickLift - 7 + by, 3, 2, hakiCoatWeapon ? '#f0abfc' : '#fef08a');
    }
  } else {
    pxBox(ctx, 0 + st.fLeg, -10 + by, 4, 7, hakiCoatFull ? HAKI_OBS : pantsColor, effLegOutline, hakiCoatFull ? HAKI_OBS_SHADE : pantsShade);
    if (hakiCoatFull) {
      px(ctx, 1 + st.fLeg, -9 + by, 1, 5, '#a855f7');
    } else if (pantalon && (pantalon.rarity === 'epico' || pantalon.rarity === 'legendario' || pantalon.rarity === 'raro')) {
      px(ctx, 2 + st.fLeg, -9 + by, 1, 5, pantalon.rarity === 'legendario' ? '#fde047' : '#e2e8f0');
    }
    const legIsKokaBoot = hakiCoatFull || (hakiCoatWeapon && cls.weaponShape === 'pierna');
    pxBox(ctx, 0 + st.fLeg, -3 + by, 5, 3, legIsKokaBoot ? HAKI_OBS : bootColor, legIsKokaBoot ? HAKI_RIM : INK);
    px(ctx, 1 + st.fLeg, -3 + by, 3, 1, legIsKokaBoot ? '#a855f7' : shadeHex(bootColor, 26));
    if (!hakiCoatFull && botas && (botas.rarity === 'epico' || botas.rarity === 'legendario' || botas.rarity === 'raro')) {
      px(ctx, 0 + st.fLeg, -4 + by, 4, 1, botas.rarity === 'legendario' ? '#fde047' : botas.color || '#38bdf8');
    }
  }

  // Subtle pixel dust puff while sprinting
  if (o.moving && !o.inWater && (runFrame === 0 || runFrame === 2)) {
    px(ctx, -10, -2, 3, 2, 'rgba(248,250,252,0.65)');
    px(ctx, -13, -3, 2, 2, 'rgba(226,232,240,0.45)');
  }

  // === BACK ARM (raises dramatically during high-mastery casts; coated at Stage II+) ===
  const raiseBackArm = o.castPhase === 'windup' && mCastLvl >= 2;
  const bArmY = raiseBackArm ? -24 - Math.min(4, Math.floor(mCastLvl / 2)) + by - baraLift : -19 + by - baraLift;
  const bArmX = raiseBackArm ? -9 : -7 - Math.round(st.armSwing * 0.5);
  pxBox(ctx, bArmX, bArmY, 3, 6, hakiCoatArms ? HAKI_OBS_SHADE : coatShade, hakiCoatArms ? HAKI_RIM : INK);
  pxBox(
    ctx,
    bArmX,
    bArmY + (raiseBackArm ? -2 : 5),
    3,
    3,
    hakiCoatArms ? HAKI_OBS : o.castPhase && mCastLvl >= 3 ? mCastColor : skinShade,
    hakiCoatArms ? HAKI_RIM : o.castPhase && mCastLvl >= 3 ? mCastSec : INK,
  );

  // === TORSO (Athletic V-taper anime proportions; coated at Stage III+) ===
  const ty = -20 + by - baraLift;
  const effCoat = hakiCoatTorso ? HAKI_OBS : coatColor;
  const effCoatSh = hakiCoatTorso ? HAKI_OBS_SHADE : coatShade;
  const effTorsoOutline = hakiCoatTorso ? HAKI_RIM : INK;
  pxBox(ctx, -5, ty, 10, 10, effCoat, effTorsoOutline, effCoatSh);
  px(ctx, -6, ty, 2, 4, effCoat);
  px(ctx, 4, ty, 2, 4, effCoatSh);
  px(ctx, -2, ty, 4, 6, hakiCoatTorso ? '#2e1065' : innerShirt);
  px(ctx, -1, ty + 6, 2, 3, hakiCoatTorso ? '#3b0764' : innerShirt);
  if (hakiCoatTorso) {
    px(ctx, -3, ty + 1, 2, 4, '#a855f7');
    px(ctx, 2, ty + 2, 1, 3, '#c084fc');
  } else if (isUshi) {
    px(ctx, -4, ty + 2, 2, 2, '#78350f');
    px(ctx, 2, ty + 5, 2, 2, '#78350f');
  }
  px(ctx, -2, ty - 2, 4, 2, hakiCoatFull ? HAKI_OBS : skinShade); // neck
  pxBox(ctx, -5, ty + 8, 10, 2, hakiCoatTorso ? '#581c87' : sashColor, effTorsoOutline);
  px(ctx, 0, ty + 8, 2, 2, hakiCoatTorso ? '#e879f9' : '#fde047'); // buckle

  if (style === 'sombrero_paja' && !isGear5) {
    px(ctx, -4, ty + 1, 1, 1, '#fde047');
    px(ctx, -4, ty + 4, 1, 1, '#fde047');
    px(ctx, -1, ty + 2, 2, 1, '#7f1d1d');
  } else if (style === 'pierna_negra') {
    px(ctx, 0, ty + 1, 1, 5, '#0f172a'); // slim tie
  } else if (style === 'cirujano_muerte') {
    px(ctx, -3, ty + 3, 2, 2, '#facc15');
    px(ctx, 1, ty + 3, 2, 2, '#facc15');
  }

  // Bara Bara floating separation line
  if (isBaraSplit) {
    px(ctx, 0, ty - 5, 1, 4, '#38bdf8');
  }

  // Equipped non-drum Amulet glow medallion on chest!
  if (amuleto && amuleto.shape !== 'tambores') {
    const glow = Math.sin(o.time * 5) > 0;
    pxBox(ctx, -1, ty + 2, 3, 3, amuleto.color || '#fde047', glow ? '#ffffff' : INK);
  }

  // === HEAD (Sharp Chiseled Anime Pixel Head ~9x9 grid; Full-Body Koka at Stage IV+) ===
  const hy = -30 + by + idleHeadShift - Math.round(baraLift * 1.4);
  const hx = -4;
  const effHeadSkin = hakiCoatFull ? HAKI_OBS : skin;
  const effHeadShade = hakiCoatFull ? HAKI_OBS_SHADE : skinShade;
  const effHeadOutline = hakiCoatFull ? HAKI_RIM : INK;
  pxBox(ctx, hx, hy, 9, 8, effHeadSkin, effHeadOutline, effHeadShade);
  px(ctx, hx + 1, hy + 8, 7, 1, effHeadOutline);
  px(ctx, hx + 2, hy + 7, 6, 1, effHeadSkin);
  px(ctx, hx + 1, hy + 6, 1, 1, effHeadShade);
  pxBox(ctx, hx - 1, hy + 4, 1, 2, effHeadShade, effHeadOutline);

  // Fierce Anime Eyes & Mouth (Stage IV+ glow fierce purple-magenta!)
  const blink = (o.time + (p.name.length || 1) * 0.7) % 4.4 < 0.12 && !isAttacking;
  const eyeIris = hakiCoatFull ? HAKI_RIM : isGear5 ? '#dc2626' : isAmaru ? '#38bdf8' : o.observacionCharges > 0 ? '#38bdf8' : '#1e293b';
  drawAnimeEyes(ctx, hx, hy, eyeIris, blink, true);

  if (isAttacking) {
    px(ctx, hx + 4, hy + 6, 3, 2, '#7f1d1d');
    px(ctx, hx + 4, hy + 6, 3, 1, '#f8fafc');
  } else {
    px(ctx, hx + 5, hy + 7, 2, 1, '#7c2d12');
  }

  if (style === 'sombrero_paja' && !isGear5) {
    px(ctx, hx + 6, hy + 6, 2, 1, '#7f1d1d'); // cheek scar
  } else if (style === 'cazador_espadas') {
    px(ctx, hx + 3, hy + 3, 1, 4, '#7f1d1d'); // vertical eye scar
  } else if (style === 'tirador_valiente') {
    pxBox(ctx, hx + 9, hy + 5, 3, 1, skin, INK); // sniper nose
  } else if (style === 'pierna_negra') {
    // Cigarette with rising pixel smoke
    px(ctx, hx + 7, hy + 7, 4, 1, '#f8fafc');
    px(ctx, hx + 10, hy + 7, 1, 1, '#ef4444');
    px(ctx, hx + 11, hy + 5 - (Math.floor(o.time * 4) % 4), 1, 1, 'rgba(226,232,240,0.75)');
  }

  // === LAYERED ANIME HAIR ===
  if (isGear5) {
    pxBox(ctx, hx - 2, hy - 3, 12, 4, '#f8fafc', '#cbd5e1');
    px(ctx, hx - 3, hy - 1, 3, 4, '#ffffff');
    px(ctx, hx + 8, hy - 2, 3, 3, '#f8fafc');
    px(ctx, hx + 1, hy - 5, 3, 2, '#ffffff');
    px(ctx, hx + 5, hy - 5, 3, 2, '#f8fafc');
  } else if (style === 'pierna_negra') {
    pxBox(ctx, hx - 1, hy - 2, 11, 3, baseHair, INK, hairShade);
    px(ctx, hx - 2, hy, 4, 6, baseHair);
    px(ctx, hx + 1, hy + 1, 3, 4, baseHair);
    px(ctx, hx + 8, hy, 2, 2, hairShade);
  } else if (style === 'navegante_ladrona') {
    pxBox(ctx, hx - 1, hy - 2, 11, 3, baseHair, INK, hairShade);
    pxBox(ctx, hx - 3, hy + 1, 3, 9, baseHair, INK, hairShade);
    pxBox(ctx, hx + 8, hy + 1, 2, 6, baseHair, INK, hairShade);
  } else if (style === 'cazador_espadas') {
    pxBox(ctx, hx - 1, hy - 2, 11, 3, baseHair, INK, hairShade);
    px(ctx, hx - 2, hy - 3, 3, 3, baseHair);
    px(ctx, hx + 1, hy - 4, 3, 2, baseHair);
    px(ctx, hx + 5, hy - 4, 3, 2, shadeHex(baseHair, 24));
    px(ctx, hx + 8, hy - 2, 3, 2, baseHair);
    if (isAttacking) {
      pxBox(ctx, hx - 1, hy + 1, 11, 2, '#14532d', INK);
    }
  } else if (style === 'tirador_valiente') {
    pxBox(ctx, hx - 2, hy - 2, 12, 4, baseHair, INK, hairShade);
    px(ctx, hx - 3, hy + 2, 2, 5, baseHair);
    px(ctx, hx + 8, hy + 1, 2, 3, baseHair);
  } else {
    pxBox(ctx, hx - 1, hy - 2, 11, 3, baseHair, INK, hairShade);
    px(ctx, hx - 2, hy + 1, 2, 4, baseHair);
    px(ctx, hx + 1, hy + 1, 2, 2, baseHair);
    px(ctx, hx + 4, hy + 1, 2, 2, baseHair);
    px(ctx, hx + 7, hy + 1, 2, 3, hairShade);
  }

  if (isUshi) {
    pxBox(ctx, hx - 1, hy - 6, 2, 4, '#ca8a04', INK);
    pxBox(ctx, hx + 8, hy - 6, 2, 4, '#ca8a04', INK);
  }

  // === HEADGEAR / HATS (Equipped sombrero ALWAYS displays its exact design & rarity trim!) ===
  if (!isGear5) {
    if (sombrero) {
      const hCol = sombrero.color || '#eab308';
      const hShade = shadeHex(hCol, -36);
      const trim = sombrero.rarity === 'legendario' ? '#fde047' : sombrero.rarity === 'epico' ? '#e879f9' : INK;
      if (sombrero.shape === 'tricornio') {
        pxBox(ctx, hx - 3, hy - 1, 15, 2, hShade, trim);
        pxBox(ctx, hx, hy - 5, 9, 4, hCol, trim);
        px(ctx, hx + 4, hy - 4, 2, 2, '#fbbf24');
      } else if (sombrero.shape === 'gorra_marina') {
        pxBox(ctx, hx - 1, hy - 4, 11, 3, hCol, INK);
        pxBox(ctx, hx + 1, hy - 1, 11, 2, '#1e3a8a', INK);
        px(ctx, hx + 3, hy - 3, 3, 1, '#fbbf24');
      } else if (sombrero.shape === 'casco') {
        pxBox(ctx, hx - 1, hy - 5, 11, 5, hCol, trim, hShade);
        px(ctx, hx + 3, hy - 7, 3, 2, '#fbbf24');
        px(ctx, hx + 1, hy - 4, 2, 3, shadeHex(hCol, 42));
      } else {
        // Straw hat design in item's exact color
        pxBox(ctx, hx - 4, hy - 1, 17, 2, hCol, INK);
        pxBox(ctx, hx - 1, hy - 5, 11, 4, shadeHex(hCol, 18), trim, hShade);
        px(ctx, hx - 1, hy - 2, 11, 1, '#dc2626');
      }
    } else if (style === 'cirujano_muerte') {
      pxBox(ctx, hx - 1, hy - 5, 11, 5, '#f8fafc', INK, '#cbd5e1');
      px(ctx, hx, hy - 3, 2, 1, '#1e293b');
      px(ctx, hx + 4, hy - 4, 2, 1, '#1e293b');
      px(ctx, hx + 7, hy - 2, 2, 1, '#1e293b');
    } else if (style === 'tirador_valiente') {
      pxBox(ctx, hx - 1, hy - 1, 11, 2, '#15803d', INK);
      pxBox(ctx, hx + 1, hy - 2, 3, 3, '#38bdf8', '#fbbf24');
      pxBox(ctx, hx + 6, hy - 2, 3, 3, '#38bdf8', '#fbbf24');
    } else if (style === 'sombrero_paja') {
      pxBox(ctx, hx - 4, hy - 1, 17, 2, '#eab308', INK);
      pxBox(ctx, hx - 1, hy - 5, 11, 4, '#facc15', INK, '#ca8a04');
      px(ctx, hx - 1, hy - 2, 11, 1, '#dc2626');
    }
  }

  // Permanent twin seismic spheres for awakened Gura Gura [Cataclismo]
  if (isAwk && fruit === 'gura') {
    const pulse = Math.round(Math.sin(o.time * 14));
    for (const gx of [-11, 9]) {
      pxBox(ctx, gx - 2, -18 + by + pulse, 4, 4, 'rgba(248,250,252,0.55)', '#ffffff');
    }
  }

  // === FRONT ARM & CLASS-EXCLUSIVE WEAPON (Stage I = ONLY weapon; Stage II+ = arm + weapon!) ===
  const isMagmaArm = isAwk && fruit === 'magu';
  const armCol = isMagmaArm ? '#dc2626' : hakiCoatArms ? HAKI_OBS : isUshi ? '#ca8a04' : skin;
  const armOutline = hakiCoatArms ? HAKI_RIM : isMagmaArm ? '#fb923c' : INK;
  const wColor = hakiCoatWeapon ? HAKI_OBS : arma?.color || cls.accent;
  const wOutline = hakiCoatWeapon ? HAKI_RIM : INK;
  const wShade = hakiCoatWeapon ? '#3b0764' : shadeHex(wColor, -36);

  ctx.save();
  ctx.translate((isBaraSplit ? 9 : 4) * P, (-17 + by - baraLift) * P);

  if (isAttacking) {
    const pulse = Math.sin(atkProg * Math.PI);
    if (cls.weaponShape === 'pistola') {
      // Hit 1: crisp recoil | Hit 2: angled quick-draw | Hit 3: heavy braced double kick
      if (comboStep === 1) {
        ctx.translate(-pulse * 3, 0);
        ctx.rotate(-0.14 * pulse);
      } else if (comboStep === 2) {
        ctx.translate(-pulse * 4, -2 * pulse);
        ctx.rotate(-0.28 + atkProg * 0.34);
      } else {
        ctx.translate(-pulse * 8, -3 * pulse);
        ctx.rotate(-0.34 * pulse);
      }
    } else if (cls.weaponShape === 'punos') {
      // Hit 1: quick jab | Hit 2: rising hook | Hit 3: lunging haymaker
      if (comboStep === 1) {
        ctx.translate(Math.round(pulse * 13), -1);
      } else if (comboStep === 2) {
        ctx.translate(Math.round(pulse * 17), Math.round(-6 * pulse));
        ctx.rotate(-0.32 * pulse);
      } else {
        ctx.translate(Math.round(pulse * 25), Math.round(-3 * pulse));
        ctx.rotate(0.18 * pulse);
      }
    } else if (cls.weaponShape === 'baston') {
      // Hit 1: thrust arc | Hit 2: full overhead whirl | Hit 3: tempest slam
      if (comboStep === 1) {
        ctx.translate(Math.round(pulse * 8), 0);
        ctx.rotate(-0.7 + atkProg * 1.5);
      } else if (comboStep === 2) {
        ctx.rotate(-2.1 + atkProg * 4.1);
      } else {
        ctx.translate(Math.round(pulse * 12), -3 * pulse);
        ctx.rotate(-2.5 + atkProg * 3.8);
      }
    } else {
      // Espada: Hit 1 cleave down | Hit 2 rising counter-slash | Hit 3 heavy overhead finisher!
      if (comboStep === 1) {
        ctx.rotate(-1.6 + atkProg * 2.9);
      } else if (comboStep === 2) {
        ctx.translate(Math.round(pulse * 5), -2 * pulse);
        ctx.rotate(1.45 - atkProg * 3.05);
      } else {
        ctx.translate(Math.round(pulse * 11), -4 * pulse);
        ctx.rotate(-2.55 + atkProg * 4.35);
      }
    }
  } else {
    // Natural idle weapon/arm breathing sway!
    const idleArmBob = isIdle ? Math.sin(o.time * 2.8 + (p.name?.length || 1)) * 0.09 : 0;
    ctx.rotate((cls.weaponShape === 'pistola' ? 0 : 0.08) + idleArmBob);
    if (isIdle && cls.weaponShape === 'baston') ctx.translate(0, Math.round(idleWave * 1.2));
  }

  pxBox(ctx, -1, -1, 3, 5, hakiCoatArms ? HAKI_OBS_SHADE : coatColor, hakiCoatArms ? HAKI_RIM : INK);
  pxBox(ctx, -1, 3, 3, 3, armCol, armOutline);

  // Subtle purple aura sheen around imbued weapon (even on Stage I!)
  if (hakiCoatWeapon) {
    ctx.fillStyle = hakiRyuo ? 'rgba(240,171,252,0.42)' : 'rgba(168,85,247,0.32)';
    const wLen = cls.weaponShape === 'punos' ? 16 : 38;
    ctx.fillRect(0, -4, wLen, 14);
  }
  if (weaponUpg >= 7 || (o.castPhase && mCastLvl >= 2)) {
    ctx.fillStyle = o.castPhase
      ? `${mCastColor}66`
      : weaponUpg >= 12
        ? 'rgba(251,191,36,0.35)'
        : 'rgba(56,189,248,0.32)';
    const wGlowLen = 36 + (o.castPhase ? mCastLvl * 3.5 : 0);
    ctx.fillRect(6, -6 - (o.castPhase ? Math.min(6, mCastLvl) : 0), wGlowLen, 16 + (o.castPhase ? mCastLvl * 1.4 : 0));
  }

  // Strictly render the weapon corresponding to the equipped item & class!
  const isKRoomBlade = isAwk && fruit === 'ope';
  if (isKRoomBlade) {
    pxBox(ctx, 1, 2, 5, 2, '#0f172a', INK);
    pxBox(ctx, 6, 1, 38, 3, '#38bdf8', '#e0f2fe');
  } else if (arma?.shape === 'garfio') {
    pxBox(ctx, 1, 2, 5, 4, hakiCoatWeapon ? HAKI_OBS : '#b45309', wOutline);
    pxBox(ctx, 6, 0, 5, 2, hakiCoatWeapon ? HAKI_OBS : '#fbbf24', wOutline);
    pxBox(ctx, 10, 1, 2, 5, hakiCoatWeapon ? HAKI_OBS : '#fbbf24', wOutline);
    pxBox(ctx, 7, 5, 4, 2, hakiCoatWeapon ? '#a855f7' : '#fde047', wOutline);
  } else if (arma?.shape === 'nonosama') {
    pxBox(ctx, 2, -12, 2, 28, hakiCoatWeapon ? HAKI_OBS : '#fde047', wOutline, wShade);
    pxBox(ctx, 1, -16, 4, 4, hakiCoatWeapon ? '#a855f7' : '#38bdf8', hakiCoatWeapon ? HAKI_RIM : '#fde047');
    px(ctx, 2, -15, 2, 1, hakiCoatWeapon ? '#f0abfc' : '#e0f2fe');
  } else if (cls.weaponShape === 'espada') {
    pxBox(ctx, 1, 3, 4, 2, '#78350f', INK);
    pxBox(ctx, 5, 1, 1, 6, hakiCoatWeapon ? HAKI_RIM : '#fbbf24', INK);
    if (arma?.shape === 'curva') {
      pxBox(ctx, 6, 2, 8, 2, wColor, wOutline, wShade);
      pxBox(ctx, 13, 1, 8, 2, wColor, wOutline, wShade);
      px(ctx, 14, 1, 7, 1, hakiCoatWeapon ? HAKI_RIM : '#f8fafc');
    } else {
      pxBox(ctx, 6, 2, 16, 2, wColor, wOutline, wShade);
      px(ctx, 6, 2, 15, 1, hakiCoatWeapon ? HAKI_RIM : '#f8fafc');
    }
  } else if (cls.weaponShape === 'punos') {
    pxBox(ctx, 0, 1, 6, 6, isMagmaArm ? '#dc2626' : hakiCoatWeapon ? HAKI_OBS : wColor, hakiCoatWeapon ? HAKI_RIM : armOutline, wShade);
    px(ctx, 1, 2, 4, 1, hakiCoatWeapon ? HAKI_RIM : '#fde047');
    if (isAttacking) {
      px(ctx, 8, 0, 4, 1, hakiCoatWeapon ? HAKI_RIM : '#ffffff');
      px(ctx, 9, 3, 5, 1, hakiCoatWeapon ? '#a855f7' : '#fde047');
      px(ctx, 8, 6, 4, 1, hakiCoatWeapon ? HAKI_RIM : '#ffffff');
    }
  } else if (cls.weaponShape === 'pistola') {
    pxBox(ctx, 1, 3, 4, 3, '#78350f', INK);
    pxBox(ctx, 5, 1, 11, 2, wColor, wOutline, wShade);
    pxBox(ctx, 14, 1, 2, 3, hakiCoatWeapon ? '#a855f7' : '#fbbf24', wOutline);
    if (isAttacking && atkProg < 0.45) {
      px(ctx, 17, -1, 4, 6, hakiCoatWeapon ? '#a855f7' : '#fde047');
      px(ctx, 18, 1, 6, 2, '#ffffff');
      px(ctx, 19, -3, 2, 10, hakiCoatWeapon ? HAKI_RIM : '#fb923c');
    }
  } else if (cls.weaponShape === 'baston') {
    pxBox(ctx, 2, -9, 2, 22, hakiCoatWeapon ? HAKI_OBS : '#0284c7', wOutline);
    px(ctx, 2, -2, 2, 7, hakiCoatWeapon ? '#7e22ce' : '#f97316');
    px(ctx, 2, 5, 2, 6, hakiCoatWeapon ? '#a855f7' : '#38bdf8');
    pxBox(ctx, 1, -13, 4, 4, wColor, hakiCoatWeapon ? HAKI_RIM : '#e0f2fe');
    if (isAttacking) {
      px(ctx, 0, -16, 6, 2, hakiCoatWeapon ? HAKI_RIM : '#fde047');
      px(ctx, 5, -12, 3, 2, hakiCoatWeapon ? '#a855f7' : '#38bdf8');
    }
  } else if (cls.weaponShape === 'pierna' && isAttacking) {
    px(ctx, 2, 2, 3, 3, hakiCoatWeapon ? '#9333ea' : '#f97316');
    px(ctx, 3, 3, 2, 2, hakiCoatWeapon ? HAKI_RIM : '#fef08a');
  }

  ctx.restore();

  // Dynamic stepped-pixel slash arc smear for melee attacks (evolves color & double-arc with mastery!)
  if (isAttacking && !cls.isRanged && cls.weaponShape !== 'pierna') {
    const col = o.castPhase && mCastLvl >= 2
      ? mCastColor
      : o.armaduraActive
        ? '#c026d3'
        : isGear5
          ? '#ffffff'
          : fruit
            ? DEVIL_FRUITS[fruit].auraColor
            : cls.accent;
    const secCol = o.castPhase && mCastLvl >= 2 ? mCastAcc : '#ffffff';
    ctx.save();
    ctx.globalAlpha = Math.max(0.25, Math.min(0.95, o.swingTimer * 4.5));
    const r = 18 + comboStep * 4 + (o.castPhase ? mCastLvl : 0);
    const arcSpan = comboStep === 3 ? 5 : 3;
    const arcDir = comboStep === 2 ? -1 : 1;
    for (let i = -arcSpan; i <= arcSpan; i++) {
      const a = i * (comboStep === 3 ? 0.22 : 0.24) * arcDir;
      const sx = Math.round(Math.cos(a) * r) + 4 + (comboStep === 3 ? 4 : 0);
      const sy = Math.round(Math.sin(a) * r) - 16 + by;
      px(ctx, sx, sy, comboStep === 3 ? 4 : 3, comboStep === 3 ? 4 : 3, col);
      px(ctx, sx + 1, sy, 2, 2, '#ffffff');
    }
    if (comboStep === 3 || (o.castPhase && mCastLvl >= 4)) {
      for (let i = -4; i <= 4; i++) {
        const a = i * 0.24;
        const sx = Math.round(Math.cos(a) * (r + 9)) + 6;
        const sy = Math.round(Math.sin(a) * (r + 9)) - 16 + by;
        px(ctx, sx, sy, 2, 2, comboStep === 3 ? '#fde047' : secCol);
      }
    }
    ctx.restore();
  }

  // Mastery Sovereign Crown & crackling pixel aura around hero at high mastery!
  if (o.castPhase && mCastLvl >= 7) {
    drawPixelLightning(ctx, -14, -32 + by, -10, -4 + by, mCastAcc, o.time * 9);
    drawPixelLightning(ctx, 11, -30 + by, 14, -2 + by, mCastLvl >= 10 ? '#fde047' : mCastSec, o.time * 11 + 2);
  }
  if ((o.castPhase && mCastLvl >= 10) || (o.castFlourishTimer && o.castFlourishTimer > 0)) {
    const hover = Math.round(Math.sin(o.time * 12) * 1.5);
    const cy = -41 + by + hover;
    pxBox(ctx, -5, cy, 10, 2, '#fde047', '#78350f');
    px(ctx, -5, cy - 3, 2, 3, '#fde047');
    px(ctx, -1, cy - 4, 2, 4, '#fef08a');
    px(ctx, 3, cy - 3, 2, 3, '#fde047');
    px(ctx, -1, cy - 1, 2, 1, '#ffffff');
  }

  // Devil Fruit pixel elemental particles & Conqueror's Haki lightning
  if (fruit === 'goro' || isAmaru || isGear5) {
    const boltColor = isGear5 ? '#a855f7' : '#fde047';
    drawPixelLightning(ctx, -12, -28, -8, -4, boltColor, o.time * 5);
    drawPixelLightning(ctx, 10, -24, 12, -2, isGear5 ? '#0f172a' : '#38bdf8', o.time * 7 + 3);
  } else if (fruit && (fruit === 'mera' || fruit === 'magu' || fruit === 'hie' || fruit === 'suna')) {
    const pCol =
      fruit === 'mera'
        ? isAwk
          ? '#38bdf8'
          : '#f97316'
        : fruit === 'magu'
          ? '#ef4444'
          : fruit === 'hie'
            ? '#67e8f9'
            : '#fbbf24';
    for (let i = 0; i < 4; i++) {
      const t = (o.time * 2.5 + i * 0.28) % 1;
      const ppx = Math.round(Math.sin(o.time * 5 + i * 2.1) * 10);
      const ppy = Math.round(-4 - t * 28);
      px(ctx, ppx, ppy, 2, 2, pCol);
    }
  }

  ctx.restore();
}

export type BossSkillKind =
  | 'none'
  | 'haki_conq'
  | 'suna_spada'
  | 'suna_sables'
  | 'goro_vari'
  | 'goro_raigo'
  | 'magu_funka'
  | 'magu_meteor'
  | 'bara_split'
  | 'axe_slam'
  | 'krieg_spear'
  | 'higuma_slash'
  | 'laser_charge';

export interface EnemyAnimOpts {
  idleTime?: number;
  hitRecoil?: number;
  attackAnim?: number;
  skillAnim?: number;
  skillMax?: number;
  skillKind?: BossSkillKind;
  obsFlash?: number;
  logiaFlash?: number;
  guardTimer?: number;
  guardMax?: number;
  phase2?: boolean;
  dyingProgress?: number; // 0 = alive, 0..1 = dramatic boss collapse
  race?: RaceId;
  isSwimming?: boolean;
  swimPhase?: number;
}

export function drawEnemySprite(
  ctx: CanvasRenderingContext2D,
  e: EnemyDef,
  x: number,
  y: number,
  facing: 1 | -1,
  hp: number,
  maxHp: number,
  walkPhase: number,
  frozen: number,
  hitFlash: number,
  anim?: EnemyAnimOpts,
) {
  const idleT = anim?.idleTime ?? walkPhase;
  const hitRecoil = Math.max(0, Math.min(1, anim?.hitRecoil ?? 0));
  const atk = Math.max(0, anim?.attackAnim ?? 0);
  const atkProg = atk > 0 ? Math.max(0, Math.min(1, 1 - atk / 0.38)) : 0;
  const skillT = Math.max(0, anim?.skillAnim ?? 0);
  const skillMax = anim?.skillMax && anim.skillMax > 0 ? anim.skillMax : 0.9;
  const skillProg = skillT > 0 ? Math.max(0, Math.min(1, 1 - skillT / skillMax)) : 0;
  const skillKind: BossSkillKind = skillT > 0 ? anim?.skillKind || 'none' : 'none';
  const obsFlash = Math.max(0, anim?.obsFlash ?? 0);
  const logiaFlash = Math.max(0, anim?.logiaFlash ?? 0);
  const guardTimer = Math.max(0, anim?.guardTimer ?? 0);
  const phase2 = Boolean(anim?.phase2);
  const dyingProg = Math.max(0, Math.min(1, anim?.dyingProgress ?? 0));
  const race: RaceId = anim?.race || e.race || 'humano';
  const raceMeta = RACE_META[race] || RACE_META.humano;
  const isSwimming = Boolean(anim?.isSwimming) && dyingProg <= 0;
  const swimPhase = anim?.swimPhase ?? idleT * 9;

  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.imageSmoothingEnabled = false;

  // Dynamic ground shadow (replaced by waterline foam ripples when swimming!)
  if (isSwimming) {
    // Subsurface dark shadow in ocean water
    ctx.fillStyle = 'rgba(2,24,42,0.48)';
    ctx.beginPath();
    ctx.ellipse(0, 6, Math.round(e.width * 0.62 * raceMeta.scaleMult), 9, 0, 0, Math.PI * 2);
    ctx.fill();
    // Clip lower body cleanly below ocean waterline so swimmer appears submerged!
    ctx.save();
    ctx.beginPath();
    ctx.rect(-120, -160, 240, 166);
    ctx.clip();
  } else {
    ctx.fillStyle = dyingProg > 0 ? `rgba(0,0,0,${(0.42 * (1 - dyingProg * 0.6)).toFixed(2)})` : 'rgba(0,0,0,0.42)';
    ctx.fillRect(Math.round(-e.width * (0.65 + dyingProg * 0.35) * raceMeta.scaleMult), -3, Math.round(e.width * (1.3 + dyingProg * 0.7) * raceMeta.scaleMult), 6);
  }

  // Phase 2 Fury pulsing aura under the boss
  if (phase2 && dyingProg <= 0) {
    ctx.save();
    const pulse = 0.78 + Math.sin(idleT * 10) * 0.22;
    const ar = e.width * 0.85 * pulse + 10;
    const grad = ctx.createRadialGradient(0, -e.height * 0.45, 6, 0, -e.height * 0.45, e.height * 0.9);
    grad.addColorStop(0, 'rgba(239,68,68,0.28)');
    grad.addColorStop(0.65, 'rgba(249,115,22,0.14)');
    grad.addColorStop(1, 'rgba(239,68,68,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, -e.height * 0.45, e.height * 0.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ef4444';
    ctx.globalAlpha = 0.5 + Math.sin(idleT * 12) * 0.25;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, -5, ar, ar * 0.24, 0, 0, Math.PI * 2);
    ctx.stroke();
    // Rising fury embers
    for (let i = 0; i < 4; i++) {
      const et = (idleT * 2.2 + i * 0.25) % 1;
      const ex = Math.sin(idleT * 5 + i * 2.1) * (e.width * 0.5);
      const ey = -8 - et * (e.height * 1.15);
      ctx.fillStyle = i % 2 === 0 ? '#fde047' : '#ef4444';
      ctx.globalAlpha = Math.max(0, 1 - et);
      ctx.fillRect(Math.round(ex), Math.round(ey), 3, 5);
    }
    ctx.restore();
  }

  // World-space Boss Haki / Devil Fruit ground aura ring (under feet)
  if (skillKind === 'haki_conq') {
    const r = 24 + skillProg * 145;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - skillProg);
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(0, -6, r, r * 0.24, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, -6, r * 0.85, r * 0.2, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  } else if (skillKind === 'goro_vari' || skillKind === 'goro_raigo') {
    ctx.save();
    const r = 28 + Math.sin(skillProg * Math.PI) * (skillKind === 'goro_vari' ? 120 : 48);
    ctx.globalAlpha = Math.max(0.15, 0.9 - skillProg * 0.6);
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, -8, r, r * 0.22, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  } else if (skillKind === 'magu_meteor' || skillKind === 'magu_funka') {
    ctx.save();
    const r = 24 + Math.sin(skillProg * Math.PI) * 56;
    ctx.globalAlpha = 0.72 * (1 - skillProg * 0.5);
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.ellipse(0, -5, r, r * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  } else if (skillKind === 'suna_spada' || skillKind === 'suna_sables') {
    ctx.save();
    const r = 26 + skillProg * 58;
    ctx.globalAlpha = 0.65 * (1 - skillProg * 0.45);
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, -6, r, r * 0.22, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  } else if (skillKind === 'axe_slam' || skillKind === 'krieg_spear' || skillKind === 'higuma_slash') {
    ctx.save();
    const r = 18 + skillProg * 84;
    ctx.globalAlpha = Math.max(0, 0.85 - skillProg * 0.8);
    ctx.strokeStyle = skillKind === 'krieg_spear' ? '#facc15' : skillKind === 'higuma_slash' ? '#ef4444' : '#e2e8f0';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, -5, r, r * 0.2, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Enel Observation Haki dodge ring
  if (obsFlash > 0) {
    ctx.save();
    ctx.strokeStyle = '#38bdf8';
    ctx.globalAlpha = Math.min(1, obsFlash * 2.4);
    ctx.lineWidth = 2.5;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.ellipse(0, -e.height * 0.55, 28 + (0.45 - obsFlash) * 30, 38, 0, idleT * 6, idleT * 6 + Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Logia shimmer transparency when dodging non-Haki hit
  if (logiaFlash > 0) {
    ctx.globalAlpha = 0.55 + Math.sin(idleT * 42) * 0.28;
  }

  const scale = Math.max(0.88, e.height / 54) * (e.isBoss ? 1 : raceMeta.scaleMult);
  // Subtle hit jitter offset (amplified during boss death sequence!)
  const deathJitter = dyingProg > 0 && dyingProg < 0.72 ? Math.round(Math.sin(idleT * 95) * 6 * (1 - dyingProg * 0.5)) : 0;
  const jitterX = (hitRecoil > 0 ? Math.round(Math.sin(idleT * 65) * 4 * hitRecoil) : 0) + deathJitter;
  const swimSubmergeY = isSwimming ? Math.round(24 * scale + Math.sin(swimPhase) * 3) : 0;
  const levitateY =
    swimSubmergeY +
    (dyingProg > 0
      ? Math.round(Math.max(0, dyingProg - 0.15) * 14)
      : skillKind === 'goro_raigo'
        ? Math.round(Math.sin(skillProg * Math.PI) * -18)
        : skillKind === 'bara_split'
          ? Math.round(Math.sin(skillProg * Math.PI * 3) * -6)
          : 0);
  ctx.translate(jitterX, levitateY);

  // Fade & flicker during dramatic boss collapse
  if (dyingProg > 0) {
    const flicker = dyingProg < 0.65 && Math.sin(idleT * 60) > 0.35 ? 0.45 : 1;
    ctx.globalAlpha = Math.max(0, (1 - Math.max(0, dyingProg - 0.45) / 0.55) * flicker);
  }

  // Squash & stretch on hit recoil or attack lunge!
  const sx = 1 + hitRecoil * 0.16 + (atk > 0 ? Math.sin(atkProg * Math.PI) * 0.1 : 0);
  const sy = 1 - hitRecoil * 0.12 - (atk > 0 ? Math.sin(atkProg * Math.PI) * 0.06 : 0);
  ctx.scale(facing * scale * sx, scale * sy);

  // Recoil knockback lean, guard brace, attack lunge, freestyle swimming lean, or death tilt!
  if (dyingProg > 0) {
    const fallT = Math.max(0, Math.min(1, (dyingProg - 0.12) / 0.62));
    const eased = fallT * fallT * (3 - 2 * fallT);
    ctx.rotate(-eased * (Math.PI * 0.48));
  } else if (isSwimming) {
    ctx.rotate(0.28 + Math.sin(swimPhase * 0.9) * 0.06);
  } else if (hitRecoil > 0) ctx.rotate(-0.22 * hitRecoil);
  else if (guardTimer > 0) ctx.rotate(-0.08);
  else if (atk > 0) ctx.rotate(atkProg < 0.35 ? -0.14 : 0.18 * (1 - atkProg * 0.6));
  else if (skillKind !== 'none') ctx.rotate(Math.sin(skillProg * Math.PI) * -0.08);

  const step = Math.floor(walkPhase * 1.3) & 3;
  const legOff = [2, 0, -2, 0][step];
  const idleBreath = Math.floor((Math.sin(idleT * 3.8 + e.level) + 1) * 0.5);
  const bob = dyingProg > 0 ? 0 : [0, -1, 0, -1][step] + (walkPhase === 0 ? idleBreath : 0);
  const flash = hitFlash > 0 || (dyingProg > 0 && dyingProg < 0.55 && Math.sin(idleT * 48) > 0.6);
  const skin = flash ? '#ffffff' : e.hat === 'dugong' ? '#4ade80' : race !== 'humano' ? raceMeta.skin : '#eac19b';
  const skinSh = flash ? '#e2e8f0' : e.hat === 'dugong' ? '#16a34a' : race !== 'humano' ? raceMeta.skinSh : '#c08e68';
  const bodyCol = flash ? '#ffffff' : e.color;
  const bodySh = flash ? '#e2e8f0' : shadeHex(e.color, -32);

  // Buggy Bara Bara separation multiplies wildly during skill!
  const isBuggySkill = e.id === 'boss_buggy' && skillKind === 'bara_split';
  const buggyGap =
    e.id === 'boss_buggy'
      ? Math.round(Math.sin(idleT * (isBuggySkill ? 14 : 3.2)) * (isBuggySkill ? 5 : 2)) + (isBuggySkill ? 7 : 3)
      : 0;
  const buggyTorsoX = isBuggySkill ? Math.round(Math.sin(idleT * 18) * 6) : 0;

  // Boss Back Props (animated!)
  if (e.hat === 'enel') {
    const drumSpin = skillKind === 'goro_vari' || skillKind === 'goro_raigo' ? idleT * 9 : 0;
    for (let i = 0; i < 4; i++) {
      const a = -Math.PI * 0.88 + (i / 3) * Math.PI * 0.88 + drumSpin;
      const dx = Math.round(Math.cos(a) * 14);
      const dy = Math.round(Math.sin(a) * 14) - 21 + bob;
      pxBox(ctx, dx - 2, dy - 2, 4, 4, '#0f172a', '#fde047');
      px(ctx, dx - 1, dy - 1, 2, 2, '#38bdf8');
    }
    px(ctx, -11, -24 + bob, 1, 12, '#facc15');
    px(ctx, 10, -24 + bob, 1, 12, '#facc15');
    // Ambient crackling lightning around Enel
    if (skillKind === 'goro_vari' || skillKind === 'goro_raigo' || Math.sin(idleT * 9) > 0.4) {
      drawPixelLightning(ctx, -14, -30 + bob, -10, -6, '#fde047', idleT * 6);
      drawPixelLightning(ctx, 11, -28 + bob, 15, -4, '#38bdf8', idleT * 8 + 2);
    }
  }
  if (e.hat === 'akainu') {
    const capeWave = Math.round(Math.sin(idleT * (skillKind !== 'none' ? 12 : 4)) * (skillKind !== 'none' ? 2 : 1));
    pxBox(ctx, -14 - capeWave, -22 + bob, 9, 21, '#f8fafc', INK, '#cbd5e1');
    pxBox(ctx, -11, -24 + bob, 6, 3, '#fbbf24', INK);
    // Rising magma embers / smoke around Akainu
    for (let i = 0; i < (skillKind !== 'none' ? 5 : 2); i++) {
      const t = (idleT * 2.2 + i * 0.25) % 1;
      px(ctx, Math.round(Math.sin(idleT * 5 + i * 2) * 11), Math.round(-6 - t * 30), 2, 2, i % 2 === 0 ? '#ef4444' : '#fb923c');
    }
  }
  if (e.hat === 'crocodile') {
    const coatWave = Math.round(Math.sin(idleT * (skillKind !== 'none' ? 14 : 3.5)) * (skillKind !== 'none' ? 2 : 1));
    pxBox(ctx, -12 - coatWave, -21 + bob, 20, 20, '#111827', INK, '#030712');
    pxBox(ctx, -12 - coatWave, -22 + bob, 20, 4, '#d6d3d1', INK, '#a8a29e');
    // Swirling sand grains when casting or ambient
    for (let i = 0; i < (skillKind !== 'none' ? 7 : 3); i++) {
      const a = idleT * (skillKind !== 'none' ? 9 : 3.5) + i * 1.1;
      px(ctx, Math.round(Math.cos(a) * 14), Math.round(-8 - (i * 5) % 24), 2, 2, i % 2 === 0 ? '#f59e0b' : '#fde68a');
    }
  }

  // === ONE PIECE RACE BACK APPENDAGES (Wings, Back Flame, Dorsal Fin, Tail!) ===
  if (race === 'skypiean' && !flash) {
    const wf = Math.round(Math.sin(idleT * 4.2 + e.level) * 1.5);
    pxBox(ctx, -12, -23 + bob + wf, 7, 8, '#f8fafc', '#94a3b8', '#e2e8f0');
    pxBox(ctx, -15, -20 + bob + wf, 4, 6, '#e2e8f0', '#94a3b8');
    px(ctx, -11, -21 + bob + wf, 3, 2, '#ffffff');
  } else if (race === 'lunarian' && !flash) {
    const wf = Math.round(Math.sin(idleT * 4.8 + e.level) * 2);
    // Black feathered wings
    pxBox(ctx, -14, -25 + bob + wf, 9, 10, '#18181b', '#09090b', '#27272a');
    pxBox(ctx, -18, -22 + bob + wf, 5, 7, '#09090b', '#27272a');
    // Blazing Lunarian flame on back!
    const fl = Math.round(Math.sin(idleT * 14 + e.level) * 1.5);
    pxBox(ctx, -9, -29 + bob + fl, 5, 6, '#f97316', '#fde047');
    px(ctx, -8, -28 + bob + fl, 3, 3, '#fef08a');
    px(ctx, -7, -31 + bob - fl, 2, 3, '#ef4444');
  } else if (race === 'gyojin' && !flash) {
    // Shark dorsal fin on back
    pxBox(ctx, -10, -20 + bob, 5, 7, '#0284c7', INK, '#0369a1');
    px(ctx, -12, -19 + bob, 2, 4, '#38bdf8');
  } else if (race === 'mink' && !flash) {
    // Fluffy bushy animal tail
    const tw = Math.round(Math.sin(idleT * 7 + e.level));
    pxBox(ctx, -11, -13 + bob + tw, 6, 4, '#f8fafc', INK, '#cbd5e1');
  }

  // Legs
  pxBox(ctx, -4 - legOff, -10 + bob, 4, 7, '#1f2937', INK);
  pxBox(ctx, -4 - legOff, -3 + bob, 5, 3, '#0f172a', INK);
  pxBox(ctx, 0 + legOff, -10 + bob, 4, 7, '#334155', INK);
  pxBox(ctx, 0 + legOff, -3 + bob, 5, 3, '#0f172a', INK);

  // Torso
  const ty = -20 + bob - buggyGap;
  pxBox(ctx, -5 + buggyTorsoX, ty, 10, 10, bodyCol, INK, bodySh);
  px(ctx, -6 + buggyTorsoX, ty, 2, 4, bodyCol);
  px(ctx, 4 + buggyTorsoX, ty, 2, 4, bodySh);
  if (e.hat === 'akainu' && !flash) {
    px(ctx, -3 + buggyTorsoX, ty + 2, 2, 2, '#fde047');
    px(ctx, 2 + buggyTorsoX, ty + 5, 2, 2, '#fde047');
  } else if (e.hat === 'armadura' && !flash) {
    pxBox(ctx, -6 + buggyTorsoX, ty - 1, 12, 11, '#ca8a04', INK, '#854d0e');
    px(ctx, -3 + buggyTorsoX, ty + 1, 6, 2, '#fde047');
    // Armored Haki coating glow during Don Krieg skill
    if (skillKind === 'krieg_spear') {
      px(ctx, -6 + buggyTorsoX, ty - 1, 12, 11, 'rgba(192,38,211,0.38)');
    }
  } else if (e.hat === 'dugong' && !flash) {
    pxBox(ctx, -5 + buggyTorsoX, ty, 10, 4, '#d97706', INK);
  }
  pxBox(ctx, -5 + buggyTorsoX, ty + 8, 10, 2, e.accent, INK);

  // Buggy cyan separation line
  if (e.id === 'boss_buggy' && buggyGap >= 4) {
    px(ctx, buggyTorsoX, ty - 3, 1, 3, '#38bdf8');
  }

  // Arms (animated during freestyle swimming, attacks & skills!)
  const armDist = e.id === 'boss_buggy' ? (isBuggySkill ? 14 : 9) : 6;
  const swimArmBack = isSwimming ? Math.round(Math.sin(swimPhase) * -5) : 0;
  const swimArmFront = isSwimming ? Math.round(Math.sin(swimPhase + Math.PI) * -6) : 0;
  const armSwing = atk > 0 ? Math.round(Math.sin(atkProg * Math.PI) * -4) : 0;
  pxBox(ctx, -armDist - 2, ty + 1 + armSwing + swimArmBack, 3, 6, race === 'cyborg' ? '#64748b' : bodySh, INK);
  pxBox(ctx, -armDist - 2, ty + 6 + armSwing + swimArmBack, 3, 3, race === 'cyborg' ? '#22d3ee' : skinSh, INK);
  if (e.hat !== 'crocodile') {
    const fArmLift =
      skillKind === 'goro_raigo' || skillKind === 'suna_sables' || skillKind === 'magu_meteor' || skillKind === 'axe_slam'
        ? -6
        : 0;
    pxBox(ctx, armDist - 1 + (isSwimming ? 3 : 0), ty + 1 + fArmLift + swimArmFront, 3, 6, race === 'cyborg' ? '#94a3b8' : bodyCol, INK);
    pxBox(ctx, armDist - 1 + (isSwimming ? 3 : 0), ty + 6 + fArmLift + swimArmFront, 3, 3, race === 'cyborg' ? '#38bdf8' : skin, INK);
  }
  // Cyborg steel shoulder pauldrons
  if (race === 'cyborg' && !flash) {
    pxBox(ctx, -8, ty - 1, 4, 4, '#94a3b8', INK, '#475569');
    pxBox(ctx, 4, ty - 1, 4, 4, '#94a3b8', INK, '#475569');
  }
  // Mink crackling Electro sparks around fists!
  if (race === 'mink' && (atk > 0 || Math.sin(idleT * 10 + e.level) > 0.35)) {
    drawPixelLightning(ctx, armDist + 1, ty + 2, armDist + 6, ty + 8, '#fde047', idleT * 12);
    px(ctx, armDist + 2, ty + 4, 2, 2, '#e0f2fe');
  }

  // Head
  const hy = -30 + bob - Math.round(buggyGap * 1.4);
  const hx = -4;
  pxBox(ctx, hx, hy, 9, 8, skin, INK, skinSh);
  px(ctx, hx + 1, hy + 8, 7, 1, INK);
  if (e.hat === 'enel') {
    pxBox(ctx, hx - 2, hy + 5, 2, 8, '#eac19b', INK);
    pxBox(ctx, hx + 9, hy + 5, 2, 8, '#eac19b', INK);
  }

  // Eyes glow bright during boss skills or Observation dodge!
  const eBlink = hitRecoil === 0 && skillKind === 'none' && (idleT * 0.25 + e.level) % 4.5 < 0.12;
  const eyeCol =
    obsFlash > 0
      ? '#38bdf8'
      : skillKind === 'haki_conq'
        ? '#ef4444'
        : skillKind === 'goro_vari' || skillKind === 'goro_raigo'
          ? '#fde047'
          : skillKind === 'magu_funka' || skillKind === 'magu_meteor'
            ? '#f97316'
            : e.isLogia
              ? '#c084fc'
              : e.hat === 'pacifista'
                ? '#ef4444'
                : '#0f172a';
  drawAnimeEyes(ctx, hx, hy, eyeCol, eBlink, true);

  // Gritted teeth / shout when hit or casting skill
  if (hitRecoil > 0.3) {
    px(ctx, hx + 4, hy + 6, 3, 2, '#f8fafc');
  } else if (skillKind !== 'none' || atk > 0) {
    px(ctx, hx + 4, hy + 6, 3, 2, '#7f1d1d');
    px(ctx, hx + 4, hy + 6, 3, 1, '#f8fafc');
  }

  pxBox(ctx, hx - 1, hy - 2, 11, 3, race === 'lunarian' ? '#f8fafc' : e.hat === 'crocodile' ? '#0f172a' : e.hairColor, INK);

  // === ONE PIECE RACE HEAD FEATURES ===
  if (race === 'mink' && !flash) {
    // Tall fluffy animal ears
    pxBox(ctx, hx, hy - 7, 3, 5, '#f8fafc', INK, '#cbd5e1');
    px(ctx, hx + 1, hy - 6, 1, 3, '#fda4af');
    pxBox(ctx, hx + 6, hy - 7, 3, 5, '#f8fafc', INK, '#cbd5e1');
    px(ctx, hx + 7, hy - 6, 1, 3, '#fda4af');
  } else if (race === 'gyojin' && !flash) {
    // Shark fin crest + gill slits on cheek
    pxBox(ctx, hx + 3, hy - 6, 4, 4, '#0284c7', INK);
    px(ctx, hx + 1, hy + 4, 1, 3, '#0c4a6e');
    px(ctx, hx + 2, hy + 5, 1, 2, '#0c4a6e');
  } else if (race === 'cyborg' && !flash) {
    // Glowing cyan visor eye strip
    pxBox(ctx, hx + 2, hy + 2, 7, 2, '#0f172a', '#334155');
    px(ctx, hx + 3, hy + 2, 5, 1, '#22d3ee');
  } else if (race === 'gigante' && !flash) {
    // Curved Viking horns on giant head
    pxBox(ctx, hx - 3, hy - 4, 3, 2, '#fef3c7', INK);
    pxBox(ctx, hx - 4, hy - 6, 2, 2, '#fde68a', INK);
    pxBox(ctx, hx + 9, hy - 4, 3, 2, '#fef3c7', INK);
    pxBox(ctx, hx + 11, hy - 6, 2, 2, '#fde68a', INK);
  }

  if (e.hat === 'payaso') {
    if (e.id === 'boss_buggy') {
      pxBox(ctx, hx - 3, hy + 1, 3, 5, '#2563eb', INK);
      pxBox(ctx, hx + 9, hy + 1, 3, 5, '#2563eb', INK);
      pxBox(ctx, hx - 4, hy - 3, 17, 2, '#dc2626', INK);
      pxBox(ctx, hx - 1, hy - 7, 11, 4, '#1e3a8a', INK);
      px(ctx, hx + 3, hy - 6, 3, 2, '#f8fafc');
    } else {
      pxBox(ctx, hx - 2, hy - 3, 13, 2, '#dc2626', INK);
      pxBox(ctx, hx, hy - 6, 9, 3, '#1e3a8a', INK);
    }
    pxBox(ctx, hx + 4, hy + 5, 3, 2, '#ef4444', INK);
  } else if (e.hat === 'marina') {
    pxBox(ctx, hx - 1, hy - 4, 11, 3, '#f8fafc', INK);
    px(ctx, hx + 1, hy - 2, 7, 1, '#1d4ed8');
  } else if (e.hat === 'armadura') {
    pxBox(ctx, hx - 1, hy - 5, 11, 4, '#eab308', INK);
  } else if (e.hat === 'bandana') {
    pxBox(ctx, hx - 1, hy, 11, 2, e.accent, INK);
  } else if (e.hat === 'crocodile') {
    px(ctx, hx, hy + 5, 9, 1, '#7f1d1d');
    pxBox(ctx, hx + 6, hy + 7, 6, 1, '#78350f', INK);
    px(ctx, hx + 12, hy + 7, 1, 1, '#ef4444');
    px(ctx, hx + 13, hy + 4 - (Math.floor(idleT * 4) % 4), 2, 2, 'rgba(226,232,240,0.65)');
  } else if (e.hat === 'enel') {
    pxBox(ctx, hx - 1, hy - 3, 11, 3, '#f8fafc', INK);
    px(ctx, hx - 1, hy - 1, 11, 1, '#facc15');
  } else if (e.hat === 'akainu') {
    pxBox(ctx, hx - 1, hy - 5, 11, 4, '#f8fafc', INK);
    pxBox(ctx, hx + 1, hy - 1, 11, 2, '#7f1d1d', INK);
  } else if (e.hat === 'shandia') {
    pxBox(ctx, hx - 1, hy - 6, 2, 4, '#f8fafc', INK);
    pxBox(ctx, hx + 8, hy - 6, 2, 4, '#f8fafc', INK);
  } else if (e.hat === 'sacerdote') {
    pxBox(ctx, hx, hy - 7, 9, 6, '#f8fafc', INK);
    px(ctx, hx - 1, hy - 1, 11, 2, '#38bdf8');
  } else if (e.hat === 'pacifista') {
    pxBox(ctx, hx + 1, hy + 3, 8, 3, '#0f172a', INK);
    px(ctx, hx + 2, hy + 4, 6, 1, skillKind === 'laser_charge' ? '#ef4444' : '#facc15');
  }

  // === ANIMATED WEAPONS (Swing / Thrust / Boss Devil Fruit Power!) ===
  ctx.save();
  ctx.translate(6 * P, (ty + 3) * P);
  if (atk > 0) {
    ctx.rotate(atkProg < 0.35 ? -1.1 : -1.1 + (atkProg - 0.35) * 3.1);
  } else if (skillKind === 'axe_slam' || skillKind === 'higuma_slash') {
    ctx.rotate(skillProg < 0.4 ? -1.6 : -1.6 + (skillProg - 0.4) * 3.8);
  } else if (skillKind === 'suna_spada') {
    ctx.rotate(-0.4 + Math.sin(skillProg * Math.PI) * 0.9);
  } else if (skillKind === 'goro_raigo' || skillKind === 'magu_meteor') {
    ctx.rotate(-1.25);
  } else if (skillKind === 'krieg_spear') {
    ctx.translate(Math.round(Math.sin(skillProg * Math.PI) * 18), 0);
  } else {
    ctx.rotate(Math.sin(idleT * 3) * 0.08);
  }

  if (e.weapon === 'hacha') {
    pxBox(ctx, 0, -14, 2, 18, '#78350f', INK);
    pxBox(ctx, 1, -16, 8, 9, '#cbd5e1', INK, '#64748b');
  } else if (e.weapon === 'lanza') {
    pxBox(ctx, -1, -1, 18, 2, '#fbbf24', INK);
    px(ctx, 16, -2, 3, 4, skillKind === 'krieg_spear' ? '#c026d3' : '#fde047');
  } else if (e.weapon === 'garfio') {
    const hookGlow = skillKind === 'suna_spada' || skillKind === 'suna_sables';
    pxBox(ctx, -1, 1, 4, 4, hookGlow ? '#fde047' : '#fbbf24', INK);
    pxBox(ctx, 3, -1, 4, 2, '#fbbf24', INK);
    pxBox(ctx, 6, 0, 2, 4, '#fde047', INK);
    pxBox(ctx, 3, 3, 4, 2, '#fbbf24', INK);
    if (skillKind === 'suna_spada') {
      // Extending Desert Spada sand blade!
      pxBox(ctx, 8, -1, 18, 3, '#f59e0b', '#fef3c7');
      px(ctx, 10, 0, 14, 1, '#fef08a');
    }
  } else if (e.weapon === 'nonosama') {
    pxBox(ctx, 1, -18, 2, 27, '#fde047', INK, '#ca8a04');
    pxBox(ctx, 0, -22, 4, 4, '#38bdf8', '#fde047');
    if (skillKind === 'goro_vari' || skillKind === 'goro_raigo') {
      px(ctx, -2, -24, 8, 8, 'rgba(56,189,248,0.6)');
      px(ctx, 0, -22, 4, 4, '#ffffff');
    }
  } else if (e.weapon === 'puno_magma') {
    const big = skillKind === 'magu_funka' || skillKind === 'magu_meteor';
    const sz = big ? 13 : 8;
    pxBox(ctx, 0, -2, sz, sz, '#dc2626', big ? '#fde047' : '#fb923c', '#7f1d1d');
    px(ctx, 2, 0, big ? 7 : 4, big ? 5 : 3, '#fde047');
    px(ctx, 4, sz - 2, 2, 4, '#f97316');
  } else if (e.weapon === 'laser') {
    const ch = skillKind === 'laser_charge' ? 8 : 5;
    pxBox(ctx, 1, -1, ch, ch, '#facc15', '#fef08a');
  } else if (e.weapon === 'cuchillo') {
    pxBox(ctx, 0, 1, 3, 2, '#78350f', INK);
    pxBox(ctx, 3, 1, 6, 2, '#cbd5e1', INK, '#64748b');
  } else if (e.weapon !== 'none') {
    pxBox(ctx, 0, 1, 14, 2, '#cbd5e1', INK, '#64748b');
    px(ctx, 0, 1, 13, 1, '#f8fafc');
  }
  ctx.restore();

  // Stepped-pixel attack slash arc smear on every enemy melee attack!
  if (atk > 0 && atkProg > 0.28) {
    const smearCol = e.isBoss ? e.accent || '#fde047' : '#e2e8f0';
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - (atkProg - 0.28) * 1.4);
    for (let i = -2; i <= 2; i++) {
      const a = i * 0.28;
      const sxp = Math.round(Math.cos(a) * 16) + 5;
      const syp = Math.round(Math.sin(a) * 16) - 16 + bob;
      px(ctx, sxp, syp, 3, 3, smearCol);
      px(ctx, sxp + 1, syp, 1, 1, '#ffffff');
    }
    ctx.restore();
  }

  // Boss Skill Visual Burst Overlays (Black/Red Conqueror's Haki lightning, Buggy spinning knives, etc.)
  if (skillKind === 'haki_conq') {
    drawPixelLightning(ctx, -18, -32, -8, -2, '#0f172a', idleT * 9);
    drawPixelLightning(ctx, 14, -36, 18, -4, '#ef4444', idleT * 11 + 3);
    drawPixelLightning(ctx, -10, -38, 12, -16, '#ef4444', idleT * 13 + 7);
  } else if (skillKind === 'bara_split') {
    for (let k = 0; k < 4; k++) {
      const a = idleT * 14 + (k * Math.PI) / 2;
      pxBox(ctx, Math.round(Math.cos(a) * 18), Math.round(-16 + Math.sin(a) * 10), 4, 2, '#cbd5e1', '#38bdf8');
    }
  } else if (skillKind === 'goro_vari') {
    for (let b = 0; b < 4; b++) {
      const a = (b * Math.PI) / 2 + skillProg * 3;
      drawPixelLightning(ctx, 0, -18, Math.round(Math.cos(a) * 28), Math.round(-18 + Math.sin(a) * 24), b % 2 === 0 ? '#fde047' : '#38bdf8', idleT * 10 + b);
    }
  } else if (skillKind === 'suna_sables') {
    for (let s = 0; s < 5; s++) {
      const h = -4 - s * 7;
      const w = 8 + s * 4;
      px(ctx, Math.round(-w / 2 + Math.sin(idleT * 18 + s) * 3), h, w, 2, s % 2 === 0 ? '#f59e0b' : '#fef3c7');
    }
  }

  // Crisp Hit Impact Spark Burst on the enemy torso when struck!
  if (hitRecoil > 0.25) {
    px(ctx, -3, -18 + bob, 6, 2, '#ffffff');
    px(ctx, -1, -21 + bob, 2, 8, '#fde047');
    px(ctx, -6, -21 + bob, 2, 2, '#f97316');
    px(ctx, 5, -14 + bob, 2, 2, '#f97316');
  }

  // Logia element scatter particles on non-Haki hit
  if (logiaFlash > 0) {
    const lc = e.hat === 'crocodile' ? '#f59e0b' : e.hat === 'enel' ? '#38bdf8' : '#ef4444';
    for (let i = 0; i < 6; i++) {
      px(ctx, Math.round(Math.sin(idleT * 20 + i * 1.4) * 14), Math.round(-6 - i * 4), 3, 2, lc);
    }
  }

  // Frozen ice overlay
  if (frozen > 0 && dyingProg <= 0) {
    ctx.fillStyle = 'rgba(103, 232, 249, 0.45)';
    ctx.fillRect(-18, -68, 36, 68);
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 2;
    ctx.strokeRect(-18, -68, 36, 68);
  }

  // Boss Guard / Block stance energy barrier arc!
  if (guardTimer > 0 && dyingProg <= 0) {
    ctx.save();
    const gPulse = 0.75 + Math.sin(idleT * 14) * 0.25;
    ctx.globalAlpha = gPulse;
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(8, -18 + bob, 18, -Math.PI * 0.46, Math.PI * 0.46);
    ctx.stroke();
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(10, -18 + bob, 15, -Math.PI * 0.4, Math.PI * 0.4);
    ctx.stroke();
    ctx.fillStyle = 'rgba(56,189,248,0.18)';
    ctx.beginPath();
    ctx.arc(6, -18 + bob, 17, -Math.PI * 0.44, Math.PI * 0.44);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();

  // Close waterline clip & draw churning seafoam crest right across swimmer's torso!
  if (isSwimming) {
    ctx.restore();
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    const waveR = Math.round(e.width * 0.62 * raceMeta.scaleMult + Math.sin(swimPhase * 1.4) * 3);
    ctx.strokeStyle = 'rgba(240,249,255,0.88)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(0, 4, waveR, 5.5, 0, 0, Math.PI * 2);
    ctx.stroke();
    // Trailing wake chevron behind swimmer
    const wk = -facing;
    ctx.strokeStyle = 'rgba(186,230,253,0.72)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(wk * 12, 3);
    ctx.lineTo(wk * (24 + Math.sin(swimPhase) * 4), 7);
    ctx.moveTo(wk * 12, 5);
    ctx.lineTo(wk * (26 + Math.cos(swimPhase) * 4), 1);
    ctx.stroke();
    // Splashing droplets kicked forward
    for (let i = 0; i < 3; i++) {
      const st = (swimPhase * 0.45 + i * 0.33) % 1;
      const sxp = facing * (12 + st * 14);
      const syp = -2 - Math.sin(st * Math.PI) * 9;
      ctx.fillStyle = '#e0f2fe';
      ctx.fillRect(Math.round(sxp), Math.round(syp), 3, 3);
    }
    ctx.restore();
  }

  // Hide HP bar while boss performs final death collapse fade
  if (dyingProg > 0.35) return;

  // Enemy HP Bar
  const heightAdj = e.isBoss ? e.height : e.height * raceMeta.scaleMult;
  const swimBarShift = isSwimming ? 16 : 0;
  const bw = e.isBoss ? 96 : 48;
  const byBar = y - heightAdj - 26 + swimBarShift;
  const borderCol = guardTimer > 0 ? '#38bdf8' : phase2 ? '#ef4444' : e.isBoss ? '#fbbf24' : 'rgba(255,255,255,0.2)';
  uiRoundRect(ctx, x - bw / 2, byBar, bw, e.isBoss ? 9 : 6, 2, 'rgba(9,21,34,0.9)', borderCol, guardTimer > 0 ? 1.8 : 1);
  const ratio = Math.max(0, hp / maxHp);
  if (ratio > 0) {
    uiRoundRect(ctx, x - bw / 2 + 1, byBar + 1, Math.max(2, (bw - 2) * ratio), e.isBoss ? 7 : 4, 1, guardTimer > 0 ? '#38bdf8' : phase2 ? '#dc2626' : e.isBoss ? '#f59e0b' : e.isLogia ? '#c084fc' : '#ef4444');
  }
  ctx.textAlign = 'center';
  ctx.font = e.isBoss ? 'bold 11.5px "Plus Jakarta Sans", sans-serif' : '10px "Plus Jakarta Sans", sans-serif';
  const statusTag = guardTimer > 0 ? ' [BLOQUEO]' : phase2 ? ' [FURIA]' : '';
  const nameTxt = `${e.name} Nv.${e.level}${e.isLogia ? ' [Logia]' : ''}${statusTag}`;
  ctx.fillStyle = '#091522';
  ctx.fillText(nameTxt, x + 1, byBar - 4);
  ctx.fillStyle = guardTimer > 0 ? '#7dd3fc' : phase2 ? '#fca5a5' : e.isBoss ? '#fde047' : '#f8fafc';
  ctx.fillText(nameTxt, x, byBar - 5);

  // Subtle One Piece race tag above non-human enemies!
  if (race !== 'humano' && !e.isBoss) {
    ctx.font = 'bold 8.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#091522';
    ctx.fillText(raceMeta.label.toUpperCase(), x + 1, byBar - 15);
    ctx.fillStyle = raceMeta.color;
    ctx.fillText(raceMeta.label.toUpperCase(), x, byBar - 16);
  }
}

export function drawNpcSprite(ctx: CanvasRenderingContext2D, n: NpcDef, marker: '!' | '?' | null, time: number) {
  ctx.save();
  ctx.translate(Math.round(n.x), Math.round(n.y));
  ctx.imageSmoothingEnabled = false;
  const wave = Math.sin(time * 2.8 + n.x * 0.02);
  const sway = wave > 0.35 ? -1 : wave < -0.55 ? 1 : 0;

  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  ctx.fillRect(-16, -3, 32, 6);
  if (n.role !== 'tablon') {
    ctx.rotate(Math.sin(time * 1.6 + n.x * 0.015) * 0.028);
  }

  if (n.role === 'tablon') {
    pxBox(ctx, -8, -10, 3, 10, '#5c3a21', INK);
    pxBox(ctx, 5, -10, 3, 10, '#5c3a21', INK);
    pxBox(ctx, -12, -27, 24, 18, '#8b5a2b', INK, '#5c3a21');
    pxBox(ctx, -10, -25, 20, 14, '#f3e2bc', null);
    pxBox(ctx, -8, -23, 6, 8, '#f8fafc', '#7f1d1d');
    px(ctx, -6, -21, 3, 3, '#dc2626');
    pxBox(ctx, 2, -22, 6, 7, '#f8fafc', '#1e3a8a');
    px(ctx, 4, -20, 3, 3, '#2563eb');
  } else if (n.role === 'vegapunk') {
    ctx.save();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.ellipse(0, -32, 30, 8, 0, time * 2, time * 2 + Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    pxBox(ctx, -4, -9, 3, 9, '#1e293b', INK);
    pxBox(ctx, 1, -9, 3, 9, '#1e293b', INK);
    pxBox(ctx, -6, -21 + sway, 12, 13, '#f8fafc', INK, '#cbd5e1');
    px(ctx, -1, -20 + sway, 2, 11, '#38bdf8');
    pxBox(ctx, -4, -30 + sway, 9, 8, '#f0be96', INK, '#cc946a');
    pxBox(ctx, -3, -27 + sway, 3, 2, '#38bdf8', '#fbbf24');
    pxBox(ctx, 2, -27 + sway, 3, 2, '#38bdf8', '#fbbf24');
    pxBox(ctx, 0, -39 + sway, 1, 9, '#cbd5e1', INK);
    pxBox(ctx, -3, -44 + sway, 7, 5, '#e11d48', '#881337');
    px(ctx, -1, -43 + sway + Math.round(Math.sin(time * 5)), 3, 2, '#67e8f9');
  } else if (n.role === 'raid') {
    // Portgas D. Ace (Raid NPC): fiery aura, black shorts, shirtless with flame fist, red bead necklace, orange hat!
    const fPulse = Math.sin(time * 8) * 2;
    ctx.save();
    const g = ctx.createRadialGradient(0, -34, 4, 0, -34, 42 + fPulse);
    g.addColorStop(0, 'rgba(251, 146, 60, 0.45)');
    g.addColorStop(1, 'rgba(239, 68, 68, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, -34, 42 + fPulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Boots & shorts
    pxBox(ctx, -4, -9, 3, 6, '#1e293b', INK);
    pxBox(ctx, -4, -3, 4, 3, '#0f172a', INK);
    pxBox(ctx, 1, -9, 3, 6, '#1e293b', INK);
    pxBox(ctx, 1, -3, 4, 3, '#0f172a', INK);
    pxBox(ctx, -5, -13 + sway, 10, 5, '#0f172a', INK);
    px(ctx, -5, -13 + sway, 10, 1, '#f97316'); // orange belt
    // Shirtless muscular torso + red bead necklace
    pxBox(ctx, -5, -21 + sway, 10, 8, '#f0be96', INK, '#cc946a');
    px(ctx, -3, -21 + sway, 1, 2, '#dc2626');
    px(ctx, -1, -20 + sway, 2, 2, '#dc2626');
    px(ctx, 2, -21 + sway, 1, 2, '#dc2626');
    // Left arm & fiery raised right fist (Mera Mera!)
    pxBox(ctx, -8, -20 + sway, 3, 7, '#f0be96', INK);
    pxBox(ctx, 5, -22 + sway, 3, 6, '#f0be96', INK);
    const fy = Math.round(Math.sin(time * 10) * 1.5);
    pxBox(ctx, 6, -26 + sway + fy, 5, 5, '#f97316', '#fde047');
    px(ctx, 7, -28 + sway + fy, 3, 3, '#ef4444');
    px(ctx, 8, -25 + sway + fy, 2, 2, '#fef08a');
    // Head + freckles + black spiky hair
    pxBox(ctx, -4, -30 + sway, 9, 8, '#f0be96', INK, '#cc946a');
    const aBlink = (time + n.x * 0.01) % 4.5 < 0.14;
    drawAnimeEyes(ctx, -4, -30 + sway, '#111827', aBlink, false);
    pxBox(ctx, -5, -32 + sway, 11, 3, '#111827', INK);
    // Iconic orange hat with blue/red beads
    pxBox(ctx, -8, -33 + sway, 17, 2, '#ea580c', INK);
    pxBox(ctx, -5, -37 + sway, 11, 4, '#f97316', INK, '#c2410c');
    px(ctx, -4, -34 + sway, 2, 1, '#ef4444');
    px(ctx, -1, -34 + sway, 2, 1, '#fbbf24');
    px(ctx, 2, -34 + sway, 2, 1, '#ef4444');
  } else {
    pxBox(ctx, -4, -9, 3, 6, '#1e293b', INK);
    pxBox(ctx, -4, -3, 4, 3, '#0f172a', INK);
    pxBox(ctx, 1, -9, 3, 6, '#334155', INK);
    pxBox(ctx, 1, -3, 4, 3, '#0f172a', INK);
    pxBox(ctx, -5, -20 + sway, 10, 11, n.color, INK, shadeHex(n.color, -32));
    pxBox(ctx, -5, -12 + sway, 10, 2, n.accent, INK);
    pxBox(ctx, -8, -19 + sway, 3, 6, shadeHex(n.color, -24), INK);
    pxBox(ctx, 5, -19 + sway, 3, 6, n.color, INK);
    pxBox(ctx, 5, -13 + sway, 3, 2, '#f0be96', INK);
    pxBox(ctx, -4, -29 + sway, 9, 8, '#f0be96', INK, '#cc946a');
    const nBlink = (time + n.x * 0.01) % 4.5 < 0.14;
    drawAnimeEyes(ctx, -4, -29 + sway, '#1e293b', nBlink, false);
    pxBox(ctx, -5, -31 + sway, 11, 3, n.hairColor, INK);
    if (n.role === 'herrero') {
      pxBox(ctx, 6, -24 + sway, 2, 10, '#78350f', INK);
      pxBox(ctx, 4, -26 + sway, 6, 4, '#64748b', INK);
      pxBox(ctx, 10, -7, 9, 4, '#334155', INK);
      pxBox(ctx, 11, -3, 7, 3, '#1f2937', INK);
    }
  }

  const labelY = n.role === 'vegapunk' ? -96 : n.role === 'raid' ? -80 : -70;
  ctx.textAlign = 'center';
  ctx.font = 'bold 11px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = '#091522';
  ctx.fillText(n.name, 1, labelY + 1);
  ctx.fillStyle = n.role === 'vegapunk' ? '#67e8f9' : n.role === 'raid' ? '#fb923c' : '#fde68a';
  ctx.fillText(n.name, 0, labelY);
  ctx.font = '9.5px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = '#e2e8f0';
  ctx.fillText(n.title, 0, labelY - 11);

  if (marker) {
    const my = labelY - 28 + Math.sin(time * 5.5) * 4;
    ctx.font = 'bold 21px "Cinzel", serif';
    ctx.fillStyle = '#091522';
    ctx.fillText(marker, 1, my + 1);
    ctx.fillStyle = marker === '!' ? '#fbbf24' : '#38bdf8';
    ctx.fillText(marker, 0, my);
  }
  ctx.restore();
}

export interface DiscipleGearVisual {
  color?: string;
  shape?: ItemInstance['shape'];
  rarity?: Rarity;
  upgradeLevel?: number;
}

export interface DiscipleRenderOpts {
  name: string;
  classType: 'BRAWLER' | 'SWORDSMAN' | 'NAVIGATOR';
  tier: 'NORMAL' | 'LEGENDARY_MYTHIC' | 'LEGENDARY_BERSERKER';
  x: number;
  y: number;
  facing: 1 | -1;
  moving: boolean;
  swinging: boolean;
  swingProgress?: number; // 0..1 smooth attack arc phase
  hpRatio: number;
  time: number;
  hakiActive?: boolean;
  furiaActive?: boolean;
  hurtFlash?: boolean;
  devilFruit?: DevilFruitId | null;
  phoenixActive?: boolean;
  equipment?: Partial<Record<'arma' | 'sombrero' | 'abrigo' | 'botas' | 'accesorio', DiscipleGearVisual>>;
  ownerName?: string;
}

/**
 * Renders the Disciple / Grumete Aprendiz in crisp anime pixel-art style with:
 * - Fluid breathing idle, 4-phase run cycle with dust puffs, & dynamic attack lunge/smear
 * - Full visible equipment rendering across all 5 slots (arma, sombrero, abrigo, botas, accesorio)
 * - Devil Fruit elemental aura/wisps + mini articulated Phoenix bird transformation for Tori
 * - Legendary tier auras, Haki, Furia Conquistadora, and hurt flash
 */
export function drawDiscipleSprite(ctx: CanvasRenderingContext2D, opts: DiscipleRenderOpts) {
  const {
    name,
    classType,
    tier,
    x,
    y,
    facing,
    moving,
    swinging,
    swingProgress,
    hpRatio,
    time,
    hakiActive,
    furiaActive,
    hurtFlash,
    devilFruit,
    phoenixActive,
    equipment,
    ownerName,
  } = opts;
  const scale = tier === 'LEGENDARY_BERSERKER' ? 0.94 : tier === 'LEGENDARY_MYTHIC' ? 0.88 : 0.84;

  const arma = equipment?.arma;
  const sombrero = equipment?.sombrero;
  const abrigo = equipment?.abrigo;
  const botas = equipment?.botas;
  const accesorio = equipment?.accesorio;
  const weaponUpg = arma?.upgradeLevel || 0;
  const fruitDef = devilFruit ? DEVIL_FRUITS[devilFruit] : null;
  const isTori = devilFruit === 'tori';
  const isPhoenix = Boolean(isTori && phoenixActive);

  // Smooth multi-phase animation curves
  const atkProg = swinging ? Math.max(0, Math.min(1, swingProgress ?? ((time * 4.5) % 1))) : 0;
  const runCycle = time * 11.5;
  const runFrame = Math.floor(runCycle / 1.15) % 4;
  const strideSin = Math.sin(runCycle);
  const idleWave = Math.sin(time * 3.1 + (name.length || 1) * 0.6);
  const idleBreath = Math.sin(time * 2.7 + (name.length || 1) * 0.4);

  const bLeg = moving ? Math.round(-strideSin * 3.8) : swinging ? -2 : 0;
  const fLeg = moving ? Math.round(strideSin * 3.8) : swinging ? 3 : 0;
  const bodyY = moving
    ? Math.round(-Math.abs(Math.cos(runCycle)) * 2.2)
    : swinging
      ? Math.round(Math.sin(atkProg * Math.PI) * -1.8)
      : Math.round(idleBreath * 0.95);
  const armSwing = moving ? Math.round(strideSin * 2.6) : 0;
  const headSway = !moving && !swinging ? Math.round(Math.sin(time * 1.9 + 0.5) * 0.7) : 0;

  // Base palette overridden by equipped abrigo/botas!
  const baseCoat =
    tier === 'LEGENDARY_MYTHIC'
      ? '#eab308'
      : tier === 'LEGENDARY_BERSERKER'
        ? '#14532d'
        : classType === 'BRAWLER'
          ? '#dc2626'
          : classType === 'SWORDSMAN'
            ? '#15803d'
            : '#0284c7';
  const coat = hurtFlash
    ? '#fca5a5'
    : abrigo?.shape === 'capa_justicia'
      ? '#f8fafc'
      : abrigo?.color || baseCoat;
  const coatShade = shadeHex(coat, -38);
  const accent =
    tier === 'LEGENDARY_MYTHIC'
      ? '#38bdf8'
      : tier === 'LEGENDARY_BERSERKER'
        ? '#ef4444'
        : classType === 'BRAWLER'
          ? '#fbbf24'
          : classType === 'SWORDSMAN'
            ? '#e2e8f0'
            : '#67e8f9';
  const hair =
    tier === 'LEGENDARY_BERSERKER'
      ? furiaActive
        ? '#4ade80'
        : '#166534'
      : tier === 'LEGENDARY_MYTHIC'
        ? '#1e293b'
        : classType === 'BRAWLER'
          ? '#111827'
          : classType === 'SWORDSMAN'
            ? '#15803d'
            : '#ea580c';
  const hairShade = shadeHex(hair, -32);
  const skin = hurtFlash ? '#ffffff' : '#f0be96';
  const skinShade = hurtFlash ? '#fecaca' : '#cc946a';
  const pantsColor =
    classType === 'BRAWLER' ? '#1d4ed8' : classType === 'SWORDSMAN' ? '#14532d' : '#1e293b';
  const pantsShade = shadeHex(pantsColor, -34);
  const bootColor = botas?.color || '#3b2514';
  const wColor = arma?.color || (tier === 'LEGENDARY_BERSERKER' ? '#4ade80' : accent);
  const wShade = shadeHex(wColor, -36);

  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));

  // Ground contact shadow (breathes subtly & narrows in Phoenix hover)
  const shScale = isPhoenix ? 0.72 : moving ? 1.08 : 1 + idleBreath * 0.04;
  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  ctx.beginPath();
  ctx.ellipse(0, 1, 15 * scale * shScale, 4.6 * scale * shScale, 0, 0, Math.PI * 2);
  ctx.fill();

  // === MINI PHOENIX BIRD TRANSFORMATION (when Disciple eats Tori Tori!) ===
  if (isPhoenix) {
    const hover = Math.sin(time * 6.4) * 5;
    const flap = Math.sin(time * (moving ? 14.5 : 10.5));
    ctx.save();
    ctx.scale(facing * scale * 0.92, scale * 0.92);
    ctx.translate(0, -32 + hover);

    // Radiant cyan-gold flame aura
    const pg = ctx.createRadialGradient(0, 0, 4, 0, 0, 50);
    pg.addColorStop(0, 'rgba(254, 240, 138, 0.56)');
    pg.addColorStop(0.5, 'rgba(34, 211, 238, 0.42)');
    pg.addColorStop(1, 'rgba(6, 182, 212, 0)');
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.arc(0, 0, 50, 0, Math.PI * 2);
    ctx.fill();

    // Twin flowing glowing tail ribbons
    for (let r = 0; r < 2; r++) {
      const ph = time * 10 + r * 1.6;
      const ty = r === 0 ? -1 : 4;
      ctx.strokeStyle = r === 0 ? '#22d3ee' : '#38bdf8';
      ctx.lineWidth = r === 0 ? 4.4 : 3.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-12, ty);
      ctx.bezierCurveTo(-26, ty + Math.sin(ph) * 8, -38, ty + Math.cos(ph * 0.9) * 11, -52, ty + Math.sin(ph + 1.1) * 9);
      ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(-52, ty + Math.sin(ph + 1.1) * 9, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    const drawMiniWing = (sx: number, sy: number, rot: number, alpha: number) => {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.rotate(rot);
      ctx.scale(sx, sy);
      const wg = ctx.createLinearGradient(-3, 0, -40, -28);
      wg.addColorStop(0, '#0284c7');
      wg.addColorStop(0.55, '#22d3ee');
      wg.addColorStop(1, '#e0f2fe');
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.moveTo(-3, -2);
      ctx.quadraticCurveTo(-15, -24, -40, -26);
      ctx.quadraticCurveTo(-28, -14, -35, -10);
      ctx.quadraticCurveTo(-22, -6, -28, 0);
      ctx.quadraticCurveTo(-14, 3, -18, 7);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-3, -2);
      ctx.quadraticCurveTo(-15, -22, -38, -24);
      ctx.stroke();
      ctx.restore();
    };

    // Far wing
    drawMiniWing(0.92, 0.9, -0.3 + flap * 0.65, 0.82);

    // Body
    const bg = ctx.createRadialGradient(3, -1, 2, -1, 2, 19);
    bg.addColorStop(0, '#fef08a');
    bg.addColorStop(0.35, '#38bdf8');
    bg.addColorStop(0.85, '#0284c7');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.ellipse(0, 1, 16, 9, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Head, crest & beak
    ctx.fillStyle = '#06b6d4';
    ctx.beginPath();
    ctx.arc(16, -8, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.moveTo(14, -13);
    ctx.quadraticCurveTo(6, -24, 0, -20);
    ctx.quadraticCurveTo(8, -15, 13, -11);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.moveTo(21, -10);
    ctx.lineTo(29, -7);
    ctx.lineTo(21, -5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fef9c3';
    ctx.beginPath();
    ctx.arc(18.5, -9, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(19.1, -9, 0.9, 0, Math.PI * 2);
    ctx.fill();

    // Near wing
    drawMiniWing(1.06, 1.04, -0.12 - flap * 0.72, 0.98);
    ctx.restore();
  } else {
    // === AURA BEHIND HUMANOID DISCIPLE (Legendary / Haki / Furia / Devil Fruit!) ===
    const showAura = tier !== 'NORMAL' || hakiActive || furiaActive || Boolean(fruitDef);
    if (showAura) {
      const isBerserk = tier === 'LEGENDARY_BERSERKER' || furiaActive;
      const pulse = 1 + Math.sin(time * (furiaActive || hakiActive ? 11 : 5.2)) * 0.13;
      const rad = (isBerserk ? 46 : tier === 'LEGENDARY_MYTHIC' ? 42 : 34) * scale * pulse;
      const aura = ctx.createRadialGradient(0, -28 * scale, 4, 0, -28 * scale, rad);
      if (isBerserk) {
        aura.addColorStop(0, furiaActive ? 'rgba(239,68,68,0.58)' : 'rgba(34,197,94,0.44)');
        aura.addColorStop(0.5, furiaActive ? 'rgba(34,197,94,0.34)' : 'rgba(220,38,38,0.22)');
        aura.addColorStop(1, 'rgba(0,0,0,0)');
      } else if (tier === 'LEGENDARY_MYTHIC') {
        aura.addColorStop(0, 'rgba(253,224,71,0.52)');
        aura.addColorStop(0.55, 'rgba(56,189,248,0.28)');
        aura.addColorStop(1, 'rgba(0,0,0,0)');
      } else if (hakiActive) {
        aura.addColorStop(0, 'rgba(253,224,71,0.48)');
        aura.addColorStop(1, 'rgba(0,0,0,0)');
      } else if (fruitDef) {
        aura.addColorStop(0, `${fruitDef.auraColor}66`);
        aura.addColorStop(0.6, `${fruitDef.swirlColor}22`);
        aura.addColorStop(1, 'rgba(0,0,0,0)');
      }
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, -28 * scale, rad, 0, Math.PI * 2);
      ctx.fill();

      // Orbiting energy wisps / elemental sparks
      const wCount = isBerserk ? 4 : fruitDef || tier === 'LEGENDARY_MYTHIC' ? 3 : 2;
      for (let i = 0; i < wCount; i++) {
        const ang = time * (isBerserk ? 5.2 : 3.4) + i * ((Math.PI * 2) / wCount);
        const wx = Math.cos(ang) * 18 * scale;
        const wy = -28 * scale + Math.sin(ang * 1.8) * 13 * scale;
        ctx.fillStyle = isBerserk
          ? i % 2 === 0
            ? '#4ade80'
            : '#f87171'
          : fruitDef
            ? i % 2 === 0
              ? fruitDef.auraColor
              : '#ffffff'
            : i % 2 === 0
              ? '#fde047'
              : '#67e8f9';
        ctx.fillRect(wx - 1.5, wy - 2.5, 3, 5);
      }
    }

    // === SCALED, FACING-FLIPPED CRISP PIXEL BODY ===
    ctx.save();
    ctx.scale(facing * scale, scale);

    // Athletic lean for idle breathing, sprinting, and attack lunge
    const lungeX = swinging ? Math.sin(atkProg * Math.PI) * 5.2 : 0;
    ctx.translate(lungeX, 0);
    if (swinging) ctx.rotate(0.11 * Math.sin(atkProg * Math.PI) + 0.04);
    else if (moving) ctx.rotate(0.065);
    else ctx.rotate(idleWave * 0.028);

    // Pixel dust puff while running
    if (moving && (runFrame === 0 || runFrame === 2)) {
      px(ctx, -9, -2, 3, 2, 'rgba(248,250,252,0.68)');
      px(ctx, -12, -3, 2, 2, 'rgba(226,232,240,0.45)');
    }

    // Back props: Raijin drums (if equipped), Tori mini wings, Flowing cape/coat tail!
    if (accesorio?.shape === 'tambores') {
      for (let i = 0; i < 4; i++) {
        const a = -Math.PI * 0.9 + (i / 3) * Math.PI * 0.85;
        const dx = Math.round(Math.cos(a) * 12) - 2;
        const dy = Math.round(Math.sin(a) * 12) - 22 + bodyY;
        pxBox(ctx, dx - 2, dy - 2, 4, 4, '#0f172a', '#fde047');
        px(ctx, dx - 1, dy - 1, 2, 2, '#38bdf8');
      }
    }
    if (isTori) {
      const flap = Math.round(Math.sin(time * 10.5) * 3.5);
      pxBox(ctx, -20, -28 + flap + bodyY, 13, 3, '#22d3ee', '#e0f2fe', '#0284c7');
      pxBox(ctx, -24, -25 + flap + bodyY, 10, 3, '#38bdf8', '#fde047', '#0284c7');
      pxBox(ctx, -17, -22 + flap + bodyY, 8, 2, '#fde047', '#e0f2fe');
    }

    const showCape =
      abrigo?.shape === 'capa' ||
      abrigo?.shape === 'capa_justicia' ||
      classType === 'NAVIGATOR' ||
      tier !== 'NORMAL';
    if (showCape) {
      const wave = Math.round(Math.sin(time * 9.5 + (moving ? 3.5 : 0)) * (moving ? 2.4 : 1.1));
      const capeCol =
        abrigo?.shape === 'capa_justicia'
          ? '#f8fafc'
          : abrigo?.shape === 'capa'
            ? abrigo.color || coat
            : tier === 'LEGENDARY_MYTHIC'
              ? '#fef08a'
              : tier === 'LEGENDARY_BERSERKER'
                ? '#7f1d1d'
                : '#0ea5e9';
      const capeSh = shadeHex(capeCol, -36);
      pxBox(ctx, -9 - (moving ? 2 : 0), -19 + bodyY, 5, 11, capeCol, INK, capeSh);
      pxBox(ctx, -12 - (moving ? 2 : 0) + wave, -10 + bodyY, 6, 5, capeCol, INK, capeSh);
      if (abrigo?.shape === 'capa_justicia') {
        pxBox(ctx, -9, -20 + bodyY, 5, 2, '#fbbf24', INK); // Marine gold epaulets!
      }
    }

    // Sheathed hilt hint for Swordsman
    if (classType === 'SWORDSMAN' && !swinging) {
      pxBox(ctx, -11, -12 + bodyY, 8, 2, '#334155', INK);
      px(ctx, -12, -12 + bodyY, 2, 2, '#fbbf24');
    }

    // === BACK LEG & BOOT ===
    pxBox(ctx, -4 + bLeg, -10 + bodyY, 4, 7, pantsShade, INK);
    pxBox(ctx, -4 + bLeg, -3 + bodyY, 5, 3, shadeHex(bootColor, -22), INK);

    // === FRONT LEG & EQUIPPED BOOT ===
    pxBox(ctx, 0 + fLeg, -10 + bodyY, 4, 7, pantsColor, INK, pantsShade);
    pxBox(ctx, 0 + fLeg, -3 + bodyY, 5, 3, bootColor, INK);
    px(ctx, 1 + fLeg, -3 + bodyY, 3, 1, shadeHex(bootColor, 28));
    if (botas && (botas.rarity === 'raro' || botas.rarity === 'epico' || botas.rarity === 'legendario')) {
      px(ctx, 0 + fLeg, -4 + bodyY, 4, 1, botas.rarity === 'legendario' ? '#fde047' : botas.color || '#38bdf8');
    }

    // === BACK ARM ===
    pxBox(ctx, -7 - Math.round(armSwing * 0.4), -18 + bodyY, 3, 6, coatShade, INK);
    pxBox(ctx, -7 - Math.round(armSwing * 0.4), -13 + bodyY, 3, 2, skinShade, INK);

    // === TORSO / EQUIPPED JACKET (ABRIGO) ===
    const ty = -20 + bodyY;
    pxBox(ctx, -5, ty, 10, 10, coat, INK, coatShade);
    px(ctx, -6, ty, 2, 4, coat);
    px(ctx, 4, ty, 2, 4, coatShade);
    px(ctx, -2, ty, 4, 6, abrigo?.shape === 'chaleco' ? '#f8fafc' : '#e2e8f0');
    px(ctx, -2, ty - 2, 4, 2, skinShade); // neck
    pxBox(ctx, -5, ty + 8, 10, 2, accent, INK); // sash/belt
    px(ctx, 0, ty + 8, 2, 2, '#fde047'); // buckle

    // Rarity trim on equipped coat
    if (abrigo?.rarity === 'legendario' || abrigo?.rarity === 'epico') {
      px(ctx, -4, ty + 1, 1, 6, abrigo.rarity === 'legendario' ? '#fde047' : '#e879f9');
      px(ctx, 3, ty + 1, 1, 6, abrigo.rarity === 'legendario' ? '#fde047' : '#e879f9');
    }

    // Equipped Accessory Medallion glow on chest!
    if (accesorio && accesorio.shape !== 'tambores') {
      const glow = Math.sin(time * 5.4) > 0;
      pxBox(ctx, -1, ty + 2, 3, 3, accesorio.color || '#fde047', glow ? '#ffffff' : INK);
    }

    // === HEAD & ANIME FACE ===
    const hy = -29 + bodyY + headSway;
    const hx = -4;
    pxBox(ctx, hx, hy, 9, 8, skin, INK, skinShade);
    px(ctx, hx + 1, hy + 8, 7, 1, INK);
    pxBox(ctx, hx - 1, hy + 4, 1, 2, skinShade, INK);

    const blink = (time + name.length * 0.37) % 4.1 < 0.12 && !swinging;
    const eyeIris =
      tier === 'LEGENDARY_BERSERKER'
        ? '#ef4444'
        : tier === 'LEGENDARY_MYTHIC'
          ? '#0284c7'
          : fruitDef
            ? fruitDef.auraColor
            : '#1e293b';
    drawAnimeEyes(ctx, hx, hy, eyeIris, blink, true);
    if (swinging || furiaActive) {
      px(ctx, hx + 4, hy + 6, 3, 2, '#7f1d1d');
      px(ctx, hx + 4, hy + 6, 3, 1, '#f8fafc');
    } else {
      px(ctx, hx + 5, hy + 7, 2, 1, '#7c2d12');
    }

    // Hair
    pxBox(ctx, hx - 1, hy - 2, 11, 3, hair, INK, hairShade);
    px(ctx, hx - 2, hy + 1, 2, 4, hair);
    px(ctx, hx + 1, hy + 1, 2, 2, hair);
    px(ctx, hx + 6, hy + 1, 2, 2, hairShade);

    if (tier === 'LEGENDARY_BERSERKER') {
      pxBox(ctx, hx, hy - 6, 3, 4, hair, INK);
      pxBox(ctx, hx + 4, hy - 7, 3, 5, hair, INK);
      pxBox(ctx, hx + 7, hy - 5, 3, 3, hair, INK);
    }

    // === EQUIPPED SOMBRERO / HEADGEAR (Visible across ALL hat shapes!) ===
    if (sombrero) {
      const hCol = sombrero.color || '#eab308';
      const hShade = shadeHex(hCol, -36);
      const trim = sombrero.rarity === 'legendario' ? '#fde047' : sombrero.rarity === 'epico' ? '#e879f9' : INK;
      if (sombrero.shape === 'tricornio') {
        pxBox(ctx, hx - 3, hy - 1, 15, 2, hShade, trim);
        pxBox(ctx, hx, hy - 5, 9, 4, hCol, trim);
        px(ctx, hx + 4, hy - 4, 2, 2, '#fbbf24');
      } else if (sombrero.shape === 'gorra_marina') {
        pxBox(ctx, hx - 1, hy - 4, 11, 3, hCol, INK);
        pxBox(ctx, hx + 1, hy - 1, 11, 2, '#1e3a8a', INK);
        px(ctx, hx + 3, hy - 3, 3, 1, '#fbbf24');
      } else if (sombrero.shape === 'casco') {
        pxBox(ctx, hx - 1, hy - 5, 11, 5, hCol, trim, hShade);
        px(ctx, hx + 3, hy - 7, 3, 2, '#fbbf24');
        px(ctx, hx + 1, hy - 4, 2, 3, shadeHex(hCol, 42));
      } else {
        // Straw hat design in exact item color
        pxBox(ctx, hx - 4, hy - 1, 17, 2, hCol, INK);
        pxBox(ctx, hx - 1, hy - 5, 11, 4, shadeHex(hCol, 18), trim, hShade);
        px(ctx, hx - 1, hy - 2, 11, 1, '#dc2626');
      }
    } else if (classType === 'BRAWLER' || tier === 'LEGENDARY_MYTHIC') {
      // Signature apprentice headband when no hat equipped
      pxBox(ctx, hx - 1, hy, 10, 2, tier === 'LEGENDARY_MYTHIC' ? '#fde047' : '#dc2626', INK);
    }

    // === FRONT ARM & EQUIPPED WEAPON (with smooth swing arc + upgrade glow!) ===
    ctx.save();
    ctx.translate(4 * P, (-17 + bodyY) * P);
    const weapShape = arma?.shape;
    if (swinging) {
      if (weapShape === 'guante' || (!weapShape && classType === 'BRAWLER')) {
        ctx.translate(Math.round(Math.sin(atkProg * Math.PI) * 10), -1);
      } else if (weapShape === 'rifle') {
        ctx.rotate(-0.08 * (1 - atkProg));
      } else {
        ctx.rotate(-1.35 + atkProg * 2.55);
      }
    } else {
      const idleArm = Math.sin(time * 3.1 + 0.8) * 0.08;
      ctx.rotate((weapShape === 'rifle' ? 0 : 0.1) + idleArm + armSwing * 0.04);
    }

    pxBox(ctx, -1, -1, 3, 5, coat, INK);
    pxBox(ctx, -1, 3, 3, 3, hakiActive ? '#111827' : skin, hakiActive ? '#c026d3' : INK);

    // Weapon upgrade glow aura (+5 / +7 / +12)
    if (weaponUpg >= 5) {
      ctx.fillStyle =
        weaponUpg >= 12
          ? 'rgba(251,191,36,0.42)'
          : weaponUpg >= 8
            ? 'rgba(56,189,248,0.34)'
            : 'rgba(226,232,240,0.22)';
      ctx.fillRect(4 * P, -4 * P, 16 * P, 9 * P);
    }

    if (weapShape === 'garfio') {
      pxBox(ctx, 1, 2, 4, 4, '#b45309', INK);
      pxBox(ctx, 5, 0, 5, 2, '#fbbf24', INK);
      pxBox(ctx, 9, 1, 2, 5, '#fbbf24', INK);
    } else if (weapShape === 'nonosama') {
      pxBox(ctx, 2, -10, 2, 22, '#fde047', INK, '#ca8a04');
      pxBox(ctx, 1, -13, 4, 3, '#38bdf8', '#fde047');
    } else if (weapShape === 'rifle') {
      pxBox(ctx, 1, 3, 3, 2, '#78350f', INK);
      pxBox(ctx, 4, 1, 10, 2, wColor, INK, wShade);
      if (swinging && atkProg < 0.45) {
        px(ctx, 15, 0, 3, 4, '#fde047');
        px(ctx, 16, 1, 4, 2, '#ffffff');
      }
    } else if (weapShape === 'curva' || weapShape === 'katana' || (!weapShape && classType === 'SWORDSMAN')) {
      pxBox(ctx, 1, 3, 3, 2, '#78350f', INK);
      pxBox(ctx, 4, 1, 1, 5, '#fbbf24', INK);
      if (weapShape === 'curva') {
        pxBox(ctx, 5, 2, 7, 2, wColor, INK, wShade);
        pxBox(ctx, 11, 1, 6, 2, wColor, INK, wShade);
      } else {
        pxBox(ctx, 5, 2, 13, 2, wColor, INK, wShade);
      }
      px(ctx, 6, 2, 10, 1, '#f8fafc');
    } else if (weapShape === 'baston' || (!weapShape && classType === 'NAVIGATOR')) {
      pxBox(ctx, 2, -8, 2, 18, '#0284c7', INK);
      px(ctx, 2, -1, 2, 5, '#f97316');
      pxBox(ctx, 1, -11, 4, 3, wColor, '#e0f2fe');
      if (swinging) {
        px(ctx, 0, -14, 6, 2, '#fde047');
        px(ctx, 5, -10, 2, 2, '#38bdf8');
      }
    } else {
      // BRAWLER gauntlet / fists
      pxBox(ctx, 0, 1, 5, 5, furiaActive || hakiActive ? '#fde047' : wColor, INK, wShade);
      px(ctx, 1, 2, 3, 1, '#fef08a');
      if (swinging) {
        px(ctx, 7, 0, 3, 1, '#ffffff');
        px(ctx, 8, 3, 4, 1, fruitDef?.auraColor || '#fde047');
      }
    }
    ctx.restore();

    // Dynamic stepped-pixel slash / impact smear during attack!
    if (swinging) {
      const smearCol = fruitDef
        ? fruitDef.auraColor
        : tier === 'LEGENDARY_BERSERKER'
          ? '#4ade80'
          : tier === 'LEGENDARY_MYTHIC'
            ? '#fde047'
            : accent;
      ctx.save();
      ctx.globalAlpha = Math.max(0.25, Math.sin(atkProg * Math.PI));
      const r = 16;
      for (let i = -3; i <= 3; i++) {
        const a = i * 0.25;
        const sx = Math.round(Math.cos(a) * r) + 4;
        const sy = Math.round(Math.sin(a) * r) - 15 + bodyY;
        px(ctx, sx, sy, P + 1, P + 1, smearCol);
        px(ctx, sx + 1, sy, 2, 2, '#ffffff');
      }
      ctx.restore();
    }

    ctx.restore(); // end scaled flipped humanoid
  }

  // Micro HP bar, Devil Fruit dot & floating name / owner badge
  const topY = -66 * scale - 14;
  if (ownerName || hpRatio < 1 || tier !== 'NORMAL' || fruitDef) {
    uiRoundRect(
      ctx,
      -23,
      topY + 2,
      46,
      5,
      2,
      'rgba(9,21,34,0.88)',
      fruitDef ? fruitDef.auraColor : tier === 'LEGENDARY_MYTHIC' ? '#fbbf24' : tier === 'LEGENDARY_BERSERKER' ? '#22c55e' : '#38bdf8',
      1,
    );
    uiRoundRect(
      ctx,
      -22,
      topY + 3,
      Math.max(2, 44 * Math.max(0, Math.min(1, hpRatio))),
      3,
      1.5,
      hpRatio < 0.35 ? '#ef4444' : '#4ade80',
    );
  }

  ctx.textAlign = 'center';
  ctx.font = 'bold 10px "Plus Jakarta Sans", sans-serif';
  const fruitTag = fruitDef ? ` · ${fruitDef.name.split(' ')[0]}` : '';
  const label = ownerName ? `${name} · ${ownerName}` : `${name}${fruitTag}`;
  ctx.fillStyle = '#091522';
  ctx.fillText(label, 1, topY - 2);
  ctx.fillStyle =
    tier === 'LEGENDARY_MYTHIC'
      ? '#fde047'
      : tier === 'LEGENDARY_BERSERKER'
        ? '#86efac'
        : fruitDef
          ? fruitDef.auraColor
          : '#bae6fd';
  ctx.fillText(label, 0, topY - 3);

  ctx.restore();
}

/**
 * Renders the Formación Dúo (Potara-style) aura orbiting a fused Captain
 * (local or remote player).
 */
export function drawFusionAura(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  tier: 'NORMAL' | 'LEGENDARY_MYTHIC' | 'LEGENDARY_BERSERKER',
  time: number,
) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y - 32));
  const pulse = 1 + Math.sin(time * 7.5) * 0.14;
  const r = (tier === 'NORMAL' ? 46 : 58) * pulse;
  const g = ctx.createRadialGradient(0, 0, 6, 0, 0, r);
  const primary =
    tier === 'LEGENDARY_MYTHIC'
      ? '#fde047'
      : tier === 'LEGENDARY_BERSERKER'
        ? '#22c55e'
        : '#38bdf8';
  const secondary =
    tier === 'LEGENDARY_MYTHIC'
      ? '#38bdf8'
      : tier === 'LEGENDARY_BERSERKER'
        ? '#ef4444'
        : '#f59e0b';

  g.addColorStop(0, `${primary}66`);
  g.addColorStop(0.55, `${secondary}33`);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();

  // Rotating Potara fusion rings
  ctx.strokeStyle = primary;
  ctx.lineWidth = tier === 'NORMAL' ? 2 : 2.6;
  ctx.beginPath();
  ctx.ellipse(0, 6, 30 * pulse, 12, Math.sin(time * 3) * 0.25, 0, Math.PI * 2);
  ctx.stroke();

  if (tier !== 'NORMAL') {
    ctx.strokeStyle = secondary;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 2, 34 * pulse, 10, -Math.sin(time * 3.6) * 0.35, 0, Math.PI * 2);
    ctx.stroke();
    drawPixelLightning(ctx, -18, -22, 18, 12, primary, time * 8);
  }
  ctx.restore();
}
