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

  // Specular shine (double glossy highlight)
  ctx.fillStyle = 'rgba(255,255,255,0.62)';
  ctx.beginPath();
  ctx.ellipse(-r * 0.34, -r * 0.34, r * 0.22, r * 0.13, -0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.beginPath();
  ctx.arc(-r * 0.12, -r * 0.56, r * 0.08, 0, Math.PI * 2);
  ctx.fill();

  // Iconic elemental micro-accents per Devil Fruit
  if (fruitId === 'tori') {
    // Twin miniature cyan-gold phoenix feather wisps flanking fruit
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = Math.max(1.2, size * 0.045);
    for (const d of [-1, 1]) {
      ctx.fillStyle = '#22d3ee';
      ctx.beginPath();
      ctx.moveTo(d * r * 0.9, 2);
      ctx.quadraticCurveTo(d * r * 1.48, -r * 0.45, d * r * 1.28, -r * 0.95);
      ctx.quadraticCurveTo(d * r * 0.98, -r * 0.55, d * r * 0.85, -r * 0.15);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else if (fruitId === 'mera' || fruitId === 'magu') {
    // Rising fiery licks
    ctx.fillStyle = fruitId === 'mera' ? '#fde047' : '#fb923c';
    for (const dx of [-0.72, 0.72]) {
      ctx.beginPath();
      ctx.moveTo(dx * r, r * 0.1);
      ctx.quadraticCurveTo(dx * r * 1.38, -r * 0.35, dx * r * 0.95, -r * 0.82);
      ctx.quadraticCurveTo(dx * r * 0.78, -r * 0.25, dx * r, r * 0.1);
      ctx.fill();
    }
  } else if (fruitId === 'goro') {
    // Tiny crackling lightning bolts
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = Math.max(1.1, size * 0.04);
    for (const d of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(d * r * 0.88, -r * 0.55);
      ctx.lineTo(d * r * 1.26, -r * 0.25);
      ctx.lineTo(d * r * 1.0, -r * 0.05);
      ctx.lineTo(d * r * 1.32, r * 0.35);
      ctx.stroke();
    }
  } else if (fruitId === 'hie') {
    // Diamond frost crystals
    ctx.fillStyle = '#e0f2fe';
    for (const [cx, cy] of [
      [-r * 1.05, -r * 0.32],
      [r * 1.05, 0.15 * r],
    ]) {
      ctx.beginPath();
      ctx.moveTo(cx, cy - r * 0.22);
      ctx.lineTo(cx + r * 0.14, cy);
      ctx.lineTo(cx, cy + r * 0.22);
      ctx.lineTo(cx - r * 0.14, cy);
      ctx.closePath();
      ctx.fill();
    }
  } else if (fruitId === 'ope') {
    // Faint surgical ROOM halo ring
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.78)';
    ctx.lineWidth = Math.max(1.1, size * 0.036);
    ctx.beginPath();
    ctx.ellipse(0, 2, r * 1.26, r * 0.55, -0.35, 0, Math.PI * 2);
    ctx.stroke();
  } else if (fruitId === 'gura') {
    // Seismic crack lines inside sphere
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = Math.max(1, size * 0.035);
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.65);
    ctx.lineTo(r * 0.14, -r * 0.1);
    ctx.lineTo(-r * 0.18, r * 0.32);
    ctx.lineTo(r * 0.1, r * 0.75);
    ctx.stroke();
  } else if (fruitId === 'suna') {
    // Golden sand swirl grains
    ctx.fillStyle = '#fde68a';
    for (let i = 0; i < 4; i++) {
      const a = i * 1.55 + 0.3;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * r * 1.15, 2 + Math.sin(a) * r * 0.85, Math.max(1.1, r * 0.09), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

export { drawChibiPlayer, drawEnemySprite, drawNpcSprite } from "./pixelSprites";
export type { DrawPlayerOpts } from "./pixelSprites";

export function drawShipSprite(
  ctx: CanvasRenderingContext2D,
  tier: ShipTier,
  x: number,
  y: number,
  facing: 1 | -1,
  isEnemy = false,
  time = 0,
  speedRatio = 0,
  enemyOpts?: { crewCount?: number; boarding?: boolean; isGhost?: boolean; muzzleFlash?: number },
) {
  const def = SHIP_TIERS[tier];
  const spd = Math.max(0, Math.min(1, speedRatio));
  const bob = Math.sin(time * (2.8 + spd * 1.4) + x * 0.012) * (3.8 + spd * 1.8);
  const tilt = Math.sin(time * 2.1 + x * 0.008) * 0.025 + spd * 0.032;

  ctx.save();
  ctx.translate(Math.round(x), Math.round(y + bob));

  // Waterline dark hull reflection shimmer beneath the waves
  const hullSpan = isEnemy ? 74 : 58 + tier * 16;
  const reflG = ctx.createLinearGradient(0, 10, 0, 36);
  reflG.addColorStop(0, 'rgba(6,24,42,0.42)');
  reflG.addColorStop(1, 'rgba(6,24,42,0)');
  ctx.fillStyle = reflG;
  ctx.beginPath();
  ctx.ellipse(0, 18, hullSpan * 0.92, 13, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.scale(facing, 1);
  ctx.rotate(-tilt);

  // Trailing seafoam wake & glistening bow wave
  const wakeLen = 68 + tier * 18 + spd * 56;
  const wakeG = ctx.createLinearGradient(-wakeLen, 14, hullSpan + 16, 14);
  wakeG.addColorStop(0, 'rgba(224,242,254,0)');
  wakeG.addColorStop(0.35, `rgba(186,230,253,${0.28 + spd * 0.3})`);
  wakeG.addColorStop(0.85, `rgba(240,249,255,${0.55 + spd * 0.32})`);
  wakeG.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = wakeG;
  ctx.beginPath();
  ctx.ellipse(-18 - spd * 22, 16, wakeLen * 0.72, 6 + spd * 3.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Helper: billowing flag pennant
  const drawPennant = (fx: number, fy: number, color: string, accent: string, len = 24) => {
    const wave1 = Math.sin(time * (7 + spd * 7) + x * 0.02) * (3 + spd * 3);
    const wave2 = Math.cos(time * (6.2 + spd * 6)) * (2.5 + spd * 2.5);
    ctx.fillStyle = color;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.quadraticCurveTo(fx - len * 0.45, fy - 4 + wave1, fx - len, fy + 2 + wave2);
    ctx.lineTo(fx - len * 0.78, fy + 5 + wave1 * 0.7);
    ctx.quadraticCurveTo(fx - len * 0.4, fy + 9 + wave2 * 0.5, fx, fy + 7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(fx - len * 0.28, fy + 3.5 + wave1 * 0.2, 2.2, 0, Math.PI * 2);
    ctx.fill();
  };

  // Helper: warm glowing stern lantern
  const drawSternLantern = (lx: number, ly: number, color = '#fde047', halo = 26) => {
    const flicker = 0.85 + Math.sin(time * 9.5 + x * 0.05) * 0.15;
    const lg = ctx.createRadialGradient(lx, ly, 1, lx, ly, halo * flicker);
    lg.addColorStop(0, `${color}dd`);
    lg.addColorStop(0.35, `${color}55`);
    lg.addColorStop(1, 'rgba(253,224,71,0)');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.arc(lx, ly, halo * flicker, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(lx - 4, ly - 5, 8, 10);
    ctx.fillStyle = color;
    ctx.fillRect(lx - 2.5, ly - 3, 5, 6);
  };

  // ============ TIER 4: ARCA MAXIM (Golden Winged Skyship) ============
  if (tier === 4 && !isEnemy) {
    // Trailing sky-blue lightning wake
    for (let i = 0; i < 4; i++) {
      const ox = -96 - i * 16 - Math.sin(time * 12 + i) * 6;
      const oy = -4 + Math.cos(time * 14 + i * 1.6) * 8;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(125,211,252,0.55)' : 'rgba(254,240,138,0.45)';
      ctx.fillRect(ox, oy, 10 + i * 2, 2.5);
    }

    // Back spinning turbine wing
    const wingSpin = Math.sin(time * 22);
    ctx.save();
    ctx.translate(-52, -26);
    ctx.rotate(-0.18);
    ctx.fillStyle = 'rgba(241,245,249,0.85)';
    ctx.strokeStyle = '#ca8a04';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(0, 0, 38, 8 + Math.abs(wingSpin) * 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Golden rotor hub
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Ornate golden curved hull
    const hullG = ctx.createLinearGradient(0, -24, 0, 22);
    hullG.addColorStop(0, '#fef08a');
    hullG.addColorStop(0.42, '#eab308');
    hullG.addColorStop(1, '#854d0e');
    ctx.fillStyle = hullG;
    ctx.beginPath();
    ctx.moveTo(-88, -18);
    ctx.quadraticCurveTo(-82, -28, -56, -24);
    ctx.lineTo(78, -22);
    ctx.quadraticCurveTo(106, -30, 114, -40); // upturned sky prow
    ctx.quadraticCurveTo(98, -2, 76, 18);
    ctx.lineTo(-68, 18);
    ctx.quadraticCurveTo(-86, 8, -88, -18);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#713f12';
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // Gold rib banding & ivory upper deck trim
    ctx.fillStyle = '#fffbeb';
    ctx.fillRect(-62, -22, 134, 4);
    ctx.strokeStyle = '#a16207';
    ctx.lineWidth = 1.6;
    for (let rx = -52; rx <= 56; rx += 22) {
      ctx.beginPath();
      ctx.moveTo(rx, -18);
      ctx.quadraticCurveTo(rx - 4, 0, rx - 8, 16);
      ctx.stroke();
    }

    // Glowing Goro Goro thunder drums ring
    const cg = ctx.createRadialGradient(0, -76, 3, 0, -76, 32);
    cg.addColorStop(0, '#ffffff');
    cg.addColorStop(0.4, '#38bdf8');
    cg.addColorStop(1, 'rgba(2,132,199,0)');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(0, -76, 32, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, -76, 15, 0, Math.PI * 2);
    ctx.stroke();
    // Crackling arcs
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 1.5;
    for (let a = 0; a < 3; a++) {
      const ang = time * 6 + a * ((Math.PI * 2) / 3);
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang) * 10, -76 + Math.sin(ang) * 10);
      ctx.lineTo(Math.cos(ang + 0.3) * 20, -76 + Math.sin(ang + 0.3) * 20);
      ctx.stroke();
    }

    // Golden mast & billowing radiant sail
    roundRect(ctx, -4, -66, 8, 46, 2, '#ca8a04', '#713f12', 1.4);
    const sailG = ctx.createLinearGradient(0, -98, 66, -24);
    sailG.addColorStop(0, '#fffbeb');
    sailG.addColorStop(0.65, '#fef08a');
    sailG.addColorStop(1, '#f59e0b');
    ctx.fillStyle = sailG;
    ctx.beginPath();
    ctx.moveTo(2, -98);
    ctx.quadraticCurveTo(68 + spd * 10, -64, 2, -26);
    ctx.quadraticCurveTo(22, -62, 2, -98);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#a16207';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    // Lightning sun emblem on sail
    ctx.fillStyle = '#0284c7';
    ctx.beginPath();
    ctx.moveTo(24, -76);
    ctx.lineTo(18, -62);
    ctx.lineTo(25, -62);
    ctx.lineTo(19, -48);
    ctx.lineTo(31, -64);
    ctx.lineTo(24, -64);
    ctx.closePath();
    ctx.fill();

    // Front turbine wing + cannon port + dragon prow jewel
    ctx.save();
    ctx.translate(46, -12);
    ctx.fillStyle = '#fef9c3';
    ctx.strokeStyle = '#a16207';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-24, -4);
    ctx.quadraticCurveTo(14, -18, 34, -2);
    ctx.quadraticCurveTo(8, 2, -24, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    roundRect(ctx, 56, -10, 26, 8, 2, '#0284c7', '#e0f2fe', 1.3);
    drawSternLantern(-78, -32, '#7dd3fc', 30);
    drawPennant(0, -108, '#0284c7', '#fde047', 28);
    ctx.restore();
    return;
  }

  // ============ ENEMY PIRATE WAR GALLEON (Normal & Ghost Variant) ============
  if (isEnemy) {
    const isGhost = Boolean(enemyOpts?.isGhost);
    const crewCount = Math.max(0, Math.min(4, enemyOpts?.crewCount ?? 2));
    const boarding = Boolean(enemyOpts?.boarding);
    const muzzleFlash = enemyOpts?.muzzleFlash ?? 0;
    const hw = 96;

    if (isGhost) {
      ctx.globalAlpha = 0.86 + Math.sin(time * 3.4 + x * 0.01) * 0.08;
      // Spectral emerald mist aura beneath ghost ship
      const auraG = ctx.createRadialGradient(0, -34, 18, 0, -34, 138);
      auraG.addColorStop(0, 'rgba(45,212,191,0.28)');
      auraG.addColorStop(0.55, 'rgba(16,185,129,0.12)');
      auraG.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = auraG;
      ctx.beginPath();
      ctx.arc(0, -34, 138, 0, Math.PI * 2);
      ctx.fill();
    }

    // ---- Rear mizzen & main dark-oak masts (drawn behind deck/sails) ----
    const drawRiggingRatlines = (mx: number, topY: number, baseX1: number, baseX2: number) => {
      ctx.strokeStyle = isGhost ? 'rgba(94,234,212,0.38)' : 'rgba(226,232,240,0.28)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(mx, topY);
      ctx.lineTo(baseX1, -18);
      ctx.moveTo(mx, topY);
      ctx.lineTo(baseX2, -18);
      ctx.stroke();
      for (let i = 1; i <= 5; i++) {
        const t = i / 6;
        const ry = topY + (-18 - topY) * t;
        const lx = mx + (baseX1 - mx) * t;
        const rx = mx + (baseX2 - mx) * t;
        ctx.beginPath();
        ctx.moveTo(lx, ry);
        ctx.lineTo(rx, ry);
        ctx.stroke();
      }
    };

    // Main mast + Crow's nest
    roundRect(ctx, -10, -142, 10, 126, 2, isGhost ? '#0f2f2b' : '#2a1810', '#09090b', 1.6);
    roundRect(ctx, -18, -118, 26, 7, 2, isGhost ? '#115e59' : '#451a03', '#09090b', 1.3);
    // Mizzen (rear) mast
    roundRect(ctx, -64, -108, 8, 86, 2, isGhost ? '#0f2f2b' : '#26150e', '#09090b', 1.4);
    // Foremast
    roundRect(ctx, 44, -104, 7, 88, 2, isGhost ? '#0f2f2b' : '#26150e', '#09090b', 1.4);

    // Rigging & ratlines
    drawRiggingRatlines(-5, -134, -44, 34);
    drawRiggingRatlines(-60, -102, -88, -32);
    drawRiggingRatlines(47, -98, 22, 80);
    // Forestay rope to bowsprit tip
    ctx.strokeStyle = isGhost ? 'rgba(94,234,212,0.45)' : 'rgba(203,213,225,0.4)';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(47, -96);
    ctx.lineTo(hw + 44, -38);
    ctx.moveTo(-5, -130);
    ctx.lineTo(47, -96);
    ctx.moveTo(-5, -130);
    ctx.lineTo(-60, -100);
    ctx.stroke();

    // ---- Tattered billowing dark sails ----
    const sailWave = Math.sin(time * 4.5 + x * 0.015) * (3.5 + spd * 3);
    const drawTatteredSail = (sx: number, topY: number, botY: number, belly: number, main: boolean) => {
      const sg = ctx.createLinearGradient(sx, topY, sx + belly, botY);
      if (isGhost) {
        sg.addColorStop(0, '#5eead4');
        sg.addColorStop(0.55, '#0f766e');
        sg.addColorStop(1, '#042f2e');
      } else {
        sg.addColorStop(0, main ? '#991b1b' : '#7f1d1d');
        sg.addColorStop(0.45, '#450a0a');
        sg.addColorStop(1, '#180505');
      }
      // Horizontal yardarm beam
      roundRect(ctx, sx - 16, topY - 3, belly * 0.85 + 22, 5, 2, isGhost ? '#134e4a' : '#3b1f14', '#09090b', 1.2);
      ctx.fillStyle = sg;
      ctx.strokeStyle = isGhost ? '#042f2e' : '#110202';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(sx, topY);
      ctx.quadraticCurveTo(sx + belly + sailWave, (topY + botY) * 0.5, sx + 6, botY);
      // Tattered notched lower edge
      ctx.lineTo(sx + belly * 0.14, botY - 9);
      ctx.lineTo(sx + belly * 0.25, botY - 1);
      ctx.lineTo(sx + belly * 0.36, botY - 11);
      ctx.lineTo(sx + belly * 0.48, botY - 3);
      ctx.quadraticCurveTo(sx + belly * 0.22 + sailWave * 0.35, (topY + botY) * 0.52, sx, topY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Highlighted crimson/teal cloth stitch stripe
      ctx.strokeStyle = isGhost ? 'rgba(204,251,241,0.35)' : 'rgba(248,113,113,0.35)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(sx + 6, topY + 6);
      ctx.quadraticCurveTo(sx + belly * 0.58 + sailWave * 0.6, (topY + botY) * 0.5, sx + 10, botY - 8);
      ctx.stroke();
    };

    // Rear mizzen sail + fore jib sail + main war sail
    drawTatteredSail(-60, -96, -34, 42, false);
    drawTatteredSail(46, -92, -30, 38, false);
    drawTatteredSail(-6, -126, -34, 62, true);

    // Detailed Jolly Roger skull & crossbones emblem on main sail
    const skX = 20 + sailWave * 0.45;
    const skY = -80;
    ctx.save();
    ctx.strokeStyle = isGhost ? '#ccfbf1' : '#f8fafc';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(skX - 13, skY - 7);
    ctx.lineTo(skX + 13, skY + 12);
    ctx.moveTo(skX + 13, skY - 7);
    ctx.lineTo(skX - 13, skY + 12);
    ctx.stroke();
    // Cranium + jaw
    ctx.fillStyle = isGhost ? '#ccfbf1' : '#f8fafc';
    ctx.beginPath();
    ctx.arc(skX, skY, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(skX - 5.5, skY + 5, 11, 5.5);
    // Eye sockets & nose
    ctx.fillStyle = isGhost ? '#042f2e' : '#1c0404';
    ctx.beginPath();
    ctx.arc(skX - 3.6, skY - 0.5, 2.3, 0, Math.PI * 2);
    ctx.arc(skX + 3.6, skY - 0.5, 2.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(skX - 1, skY + 2.5, 2, 2.5);
    // Teeth gaps
    ctx.fillRect(skX - 3.5, skY + 7.5, 1.3, 3);
    ctx.fillRect(skX - 0.6, skY + 7.5, 1.3, 3);
    ctx.fillRect(skX + 2.2, skY + 7.5, 1.3, 3);
    // Crimson bandana accent on skull
    ctx.fillStyle = isGhost ? '#2dd4bf' : '#dc2626';
    ctx.beginPath();
    ctx.moveTo(skX - 9.5, skY - 4);
    ctx.quadraticCurveTo(skX, skY - 12, skX + 9.5, skY - 4);
    ctx.lineTo(skX + 9.5, skY - 2);
    ctx.quadraticCurveTo(skX, skY - 7, skX - 9.5, skY - 2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // ---- Visible Pirate Crew Silhouettes standing on deck ----
    const crewXs = [-32, -8, 18, 38];
    for (let i = 0; i < crewCount; i++) {
      const cx = crewXs[i];
      const bobC = Math.sin(time * 4.2 + i * 1.4 + x * 0.02) * 1.6;
      const cy = -20 + bobC;
      // Cloak/torso
      ctx.fillStyle = isGhost ? '#0f766e' : i % 2 === 0 ? '#7f1d1d' : '#1e293b';
      ctx.fillRect(cx - 4.5, cy - 13, 9, 13);
      // Head
      ctx.fillStyle = isGhost ? '#99f6e4' : '#f1c27d';
      ctx.beginPath();
      ctx.arc(cx, cy - 17, 4.2, 0, Math.PI * 2);
      ctx.fill();
      // Bandana / tricorn hat
      ctx.fillStyle = isGhost ? '#134e4a' : i === 0 ? '#0f172a' : '#b91c1c';
      ctx.beginPath();
      ctx.moveTo(cx - 5.5, cy - 18.5);
      ctx.lineTo(cx + 5.5, cy - 18.5);
      ctx.lineTo(cx + (i === 0 ? 4 : 3), cy - 23);
      ctx.lineTo(cx - (i === 0 ? 4 : 3), cy - 22.5);
      ctx.closePath();
      ctx.fill();
      // Raised cutlass gleaming in their hand
      ctx.strokeStyle = isGhost ? '#5eead4' : '#e2e8f0';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cx + 4, cy - 9);
      ctx.lineTo(cx + 11, cy - 19 - Math.sin(time * 5 + i) * 3);
      ctx.stroke();
    }

    // ---- Raised Stern Captain's Cabin (Quarterdeck) ----
    const cabinG = ctx.createLinearGradient(-hw, -48, -hw + 52, -16);
    if (isGhost) {
      cabinG.addColorStop(0, '#134e4a');
      cabinG.addColorStop(1, '#042f2e');
    } else {
      cabinG.addColorStop(0, '#451a03');
      cabinG.addColorStop(0.5, '#2b0f0a');
      cabinG.addColorStop(1, '#120504');
    }
    ctx.fillStyle = cabinG;
    ctx.strokeStyle = '#09090b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-hw + 4, -44);
    ctx.lineTo(-hw + 48, -36);
    ctx.lineTo(-hw + 54, -18);
    ctx.lineTo(-hw, -18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Ornate roof trim & glowing stern windows
    ctx.fillStyle = isGhost ? '#2dd4bf' : '#b45309';
    ctx.fillRect(-hw + 2, -46, 48, 3.5);
    for (let wi = 0; wi < 3; wi++) {
      const wx = -hw + 12 + wi * 11;
      const wy = -33 + wi * 1.5;
      ctx.fillStyle = isGhost ? '#5eead4' : '#fb923c';
      ctx.fillRect(wx, wy, 7, 8);
      ctx.strokeStyle = '#09090b';
      ctx.lineWidth = 1;
      ctx.strokeRect(wx, wy, 7, 8);
    }

    // ---- Bowsprit & Carved Skeleton Figurehead ----
    ctx.strokeStyle = isGhost ? '#115e59' : '#3b1f14';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(hw - 12, -20);
    ctx.lineTo(hw + 46, -40);
    ctx.stroke();
    // Carved bone figurehead on prow
    ctx.fillStyle = isGhost ? '#99f6e4' : '#e5e7eb';
    ctx.beginPath();
    ctx.arc(hw + 16, -21, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = isGhost ? '#042f2e' : '#7f1d1d';
    ctx.fillRect(hw + 14, -22, 2, 2);
    ctx.fillRect(hw + 18, -22, 2, 2);
    // Sharp iron ram blade below prow
    ctx.fillStyle = isGhost ? '#14b8a6' : '#475569';
    ctx.beginPath();
    ctx.moveTo(hw + 2, -6);
    ctx.lineTo(hw + 28, -2);
    ctx.lineTo(hw + 6, 8);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#09090b';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // ---- Main Armored Dark-Oak Galleon Hull ----
    const hullG = ctx.createLinearGradient(0, -24, 0, 20);
    if (isGhost) {
      hullG.addColorStop(0, '#115e59');
      hullG.addColorStop(0.45, '#0f2f2b');
      hullG.addColorStop(1, '#042f2e');
    } else {
      hullG.addColorStop(0, '#5a2315');
      hullG.addColorStop(0.42, '#34110b');
      hullG.addColorStop(1, '#140605');
    }
    ctx.fillStyle = hullG;
    ctx.beginPath();
    ctx.moveTo(-hw, -22);
    ctx.lineTo(-hw + 48, -18);
    ctx.lineTo(hw - 4, -20);
    ctx.lineTo(hw + 14, -26);
    ctx.quadraticCurveTo(hw + 10, 4, hw - 18, 19);
    ctx.lineTo(-hw + 16, 19);
    ctx.quadraticCurveTo(-hw - 4, 5, -hw, -22);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = isGhost ? '#5eead4' : '#090202';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Horizontal wood plank lines & iron rivets
    ctx.strokeStyle = isGhost ? 'rgba(94,234,212,0.22)' : 'rgba(12,6,4,0.6)';
    ctx.lineWidth = 1.2;
    for (const py of [-11, -2, 7]) {
      ctx.beginPath();
      ctx.moveTo(-hw + 8, py);
      ctx.lineTo(hw - 6, py);
      ctx.stroke();
    }
    // Iron-clad armor belt & upper gunwale rail
    ctx.fillStyle = isGhost ? '#0d9488' : '#334155';
    ctx.fillRect(-hw + 10, -20, hw * 2 - 8, 4.5);
    ctx.fillStyle = isGhost ? '#ccfbf1' : '#94a3b8';
    for (let rx = -hw + 18; rx <= hw - 8; rx += 20) {
      ctx.fillRect(rx, -18.5, 2, 2);
    }

    // 3 Heavy Cannon Ports with glowing ember + optional muzzle blast
    for (let ci = 0; ci < 3; ci++) {
      const cx = -34 + ci * 36;
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(cx - 5.5, -8, 11, 8);
      ctx.fillStyle = isGhost ? '#5eead4' : '#fb923c';
      ctx.fillRect(cx - 2.5, -5, 5, 3);
      // Iron cannon barrel peeking out
      ctx.fillStyle = '#475569';
      ctx.fillRect(cx + 2, -6.5, 6, 4.5);
    }
    if (muzzleFlash > 0) {
      const mf = Math.min(1, muzzleFlash / 0.22);
      const mg = ctx.createRadialGradient(hw + 6, -5, 2, hw + 6, -5, 30 * mf);
      mg.addColorStop(0, '#ffffff');
      mg.addColorStop(0.35, isGhost ? '#5eead4' : '#fde047');
      mg.addColorStop(0.7, isGhost ? '#0d9488' : '#f97316');
      mg.addColorStop(1, 'rgba(249,115,22,0)');
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.arc(hw + 6, -5, 30 * mf, 0, Math.PI * 2);
      ctx.fill();
    }

    // Dynamic Wooden Boarding Plank jutting forward during "¡ABORDAJE!"
    if (boarding) {
      ctx.save();
      ctx.translate(hw - 12, -16);
      ctx.rotate(0.28);
      roundRect(ctx, 0, -3, 46, 7, 1, isGhost ? '#115e59' : '#78350f', '#09090b', 1.4);
      ctx.fillStyle = isGhost ? '#5eead4' : '#d97706';
      for (let bx = 8; bx < 42; bx += 9) ctx.fillRect(bx, -2, 2, 5);
      ctx.restore();
    }

    // Glowing Stern Lantern & Mast Pennant
    drawSternLantern(-hw + 3, -49, isGhost ? '#5eead4' : '#f97316', 28);
    drawPennant(-5, -146, isGhost ? '#0f766e' : '#09090b', isGhost ? '#5eead4' : '#ef4444', 30);

    // Bow foam splash
    ctx.fillStyle = 'rgba(240,249,255,0.72)';
    ctx.beginPath();
    ctx.ellipse(hw + 4, 15, 20 + spd * 10, 5.5, -0.18, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
    return;
  }

  // ============ PLAYER SHIPS (TIERS 1, 2, 3) ============
  const hw = 48 + tier * 15;
  const mastH = 88 + tier * 14;
  const hullTop =
    tier === 3 ? '#fef3c7' : tier === 2 ? '#f8fafc' : '#92400e';
  const hullMid =
    tier === 3 ? '#b45309' : tier === 2 ? '#c28b52' : def.color;
  const hullDark =
    tier === 3 ? '#451a03' : tier === 2 ? '#5c3a21' : '#3b1e0a';
  const trimCol =
    tier === 3 ? '#fbbf24' : tier === 2 ? '#fb923c' : '#d97706';

  // Aft rudder fin peeking behind hull
  ctx.fillStyle = hullDark;
  ctx.fillRect(-hw - 8, 0, 10, 16);

  // Quarterdeck / aft cabin (tiers 2 & 3)
  if (tier >= 2) {
    const cabW = tier === 3 ? 46 : 36;
    const cabH = tier === 3 ? 28 : 22;
    roundRect(ctx, -hw + 4, -14 - cabH, cabW, cabH, 3, hullTop, '#1e293b', 1.6);
    // Warm roof trim
    ctx.fillStyle = tier === 3 ? '#dc2626' : '#ea580c';
    ctx.fillRect(-hw + 2, -14 - cabH - 4, cabW + 4, 6);
    // Glowing cabin portholes
    for (let px = 0; px < (tier === 3 ? 2 : 1); px++) {
      ctx.fillStyle = '#fde047';
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(-hw + 16 + px * 18, -14 - cabH * 0.48, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // Secondary rear mast for Thousand Sunny (tier 3)
  if (tier === 3) {
    roundRect(ctx, -hw + 32, -88, 6, 68, 2, '#5c3a21', '#0f172a', 1.2);
    ctx.fillStyle = '#fef9c3';
    ctx.beginPath();
    ctx.moveTo(-hw + 36, -82);
    ctx.quadraticCurveTo(-hw + 64 + spd * 6, -58, -hw + 36, -34);
    ctx.quadraticCurveTo(-hw + 44, -58, -hw + 36, -82);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    drawPennant(-hw + 34, -90, '#16a34a', '#fde047', 18);
  }

  // Curved planked wooden hull
  const hullG = ctx.createLinearGradient(0, -18, 0, 18);
  hullG.addColorStop(0, hullTop);
  hullG.addColorStop(0.35, hullMid);
  hullG.addColorStop(1, hullDark);
  ctx.fillStyle = hullG;
  ctx.beginPath();
  ctx.moveTo(-hw - 4, -18);
  ctx.quadraticCurveTo(-hw, -16, -hw + 12, -16);
  ctx.lineTo(hw - 4, -16);
  ctx.quadraticCurveTo(hw + 16, -20, hw + 22, -26);
  ctx.quadraticCurveTo(hw + 8, 6, hw - 16, 18);
  ctx.lineTo(-hw + 14, 18);
  ctx.quadraticCurveTo(-hw - 2, 6, -hw - 4, -18);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#1e1008';
  ctx.lineWidth = 2.2;
  ctx.stroke();

  // Horizontal hull strakes / plank lines
  ctx.strokeStyle = 'rgba(20,10,4,0.35)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-hw + 6, -4);
  ctx.lineTo(hw + 2, -4);
  ctx.moveTo(-hw + 10, 7);
  ctx.lineTo(hw - 8, 7);
  ctx.stroke();

  // Decorative gunwale rail trim & grass deck strip on Sunny
  ctx.fillStyle = tier === 3 ? '#22c55e' : trimCol;
  ctx.fillRect(-hw + 6, -18, hw * 2 - 4, 4);
  if (tier === 3) {
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(-hw + 6, -14, hw * 2 - 4, 2.5);
  }

  // Brass-rimmed cannon ports along side
  const cannonCount = tier === 3 ? 3 : tier === 2 ? 2 : 1;
  for (let i = 0; i < cannonCount; i++) {
    const cx = -16 + i * 24;
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(cx, -2, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Iconic Bowsprit & Figureheads!
  ctx.strokeStyle = '#5c3a21';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(hw + 4, -18);
  ctx.lineTo(hw + 32, -32);
  ctx.stroke();

  if (tier === 2) {
    // Going Merry white ram figurehead with curved gold horns
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(hw + 16, -24, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(hw + 12, -26, 6, -Math.PI * 0.9, Math.PI * 0.35);
    ctx.stroke();
  } else if (tier === 3) {
    // Thousand Sunny Golden Lion Mane figurehead
    const maneX = hw + 18;
    const maneY = -24;
    ctx.fillStyle = '#f59e0b';
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 1.4;
    for (let p = 0; p < 10; p++) {
      const ang = (p * Math.PI * 2) / 10;
      ctx.beginPath();
      ctx.arc(maneX + Math.cos(ang) * 9, maneY + Math.sin(ang) * 9, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(maneX, maneY, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#78350f';
    ctx.fillRect(maneX + 1, maneY - 2, 2.5, 2.5);
    ctx.fillRect(maneX + 4, maneY + 1, 3, 2);
  }

  // Main mast + rope rigging + ratlines
  roundRect(ctx, -4, -16 - mastH, 8, mastH + 2, 2, '#6b4226', '#1e1008', 1.4);
  ctx.strokeStyle = 'rgba(241,230,205,0.52)';
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(0, -mastH - 4);
  ctx.lineTo(hw + 28, -30);
  ctx.moveTo(0, -mastH - 4);
  ctx.lineTo(-hw + 4, -18);
  ctx.moveTo(-2, -mastH + 14);
  ctx.lineTo(-22, -16);
  ctx.stroke();
  // Ratline rungs
  ctx.strokeStyle = 'rgba(241,230,205,0.34)';
  ctx.lineWidth = 1;
  for (let ry = -28; ry > -mastH + 22; ry -= 12) {
    const t = (ry + 16) / (-mastH + 30);
    ctx.beginPath();
    ctx.moveTo(-22 * (1 - t * 0.8), ry);
    ctx.lineTo(0, ry);
    ctx.stroke();
  }

  // Crow's nest lookout basket
  roundRect(ctx, -11, -mastH + 2, 22, 9, 2, '#8b5a2b', '#1e1008', 1.3);
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(-10, -mastH + 2, 20, 2);

  // Wooden horizontal yardarms + richly shaded billowing cream sail
  const billow = 46 + tier * 9 + spd * 14;
  const sailTopY = -mastH + 14;
  const sailBotY = -28;
  const sailG = ctx.createLinearGradient(0, sailTopY, billow, sailBotY);
  sailG.addColorStop(0, '#fffdf7');
  sailG.addColorStop(0.55, '#f5ebcf');
  sailG.addColorStop(1, '#d8c398');
  ctx.fillStyle = sailG;
  ctx.beginPath();
  ctx.moveTo(0, sailTopY);
  ctx.quadraticCurveTo(billow, (sailTopY + sailBotY) * 0.5, 0, sailBotY);
  ctx.quadraticCurveTo(billow * 0.25, (sailTopY + sailBotY) * 0.5, 0, sailTopY);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#3f2e1e';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Horizontal sewn sail seams
  ctx.strokeStyle = 'rgba(120,90,52,0.32)';
  ctx.lineWidth = 1.1;
  [0.28, 0.52, 0.76].forEach((f) => {
    const sy = sailTopY + (sailBotY - sailTopY) * f;
    ctx.beginPath();
    ctx.moveTo(billow * 0.14 * Math.sin(f * Math.PI), sy);
    ctx.quadraticCurveTo(billow * 0.55, sy + 2, billow * 0.7 * Math.sin(f * Math.PI), sy);
    ctx.stroke();
  });

  // Sail Jolly emblem (golden sun/skull)
  const emX = billow * 0.42;
  const emY = (sailTopY + sailBotY) * 0.5;
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(emX, emY, 6 + tier, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fbbf24';
  ctx.beginPath();
  ctx.arc(emX, emY, 3 + tier * 0.5, 0, Math.PI * 2);
  ctx.fill();

  // Fluttering top mast pennant & warm stern lantern
  drawPennant(0, -16 - mastH - 4, tier === 3 ? '#dc2626' : '#0284c7', '#fde047', 26 + tier * 4);
  drawSternLantern(-hw + 2, -26 - (tier >= 2 ? 12 : 0), '#fde047', 28);

  // Bow wave foam splash curling right against the prow when moving!
  if (spd > 0.08) {
    ctx.fillStyle = `rgba(240,249,255,${0.5 + spd * 0.45})`;
    ctx.beginPath();
    ctx.arc(hw + 14, 6 - spd * 4, 5 + spd * 8, Math.PI * 0.85, Math.PI * 2.1);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(hw + 22, 10 - spd * 2, 3 + spd * 5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Front bow cannon barrel
  roundRect(ctx, hw - 18, -9, 20, 7, 2, '#1f2937', '#fbbf24', 1.2);
  ctx.restore();
}

interface SeaKingPalette {
  dorsal: string;
  mid: string;
  flank: string;
  belly: string;
  bellyShadow: string;
  finBase: string;
  finTip: string;
  finBone: string;
  horn: string;
  hornTip: string;
  iris: string;
  irisGlow: string;
  pore: string;
  name: string;
}

const SEA_KING_PALETTES: Record<string, SeaKingPalette> = {
  mar_1: {
    // Deep-Teal Classic Leviathan
    dorsal: '#0d2633', mid: '#144454', flank: '#1f6470', belly: '#b7c7c2', bellyShadow: '#5b7273',
    finBase: '#113c48', finTip: '#3b8c8e', finBone: '#88b3a8', horn: '#36312a', hornTip: '#c7b897',
    iris: '#e2c044', irisGlow: '#f5d76e', pore: '#67e8f9', name: 'LEVIATÁN DEL ESTE',
  },
  mar_2: {
    // Storm-Slate Kraken Serpent
    dorsal: '#161f2e', mid: '#26384d', flank: '#39526b', belly: '#b5c2cc', bellyShadow: '#5e6f80',
    finBase: '#1f2e40', finTip: '#53738f', finBone: '#9eb4c4', horn: '#2e3338', hornTip: '#b8c4cc',
    iris: '#7dd3fc', irisGlow: '#bae6fd', pore: '#7dd3fc', name: 'SERPIENTE DE TORMENTA',
  },
  mar_3: {
    // Abyssal Emerald Moray King
    dorsal: '#0d211d', mid: '#163d34', flank: '#225e4f', belly: '#aebda9', bellyShadow: '#536958',
    finBase: '#103028', finTip: '#367d64', finBone: '#7eaa8d', horn: '#332f25', hornTip: '#c4ba91',
    iris: '#a3e635', irisGlow: '#d9f99d', pore: '#6ee7b7', name: 'MORENA ABISAL',
  },
  mar_4: {
    // Sun-Bleached Crimson Reef Drake
    dorsal: '#2b1214', mid: '#542023', flank: '#7d3434', belly: '#cfb9a5', bellyShadow: '#78574b',
    finBase: '#3d1517', finTip: '#a3443c', finBone: '#d6a48e', horn: '#302420', hornTip: '#d1be9f',
    iris: '#fbbf24', irisGlow: '#fde68a', pore: '#fda4af', name: 'DRACO DE ARRECIFE',
  },
  mar_5: {
    // Sky-Azure Glacial Serpent
    dorsal: '#10243d', mid: '#1f446b', flank: '#336b99', belly: '#cddde8', bellyShadow: '#6e8fa8',
    finBase: '#193757', finTip: '#64a2cc', finBone: '#bed9eb', horn: '#283645', hornTip: '#d6e7f2',
    iris: '#38bdf8', irisGlow: '#e0f2fe', pore: '#bae6fd', name: 'SIERPE GLACIAL',
  },
  mar_6: {
    // Obsidian-Gold Emperor Sea King
    dorsal: '#141219', mid: '#262030', flank: '#3c324a', belly: '#c4b89d', bellyShadow: '#665b4a',
    finBase: '#1f1829', finTip: '#7a5930', finBone: '#d4b46a', horn: '#241e18', hornTip: '#e6c87a',
    iris: '#f59e0b', irisGlow: '#fef08a', pore: '#fbbf24', name: 'EMPERADOR ABISAL',
  },
};

function drawSeaKingFoamRing(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  time: number,
  phase: number,
  aggro: boolean
) {
  ctx.save();
  // Dark abyssal water hole shadow where body breaks surface
  const pit = ctx.createRadialGradient(cx, cy + 4, rx * 0.15, cx, cy + 4, rx * 1.25);
  pit.addColorStop(0, 'rgba(3,14,24,0.68)');
  pit.addColorStop(0.65, 'rgba(7,34,54,0.34)');
  pit.addColorStop(1, 'rgba(7,34,54,0)');
  ctx.fillStyle = pit;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 5, rx * 1.28, 13, 0, 0, Math.PI * 2);
  ctx.fill();

  // Concentric expanding ripple lines
  const speed = aggro ? 2.4 : 1.3;
  for (let r = 0; r < 2; r++) {
    const p = ((time * speed + phase + r * 0.5) % 1);
    const rr = rx * (0.85 + p * 0.72);
    ctx.strokeStyle = `rgba(215,244,255,${(1 - p) * (aggro ? 0.55 : 0.34)})`;
    ctx.lineWidth = 1.6 - p * 0.7;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 3, rr, 6 + p * 5, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Churning sea-foam crest arcs
  const lobes = 7;
  for (let i = 0; i < lobes; i++) {
    const t = i / (lobes - 1);
    const lx = cx - rx * 0.92 + t * rx * 1.84;
    const waveY = Math.sin(time * (aggro ? 6.5 : 3.4) + i * 1.7 + phase * 6) * (aggro ? 4.2 : 2.4);
    const fr = (5.5 + Math.sin(i * 2.3 + phase) * 2.5) * (aggro ? 1.25 : 1);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(232,248,255,0.72)' : 'rgba(173,225,244,0.5)';
    ctx.beginPath();
    ctx.ellipse(lx, cy + waveY, fr * 1.65, fr * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawCurvedFang(
  ctx: CanvasRenderingContext2D,
  bx: number,
  by: number,
  tipX: number,
  tipY: number,
  halfW: number,
  hitFlash: boolean
) {
  const dx = tipX - bx;
  const dy = tipY - by;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const cpx = (bx + tipX) * 0.5 - nx * (halfW * 0.48);
  const cpy = (by + tipY) * 0.5 - ny * (halfW * 0.48);
  const g = ctx.createLinearGradient(bx, by, tipX, tipY);
  if (hitFlash) {
    g.addColorStop(0, '#ffffff');
    g.addColorStop(1, '#fef9c3');
  } else {
    g.addColorStop(0, '#9c8d72');
    g.addColorStop(0.28, '#e8dfcd');
    g.addColorStop(0.75, '#f9f6ee');
    g.addColorStop(1, '#ffffff');
  }
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(bx + nx * halfW, by + ny * halfW);
  ctx.quadraticCurveTo(cpx + nx * halfW * 0.35, cpy + ny * halfW * 0.35, tipX, tipY);
  ctx.quadraticCurveTo(cpx - nx * halfW * 0.25, cpy - ny * halfW * 0.25, bx - nx * halfW, by - ny * halfW);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(20,16,12,0.55)';
  ctx.lineWidth = 0.85;
  ctx.stroke();
}

function drawScalesBand(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  rows: number,
  cols: number,
  rot: number,
  color: string
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.05;
  for (let r = 0; r < rows; r++) {
    const fy = -ry * 0.72 + (r / Math.max(1, rows - 1)) * (ry * 1.12);
    const stagger = (r % 2) * (rx / cols) * 0.52;
    for (let c = 0; c < cols; c++) {
      const fx = -rx * 0.78 + (c / Math.max(1, cols - 1)) * (rx * 1.56) + stagger;
      if ((fx * fx) / (rx * rx) + (fy * fy) / (ry * ry) > 0.82) continue;
      ctx.beginPath();
      ctx.arc(fx, fy, 7.2, 0.18 * Math.PI, 0.82 * Math.PI);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawBreachingCoil(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  spanW: number,
  archH: number,
  thick: number,
  pal: SeaKingPalette,
  time: number,
  phase: number,
  opts: { aggro: boolean; hitFlash: boolean; enraged: boolean; spineCount: number }
) {
  const sway = Math.sin(time * (opts.aggro ? 3.8 : 2.1) + phase) * (opts.aggro ? 9 : 5);
  const peakY = baseY - archH + sway;
  const xL = cx - spanW * 0.5;
  const xR = cx + spanW * 0.5;

  // Jagged webbed dorsal spines along the crest of the coil
  ctx.save();
  const spinePts: Array<{ x: number; y: number; h: number; ang: number }> = [];
  for (let i = 0; i < opts.spineCount; i++) {
    const t = 0.16 + (i / Math.max(1, opts.spineCount - 1)) * 0.68;
    const mt = 1 - t;
    const px = mt * mt * xL + 2 * mt * t * cx + t * t * xR;
    const py = mt * mt * (baseY + 8) + 2 * mt * t * (peakY - archH * 0.18) + t * t * (baseY + 8);
    const tx = 2 * mt * (cx - xL) + 2 * t * (xR - cx);
    const ty = 2 * mt * (peakY - archH * 0.18 - (baseY + 8)) + 2 * t * (baseY + 8 - (peakY - archH * 0.18));
    const tLen = Math.hypot(tx, ty) || 1;
    // Outward normal (upward)
    const nx = ty / tLen;
    const ny = -tx / tLen;
    const sign = ny < 0 ? 1 : -1;
    const sh = (18 + Math.sin(t * Math.PI) * 26) * (opts.enraged && opts.aggro ? 1.18 : 1);
    spinePts.push({ x: px, y: py, h: sh, ang: Math.atan2(ny * sign, nx * sign) });
  }

  // Webbed translucent fin membrane connecting spines
  if (spinePts.length >= 2) {
    const memGrad = ctx.createLinearGradient(cx, peakY - 40, cx, peakY + 12);
    if (opts.hitFlash) {
      memGrad.addColorStop(0, '#ffffff');
      memGrad.addColorStop(1, '#e0f2fe');
    } else if (opts.enraged && opts.aggro) {
      memGrad.addColorStop(0, '#b91c1c');
      memGrad.addColorStop(0.55, '#7f1d1d');
      memGrad.addColorStop(1, pal.finBase);
    } else {
      memGrad.addColorStop(0, pal.finTip);
      memGrad.addColorStop(1, pal.finBase);
    }
    ctx.fillStyle = memGrad;
    ctx.beginPath();
    ctx.moveTo(spinePts[0].x - 6, spinePts[0].y + 8);
    for (let i = 0; i < spinePts.length; i++) {
      const sp = spinePts[i];
      const tipX = sp.x + Math.cos(sp.ang) * sp.h - 4;
      const tipY = sp.y + Math.sin(sp.ang) * sp.h;
      ctx.lineTo(tipX, tipY);
      if (i < spinePts.length - 1) {
        const next = spinePts[i + 1];
        const mx = (sp.x + next.x) * 0.5;
        const my = (sp.y + next.y) * 0.5;
        ctx.quadraticCurveTo(mx, my - Math.min(sp.h, next.h) * 0.34, next.x + Math.cos(next.ang) * next.h - 4, next.y + Math.sin(next.ang) * next.h);
      }
    }
    const lastSp = spinePts[spinePts.length - 1];
    ctx.lineTo(lastSp.x + 8, lastSp.y + 8);
    ctx.closePath();
    ctx.globalAlpha = 0.9;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(6,16,24,0.65)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Bone rays inside the fin membrane
    ctx.strokeStyle = opts.hitFlash ? '#fef08a' : opts.enraged && opts.aggro ? '#f59e0b' : pal.finBone;
    ctx.lineWidth = 1.8;
    for (const sp of spinePts) {
      ctx.beginPath();
      ctx.moveTo(sp.x, sp.y + 6);
      ctx.lineTo(sp.x + Math.cos(sp.ang) * (sp.h - 1) - 4, sp.y + Math.sin(sp.ang) * (sp.h - 1));
      ctx.stroke();
    }
  }

  // Main muscular arch body path
  const bodyGrad = ctx.createLinearGradient(cx, peakY - thick * 0.35, cx, baseY + 12);
  if (opts.hitFlash) {
    bodyGrad.addColorStop(0, '#ffffff');
    bodyGrad.addColorStop(1, '#dbeafe');
  } else {
    bodyGrad.addColorStop(0, opts.enraged && opts.aggro ? '#3d1519' : pal.dorsal);
    bodyGrad.addColorStop(0.32, opts.enraged && opts.aggro ? '#5e2329' : pal.mid);
    bodyGrad.addColorStop(0.68, pal.flank);
    bodyGrad.addColorStop(1, '#092230');
  }

  ctx.beginPath();
  ctx.moveTo(xL - thick * 0.36, baseY + 14);
  ctx.bezierCurveTo(xL - thick * 0.25, peakY - 12, xR + thick * 0.25, peakY - 12, xR + thick * 0.36, baseY + 14);
  ctx.lineTo(xR - thick * 0.42, baseY + 14);
  ctx.bezierCurveTo(xR - thick * 0.35, peakY + thick * 0.92, xL + thick * 0.35, peakY + thick * 0.92, xL + thick * 0.42, baseY + 14);
  ctx.closePath();
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  // Clip inner shading, scales, ventral belly plates & wet specular highlight
  ctx.save();
  ctx.clip();

  // Curved pale ventral underbelly along bottom arch edge
  ctx.strokeStyle = opts.hitFlash ? '#ffffff' : pal.belly;
  ctx.lineWidth = thick * 0.38;
  ctx.beginPath();
  ctx.moveTo(xL + thick * 0.36, baseY + 16);
  ctx.bezierCurveTo(xL + thick * 0.3, peakY + thick * 0.85, xR - thick * 0.3, peakY + thick * 0.85, xR - thick * 0.36, baseY + 16);
  ctx.stroke();

  // Belly plate seams
  ctx.strokeStyle = 'rgba(15,28,36,0.45)';
  ctx.lineWidth = 1.4;
  for (let i = 1; i < 8; i++) {
    const px = xL + (i / 8) * spanW;
    ctx.beginPath();
    ctx.moveTo(px, peakY + thick * 0.22);
    ctx.lineTo(px + (i - 4) * 2, baseY + 14);
    ctx.stroke();
  }

  // Overlapping scale texture along flanks
  drawScalesBand(
    ctx,
    cx,
    peakY + thick * 0.25,
    spanW * 0.46,
    archH * 0.55,
    4,
    7,
    0,
    opts.hitFlash ? 'rgba(255,255,255,0.45)' : 'rgba(6,22,30,0.34)'
  );

  // Subtle dorsal rim highlight (wet sunlit ocean skin)
  ctx.strokeStyle = opts.enraged && opts.aggro ? 'rgba(251,146,60,0.46)' : 'rgba(196,238,255,0.38)';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(xL - thick * 0.16, baseY + 6);
  ctx.bezierCurveTo(xL - thick * 0.12, peakY - 4, xR + thick * 0.12, peakY - 4, xR + thick * 0.16, baseY + 6);
  ctx.stroke();

  // Faint bioluminescent lateral pores
  for (let i = 0; i < 5; i++) {
    const t = 0.18 + i * 0.16;
    const mt = 1 - t;
    const px = mt * mt * xL + 2 * mt * t * cx + t * t * xR;
    const py = peakY + thick * 0.26 + Math.pow((t - 0.5) * 2, 2) * (archH * 0.55);
    const glow = ctx.createRadialGradient(px, py, 0.5, px, py, opts.aggro ? 7 : 5);
    glow.addColorStop(0, opts.enraged && opts.aggro ? '#fde047' : pal.pore);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(px, py, opts.aggro ? 7 : 5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Deep shadow along waterline
  const waterShade = ctx.createLinearGradient(cx, baseY - 18, cx, baseY + 14);
  waterShade.addColorStop(0, 'rgba(0,0,0,0)');
  waterShade.addColorStop(1, 'rgba(4,18,30,0.72)');
  ctx.fillStyle = waterShade;
  ctx.fillRect(xL - thick, baseY - 18, spanW + thick * 2, 34);
  ctx.restore();

  // Crisp silhouette outline
  ctx.strokeStyle = opts.enraged && opts.aggro ? 'rgba(185,28,28,0.85)' : 'rgba(5,16,24,0.82)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(xL - thick * 0.36, baseY + 14);
  ctx.bezierCurveTo(xL - thick * 0.25, peakY - 12, xR + thick * 0.25, peakY - 12, xR + thick * 0.36, baseY + 14);
  ctx.stroke();

  ctx.restore();
}

export function drawSeaKing(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  hp: number,
  maxHp: number,
  time: number,
  opts?: {
    aggro?: boolean;
    hitFlash?: boolean;
    enraged?: boolean;
    dir?: number;
    variant?: string;
    attackAnim?: 'idle' | 'roar' | 'bite' | 'wave';
  }
) {
  const aggro = Boolean(opts?.aggro);
  const hitFlash = Boolean(opts?.hitFlash);
  const enraged = Boolean(opts?.enraged || hp / Math.max(1, maxHp) < 0.5);
  const dir = opts?.dir && opts.dir < 0 ? -1 : 1;
  const attackAnim = opts?.attackAnim || 'idle';
  const pal = SEA_KING_PALETTES[opts?.variant || 'mar_1'] || SEA_KING_PALETTES.mar_1;

  const swaySpeed = enraged && aggro ? 4.4 : aggro ? 3.2 : 1.9;
  const breathe = Math.sin(time * swaySpeed);
  const headBob = breathe * (aggro ? 8 : 5) + (attackAnim === 'roar' ? -18 : attackAnim === 'bite' ? 12 : 0);
  const headLunge = attackAnim === 'bite' ? 34 : attackAnim === 'wave' ? 14 : 0;
  const jawOpen =
    attackAnim === 'roar'
      ? 0.62
      : attackAnim === 'bite'
        ? 0.72
        : attackAnim === 'wave'
          ? 0.5
          : aggro
            ? 0.3 + Math.sin(time * 4.5) * 0.08
            : 0.1 + Math.sin(time * 1.8) * 0.04;

  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));

  // Flipped body layer (faces dir: 1 right, -1 left)
  ctx.save();
  ctx.scale(dir, 1);

  // Subtle deep-sea mist / crimson enraged heat aura
  const auraR = aggro ? (enraged ? 185 : 155) : 130;
  const aura = ctx.createRadialGradient(-10, -82, 22, -10, -82, auraR);
  if (aggro && enraged) {
    aura.addColorStop(0, 'rgba(220,38,38,0.34)');
    aura.addColorStop(0.55, 'rgba(127,29,29,0.16)');
    aura.addColorStop(1, 'rgba(0,0,0,0)');
  } else if (aggro) {
    aura.addColorStop(0, 'rgba(249,115,22,0.22)');
    aura.addColorStop(0.6, 'rgba(14,116,144,0.12)');
    aura.addColorStop(1, 'rgba(0,0,0,0)');
  } else {
    aura.addColorStop(0, 'rgba(56,189,248,0.16)');
    aura.addColorStop(1, 'rgba(0,0,0,0)');
  }
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(-10, -82, auraR, 0, Math.PI * 2);
  ctx.fill();

  // Dark subsurface submerged body shadow below waterline
  ctx.save();
  ctx.fillStyle = 'rgba(2,14,24,0.44)';
  ctx.beginPath();
  ctx.ellipse(-65, 16, 175, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Far caudal fluke tail fin rising behind the rear coil
  const tailSway = Math.sin(time * (swaySpeed * 0.95) + 2.4) * 14;
  ctx.save();
  ctx.translate(-228, -8 + tailSway * 0.25);
  ctx.rotate(-0.18 + Math.sin(time * swaySpeed + 2.1) * 0.14);
  const tailGrad = ctx.createLinearGradient(0, -10, -56, -86);
  if (hitFlash) {
    tailGrad.addColorStop(0, '#ffffff');
    tailGrad.addColorStop(1, '#dbeafe');
  } else {
    tailGrad.addColorStop(0, pal.dorsal);
    tailGrad.addColorStop(0.55, enraged && aggro ? '#991b1b' : pal.finTip);
    tailGrad.addColorStop(1, enraged && aggro ? '#7f1d1d' : pal.finBase);
  }
  ctx.fillStyle = tailGrad;
  ctx.beginPath();
  ctx.moveTo(16, 14);
  ctx.bezierCurveTo(10, -28, -14, -64, -46, -90 + tailSway * 0.5);
  ctx.quadraticCurveTo(-22, -48, -32, -32);
  ctx.quadraticCurveTo(-50, -34, -64, -22 + tailSway * 0.35);
  ctx.quadraticCurveTo(-30, -4, -12, 18);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(5,16,24,0.75)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  // Tail bone rays
  ctx.strokeStyle = enraged && aggro ? '#f59e0b' : pal.finBone;
  ctx.lineWidth = 1.3;
  [[-40, -82], [-28, -56], [-48, -30], [-56, -20]].forEach(([tx, ty]) => {
    ctx.beginPath();
    ctx.moveTo(-2, 6);
    ctx.lineTo(tx, ty + tailSway * 0.32);
    ctx.stroke();
  });
  ctx.restore();

  // Rear & middle continuous breaching serpent coils
  drawBreachingCoil(ctx, -162, 4, 88, 52, 26, pal, time, 2.2, { aggro, hitFlash, enraged, spineCount: 4 });
  drawBreachingCoil(ctx, -84, 5, 108, 72, 34, pal, time, 1.0, { aggro, hitFlash, enraged, spineCount: 5 });

  // Sweeping muscular NECK rising continuously from water up to skull
  const neckBaseX = -16;
  const headX = 30 + headLunge;
  const headY = -124 + headBob;

  // Neck dorsal spine frill (swept back bone rays + webbing)
  ctx.save();
  const neckSpines: Array<{ x: number; y: number; len: number; ang: number }> = [
    { x: -48, y: -12, len: 26, ang: -2.65 },
    { x: -40, y: -40, len: 34, ang: -2.55 },
    { x: -30, y: -70, len: 42, ang: -2.42 },
    { x: -17, y: -99, len: 46, ang: -2.32 },
    { x: -2, y: -124 + headBob * 0.65, len: 44, ang: -2.25 },
  ];
  const nMem = ctx.createLinearGradient(-72, -135, -18, -30);
  if (hitFlash) {
    nMem.addColorStop(0, '#ffffff');
    nMem.addColorStop(1, '#dbeafe');
  } else if (enraged && aggro) {
    nMem.addColorStop(0, '#dc2626');
    nMem.addColorStop(0.6, '#7f1d1d');
    nMem.addColorStop(1, pal.finBase);
  } else {
    nMem.addColorStop(0, pal.finTip);
    nMem.addColorStop(1, pal.finBase);
  }
  ctx.fillStyle = nMem;
  ctx.beginPath();
  ctx.moveTo(-42, 4);
  for (let i = 0; i < neckSpines.length; i++) {
    const sp = neckSpines[i];
    const tx = sp.x + Math.cos(sp.ang) * sp.len;
    const ty = sp.y + Math.sin(sp.ang) * sp.len + headBob * (i * 0.14);
    ctx.lineTo(tx, ty);
    if (i < neckSpines.length - 1) {
      const nsp = neckSpines[i + 1];
      const ntx = nsp.x + Math.cos(nsp.ang) * nsp.len;
      const nty = nsp.y + Math.sin(nsp.ang) * nsp.len + headBob * ((i + 1) * 0.14);
      ctx.quadraticCurveTo((tx + ntx) * 0.5 + 10, (ty + nty) * 0.5 + 6, ntx, nty);
    }
  }
  ctx.lineTo(6, -112 + headBob * 0.85);
  ctx.closePath();
  ctx.globalAlpha = 0.92;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(5,16,24,0.68)';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  ctx.strokeStyle = hitFlash ? '#fef08a' : enraged && aggro ? '#fbbf24' : pal.finBone;
  ctx.lineWidth = 1.9;
  neckSpines.forEach((sp, i) => {
    const tx = sp.x + Math.cos(sp.ang) * (sp.len - 1);
    const ty = sp.y + Math.sin(sp.ang) * (sp.len - 1) + headBob * (i * 0.14);
    ctx.beginPath();
    ctx.moveTo(sp.x + 8, sp.y + 4 + headBob * (i * 0.1));
    ctx.lineTo(tx, ty);
    ctx.stroke();
  });
  ctx.restore();

  // Main muscular neck contour
  const neckGrad = ctx.createLinearGradient(headX - 65, headY, headX + 35, 10);
  if (hitFlash) {
    neckGrad.addColorStop(0, '#ffffff');
    neckGrad.addColorStop(1, '#dbeafe');
  } else {
    neckGrad.addColorStop(0, enraged && aggro ? '#3b1318' : pal.dorsal);
    neckGrad.addColorStop(0.42, enraged && aggro ? '#632028' : pal.mid);
    neckGrad.addColorStop(0.76, pal.flank);
    neckGrad.addColorStop(1, '#082030');
  }
  ctx.beginPath();
  ctx.moveTo(neckBaseX - 38, 16);
  ctx.bezierCurveTo(neckBaseX - 50, -56, -24 + headLunge * 0.4, headY - 22, headX - 18, headY - 30);
  ctx.lineTo(headX + 12, headY + 22);
  ctx.bezierCurveTo(headX + 8, headY + 62, neckBaseX + 34, -44, neckBaseX + 38, 16);
  ctx.closePath();
  ctx.fillStyle = neckGrad;
  ctx.fill();

  // Clip neck interior details: ventral armor scutes, scales, barnacles, scars & glow pores
  ctx.save();
  ctx.clip();

  // Pale ribbed ventral throat / belly band on front of neck
  const bellyGrad = ctx.createLinearGradient(headX - 18, headY + 20, neckBaseX + 34, 10);
  bellyGrad.addColorStop(0, hitFlash ? '#ffffff' : pal.belly);
  bellyGrad.addColorStop(0.65, hitFlash ? '#f1f5f9' : pal.bellyShadow);
  bellyGrad.addColorStop(1, 'rgba(6,24,36,0.9)');
  ctx.fillStyle = bellyGrad;
  ctx.beginPath();
  ctx.moveTo(headX - 8, headY + 20);
  ctx.bezierCurveTo(headX + 6, headY + 68, neckBaseX + 18, -32, neckBaseX + 12, 18);
  ctx.lineTo(neckBaseX + 46, 18);
  ctx.lineTo(headX + 22, headY + 20);
  ctx.closePath();
  ctx.fill();

  // Horizontal curved ventral scute ridges along throat
  ctx.strokeStyle = 'rgba(12,26,34,0.48)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 8; i++) {
    const sy = headY + 34 + i * 16;
    const sx = neckBaseX + 4 - i * 0.6 + headLunge * Math.max(0, 1 - i * 0.16);
    ctx.beginPath();
    ctx.moveTo(sx - 12, sy - 3);
    ctx.quadraticCurveTo(sx + 14, sy + 5, sx + 38, sy - 2);
    ctx.stroke();
  }

  // Overlapping diamond-arc scales along neck flank
  drawScalesBand(
    ctx,
    (neckBaseX + headX) * 0.5 - 12,
    headY * 0.5,
    38,
    72,
    7,
    5,
    0.22,
    hitFlash ? 'rgba(255,255,255,0.42)' : 'rgba(4,16,24,0.34)'
  );

  // Battle scars across the neck flank
  if (!hitFlash) {
    ctx.strokeStyle = 'rgba(218,200,185,0.42)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-22, -62);
    ctx.lineTo(4, -50);
    ctx.moveTo(-18, -56);
    ctx.lineTo(6, -45);
    ctx.stroke();
  }

  // Barnacle flecks near waterline base
  if (!hitFlash) {
    [
      [-32, -8, 3.2],
      [-26, -15, 2.4],
      [-36, -22, 2.2],
      [-14, -4, 2.8],
    ].forEach(([bx, by, br]) => {
      ctx.fillStyle = '#c9c1ad';
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#47433b';
      ctx.beginPath();
      ctx.arc(bx, by, br * 0.42, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // Wet dorsal rim specular shine
  ctx.strokeStyle = enraged && aggro ? 'rgba(252,165,165,0.46)' : 'rgba(205,242,255,0.38)';
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.moveTo(neckBaseX - 30, 0);
  ctx.bezierCurveTo(neckBaseX - 38, -52, -16 + headLunge * 0.36, headY - 14, headX - 16, headY - 22);
  ctx.stroke();

  // Bioluminescent lateral line spots along the neck
  for (let i = 0; i < 6; i++) {
    const t = i / 5;
    const lx = neckBaseX - 14 + t * (headX - neckBaseX - 8);
    const ly = -16 + t * (headY + 12);
    const g = ctx.createRadialGradient(lx, ly, 0.5, lx, ly, aggro ? 6.5 : 4.5);
    g.addColorStop(0, enraged && aggro ? '#fef08a' : pal.pore);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(lx, ly, aggro ? 6.5 : 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore(); // end neck clip

  // Outer neck contour stroke
  ctx.strokeStyle = enraged && aggro ? 'rgba(220,38,38,0.85)' : 'rgba(4,14,22,0.86)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(neckBaseX - 38, 16);
  ctx.bezierCurveTo(neckBaseX - 50, -56, -24 + headLunge * 0.4, headY - 22, headX - 18, headY - 30);
  ctx.moveTo(headX + 12, headY + 22);
  ctx.bezierCurveTo(headX + 8, headY + 62, neckBaseX + 34, -44, neckBaseX + 38, 16);
  ctx.stroke();

  // Small muscular pectoral/lateral fin emerging from lower neck
  ctx.save();
  const finFlutter = Math.sin(time * (swaySpeed * 1.4)) * 0.14;
  ctx.translate(neckBaseX + 18, -32 + headBob * 0.2);
  ctx.rotate(0.28 + finFlutter);
  const pecG = ctx.createLinearGradient(0, 0, -34, 24);
  pecG.addColorStop(0, hitFlash ? '#ffffff' : pal.finBase);
  pecG.addColorStop(1, hitFlash ? '#e0f2fe' : enraged && aggro ? '#b91c1c' : pal.finTip);
  ctx.fillStyle = pecG;
  ctx.beginPath();
  ctx.moveTo(0, -6);
  ctx.quadraticCurveTo(-24, -10, -42, 6);
  ctx.quadraticCurveTo(-28, 18, -14, 22);
  ctx.quadraticCurveTo(-6, 12, 0, 8);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(5,16,24,0.72)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.strokeStyle = pal.finBone;
  ctx.lineWidth = 1.1;
  [[-36, 4], [-26, 12], [-15, 18]].forEach(([rx, ry]) => {
    ctx.beginPath();
    ctx.moveTo(-2, 0);
    ctx.lineTo(rx, ry);
    ctx.stroke();
  });
  ctx.restore();

  // ============ SCULPTED LEVIATHAN HEAD ============
  ctx.save();
  ctx.translate(headX, headY);
  const headPitch =
    attackAnim === 'roar'
      ? -0.26
      : attackAnim === 'bite'
        ? 0.14
        : aggro
          ? 0.05 + breathe * 0.03
          : -0.02 + breathe * 0.025;
  ctx.rotate(headPitch);

  // Articulated fan-like GILL FRILL / ear crest swept back behind the skull
  ctx.save();
  const gillFlare = Math.sin(time * (aggro ? 6 : 2.8)) * 0.06 + (aggro ? 0.12 : 0);
  ctx.rotate(-gillFlare);
  const frillG = ctx.createLinearGradient(-12, -28, -74, 16);
  frillG.addColorStop(0, hitFlash ? '#ffffff' : enraged && aggro ? '#991b1b' : pal.finBase);
  frillG.addColorStop(0.6, hitFlash ? '#dbeafe' : enraged && aggro ? '#dc2626' : pal.finTip);
  frillG.addColorStop(1, 'rgba(12,32,48,0.85)');
  ctx.fillStyle = frillG;
  ctx.beginPath();
  ctx.moveTo(-8, -22);
  ctx.lineTo(-78, -50);
  ctx.quadraticCurveTo(-56, -24, -76, -12);
  ctx.quadraticCurveTo(-52, 0, -68, 18);
  ctx.quadraticCurveTo(-40, 14, -12, 18);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(5,16,24,0.75)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.strokeStyle = enraged && aggro ? '#fbbf24' : pal.finBone;
  ctx.lineWidth = 1.7;
  [[-74, -46], [-72, -12], [-64, 16]].forEach(([fx, fy]) => {
    ctx.beginPath();
    ctx.moveTo(-10, -4);
    ctx.lineTo(fx, fy);
    ctx.stroke();
  });
  ctx.restore();

  // Large curved ossified HORNS sweeping backwards from crown
  const hornG = ctx.createLinearGradient(-8, -22, -62, -78);
  hornG.addColorStop(0, hitFlash ? '#ffffff' : pal.horn);
  hornG.addColorStop(0.65, hitFlash ? '#fef08a' : pal.hornTip);
  hornG.addColorStop(1, '#fffbeb');
  ctx.fillStyle = hornG;
  ctx.beginPath();
  ctx.moveTo(-12, -26);
  ctx.bezierCurveTo(-24, -54, -46, -68, -72, -76);
  ctx.bezierCurveTo(-46, -54, -22, -38, 2, -22);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(15,12,10,0.75)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Horn growth rings
  ctx.strokeStyle = 'rgba(30,22,14,0.45)';
  ctx.lineWidth = 1.1;
  [[-16, -38, -6, -32], [-28, -50, -18, -42], [-42, -60, -34, -52]].forEach(([x1, y1, x2, y2]) => {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  });

  // Back/far upper teeth visible inside cavernous mouth
  const farJawRot = jawOpen;
  ctx.save();
  ctx.translate(-8, 12);

  // Inner cavernous crimson throat / mouth interior
  const throatGrad = ctx.createRadialGradient(14, 16, 4, 24, 14, 58);
  if (enraged && aggro) {
    throatGrad.addColorStop(0, '#fb923c');
    throatGrad.addColorStop(0.32, '#991b1b');
    throatGrad.addColorStop(1, '#2a0406');
  } else if (attackAnim === 'wave') {
    throatGrad.addColorStop(0, '#7dd3fc');
    throatGrad.addColorStop(0.4, '#0369a1');
    throatGrad.addColorStop(1, '#1c0b10');
  } else {
    throatGrad.addColorStop(0, '#7f1d1d');
    throatGrad.addColorStop(0.6, '#450a0a');
    throatGrad.addColorStop(1, '#1f0305');
  }
  ctx.fillStyle = throatGrad;
  ctx.beginPath();
  ctx.moveTo(-6, -4);
  ctx.lineTo(74, -4);
  ctx.lineTo(68 * Math.cos(farJawRot), 12 + 68 * Math.sin(farJawRot));
  ctx.quadraticCurveTo(18, 22 + 30 * Math.sin(farJawRot), -8, 14);
  ctx.closePath();
  ctx.fill();

  // Muscular curling tongue inside mouth
  ctx.save();
  ctx.rotate(farJawRot * 0.45);
  const tongueG = ctx.createLinearGradient(8, 8, 54, 16);
  tongueG.addColorStop(0, '#7f1d1d');
  tongueG.addColorStop(0.7, '#be123c');
  tongueG.addColorStop(1, '#e11d48');
  ctx.fillStyle = tongueG;
  ctx.beginPath();
  ctx.moveTo(4, 10);
  ctx.quadraticCurveTo(30, 0, 54, 10 + Math.sin(time * 9) * 3);
  ctx.quadraticCurveTo(28, 20, 4, 18);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Saliva/water strands stretching between jaws when open
  if (jawOpen > 0.22) {
    ctx.strokeStyle = 'rgba(225,246,255,0.48)';
    ctx.lineWidth = 1.25;
    [32, 48, 60].forEach((sx) => {
      const lx = sx * Math.cos(farJawRot);
      const ly = 6 + sx * Math.sin(farJawRot);
      ctx.beginPath();
      ctx.moveTo(sx, -2);
      ctx.quadraticCurveTo((sx + lx) * 0.5 - 3, ly * 0.5, lx, ly);
      ctx.stroke();
    });
  }

  // Far-side lower teeth
  for (let i = 0; i < 4; i++) {
    const d = 22 + i * 13;
    const tx = d * Math.cos(farJawRot);
    const ty = 4 + d * Math.sin(farJawRot);
    drawCurvedFang(ctx, tx, ty, tx + 2, ty - 11 - (i === 3 ? 4 : 0), 3.0, hitFlash);
  }

  // Articulated LOWER JAW
  ctx.save();
  ctx.rotate(farJawRot);
  const lowJawG = ctx.createLinearGradient(0, 0, 74, 24);
  if (hitFlash) {
    lowJawG.addColorStop(0, '#ffffff');
    lowJawG.addColorStop(1, '#dbeafe');
  } else {
    lowJawG.addColorStop(0, pal.flank);
    lowJawG.addColorStop(0.55, pal.bellyShadow);
    lowJawG.addColorStop(1, pal.belly);
  }
  ctx.fillStyle = lowJawG;
  ctx.beginPath();
  ctx.moveTo(-12, 2);
  ctx.lineTo(74, 2);
  ctx.quadraticCurveTo(82, 9, 72, 16);
  ctx.lineTo(24, 24);
  ctx.quadraticCurveTo(-8, 22, -16, 12);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(5,16,24,0.85)';
  ctx.lineWidth = 2.0;
  ctx.stroke();

  // Front-row lower fangs (curved sharply upward)
  [
    [16, 3, 20, -10, 3.2],
    [32, 3, 35, -13, 3.8],
    [48, 3, 52, -11, 3.5],
    [66, 3, 72, -18, 5.2], // massive front lower canine
  ].forEach(([bx, by, tx, ty, hw]) => drawCurvedFang(ctx, bx, by, tx, ty, hw, hitFlash));

  // Chin barbels / sea-whisker spines beneath jaw
  ctx.strokeStyle = pal.hornTip;
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.moveTo(64, 17);
  ctx.quadraticCurveTo(54 + Math.sin(time * 5) * 6, 34, 38 + Math.sin(time * 4.5 + 1) * 10, 38);
  ctx.stroke();
  ctx.restore(); // end lower jaw

  ctx.restore(); // end mouth origin

  // UPPER SKULL & PREDATORY SNOUT
  const skullG = ctx.createLinearGradient(0, -40, 20, 14);
  if (hitFlash) {
    skullG.addColorStop(0, '#ffffff');
    skullG.addColorStop(1, '#dbeafe');
  } else {
    skullG.addColorStop(0, enraged && aggro ? '#3b1217' : pal.dorsal);
    skullG.addColorStop(0.55, enraged && aggro ? '#632028' : pal.mid);
    skullG.addColorStop(1, pal.flank);
  }
  ctx.fillStyle = skullG;
  ctx.beginPath();
  ctx.moveTo(-26, -24);
  ctx.bezierCurveTo(-14, -40, 18, -36, 42, -20);
  ctx.quadraticCurveTo(68, -16, 88, -6); // curved predatory snout ridge
  ctx.quadraticCurveTo(96, 2, 86, 10); // hooked beak tip
  ctx.lineTo(14, 12);
  ctx.quadraticCurveTo(-8, 16, -24, 6);
  ctx.closePath();
  ctx.fill();

  // Clip upper jaw scale details & wet specular sheen
  ctx.save();
  ctx.clip();
  drawScalesBand(ctx, 18, -12, 48, 22, 3, 6, 0.14, hitFlash ? 'rgba(255,255,255,0.4)' : 'rgba(4,16,24,0.34)');
  ctx.strokeStyle = enraged && aggro ? 'rgba(252,165,165,0.5)' : 'rgba(210,245,255,0.46)';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(-18, -22);
  ctx.bezierCurveTo(-6, -33, 18, -29, 44, -15);
  ctx.quadraticCurveTo(66, -12, 82, -4);
  ctx.stroke();
  ctx.restore();

  // Upper jaw outline
  ctx.strokeStyle = enraged && aggro ? 'rgba(220,38,38,0.9)' : 'rgba(4,14,22,0.88)';
  ctx.lineWidth = 2.3;
  ctx.beginPath();
  ctx.moveTo(-26, -24);
  ctx.bezierCurveTo(-14, -40, 18, -36, 42, -20);
  ctx.quadraticCurveTo(68, -16, 88, -6);
  ctx.quadraticCurveTo(96, 2, 86, 10);
  ctx.lineTo(14, 12);
  ctx.quadraticCurveTo(-8, 16, -24, 6);
  ctx.closePath();
  ctx.stroke();

  // Upper curved predatory FANGS
  [
    [16, 10, 14, 24, 3.2],
    [32, 10, 29, 26, 3.9],
    [48, 10, 46, 25, 3.7],
    [62, 10, 58, 29, 4.4],
    [78, 9, 74, 34, 5.6], // giant saber-fang!
  ].forEach(([bx, by, tx, ty, hw]) => drawCurvedFang(ctx, bx, by, tx, ty, hw, hitFlash));

  // Long undulating sensory sea-barbel whisker trailing off the snout
  ctx.strokeStyle = hitFlash ? '#fef08a' : pal.hornTip;
  ctx.lineWidth = 2.4;
  const w1 = Math.sin(time * 4.2) * 10;
  const w2 = Math.cos(time * 3.8) * 14;
  ctx.beginPath();
  ctx.moveTo(76, -2);
  ctx.bezierCurveTo(62, 18 + w1 * 0.4, 26, 28 + w1, -18, 20 + w2);
  ctx.stroke();

  // Flared nostril + steam puff
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.ellipse(68, -7, 5.2, 2.8, -0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(205,235,248,0.45)';
  ctx.lineWidth = 1.1;
  ctx.stroke();
  if (aggro) {
    const steamP = (time * 1.4) % 1;
    ctx.fillStyle = enraged
      ? `rgba(254,202,202,${(1 - steamP) * 0.42})`
      : `rgba(224,242,254,${(1 - steamP) * 0.36})`;
    ctx.beginPath();
    ctx.arc(72 + steamP * 18, -10 - steamP * 16, 4 + steamP * 10, 0, Math.PI * 2);
    ctx.fill();
  }

  // Heavy ossified eyebrow ridge & realistic glowing REPTILE EYE
  ctx.fillStyle = 'rgba(5,12,18,0.9)';
  ctx.beginPath();
  ctx.ellipse(16, -12, 11.5, 8.2, aggro ? 0.2 : 0.04, 0, Math.PI * 2);
  ctx.fill();

  const eyeIris = ctx.createRadialGradient(16, -12, 1.5, 16, -12, 8.5);
  if (aggro && enraged) {
    eyeIris.addColorStop(0, '#fef08a');
    eyeIris.addColorStop(0.45, '#ef4444');
    eyeIris.addColorStop(1, '#7f1d1d');
  } else if (aggro) {
    eyeIris.addColorStop(0, '#fef9c3');
    eyeIris.addColorStop(0.5, '#f97316');
    eyeIris.addColorStop(1, '#9a3412');
  } else {
    eyeIris.addColorStop(0, pal.irisGlow);
    eyeIris.addColorStop(0.6, pal.iris);
    eyeIris.addColorStop(1, '#1e293b');
  }
  ctx.fillStyle = eyeIris;
  ctx.beginPath();
  ctx.ellipse(16, -12, 8.6, 6.2, aggro ? 0.2 : 0.04, 0, Math.PI * 2);
  ctx.fill();

  // Sharp vertical slit pupil
  ctx.fillStyle = '#050508';
  ctx.beginPath();
  ctx.ellipse(17, -12, aggro ? 2.1 : 1.7, 5.2, 0.06, 0, Math.PI * 2);
  ctx.fill();

  // Crisp specular wet catchlight
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(19.5, -14.5, 1.8, 0, Math.PI * 2);
  ctx.fill();

  // Heavy bony brow armor overhanging eye
  ctx.fillStyle = hitFlash ? '#ffffff' : enraged && aggro ? '#451218' : pal.dorsal;
  ctx.beginPath();
  ctx.moveTo(2, -21);
  ctx.quadraticCurveTo(18, aggro ? -16 : -23, 30, aggro ? -11 : -16);
  ctx.lineTo(26, aggro ? -16 : -20);
  ctx.quadraticCurveTo(14, -27, 0, -24);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(205,240,255,0.34)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Subtle glowing shockwave rings when roaring or firing maremoto
  if (attackAnim === 'roar' || attackAnim === 'wave') {
    const p = (time * 3.8) % 1;
    ctx.strokeStyle = attackAnim === 'roar' ? (enraged ? '#f87171' : '#38bdf8') : '#67e8f9';
    ctx.globalAlpha = (1 - p) * 0.78;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.ellipse(88 + p * 36, 6, 10 + p * 22, 18 + p * 46, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  ctx.restore(); // end head

  // Animated water droplets cascading off the jaw & neck
  ctx.fillStyle = 'rgba(215,245,255,0.72)';
  for (let d = 0; d < 6; d++) {
    const dropT = ((time * 1.9 + d * 0.37) % 1);
    const dx = -20 + d * 24 + headLunge * 0.5;
    const dy = (d >= 3 ? headY + 26 : -54) + dropT * 68;
    if (dy < 6) {
      ctx.beginPath();
      ctx.ellipse(dx, dy, 1.6, 3.8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Churning sea-foam collars & ripples wrapped around EVERY breach point
  drawSeaKingFoamRing(ctx, -162, 6, 52, time, 0.2, aggro);
  drawSeaKingFoamRing(ctx, -84, 7, 64, time, 0.65, aggro);
  drawSeaKingFoamRing(ctx, neckBaseX, 8, 56, time, 0.0, aggro);

  ctx.restore(); // end flipped body

  // Unflipped Floating Nameplate & HP Bar
  const barBorder = aggro ? (enraged ? '#ef4444' : '#f97316') : '#38bdf8';
  const barY = -222 + (attackAnim === 'roar' ? -12 : 0);
  roundRect(ctx, -112, barY, 224, 17, 4, 'rgba(7,17,28,0.92)', barBorder, 2);
  roundRect(
    ctx,
    -110,
    barY + 2,
    Math.max(4, 220 * Math.max(0, hp / Math.max(1, maxHp))),
    13,
    3,
    aggro ? (enraged ? '#dc2626' : '#f97316') : '#0284c7'
  );
  ctx.textAlign = 'center';
  ctx.font = 'bold 12.5px "Cinzel", serif';
  ctx.fillStyle = aggro ? (enraged ? '#fca5a5' : '#fdba74') : '#bae6fd';
  ctx.fillText(
    aggro
      ? enraged
        ? `${pal.name} · ¡FURIA ABISAL!`
        : `${pal.name} · ¡HOSTIL!`
      : `${pal.name} · PACÍFICO`,
    0,
    barY - 8
  );
  ctx.font = 'bold 10.5px "JetBrains Mono", monospace';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`${Math.round(hp).toLocaleString('es-ES')} / ${maxHp.toLocaleString('es-ES')}`, 0, barY + 12.5);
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
    // Detailed miniature serpent Sea King pet
    const wave = Math.sin(time * 5.2) * 2.5;
    // Coiled tail
    ctx.strokeStyle = '#0e4a5e';
    ctx.lineWidth = 6.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-16, -2 + wave * 0.4);
    ctx.bezierCurveTo(-10, -16, -4, -4, 0, -10);
    ctx.stroke();
    ctx.strokeStyle = '#24798a';
    ctx.lineWidth = 4;
    ctx.stroke();
    // Dorsal crest
    ctx.fillStyle = '#991b1b';
    ctx.beginPath();
    ctx.moveTo(-2, -18);
    ctx.lineTo(-9, -28);
    ctx.lineTo(3, -22);
    ctx.closePath();
    ctx.fill();
    // Head + snout
    const hg = ctx.createLinearGradient(-4, -22, 12, -10);
    hg.addColorStop(0, '#14495c');
    hg.addColorStop(1, '#2d8291');
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.moveTo(-5, -18);
    ctx.quadraticCurveTo(6, -22, 14, -15);
    ctx.quadraticCurveTo(10, -9, -4, -11);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#08202c';
    ctx.lineWidth = 1.1;
    ctx.stroke();
    // Pale jaw + tiny fang
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.moveTo(0, -11);
    ctx.lineTo(12, -12);
    ctx.lineTo(10, -8);
    ctx.lineTo(0, -8);
    ctx.closePath();
    ctx.fill();
    // Glowing amber eye + slit
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(4, -16, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#09090b';
    ctx.fillRect(3.6, -17.8, 0.9, 3.6);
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

/**
 * Floating shipwreck barrel or treasure chest on sea routes.
 */
export function drawSeaCrate(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  kind: 'barrel' | 'chest',
  time: number,
  seed = 0,
) {
  const bob = Math.sin(time * 3.1 + seed) * 3.5;
  const tilt = Math.sin(time * 2.2 + seed * 1.4) * 0.09;
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y + bob));

  // Waterline ripple ring
  ctx.strokeStyle = 'rgba(224,242,254,0.45)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(0, 7, 22 + Math.sin(time * 3 + seed) * 3, 5.5, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.rotate(tilt);

  if (kind === 'chest') {
    // Golden shimmer beacon
    const glow = ctx.createRadialGradient(0, -10, 4, 0, -10, 32);
    glow.addColorStop(0, 'rgba(253,224,71,0.42)');
    glow.addColorStop(1, 'rgba(253,224,71,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, -10, 32, 0, Math.PI * 2);
    ctx.fill();

    // Wooden chest body
    roundRect(ctx, -15, -14, 30, 18, 3, '#78350f', '#1c0e06', 1.8);
    // Curved lid
    ctx.fillStyle = '#92400e';
    ctx.strokeStyle = '#1c0e06';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-15, -12);
    ctx.quadraticCurveTo(0, -24, 15, -12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Gold straps & clasp
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(-11, -18, 4, 22);
    ctx.fillRect(7, -18, 4, 22);
    ctx.fillRect(-15, -11, 30, 3);
    roundRect(ctx, -4, -12, 8, 7, 1.5, '#fde047', '#713f12', 1.2);
  } else {
    // Shipwreck oak barrel
    roundRect(ctx, -12, -16, 24, 22, 6, '#854d0e', '#271406', 1.8);
    ctx.fillStyle = '#a16207';
    ctx.fillRect(-7, -14, 4, 18);
    ctx.fillStyle = '#334155';
    ctx.fillRect(-12, -11, 24, 3.2);
    ctx.fillRect(-12, -1, 24, 3.2);
  }
  ctx.restore();
}

/**
 * Colossal Abyssal Kraken World Sea Boss — towering 1.48x silhouette, storm backdrop,
 * armored barnacle-crusted mantle, undulating fins, fierce multi-layer slit eyes,
 * Phase I/II/III bioluminescent veins & lightning, and 8 articulated Bézier tentacles.
 */
export function drawKraken(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  hp: number,
  maxHp: number,
  time: number,
  opts?: {
    aggro?: boolean;
    hitFlash?: boolean;
    enraged?: boolean;
    dir?: number;
    attackAnim?: 'idle' | 'slam' | 'ink' | 'whirlpool';
  },
) {
  const aggro = Boolean(opts?.aggro);
  const hitFlash = Boolean(opts?.hitFlash);
  const hpRatio = Math.max(0, Math.min(1, hp / Math.max(1, maxHp)));
  const phase3 = hpRatio < 0.2;
  const enraged = Boolean(opts?.enraged || hpRatio < 0.5);
  const dir = opts?.dir && opts.dir < 0 ? -1 : 1;
  const atk = opts?.attackAnim || 'idle';
  const spd = phase3 ? 5.6 : enraged && aggro ? 4.4 : aggro ? 3.1 : 1.75;
  const breathe = Math.sin(time * spd);
  const headBob = breathe * (aggro ? 8 : 5) + (atk === 'slam' ? -18 : atk === 'ink' ? 10 : 0);
  const KSCALE = 1.48;

  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));

  // Scale body up to be truly towering & colossal over ships and pirate galleons
  ctx.save();
  ctx.scale(KSCALE, KSCALE);

  // Towering dark abyssal storm cloud halo behind the Kraken
  const stormG = ctx.createRadialGradient(0, -145, 24, 0, -145, 235);
  if (phase3) {
    stormG.addColorStop(0, 'rgba(250,204,21,0.28)');
    stormG.addColorStop(0.35, 'rgba(190,18,60,0.34)');
    stormG.addColorStop(0.75, 'rgba(30,10,45,0.24)');
    stormG.addColorStop(1, 'rgba(0,0,0,0)');
  } else if (enraged && aggro) {
    stormG.addColorStop(0, 'rgba(217,70,239,0.32)');
    stormG.addColorStop(0.45, 'rgba(88,28,135,0.28)');
    stormG.addColorStop(1, 'rgba(0,0,0,0)');
  } else {
    stormG.addColorStop(0, 'rgba(56,189,248,0.16)');
    stormG.addColorStop(0.45, 'rgba(15,23,42,0.34)');
    stormG.addColorStop(1, 'rgba(0,0,0,0)');
  }
  ctx.fillStyle = stormG;
  ctx.beginPath();
  ctx.arc(0, -145, 235, 0, Math.PI * 2);
  ctx.fill();

  // Crackling abyssal lightning arcs during Phase II / III or whirlpool
  if ((enraged || atk === 'whirlpool') && !hitFlash) {
    ctx.strokeStyle = phase3 ? 'rgba(254,240,138,0.78)' : 'rgba(232,121,249,0.62)';
    ctx.lineWidth = phase3 ? 2.4 : 1.7;
    for (let b = 0; b < (phase3 ? 4 : 2); b++) {
      const side = b % 2 === 0 ? -1 : 1;
      const flicker = Math.sin(time * 22 + b * 4.1);
      if (flicker < 0.15) continue;
      ctx.beginPath();
      let lx = side * (62 + b * 14);
      let ly = -215 + (b > 1 ? 45 : 0);
      ctx.moveTo(lx, ly);
      for (let seg = 1; seg <= 4; seg++) {
        lx += side * (16 + Math.sin(time * 30 + seg * 3 + b) * 14);
        ly += 34 + Math.cos(time * 25 + seg * 2) * 8;
        ctx.lineTo(lx, ly);
      }
      ctx.stroke();
    }
  }

  // Massive subsurface ink shadow & churning whirlpool base rings
  const poolR = atk === 'whirlpool' ? 255 : 190;
  const poolG = ctx.createRadialGradient(0, 12, 16, 0, 12, poolR);
  poolG.addColorStop(0, phase3 ? 'rgba(127,29,29,0.78)' : enraged ? 'rgba(88,28,135,0.76)' : 'rgba(2,6,23,0.82)');
  poolG.addColorStop(0.55, atk === 'whirlpool' ? 'rgba(107,33,168,0.42)' : 'rgba(15,23,42,0.44)');
  poolG.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = poolG;
  ctx.beginPath();
  ctx.ellipse(0, 14, poolR, 32, 0, 0, Math.PI * 2);
  ctx.fill();

  if (atk === 'whirlpool' || phase3) {
    ctx.strokeStyle = phase3 ? 'rgba(254,240,138,0.68)' : enraged ? 'rgba(232,121,249,0.65)' : 'rgba(186,230,253,0.62)';
    ctx.lineWidth = 2.8;
    for (let r = 0; r < 4; r++) {
      const ang = time * (4.2 + r * 0.9) + r * 1.65;
      ctx.beginPath();
      ctx.ellipse(0, 12, 62 + r * 46, 11 + r * 5.2, 0, ang, ang + Math.PI * 1.2);
      ctx.stroke();
    }
  }

  // Helper: heavily shaded articulated tentacle with wet highlight, bioluminescent vein & double suction cups
  const drawTentacle = (
    bx: number,
    by: number,
    cx1: number,
    cy1: number,
    cx2: number,
    cy2: number,
    tx: number,
    ty: number,
    baseThick: number,
    backLayer: boolean,
  ) => {
    const samples = 16;
    const pts: Array<{ x: number; y: number; nx: number; ny: number; w: number }> = [];
    for (let i = 0; i <= samples; i++) {
      const t = i / samples;
      const it = 1 - t;
      const px = it * it * it * bx + 3 * it * it * t * cx1 + 3 * it * t * t * cx2 + t * t * t * tx;
      const py = it * it * it * by + 3 * it * it * t * cy1 + 3 * it * t * t * cy2 + t * t * t * ty;
      const dx = 3 * it * it * (cx1 - bx) + 6 * it * t * (cx2 - cx1) + 3 * t * t * (tx - cx2);
      const dy = 3 * it * it * (cy1 - by) + 6 * it * t * (cy2 - cy1) + 3 * t * t * (ty - cy2);
      const len = Math.max(0.001, Math.hypot(dx, dy));
      const w = baseThick * (1 - t * 0.82) + 2.1;
      pts.push({ x: px, y: py, nx: -dy / len, ny: dx / len, w });
    }

    const grad = ctx.createLinearGradient(bx, by, tx, ty);
    if (hitFlash) {
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(1, '#fef08a');
    } else if (backLayer) {
      grad.addColorStop(0, '#1e0b29');
      grad.addColorStop(0.55, phase3 ? '#581c3a' : '#3b1542');
      grad.addColorStop(1, '#12061a');
    } else if (phase3) {
      grad.addColorStop(0, '#7f1d1d');
      grad.addColorStop(0.45, '#be123c');
      grad.addColorStop(1, '#3b0764');
    } else if (enraged && aggro) {
      grad.addColorStop(0, '#6b1348');
      grad.addColorStop(0.45, '#a21caf');
      grad.addColorStop(1, '#2e1065');
    } else {
      grad.addColorStop(0, '#4a143e');
      grad.addColorStop(0.42, '#7e2256');
      grad.addColorStop(1, '#240a2a');
    }

    ctx.fillStyle = grad;
    ctx.strokeStyle = 'rgba(7,2,12,0.92)';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(pts[0].x + pts[0].nx * pts[0].w, pts[0].y + pts[0].ny * pts[0].w);
    for (let i = 1; i <= samples; i++) {
      ctx.lineTo(pts[i].x + pts[i].nx * pts[i].w, pts[i].y + pts[i].ny * pts[i].w);
    }
    for (let i = samples; i >= 0; i--) {
      ctx.lineTo(pts[i].x - pts[i].nx * pts[i].w, pts[i].y - pts[i].ny * pts[i].w);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glossy wet skin specular + glowing bioluminescent vein ridge
    if (!backLayer && !hitFlash) {
      ctx.strokeStyle = phase3
        ? 'rgba(254,240,138,0.58)'
        : enraged
          ? 'rgba(244,114,182,0.5)'
          : 'rgba(196,181,253,0.34)';
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      for (let i = 0; i < samples - 1; i++) {
        const p = pts[i];
        const hx = p.x + p.nx * (p.w * 0.42);
        const hy = p.y + p.ny * (p.w * 0.42);
        if (i === 0) ctx.moveTo(hx, hy);
        else ctx.lineTo(hx, hy);
      }
      ctx.stroke();
    }

    // Individual pale anatomical suction cups lining inner curve
    if (!hitFlash) {
      for (let i = 2; i <= samples - 1; i++) {
        const p = pts[i];
        const r = Math.max(2.1, p.w * 0.48);
        const sx = p.x - p.nx * (p.w * 0.54);
        const sy = p.y - p.ny * (p.w * 0.54);
        ctx.fillStyle = backLayer ? '#8b6a83' : phase3 ? '#fef08a' : '#f5d0c5';
        ctx.strokeStyle = '#2d061c';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = backLayer ? '#3b1542' : '#701a42';
        ctx.beginPath();
        ctx.arc(sx, sy, r * 0.44, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  };

  const w1 = Math.sin(time * spd) * 19;
  const w2 = Math.cos(time * spd * 1.12 + 1.1) * 22;
  const w3 = Math.sin(time * spd * 0.9 + 2.4) * 16;
  const slamReach = atk === 'slam' ? 62 * dir : 0;
  const slamDrop = atk === 'slam' ? 76 : 0;

  // 4 towering back crown tentacles rising menacingly into the storm sky
  drawTentacle(
    -58, 10, -148 + w1, -85, -206 + w2, -198, -148 + w1 * 0.85, -258 + Math.abs(w2) * 0.25, 22, true,
  );
  drawTentacle(
    58, 10, 152 - w2, -82, 212 - w1, -194, 152 - w2 * 0.8, -254 + Math.abs(w1) * 0.25, 22, true,
  );
  drawTentacle(
    -32, 12, -92 + w3, -108, -124 - w1 * 0.6, -214, -84 + w2 * 0.5, -278, 17, true,
  );
  drawTentacle(
    32, 12, 96 - w3, -106, 128 + w1 * 0.6, -212, 86 - w2 * 0.5, -276, 17, true,
  );

  // ---- Main Armored Mantle & Head (Flipped smoothly by dir) ----
  ctx.save();
  ctx.scale(dir, 1);
  ctx.translate(0, headBob);

  // Lateral undulating muscular squid fins behind the mantle crown
  const finFlap = Math.sin(time * spd * 1.35) * 14;
  const finG = ctx.createLinearGradient(-130, -210, 130, -145);
  if (hitFlash) {
    finG.addColorStop(0, '#ffffff');
    finG.addColorStop(1, '#fef08a');
  } else if (phase3) {
    finG.addColorStop(0, '#fbbf24');
    finG.addColorStop(0.5, '#be123c');
    finG.addColorStop(1, '#2c0b30');
  } else {
    finG.addColorStop(0, enraged ? '#be185d' : '#6d214f');
    finG.addColorStop(0.5, enraged ? '#701a75' : '#4a154b');
    finG.addColorStop(1, '#1e0624');
  }
  ctx.fillStyle = finG;
  ctx.strokeStyle = '#0d0312';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-28, -206);
  ctx.quadraticCurveTo(-102, -238 + finFlap, -118, -174 + finFlap * 0.7);
  ctx.quadraticCurveTo(-78, -140, -44, -138);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(28, -206);
  ctx.quadraticCurveTo(102, -238 - finFlap, 118, -174 - finFlap * 0.7);
  ctx.quadraticCurveTo(78, -140, 44, -138);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Bulbous colossal armored Kraken mantle dome
  const mantleG = ctx.createRadialGradient(-18, -178, 12, 0, -138, 108);
  if (hitFlash) {
    mantleG.addColorStop(0, '#ffffff');
    mantleG.addColorStop(1, '#fef08a');
  } else if (phase3) {
    mantleG.addColorStop(0, '#f59e0b');
    mantleG.addColorStop(0.32, '#e11d48');
    mantleG.addColorStop(0.75, '#4c0519');
    mantleG.addColorStop(1, '#140310');
  } else if (enraged && aggro) {
    mantleG.addColorStop(0, '#e11d48');
    mantleG.addColorStop(0.4, '#86198f');
    mantleG.addColorStop(0.8, '#3b0764');
    mantleG.addColorStop(1, '#14041c');
  } else {
    mantleG.addColorStop(0, '#c24d78');
    mantleG.addColorStop(0.36, '#701a4f');
    mantleG.addColorStop(0.78, '#361036');
    mantleG.addColorStop(1, '#130519');
  }
  ctx.fillStyle = mantleG;
  ctx.strokeStyle = '#09020e';
  ctx.lineWidth = 3.0;
  ctx.beginPath();
  ctx.moveTo(-54, -26);
  ctx.bezierCurveTo(-74, -104, -84, -182, -40, -228);
  ctx.quadraticCurveTo(0, -264, 42, -226);
  ctx.bezierCurveTo(84, -180, 76, -102, 56, -26);
  ctx.quadraticCurveTo(0, -10, -54, -26);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Wet sheen, armored ridges, battle scars & ancient golden Sacred Treasure barnacles
  if (!hitFlash) {
    ctx.fillStyle = 'rgba(253,242,248,0.22)';
    ctx.beginPath();
    ctx.ellipse(-22, -186, 25, 42, -0.22, 0, Math.PI * 2);
    ctx.fill();

    // Vertical armored cephalopod crest ridges
    ctx.strokeStyle = phase3 ? 'rgba(254,240,138,0.34)' : 'rgba(24,6,34,0.46)';
    ctx.lineWidth = 2.6;
    for (const rx of [-28, 0, 28]) {
      ctx.beginPath();
      ctx.moveTo(rx * 0.55, -238);
      ctx.quadraticCurveTo(rx * 1.4, -172, rx * 1.1, -116);
      ctx.stroke();
    }

    // Ancient battle scar slash across the left mantle
    ctx.strokeStyle = 'rgba(254,202,202,0.45)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-44, -162);
    ctx.lineTo(-10, -138);
    ctx.stroke();

    // Ancient golden crown barnacles embedded in its carapace (hinting at Tesoro Sagrado hoard!)
    const barnacles = [
      [-18, -214, 6], [6, -224, 7.2], [24, -206, 5.5], [-38, -192, 4.8], [38, -176, 5.2],
    ];
    for (const [bx, by, br] of barnacles) {
      ctx.fillStyle = '#ca8a04';
      ctx.strokeStyle = '#422006';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(bx - br * 0.2, by - br * 0.2, br * 0.44, 0, Math.PI * 2);
      ctx.fill();
    }

    // Pulsing bioluminescent chromatophore markings
    const speckles = [
      [-38, -148, 5.2], [-14, -184, 4.4], [18, -190, 4.6], [38, -152, 4.2],
      [-28, -116, 4.5], [28, -120, 5.0], [4, -150, 3.8], [46, -126, 3.4],
    ];
    for (let i = 0; i < speckles.length; i++) {
      const [sx, sy, sr] = speckles[i];
      const pulse = 0.52 + Math.sin(time * 4.2 + i * 1.1) * 0.38;
      ctx.fillStyle = phase3
        ? `rgba(254,240,138,${0.8 * pulse})`
        : enraged
          ? `rgba(244,114,182,${0.62 * pulse})`
          : `rgba(56,189,248,${0.38 * pulse})`;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }

    // Heavy menacing brow plates shadowing the piercing abyssal eyes
    ctx.strokeStyle = '#120419';
    ctx.lineWidth = 8.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-48, -104);
    ctx.quadraticCurveTo(-24, -84, -6, -90);
    ctx.moveTo(50, -104);
    ctx.quadraticCurveTo(24, -84, 8, -90);
    ctx.stroke();

    // Fierce gleaming cephalopod eyes with horizontal slit pupils
    const drawKrakenEye = (ex: number, ey: number, side: number) => {
      const eyeGlow = ctx.createRadialGradient(ex, ey, 2, ex, ey, 26);
      eyeGlow.addColorStop(
        0,
        phase3 ? 'rgba(254,240,138,0.95)' : enraged ? 'rgba(244,63,94,0.88)' : 'rgba(251,191,36,0.75)',
      );
      eyeGlow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = eyeGlow;
      ctx.beginPath();
      ctx.arc(ex, ey, 26, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = phase3 ? '#fef08a' : enraged ? '#fb7185' : '#fbbf24';
      ctx.strokeStyle = '#09090b';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.ellipse(ex, ey, 13.5, 9.5, side * 0.24, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#09020a';
      ctx.beginPath();
      ctx.ellipse(ex + side * -1, ey, 10, 2.5, side * 0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex - 4, ey - 3.5, 2.4, 0, Math.PI * 2);
      ctx.fill();
    };
    drawKrakenEye(-25, -80, 1);
    drawKrakenEye(27, -80, -1);

    // Abyssal siphon/beak mouth cavity glowing when firing ink
    if (atk === 'ink') {
      const ig = ctx.createRadialGradient(4, -42, 4, 4, -42, 34);
      ig.addColorStop(0, '#090212');
      ig.addColorStop(0.55, phase3 ? '#be123c' : '#581c87');
      ig.addColorStop(1, 'rgba(168,85,247,0)');
      ctx.fillStyle = ig;
      ctx.beginPath();
      ctx.arc(4, -42, 34, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#12021a';
    ctx.beginPath();
    ctx.ellipse(2, -42, atk === 'ink' ? 17 : 12, atk === 'ink' ? 13 : 7.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Razor chitin beak
    ctx.fillStyle = '#e7e5e4';
    ctx.strokeStyle = '#1c1917';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-7, -48);
    ctx.lineTo(2, -35);
    ctx.lineTo(11, -48);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  // ---- 4 Front sweeping & slamming tentacles emerging from churning foam ----
  drawTentacle(
    -42, 12,
    -132 + w2 * 0.7, -38,
    -218 + w1 + (dir < 0 ? slamReach : 0), -114 + (dir < 0 ? slamDrop : 0),
    -182 + w2 * 0.6 + (dir < 0 ? slamReach : 0), -16 + (dir < 0 ? slamDrop * 0.45 : 0),
    23, false,
  );
  drawTentacle(
    42, 12,
    134 - w1 * 0.7, -38,
    220 - w2 + (dir > 0 ? slamReach : 0), -114 + (dir > 0 ? slamDrop : 0),
    184 - w1 * 0.6 + (dir > 0 ? slamReach : 0), -16 + (dir > 0 ? slamDrop * 0.45 : 0),
    23, false,
  );
  drawTentacle(
    -18, 14,
    -64 + w1 * 0.5, -28,
    -116 - w2 * 0.6, -64,
    -88 + w1 * 0.4, 4,
    17, false,
  );
  drawTentacle(
    18, 14,
    66 - w2 * 0.5, -28,
    118 + w1 * 0.6, -64,
    90 - w2 * 0.4, 4,
    17, false,
  );

  // Churning seafoam waterline splashes concealing tentacle roots
  for (let i = -4; i <= 4; i++) {
    const fx = i * 32 + Math.sin(time * 4.4 + i * 1.7) * 6;
    const fr = 16 + Math.cos(time * 5.2 + i) * 4;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(240,249,255,0.82)' : 'rgba(186,230,253,0.62)';
    ctx.beginPath();
    ctx.ellipse(fx, 13, fr * 1.45, fr * 0.46, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore(); // End colossal body scale

  // Crisp unscaled Overhead Kraken Title + Full Numeric HP Bar
  ctx.save();
  const barW = 290;
  const barY = -422;
  const label = phase3
    ? 'KRAKEN ABISAL · FASE III · IRA DEL LEVIATÁN'
    : enraged
      ? 'KRAKEN ABISAL · FASE II · FURIA ABISAL'
      : 'KRAKEN ABISAL · COLOSO DEL TESORO SAGRADO';
  ctx.textAlign = 'center';
  ctx.font = 'bold 13px "Cinzel", serif';
  ctx.fillStyle = '#09090b';
  ctx.fillText(label, 1, barY - 7);
  ctx.fillStyle = phase3 ? '#fef08a' : enraged ? '#f472b6' : '#e9d5ff';
  ctx.fillText(label, 0, barY - 8);
  ctx.fillStyle = 'rgba(2,6,23,0.92)';
  ctx.fillRect(-barW / 2 - 2, barY, barW + 4, 16);
  ctx.strokeStyle = phase3 ? '#fde047' : enraged ? '#f472b6' : '#a855f7';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(-barW / 2 - 2, barY, barW + 4, 16);
  const hpG = ctx.createLinearGradient(-barW / 2, barY, barW / 2, barY);
  if (phase3) {
    hpG.addColorStop(0, '#991b1b');
    hpG.addColorStop(0.5, '#e11d48');
    hpG.addColorStop(1, '#fde047');
  } else if (enraged) {
    hpG.addColorStop(0, '#701a75');
    hpG.addColorStop(1, '#f472b6');
  } else {
    hpG.addColorStop(0, '#4c1d95');
    hpG.addColorStop(1, '#c084fc');
  }
  ctx.fillStyle = hpG;
  ctx.fillRect(-barW / 2, barY + 2, barW * hpRatio, 12);
  ctx.font = 'bold 10px monospace';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(
    `${Math.ceil(hp).toLocaleString('es-ES')} / ${Math.ceil(maxHp).toLocaleString('es-ES')}`,
    0,
    barY + 11.5,
  );
  ctx.restore();

  ctx.restore();
}
