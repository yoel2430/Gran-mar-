import { CLASSES, DEVIL_FRUITS, KNOCK_UP_STREAM_MAX_X, KNOCK_UP_STREAM_MIN_X, SEA_Y, SHIP_TIERS, getBountyRank } from './data';
import { DevilFruitId, EnemyDef, NpcDef, PetId, PlayerData, ShipTier, ZoneDef } from './types';

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string,
  stroke?: string,
  lw = 1.6,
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

function drawLightningBolt(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string,
  lw: number,
  seed: number,
  segs = 5,
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  for (let i = 1; i < segs; i++) {
    const t = i / segs;
    const jx = Math.sin(seed * 17.3 + i * 9.7) * 10;
    const jy = Math.cos(seed * 13.1 + i * 7.1) * 6;
    ctx.lineTo(x1 + (x2 - x1) * t + jx, y1 + (y2 - y1) * t + jy);
  }
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.restore();
}

export function drawDevilFruitIcon(
  ctx: CanvasRenderingContext2D,
  fruitId: DevilFruitId,
  x: number,
  y: number,
  size: number,
  awakened = false,
) {
  const df = DEVIL_FRUITS[fruitId];
  const r = size * 0.37;
  ctx.save();
  ctx.translate(x, y);

  // Soft aura halo
  if (awakened || df.rarity === 'legendario' || df.rarity === 'epico') {
    const g = ctx.createRadialGradient(0, 2, r * 0.2, 0, 2, r * 1.65);
    g.addColorStop(0, awakened ? '#fde04788' : `${df.auraColor}66`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 2, r * 1.65, 0, Math.PI * 2);
    ctx.fill();
  }

  // Stem
  ctx.strokeStyle = df.stemShape === 'flame' ? '#fb923c' : df.stemShape === 'crown' ? '#fbbf24' : '#166534';
  ctx.fillStyle = ctx.strokeStyle;
  ctx.lineWidth = Math.max(2, size * 0.08);
  ctx.lineCap = 'round';
  if (df.stemShape === 'curl') {
    ctx.beginPath();
    ctx.moveTo(0, -r + 2);
    ctx.quadraticCurveTo(0, -r * 1.65, r * 0.45, -r * 1.45);
    ctx.quadraticCurveTo(r * 0.72, -r * 1.28, r * 0.35, -r * 1.15);
    ctx.stroke();
  } else if (df.stemShape === 'leaf') {
    ctx.beginPath();
    ctx.moveTo(0, -r + 2);
    ctx.lineTo(0, -r * 1.42);
    ctx.stroke();
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.ellipse(r * 0.34, -r * 1.22, r * 0.34, r * 0.16, -0.45, 0, Math.PI * 2);
    ctx.fill();
  } else if (df.stemShape === 'crown') {
    ctx.beginPath();
    ctx.moveTo(-r * 0.42, -r + 3);
    ctx.lineTo(-r * 0.24, -r * 1.48);
    ctx.lineTo(0, -r * 1.14);
    ctx.lineTo(r * 0.24, -r * 1.48);
    ctx.lineTo(r * 0.42, -r + 3);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(-r * 0.28, -r + 3);
    ctx.quadraticCurveTo(-r * 0.08, -r * 1.72, r * 0.08, -r * 1.42);
    ctx.quadraticCurveTo(r * 0.34, -r * 1.62, r * 0.3, -r + 3);
    ctx.closePath();
    ctx.fill();
  }

  // Body gradient
  const fg = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 2, r * 1.15);
  fg.addColorStop(0, '#ffffff');
  fg.addColorStop(0.18, df.color);
  fg.addColorStop(1, '#0f172a');
  ctx.fillStyle = fg;
  ctx.beginPath();
  if (fruitId === 'gomu' || fruitId === 'gura' || fruitId === 'ope') {
    ctx.arc(0, 2, r, 0, Math.PI * 2);
  } else if (fruitId === 'bara') {
    ctx.ellipse(0, 2, r * 0.96, r * 1.04, 0, 0, Math.PI * 2);
  } else if (fruitId === 'ushi' || fruitId === 'tori') {
    ctx.moveTo(0, -r);
    ctx.bezierCurveTo(r * 1.05, -r * 0.85, r * 1.15, r * 0.95, 0, r * 1.08);
    ctx.bezierCurveTo(-r * 1.15, r * 0.95, -r * 1.05, -r * 0.85, 0, -r);
  } else {
    ctx.ellipse(-r * 0.26, 2, r * 0.72, r * 0.96, -0.1, 0, Math.PI * 2);
    ctx.ellipse(r * 0.26, 2, r * 0.72, r * 0.96, 0.1, 0, Math.PI * 2);
  }
  ctx.fill();
  ctx.strokeStyle = awakened ? '#fde047' : '#0f172a';
  ctx.lineWidth = Math.max(1.3, size * 0.055);
  ctx.stroke();

  // Swirls
  ctx.strokeStyle = df.swirlColor;
  ctx.lineWidth = Math.max(1.2, size * 0.055);
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    for (let t = 0; t <= 12; t++) {
      const a = t * 0.5;
      const sr = (t / 12) * r * 0.36;
      const sx = dir * r * 0.34 + Math.cos(a) * sr * dir;
      const sy = 2 + Math.sin(a) * sr;
      if (t === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.stroke();
  }

  // Specular shine
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath();
  ctx.ellipse(-r * 0.34, -r * 0.34, r * 0.2, r * 0.12, -0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export { drawChibiPlayer, drawEnemySprite, drawNpcSprite } from "./pixelSprites";
export type { DrawPlayerOpts } from "./pixelSprites";

export function drawShipSprite(ctx: CanvasRenderingContext2D, tier: ShipTier, x: number, y: number, facing: 1 | -1, isEnemy = false, time = 0) {
  const def = SHIP_TIERS[tier];
  const bob = Math.sin(time * 3 + x * 0.01) * 4.5;
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y + bob));
  ctx.scale(facing, 1);

  // Seafoam wake under hull
  ctx.fillStyle = 'rgba(224,242,254,0.5)';
  ctx.beginPath();
  ctx.ellipse(-10, 15, 62 + tier * 16, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  if (tier === 4 && !isEnemy) {
    // Arca Maxim — winged golden skyship with glowing electric core
    const hullG = ctx.createLinearGradient(0, -18, 0, 20);
    hullG.addColorStop(0, '#fde047');
    hullG.addColorStop(1, '#a16207');
    ctx.fillStyle = hullG;
    ctx.beginPath();
    ctx.moveTo(-82, -16);
    ctx.lineTo(90, -20);
    ctx.lineTo(68, 20);
    ctx.lineTo(-66, 20);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#fef9c3';
    ctx.lineWidth = 2.6;
    ctx.stroke();
    // Winged propellers
    const spin = Math.sin(time * 20) * 16;
    ctx.fillStyle = 'rgba(248,250,252,0.92)';
    ctx.beginPath();
    ctx.ellipse(-44, -32, 36, 9 + Math.abs(spin) * 0.2, -0.2, 0, Math.PI * 2);
    ctx.fill();
    // Lightning core dome
    const cg = ctx.createRadialGradient(0, -70, 2, 0, -70, 22);
    cg.addColorStop(0, '#e0f2fe');
    cg.addColorStop(0.55, '#38bdf8');
    cg.addColorStop(1, 'rgba(2,132,199,0)');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(0, -70, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, -70, 14, 0, Math.PI * 2);
    ctx.stroke();
    roundRect(ctx, -4, -56, 8, 42, 2, '#ca8a04', '#78350f', 1.2);
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.moveTo(0, -86);
    ctx.quadraticCurveTo(60, -54, 0, -22);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#ca8a04';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    roundRect(ctx, 50, -9, 24, 8, 2, '#0284c7', '#e0f2fe', 1.2);
    ctx.restore();
    return;
  }

  const w = 82 + tier * 20;
  ctx.fillStyle = isEnemy ? '#450a0a' : def.color;
  ctx.beginPath();
  ctx.moveTo(-w * 0.52, -16);
  ctx.lineTo(w * 0.6, -16);
  ctx.lineTo(w * 0.44, 16);
  ctx.lineTo(-w * 0.44, 16);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 2.2;
  ctx.stroke();

  // Warm stern lantern
  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  ctx.arc(-w * 0.46, -24, 4.5, 0, Math.PI * 2);
  ctx.fill();

  // Mast, sail & rigging
  roundRect(ctx, -4, -96 - tier * 10, 8, 82 + tier * 10, 2, '#5c3a21', '#0f172a', 1.2);
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(0, -88 - tier * 9);
  ctx.lineTo(w * 0.52, -14);
  ctx.moveTo(0, -88 - tier * 9);
  ctx.lineTo(-w * 0.45, -14);
  ctx.stroke();

  ctx.fillStyle = isEnemy ? '#dc2626' : '#f8f2e2';
  ctx.beginPath();
  ctx.moveTo(0, -86 - tier * 8);
  ctx.quadraticCurveTo(44 + tier * 8, -56, 0, -24);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  ctx.fillStyle = isEnemy ? '#fef08a' : '#0f172a';
  ctx.beginPath();
  ctx.arc(16, -54, 7, 0, Math.PI * 2);
  ctx.fill();
  roundRect(ctx, w * 0.24, -8, 18, 7.5, 2, '#1f2937', '#0f172a', 1.2);
  ctx.restore();
}

export function drawSeaKing(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  hp: number,
  maxHp: number,
  time: number,
  opts?: { aggro?: boolean; hitFlash?: boolean; enraged?: boolean }
) {
  const aggro = Boolean(opts?.aggro);
  const hitFlash = Boolean(opts?.hitFlash);
  const enraged = Boolean(opts?.enraged || hp / Math.max(1, maxHp) < 0.5);
  const swaySpeed = enraged && aggro ? 5.2 : aggro ? 4.0 : 2.6;
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));

  // Dramatic Sea King aura (calm cyan when passive, blazing crimson when aggro/enraged)
  const auraR = aggro ? (enraged ? 155 : 132) : 112;
  const aura = ctx.createRadialGradient(0, -68, 16, 0, -68, auraR);
  if (aggro) {
    aura.addColorStop(0, enraged ? 'rgba(239,68,68,0.5)' : 'rgba(249,115,22,0.42)');
    aura.addColorStop(0.55, enraged ? 'rgba(127,29,29,0.28)' : 'rgba(14,116,144,0.22)');
    aura.addColorStop(1, 'rgba(0,0,0,0)');
  } else {
    aura.addColorStop(0, 'rgba(56,189,248,0.28)');
    aura.addColorStop(1, 'rgba(0,0,0,0)');
  }
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, -68, auraR, 0, Math.PI * 2);
  ctx.fill();

  for (let i = 0; i < 4; i++) {
    const sy = Math.sin(time * swaySpeed + i * 1.1) * (aggro ? 18 : 11);
    ctx.fillStyle = hitFlash
      ? '#ffffff'
      : enraged && aggro
        ? i % 2 === 0
          ? '#7f1d1d'
          : '#0e7490'
        : i % 2 === 0
          ? '#0e7490'
          : '#155e75';
    ctx.beginPath();
    ctx.ellipse(-62 - i * 44, -20 + sy, 34, 48, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = aggro && enraged ? '#f87171' : '#67e8f9';
    ctx.lineWidth = aggro ? 2.2 : 1.5;
    ctx.stroke();
  }
  const hy = Math.sin(time * swaySpeed) * (aggro ? 12 : 8);
  ctx.fillStyle = hitFlash ? '#ffffff' : enraged && aggro ? '#164e63' : '#0891b2';
  ctx.beginPath();
  ctx.ellipse(0, -76 + hy, 60, 52, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = aggro ? '#ef4444' : '#0e7490';
  ctx.lineWidth = 3.5;
  ctx.stroke();

  // Dorsal fin / crown spikes
  ctx.fillStyle = hitFlash ? '#fef08a' : aggro ? '#dc2626' : '#0ea5e9';
  ctx.beginPath();
  ctx.moveTo(-28, -118 + hy);
  ctx.lineTo(0, -172 + hy);
  ctx.lineTo(28, -118 + hy);
  ctx.closePath();
  ctx.fill();
  if (enraged && aggro) {
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.moveTo(-48, -108 + hy);
    ctx.lineTo(-34, -148 + hy);
    ctx.lineTo(-18, -114 + hy);
    ctx.moveTo(48, -108 + hy);
    ctx.lineTo(34, -148 + hy);
    ctx.lineTo(18, -114 + hy);
    ctx.fill();
  }

  // Eyes (calm cyan/gold when passive, blazing red when aggro)
  ctx.fillStyle = aggro ? '#ef4444' : '#bae6fd';
  ctx.beginPath();
  ctx.arc(-20, -86 + hy, aggro ? 11 : 9.5, 0, Math.PI * 2);
  ctx.arc(16, -86 + hy, aggro ? 11 : 9.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = aggro ? '#fef08a' : '#0f172a';
  ctx.beginPath();
  ctx.arc(-20, -86 + hy, 4, 0, Math.PI * 2);
  ctx.arc(16, -86 + hy, 4, 0, Math.PI * 2);
  ctx.fill();

  // Mouth & fangs
  const mouthOpen = aggro ? 28 : 16;
  ctx.fillStyle = '#450a0a';
  ctx.fillRect(-38, -56 + hy, 64, mouthOpen);
  ctx.fillStyle = '#f8fafc';
  for (let f = -30; f < 22; f += 12) ctx.fillRect(f, -56 + hy, 5, aggro ? 13 : 8);

  // Floating HP bar + Passive/Aggro status badge
  const barBorder = aggro ? (enraged ? '#ef4444' : '#f97316') : '#38bdf8';
  roundRect(ctx, -104, -200, 208, 16, 4, 'rgba(9,21,34,0.9)', barBorder, 2);
  roundRect(
    ctx,
    -102,
    -198,
    Math.max(4, 204 * Math.max(0, hp / Math.max(1, maxHp))),
    12,
    3,
    aggro ? (enraged ? '#dc2626' : '#f97316') : '#0284c7'
  );
  ctx.textAlign = 'center';
  ctx.font = 'bold 13px "Cinzel", serif';
  ctx.fillStyle = aggro ? '#fca5a5' : '#bae6fd';
  ctx.fillText(
    aggro ? (enraged ? 'REY MARINO · ¡FURIA ABISAL!' : 'REY MARINO · ¡HOSTIL!') : 'REY MARINO · PACÍFICO',
    0,
    -209
  );
  ctx.font = 'bold 10.5px "JetBrains Mono", monospace';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`${Math.round(hp).toLocaleString('es-ES')} / ${maxHp.toLocaleString('es-ES')}`, 0, -188);
  ctx.restore();
}

export function drawPetSprite(ctx: CanvasRenderingContext2D, petId: PetId, x: number, y: number, time: number) {
  const bob = Math.sin(time * 6) * (petId === 'loro' ? 6 : 2.5);
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y + bob));
  if (petId === 'mono') {
    roundRect(ctx, -7, -14, 14, 12, 4, '#92400e', '#0f172a', 1.2);
    roundRect(ctx, -8, -23, 16, 12, 5, '#92400e', '#0f172a', 1.2);
    roundRect(ctx, -5, -20, 10, 7, 3, '#fde68a');
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-3, -18, 2, 2);
    ctx.fillRect(2, -18, 2, 2);
  } else if (petId === 'loro') {
    roundRect(ctx, -8, -16, 16, 12, 5, '#eab308', '#0f172a', 1.2);
    roundRect(ctx, -14, -14 + Math.sin(time * 14) * 4, 8, 5, 2, '#ef4444');
    roundRect(ctx, 6, -14 + Math.sin(time * 14) * 4, 8, 5, 2, '#ef4444');
    roundRect(ctx, 6, -18, 5, 4, 2, '#f97316');
  } else {
    ctx.fillStyle = '#0284c7';
    ctx.beginPath();
    ctx.arc(0, -14, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#67e8f9';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    roundRect(ctx, -3, -29, 6, 8, 2, '#ef4444');
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(-4, -16, 3, 3);
    ctx.fillRect(3, -16, 3, 3);
  }
  ctx.restore();
}

export function drawIslandBackdrop(ctx: CanvasRenderingContext2D, zone: ZoneDef, camX: number, viewW: number, time: number, iceAge = false) {
  if (zone.endX < camX - 240 || zone.startX > camX + viewW + 240) return;
  const gY = zone.groundY;

  if (zone.theme === 'mar') {
    // Open Sea route: distant silhouetted islands, drifting buoys & wooden sea markers — NO land ground!
    ctx.save();
    ctx.fillStyle = 'rgba(12,45,72,0.34)';
    [220, 920, 1680, 2450, 3150].forEach((ix, idx) => {
      const h = 68 + (idx % 3) * 28;
      ctx.beginPath();
      ctx.moveTo(ix - 170, gY);
      ctx.quadraticCurveTo(ix - 60, gY - h, ix, gY - h * 0.85);
      ctx.quadraticCurveTo(ix + 80, gY - h * 1.1, ix + 170, gY);
      ctx.closePath();
      ctx.fill();
    });
    // Floating wooden sea buoys marking the Grand Line shipping lane
    for (let bx = 360; bx < zone.endX - 180; bx += 520) {
      const bob = Math.sin(time * 2.8 + bx * 0.01) * 5;
      ctx.fillStyle = '#78350f';
      ctx.fillRect(bx - 10, gY - 12 + bob, 20, 14);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(bx - 3, gY - 30 + bob, 6, 18);
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(bx, gY - 32 + bob, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    // Seagulls gliding overhead
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 2;
    for (let s = 0; s < 6; s++) {
      const gx = ((s * 540 + time * 42) % (zone.endX + 200)) - 100;
      const gy = 175 + (s % 3) * 44 + Math.sin(time * 4 + s) * 6;
      const wing = Math.sin(time * 7 + s * 2) * 5;
      ctx.beginPath();
      ctx.moveTo(gx - 12, gy + wing);
      ctx.quadraticCurveTo(gx - 4, gy - 6, gx, gy);
      ctx.quadraticCurveTo(gx + 4, gy - 6, gx + 12, gy + wing);
      ctx.stroke();
    }
    if (iceAge) {
      ctx.fillStyle = 'rgba(224,242,254,0.35)';
      ctx.fillRect(camX - 40, gY - 6, viewW + 80, 16);
    }
    ctx.restore();
    return;
  }

  // Soft distant hill ridge behind every island for depth
  ctx.save();
  ctx.fillStyle = zone.theme === 'alabasta' ? 'rgba(180,83,9,0.28)' : zone.theme === 'skypiea' ? 'rgba(255,255,255,0.4)' : 'rgba(15,23,42,0.16)';
  ctx.beginPath();
  ctx.moveTo(zone.startX, gY);
  for (let hx = zone.startX; hx <= zone.endX; hx += 160) {
    const hgt = 56 + Math.abs(Math.sin(hx * 0.008)) * 75;
    ctx.lineTo(hx, gY - hgt);
  }
  ctx.lineTo(zone.endX, gY);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  if (zone.theme === 'villa') {
    for (let x = zone.startX + 260; x < zone.endX - 220; x += 560) {
      roundRect(ctx, x - 28, gY - 144, 56, 144, 6, '#f5ebd1', '#8b5a2b', 1.8);
      ctx.fillStyle = '#b45309';
      ctx.beginPath();
      ctx.moveTo(x - 36, gY - 144);
      ctx.lineTo(x, gY - 190);
      ctx.lineTo(x + 36, gY - 144);
      ctx.closePath();
      ctx.fill();
      ctx.save();
      ctx.translate(x, gY - 135);
      ctx.rotate(time * 0.85);
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        roundRect(ctx, -6, 0, 12, 62, 3, '#fde68a', '#92400e', 1.2);
      }
      ctx.restore();
    }
    // Swaying coastal palms
    for (let px = zone.startX + 120; px < zone.endX - 100; px += 380) {
      const sway = Math.sin(time * 2 + px * 0.02) * 5;
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(px, gY);
      ctx.quadraticCurveTo(px + sway, gY - 52, px + sway * 1.4, gY - 96);
      ctx.stroke();
      ctx.fillStyle = '#15803d';
      for (let l = -2; l <= 2; l++) {
        ctx.beginPath();
        ctx.ellipse(px + sway * 1.4 + l * 14, gY - 96 + Math.abs(l) * 4, 18, 6, l * 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (zone.theme === 'marina') {
    const bx = zone.startX + 900;
    roundRect(ctx, bx - 125, gY - 220, 250, 220, 6, '#e2e8f0', '#475569', 2);
    roundRect(ctx, bx - 84, gY - 294, 168, 76, 6, '#cbd5e1', '#475569', 2);
    roundRect(ctx, bx - 10, gY - 344, 20, 50, 3, '#1d4ed8');
    ctx.fillStyle = '#1e3a8a';
    ctx.font = 'bold 28px "Cinzel", serif';
    ctx.textAlign = 'center';
    ctx.fillText('MARINE', bx, gY - 150);
  } else if (zone.theme === 'payaso') {
    for (let x = zone.startX + 380; x < zone.endX - 250; x += 520) {
      ctx.fillStyle = '#991b1b';
      ctx.beginPath();
      ctx.moveTo(x - 100, gY);
      ctx.lineTo(x, gY - 170);
      ctx.lineTo(x + 100, gY);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.moveTo(x - 36, gY);
      ctx.lineTo(x, gY - 170);
      ctx.lineTo(x + 36, gY);
      ctx.closePath();
      ctx.fill();
    }
  } else if (zone.theme === 'baratie') {
    const bx = zone.startX + 900;
    roundRect(ctx, bx - 165, gY - 120, 330, 120, 8, '#7c5332', '#451a03', 2);
    roundRect(ctx, bx - 135, gY - 214, 270, 94, 10, '#d97706', '#78350f', 2);
    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 30px "Cinzel", serif';
    ctx.textAlign = 'center';
    ctx.fillText('BARATIE', bx, gY - 158);
  } else if (zone.theme === 'alabasta') {
    for (let x = zone.startX + 340; x < zone.endX - 180; x += 480) {
      ctx.fillStyle = '#b45309';
      ctx.beginPath();
      ctx.moveTo(x - 165, gY);
      ctx.lineTo(x, gY - 215);
      ctx.lineTo(x + 165, gY);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#d97706';
      ctx.beginPath();
      ctx.moveTo(x, gY - 215);
      ctx.lineTo(x + 165, gY);
      ctx.lineTo(x + 42, gY);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#fef3c7';
    ctx.font = 'bold 28px "Cinzel", serif';
    ctx.textAlign = 'center';
    ctx.fillText('ALABASTA', zone.startX + 780, gY - 245);
  } else if (zone.theme === 'skypiea') {
    const bx = zone.startX + 1020;
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      ctx.beginPath();
      ctx.arc(zone.startX + 180 + i * 330, gY + 18, 92, 0, Math.PI * 2);
      ctx.fill();
    }
    roundRect(ctx, bx - 78, gY - 212, 156, 212, 8, '#ca8a04', '#78350f', 2);
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(bx, gY - 242, 50, Math.PI, 0);
    ctx.lineTo(bx + 56, gY - 190);
    ctx.lineTo(bx - 56, gY - 190);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 28px "Cinzel", serif';
    ctx.textAlign = 'center';
    ctx.fillText('SKYPIEA', bx, gY - 308);
  } else {
    const bx = zone.startX + 1140;
    // Ice walls
    ctx.fillStyle = '#bae6fd';
    ctx.beginPath();
    ctx.moveTo(zone.startX + 40, gY);
    ctx.lineTo(zone.startX + 145, gY - 235);
    ctx.lineTo(zone.startX + 265, gY);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(zone.endX - 280, gY);
    ctx.lineTo(zone.endX - 150, gY - 255);
    ctx.lineTo(zone.endX - 40, gY);
    ctx.fill();
    roundRect(ctx, bx - 260, gY - 212, 520, 212, 6, '#f1f5f9', '#64748b', 2);
    roundRect(ctx, bx - 170, gY - 314, 340, 102, 6, '#e2e8f0', '#64748b', 2);
    roundRect(ctx, bx - 6, gY - 384, 12, 70, 2, '#334155');
    const flap = Math.sin(time * 6) * 7;
    ctx.fillStyle = '#1d4ed8';
    ctx.beginPath();
    ctx.moveTo(bx + 6, gY - 378);
    ctx.lineTo(bx + 78, gY - 368 + flap);
    ctx.lineTo(bx + 6, gY - 336);
    ctx.closePath();
    ctx.fill();
    for (let cx = zone.startX + 360; cx < zone.endX - 300; cx += 420) {
      roundRect(ctx, cx, gY - 24, 30, 14, 3, '#1e293b');
      roundRect(ctx, cx + 6, gY - 12, 18, 12, 2, '#64748b');
    }
    ctx.fillStyle = '#1e3a8a';
    ctx.font = 'bold 34px "Cinzel", serif';
    ctx.textAlign = 'center';
    ctx.fillText('MARINEFORD', bx, gY - 140);
  }

  // Ground gradient + Ice Age frozen overlay
  const gg = ctx.createLinearGradient(0, gY, 0, gY + 180);
  gg.addColorStop(0, iceAge ? '#bae6fd' : zone.groundColor);
  gg.addColorStop(1, iceAge ? '#0284c7' : '#0f172a');
  ctx.fillStyle = gg;
  ctx.fillRect(zone.startX, gY, zone.endX - zone.startX, 200);

  const topTrim = iceAge
    ? '#f0f9ff'
    : zone.theme === 'alabasta'
      ? '#fde68a'
      : zone.theme === 'skypiea'
        ? '#ffffff'
        : zone.theme === 'marineford'
          ? '#e0f2fe'
          : '#6ee7b7';
  ctx.fillStyle = topTrim;
  ctx.fillRect(zone.startX, gY, zone.endX - zone.startX, 9);

  // Subtle surface pebbles, tufts, wooden barrels, WANTED posts & warm glowing lanterns!
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  for (let dx = zone.startX + 30; dx < zone.endX - 30; dx += 76) {
    ctx.fillRect(dx, gY + 22 + ((dx * 13) % 28), 16, 4);
  }
  // White shoreline seafoam at left & right edges of island
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.72)';
  for (const edgeX of [zone.startX, zone.endX]) {
    const fw = 18 + Math.sin(time * 4 + edgeX) * 5;
    ctx.beginPath();
    ctx.ellipse(edgeX, gY + 34, fw, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Foreground barrels, WANTED poster posts & glowing lanterns
  for (let px = zone.startX + 210; px < zone.endX - 180; px += 460) {
    // Wooden barrel
    roundRect(ctx, px, gY - 22, 18, 22, 4, '#8b5a2b', '#111111', 1.6);
    ctx.fillStyle = '#475569';
    ctx.fillRect(px + 1, gY - 17, 16, 2.5);
    ctx.fillRect(px + 1, gY - 7, 16, 2.5);
    // Warm glowing street lantern
    const lx = px + 140;
    roundRect(ctx, lx - 2.5, gY - 56, 5, 56, 1.5, '#334155', '#111111', 1.4);
    roundRect(ctx, lx - 3, gY - 56, 16, 4, 1.5, '#334155', '#111111', 1.2);
    const lGlow = ctx.createRadialGradient(lx + 11, gY - 46, 2, lx + 11, gY - 46, 42);
    lGlow.addColorStop(0, 'rgba(253,224,71,0.55)');
    lGlow.addColorStop(1, 'rgba(253,224,71,0)');
    ctx.fillStyle = lGlow;
    ctx.beginPath();
    ctx.arc(lx + 11, gY - 46, 42, 0, Math.PI * 2);
    ctx.fill();
    roundRect(ctx, lx + 6, gY - 52, 10, 11, 3, '#fde047', '#111111', 1.5);
    // Wooden WANTED poster signpost
    if (px + 280 < zone.endX - 160) {
      const wx = px + 280;
      roundRect(ctx, wx - 2.5, gY - 48, 5, 48, 1.5, '#5c3a21', '#111111', 1.4);
      roundRect(ctx, wx - 11, gY - 46, 22, 26, 2, '#f5e6c8', '#111111', 1.5);
      ctx.fillStyle = '#7f1d1d';
      ctx.font = 'bold 5px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('WANTED', wx, gY - 39);
      ctx.fillStyle = '#92400e';
      ctx.fillRect(wx - 7, gY - 36, 14, 10);
      ctx.fillStyle = '#292524';
      ctx.fillRect(wx - 6, gY - 24, 12, 2);
    }
  }
  ctx.restore();

  // Dock pier
  roundRect(ctx, zone.dockX - 44, gY + 6, 88, 16, 3, zone.theme === 'skypiea' ? '#e0f2fe' : '#8b5a2b', '#451a03', 1.4);
  ctx.fillStyle = zone.theme === 'skypiea' ? '#7dd3fc' : '#5c3a21';
  ctx.fillRect(zone.dockX - 36, gY + 22, 10, 62);
  ctx.fillRect(zone.dockX + 26, gY + 22, 10, 62);

  // Rounded platforms with drop shadow & top sheen
  for (const pl of zone.platforms) {
    const col = iceAge
      ? '#bae6fd'
      : pl.style === 'piedra'
        ? '#64748b'
        : pl.style === 'lona'
          ? '#b91c1c'
          : pl.style === 'barco'
            ? '#b45309'
            : pl.style === 'tierra'
              ? '#65a30d'
              : pl.style === 'arena'
                ? '#d97706'
                : pl.style === 'nube'
                  ? '#f8fafc'
                  : pl.style === 'hielo'
                    ? '#7dd3fc'
                    : '#8b5a2b';
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(pl.x + 4, pl.y + pl.h, pl.w - 4, 6);
    roundRect(ctx, pl.x, pl.y, pl.w, pl.h, 6, col, 'rgba(15,23,42,0.55)', 1.5);
    ctx.fillStyle = 'rgba(255,255,255,0.42)';
    ctx.fillRect(pl.x + 6, pl.y + 2, pl.w - 12, 4);
  }
}

export function drawKnockUpStream(ctx: CanvasRenderingContext2D, time: number) {
  const cx = (KNOCK_UP_STREAM_MIN_X + KNOCK_UP_STREAM_MAX_X) / 2;
  const w = KNOCK_UP_STREAM_MAX_X - KNOCK_UP_STREAM_MIN_X;
  ctx.save();
  const grad = ctx.createLinearGradient(cx - w / 2, 0, cx + w / 2, 0);
  grad.addColorStop(0, 'rgba(56,189,248,0)');
  grad.addColorStop(0.5, 'rgba(186,230,253,0.82)');
  grad.addColorStop(1, 'rgba(56,189,248,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(KNOCK_UP_STREAM_MIN_X, -200, w, SEA_Y + 260);

  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  for (let i = 0; i < 14; i++) {
    const sy = SEA_Y - ((time * 280 + i * 56) % 680);
    const sx = cx + Math.sin(i * 2.3 + time * 4) * (w * 0.34);
    roundRect(ctx, sx - 4, sy, 8, 30, 4, 'rgba(255,255,255,0.88)');
  }
  ctx.textAlign = 'center';
  ctx.font = 'bold 14px "Cinzel", serif';
  ctx.fillStyle = '#fef08a';
  ctx.fillText('▲ KNOCK UP STREAM ▲', cx, SEA_Y - 124);
  ctx.font = '11px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = '#e0f2fe';
  ctx.fillText('Sube en barco hacia Skypiea', cx, SEA_Y - 104);
  ctx.restore();
}

export function drawLootDrop(
  ctx: CanvasRenderingContext2D,
  kind: 'bag' | 'chest',
  color: string,
  x: number,
  y: number,
  time: number,
) {
  const bob = Math.sin(time * 5 + x * 0.05) * 3.5;
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y + bob));
  const lg = ctx.createRadialGradient(0, -8, 2, 0, -8, kind === 'chest' ? 28 : 20);
  lg.addColorStop(0, `${color}99`);
  lg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = lg;
  ctx.beginPath();
  ctx.arc(0, -8, kind === 'chest' ? 28 : 20, 0, Math.PI * 2);
  ctx.fill();

  if (kind === 'chest') {
    roundRect(ctx, -13, -17, 26, 17, 3, '#92400e', color, 1.8);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(-12, -10, 24, 3);
    roundRect(ctx, -3, -12, 6, 7, 1.5, '#fde047');
  } else {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(0, -7, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    roundRect(ctx, -4, -18, 8, 4.5, 2, '#fef08a');
  }
  ctx.restore();
}

export function drawWildFruitTree(
  ctx: CanvasRenderingContext2D,
  fruitId: DevilFruitId,
  x: number,
  y: number,
  time: number,
) {
  const df = DEVIL_FRUITS[fruitId];
  const pulse = 0.85 + Math.sin(time * 4) * 0.15;
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));

  // Mystical radial light aura
  const aura = ctx.createRadialGradient(0, -56, 10, 0, -56, 98 * pulse);
  aura.addColorStop(0, `${df.auraColor}99`);
  aura.addColorStop(0.55, `${df.auraColor}33`);
  aura.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, -56, 98 * pulse, 0, Math.PI * 2);
  ctx.fill();

  // Trunk
  roundRect(ctx, -11, -78, 22, 78, 5, '#5c3a21', '#111111', 2);
  ctx.fillStyle = '#78350f';
  ctx.fillRect(-7, -70, 5, 62);

  // Glowing canopy puffs
  const leaves = [
    [-32, -88, 28],
    [32, -88, 28],
    [-16, -112, 30],
    [16, -112, 30],
    [0, -124, 32],
  ];
  ctx.fillStyle = '#14532d';
  ctx.strokeStyle = '#111111';
  ctx.lineWidth = 2;
  for (const [lx, ly, r] of leaves) {
    ctx.beginPath();
    ctx.arc(lx, ly, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = '#22c55e';
  for (const [lx, ly, r] of leaves) {
    ctx.beginPath();
    ctx.arc(lx - 4, ly - 4, r * 0.58, 0, Math.PI * 2);
    ctx.fill();
  }

  // Floating spiral Devil Fruit beneath tree
  const fBob = Math.sin(time * 5.2) * 5;
  drawDevilFruitIcon(ctx, fruitId, 0, -32 + fBob, 42, true);

  // Beacon label
  ctx.textAlign = 'center';
  ctx.font = 'bold 12px "Cinzel", serif';
  ctx.fillStyle = '#091522';
  ctx.fillText('FRUTA DEL DIABLO SALVAJE', 1, -165);
  ctx.fillStyle = '#fde047';
  ctx.fillText('FRUTA DEL DIABLO SALVAJE', 0, -166);
  ctx.font = 'bold 10px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = '#f8fafc';
  ctx.fillText('¡Acércate para recoger!', 0, -150);
  ctx.restore();
}
