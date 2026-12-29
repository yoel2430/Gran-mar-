import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ENEMIES,
  ISLAND_PROGRESSION,
  ZONE_MAP,
  getIslandQuestProgress,
  getZoneUnlockStatus,
} from '../../rpg/data';
import { PlayerData, ZoneId } from '../../rpg/types';

interface WorldMapChartProps {
  player: PlayerData;
  seaKingActive: boolean;
  seaKingZoneId?: ZoneId;
  wildFruitActive?: boolean;
  wildFruitZoneName?: string;
  onTravel: (zoneId: ZoneId) => void;
  onClose: () => void;
}

interface IslandNodePos {
  id: string;
  x: number;
  y: number;
  radius: number;
  tag: string;
  labelOffsetY: number;
}

interface HoverTarget {
  kind: 'island' | 'sea';
  zoneId: ZoneId;
  title: string;
  subtitle: string;
  x: number;
  y: number;
  unlocked: boolean;
  unlockMsg: string;
  claimed: number;
  total: number;
  bossName?: string;
  minPower?: number;
  isHere: boolean;
  hasSeaKing?: boolean;
  hasWildFruit?: boolean;
}

const CHART_W = 960;
const CHART_H = 440;

const ISLAND_COORDS: Record<string, IslandNodePos> = {
  molino: { id: 'molino', x: 108, y: 314, radius: 44, tag: 'East Blue', labelOffsetY: 46 },
  shell: { id: 'shell', x: 242, y: 212, radius: 43, tag: 'Base Marina', labelOffsetY: 46 },
  payaso: { id: 'payaso', x: 374, y: 320, radius: 43, tag: 'Circo Pirata', labelOffsetY: 46 },
  baratie: { id: 'baratie', x: 492, y: 196, radius: 44, tag: 'Mar Restaurante', labelOffsetY: 46 },
  alabasta: { id: 'alabasta', x: 616, y: 312, radius: 46, tag: 'Reino Arena', labelOffsetY: 48 },
  skypiea: { id: 'skypiea', x: 726, y: 146, radius: 45, tag: 'Isla del Cielo', labelOffsetY: 46 },
  marineford: { id: 'marineford', x: 856, y: 246, radius: 48, tag: 'Cuartel General', labelOffsetY: 50 },
};

// Control points for the 6 curving Grand Line sea routes between consecutive islands
const ROUTE_CTRL_OFFSETS: { cx: number; cy: number }[] = [
  { cx: 160, cy: 236 }, // mar_1: molino -> shell
  { cx: 326, cy: 238 }, // mar_2: shell -> payaso
  { cx: 422, cy: 232 }, // mar_3: payaso -> baratie
  { cx: 564, cy: 224 }, // mar_4: baratie -> alabasta
  { cx: 688, cy: 246 }, // mar_5: alabasta -> skypiea
  { cx: 804, cy: 164 }, // mar_6: skypiea -> marineford
];

function quadPoint(
  x0: number,
  y0: number,
  cx: number,
  cy: number,
  x1: number,
  y1: number,
  t: number,
): { x: number; y: number } {
  const mt = 1 - t;
  return {
    x: mt * mt * x0 + 2 * mt * t * cx + t * t * x1,
    y: mt * mt * y0 + 2 * mt * t * cy + t * t * y1,
  };
}

function drawCompassRose(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, t: number) {
  ctx.save();
  ctx.translate(cx, cy);

  // Faint radiating rhumb lines across chart
  ctx.strokeStyle = 'rgba(217, 178, 102, 0.10)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * (r * 0.9), Math.sin(a) * (r * 0.9));
    ctx.lineTo(Math.cos(a) * 900, Math.sin(a) * 900);
    ctx.stroke();
  }

  // Outer engraved brass rings
  ctx.fillStyle = 'rgba(7, 25, 42, 0.55)';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.96, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(245, 208, 128, 0.62)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.92, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(245, 208, 128, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
  ctx.stroke();

  // Degree ticks
  for (let i = 0; i < 32; i++) {
    const a = (i * Math.PI) / 16;
    const len = i % 4 === 0 ? 7 : 3.5;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * (r * 0.92 - len), Math.sin(a) * (r * 0.92 - len));
    ctx.lineTo(Math.cos(a) * (r * 0.92), Math.sin(a) * (r * 0.92));
    ctx.stroke();
  }

  // Subtle slow breath rotation on inner star
  ctx.save();
  ctx.rotate(Math.sin(t * 0.35) * 0.04);

  // Diagonal secondary points
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    ctx.save();
    ctx.rotate(a);
    ctx.fillStyle = '#c89b3c';
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.58);
    ctx.lineTo(r * 0.1, 0);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#6b4e16';
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.58);
    ctx.lineTo(-r * 0.1, 0);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Cardinal primary points
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    ctx.save();
    ctx.rotate(a);
    ctx.fillStyle = i === 0 ? '#fef08a' : '#f4cf77';
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.86);
    ctx.lineTo(r * 0.14, 0);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = i === 0 ? '#d97706' : '#855814';
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.86);
    ctx.lineTo(-r * 0.14, 0);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  // Center jewel
  ctx.fillStyle = '#fef3c7';
  ctx.beginPath();
  ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#92400e';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Cardinal labels
  ctx.font = 'bold 11px Georgia, serif';
  ctx.fillStyle = '#fde68a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('N', 0, -r - 9);
  ctx.fillText('S', 0, r + 9);
  ctx.fillText('E', r + 9, 0);
  ctx.fillText('O', -r - 9, 0);

  ctx.restore();
}

function drawIslandLandmark(
  ctx: CanvasRenderingContext2D,
  id: string,
  x: number,
  y: number,
  t: number,
  unlocked: boolean,
) {
  ctx.save();
  ctx.translate(x, y);

  // Bathymetry shallow water rings around each island
  ctx.strokeStyle = unlocked ? 'rgba(125, 211, 252, 0.25)' : 'rgba(148, 163, 184, 0.14)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(0, 10, 46 + Math.sin(t * 1.4 + x) * 2, 23 + Math.sin(t * 1.4 + x) * 1, 0, 0, Math.PI * 2);
  ctx.stroke();

  const glow = ctx.createRadialGradient(0, 8, 8, 0, 8, 42);
  glow.addColorStop(0, id === 'skypiea' ? 'rgba(224,242,254,0.34)' : unlocked ? 'rgba(56,189,248,0.28)' : 'rgba(100,116,139,0.16)');
  glow.addColorStop(1, 'rgba(56,189,248,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.ellipse(0, 8, 42, 22, 0, 0, Math.PI * 2);
  ctx.fill();

  if (!unlocked) {
    ctx.filter = 'saturate(0.35) brightness(0.76)';
  }

  switch (id) {
    case 'molino': {
      // Sandy cove + emerald hill
      ctx.fillStyle = '#e7c27d';
      ctx.beginPath();
      ctx.ellipse(0, 14, 34, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.ellipse(0, 10, 29, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#15803d';
      ctx.beginPath();
      ctx.arc(-8, 6, 13, Math.PI, 0);
      ctx.fill();
      // Cottage
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(6, 0, 11, 9);
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.moveTo(4, 1);
      ctx.lineTo(11.5, -6);
      ctx.lineTo(19, 1);
      ctx.closePath();
      ctx.fill();
      // Windmill tower
      ctx.fillStyle = '#d6d3d1';
      ctx.beginPath();
      ctx.moveTo(-13, 8);
      ctx.lineTo(-9, -15);
      ctx.lineTo(-4, -15);
      ctx.lineTo(0, 8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#b45309';
      ctx.beginPath();
      ctx.moveTo(-10, -15);
      ctx.lineTo(-6.5, -21);
      ctx.lineTo(-3, -15);
      ctx.closePath();
      ctx.fill();
      // Spinning blades
      ctx.save();
      ctx.translate(-6.5, -13);
      ctx.rotate(t * 1.15);
      ctx.strokeStyle = '#fef3c7';
      ctx.lineWidth = 2.6;
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -14);
        ctx.stroke();
        ctx.fillStyle = 'rgba(254, 243, 199, 0.72)';
        ctx.fillRect(1, -13, 4, 8);
      }
      ctx.restore();
      break;
    }

    case 'shell': {
      // Rocky island base
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath();
      ctx.ellipse(0, 14, 33, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.ellipse(0, 9, 27, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      // Marine fortress walls
      ctx.fillStyle = '#f1f5f9';
      ctx.fillRect(-18, -6, 36, 16);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(-18, -8, 36, 3);
      // Central watchtower
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(-8, -22, 16, 16);
      ctx.fillStyle = '#1e3a8a';
      ctx.fillRect(-10, -25, 20, 4);
      // Windows
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-12, -1, 4, 5);
      ctx.fillRect(8, -1, 4, 5);
      ctx.fillRect(-2, -17, 4, 5);
      // Flagpole + waving blue Marine flag
      ctx.strokeStyle = '#fef3c7';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, -25);
      ctx.lineTo(0, -37);
      ctx.stroke();
      const fw = Math.sin(t * 4) * 2.5;
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.moveTo(0, -37);
      ctx.quadraticCurveTo(8, -36 + fw, 15, -34);
      ctx.lineTo(0, -29);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'payaso': {
      // Tropical sand + grass
      ctx.fillStyle = '#f5d08a';
      ctx.beginPath();
      ctx.ellipse(0, 14, 34, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#16a34a';
      ctx.beginPath();
      ctx.ellipse(-2, 10, 27, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      // Palm tree on right
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(19, 9);
      ctx.quadraticCurveTo(23, -4, 17, -11);
      ctx.stroke();
      ctx.strokeStyle = '#4ade80';
      ctx.lineWidth = 2.2;
      for (const a of [-2.4, -1.5, -0.5, 0.2]) {
        ctx.beginPath();
        ctx.moveTo(17, -11);
        ctx.lineTo(17 + Math.cos(a) * 10, -11 + Math.sin(a) * 7);
        ctx.stroke();
      }
      // Striped circus tent
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.moveTo(-22, 10);
      ctx.quadraticCurveTo(-5, -18, -3, -21);
      ctx.quadraticCurveTo(-1, -18, 16, 10);
      ctx.closePath();
      ctx.fill();
      // Gold stripes
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.moveTo(-12, 10);
      ctx.lineTo(-3, -21);
      ctx.lineTo(-4, 10);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(3, 10);
      ctx.lineTo(-3, -21);
      ctx.lineTo(10, 10);
      ctx.closePath();
      ctx.fill();
      // Doorway
      ctx.fillStyle = '#450a0a';
      ctx.beginPath();
      ctx.arc(-3, 10, 5, Math.PI, 0);
      ctx.fill();
      // Pennant
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-3, -21);
      ctx.lineTo(-3, -31);
      ctx.stroke();
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.moveTo(-3, -31);
      ctx.lineTo(8, -28 + Math.sin(t * 4.5) * 1.5);
      ctx.lineTo(-3, -25);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'baratie': {
      // Gentle bobbing floating restaurant vessel
      const bob = Math.sin(t * 2.1) * 1.8;
      ctx.translate(0, bob);
      // Water ripple ring
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(0, 13, 35, 9, 0, 0, Math.PI * 2);
      ctx.stroke();
      // Main ship hull (ocean-blue fish body)
      ctx.fillStyle = '#1d4ed8';
      ctx.beginPath();
      ctx.moveTo(-30, 3);
      ctx.quadraticCurveTo(0, -10, 28, 3);
      ctx.quadraticCurveTo(22, 16, -24, 15);
      ctx.closePath();
      ctx.fill();
      // Cream deck superstructure
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(-16, -12, 30, 14);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(-18, -14, 34, 4);
      // Glowing restaurant windows
      ctx.fillStyle = '#fbbf24';
      for (const wx of [-11, -3, 5]) {
        ctx.fillRect(wx, -7, 5, 5);
      }
      // Golden dorsal fin crest & fish mouth
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.moveTo(-4, -14);
      ctx.lineTo(6, -28);
      ctx.lineTo(12, -14);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.moveTo(22, 2);
      ctx.lineTo(35, -3);
      ctx.lineTo(31, 9);
      ctx.closePath();
      ctx.fill();
      // Tail fin
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.moveTo(-27, 3);
      ctx.lineTo(-37, -6);
      ctx.lineTo(-36, 12);
      ctx.closePath();
      ctx.fill();
      // Flag
      ctx.strokeStyle = '#fde68a';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(2, -26);
      ctx.lineTo(2, -34);
      ctx.stroke();
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(2, -34, 9, 5);
      break;
    }

    case 'alabasta': {
      // Desert dunes base
      ctx.fillStyle = '#d97706';
      ctx.beginPath();
      ctx.ellipse(0, 14, 36, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.ellipse(0, 10, 31, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      // Back pyramid
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.moveTo(2, 8);
      ctx.lineTo(16, -20);
      ctx.lineTo(28, 8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#b45309';
      ctx.beginPath();
      ctx.moveTo(16, -20);
      ctx.lineTo(28, 8);
      ctx.lineTo(18, 9);
      ctx.closePath();
      ctx.fill();
      // Front main pyramid
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.moveTo(-25, 11);
      ctx.lineTo(-7, -23);
      ctx.lineTo(11, 11);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#d97706';
      ctx.beginPath();
      ctx.moveTo(-7, -23);
      ctx.lineTo(11, 11);
      ctx.lineTo(-4, 12);
      ctx.closePath();
      ctx.fill();
      // Sapphire oasis pond
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.ellipse(16, 14, 8, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'skypiea': {
      // Ascending Knock Up Stream mist column below
      const mistG = ctx.createLinearGradient(0, 12, 0, 40);
      mistG.addColorStop(0, 'rgba(224,242,254,0.6)');
      mistG.addColorStop(1, 'rgba(56,189,248,0)');
      ctx.fillStyle = mistG;
      ctx.beginPath();
      ctx.moveTo(-14, 12);
      ctx.lineTo(14, 12);
      ctx.lineTo(22, 42);
      ctx.lineTo(-22, 42);
      ctx.closePath();
      ctx.fill();

      const floatY = Math.sin(t * 1.9) * 3;
      ctx.translate(0, floatY);
      // Fluffy cumulus cloud island
      ctx.fillStyle = '#e0f2fe';
      for (const [cx, cy, cr] of [
        [-22, 8, 12],
        [-8, 11, 14],
        [9, 10, 14],
        [22, 7, 11],
        [0, 3, 15],
      ]) {
        ctx.beginPath();
        ctx.arc(cx, cy, cr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(0, 2, 26, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      // Upper Yard emerald grove
      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.ellipse(-6, 1, 14, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      // Giant Jack beanstalk curve
      ctx.strokeStyle = '#15803d';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-8, 2);
      ctx.quadraticCurveTo(-20, -14, -10, -24);
      ctx.stroke();
      // Golden Shandora Belfry & Bell
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(2, -16, 13, 17);
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.moveTo(0, -15);
      ctx.lineTo(8.5, -26);
      ctx.lineTo(17, -15);
      ctx.closePath();
      ctx.fill();
      // Golden aura shimmer
      const shine = 0.25 + Math.sin(t * 3.5) * 0.15;
      ctx.fillStyle = `rgba(254, 240, 138, ${shine})`;
      ctx.beginPath();
      ctx.arc(8.5, -18, 12, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'marineford': {
      // Crescent ice-slate harbor bay
      ctx.fillStyle = '#bae6fd';
      ctx.beginPath();
      ctx.ellipse(0, 16, 40, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.arc(0, 12, 34, Math.PI * 0.9, Math.PI * 2.1);
      ctx.fill();
      ctx.fillStyle = '#0f2d48';
      ctx.beginPath();
      ctx.ellipse(0, 16, 22, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      // Flanking bastions
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(-30, -2, 13, 13);
      ctx.fillRect(17, -2, 13, 13);
      ctx.fillStyle = '#1e3a8a';
      ctx.fillRect(-31, -5, 15, 3);
      ctx.fillRect(16, -5, 15, 3);
      // Iconic tiered HQ fortress
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(-15, -16, 30, 22);
      ctx.fillStyle = '#334155';
      ctx.fillRect(-17, -18, 34, 4);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(-9, -30, 18, 13);
      ctx.fillStyle = '#1e3a8a';
      ctx.fillRect(-11, -33, 22, 4);
      // Red/Gold Justice crest
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-3, -27, 6, 7);
      // Flanking spires
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, -33);
      ctx.lineTo(0, -44);
      ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.moveTo(0, -44);
      ctx.lineTo(13, -40 + Math.sin(t * 4.2) * 1.5);
      ctx.lineTo(0, -36);
      ctx.closePath();
      ctx.fill();
      break;
    }
  }

  ctx.restore();
}

function drawPlayerPin(ctx: CanvasRenderingContext2D, x: number, y: number, t: number) {
  const pulse = 1 + Math.sin(t * 4.5) * 0.16;
  ctx.save();
  ctx.translate(x, y - 34 + Math.sin(t * 3.2) * 3);

  // Expanding pulse halo
  ctx.strokeStyle = `rgba(253, 224, 71, ${0.75 - (pulse - 0.84) * 1.4})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 6, 13 * pulse, 0, Math.PI * 2);
  ctx.stroke();

  // Golden pin drop
  ctx.fillStyle = '#fde047';
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(0, 12);
  ctx.bezierCurveTo(-11, 2, -11, -12, 0, -12);
  ctx.bezierCurveTo(11, -12, 11, 2, 0, 12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Mini ship sail icon inside pin
  ctx.fillStyle = '#0c4a6e';
  ctx.beginPath();
  ctx.moveTo(-5, 0);
  ctx.lineTo(5, 0);
  ctx.lineTo(3, 3);
  ctx.lineTo(-3, 3);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(0, -8);
  ctx.lineTo(5, -1);
  ctx.lineTo(0, -1);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function drawLockSeal(ctx: CanvasRenderingContext2D, x: number, y: number, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  ctx.fillStyle = '#450a0a';
  ctx.strokeStyle = '#fca5a5';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Padlock shackle
  ctx.strokeStyle = '#fecaca';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, -2, 3.2, Math.PI, 0);
  ctx.stroke();
  // Body
  ctx.fillStyle = '#fca5a5';
  ctx.fillRect(-4, -1.5, 8, 6);

  ctx.restore();
}

export const WorldMapChart: React.FC<WorldMapChartProps> = ({
  player,
  seaKingActive,
  seaKingZoneId,
  wildFruitActive,
  wildFruitZoneName,
  onTravel,
  onClose,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hover, setHover] = useState<HoverTarget | null>(null);

  const seaRoutes = useMemo(() => {
    const routes: {
      seaZoneId: ZoneId;
      fromId: string;
      toId: string;
      x0: number;
      y0: number;
      cx: number;
      cy: number;
      x1: number;
      y1: number;
      mx: number;
      my: number;
    }[] = [];

    for (let i = 0; i < ISLAND_PROGRESSION.length - 1; i++) {
      const from = ISLAND_PROGRESSION[i];
      const to = ISLAND_PROGRESSION[i + 1];
      if (!from.nextSeaZoneId) continue;
      const p0 = ISLAND_COORDS[from.id];
      const p1 = ISLAND_COORDS[to.id];
      const ctrl = ROUTE_CTRL_OFFSETS[i] || { cx: (p0.x + p1.x) / 2, cy: (p0.y + p1.y) / 2 };
      const mid = quadPoint(p0.x, p0.y, ctrl.cx, ctrl.cy, p1.x, p1.y, 0.5);
      routes.push({
        seaZoneId: from.nextSeaZoneId,
        fromId: from.id,
        toId: to.id,
        x0: p0.x,
        y0: p0.y,
        cx: ctrl.cx,
        cy: ctrl.cy,
        x1: p1.x,
        y1: p1.y,
        mx: mid.x,
        my: mid.y,
      });
    }
    return routes;
  }, []);

  const wildFruitIslandId = useMemo(() => {
    if (!wildFruitActive || !wildFruitZoneName) return null;
    const lower = wildFruitZoneName.toLowerCase();
    for (const isl of ISLAND_PROGRESSION) {
      const safeName = ZONE_MAP[isl.safeZoneId]?.name.toLowerCase() || '';
      const combatName = ZONE_MAP[isl.combatZoneId]?.name.toLowerCase() || '';
      if (
        lower.includes(isl.label.toLowerCase()) ||
        (safeName && lower.includes(safeName.split(' · ')[0])) ||
        (combatName && lower.includes(combatName.split(' · ')[0]))
      ) {
        return isl.id;
      }
    }
    return null;
  }, [wildFruitActive, wildFruitZoneName]);

  const resolvedPlayerZone: ZoneId = player.zoneId === 'mar_abierto' ? 'mar_1' : player.zoneId;
  const resolvedSeaKingZone: ZoneId | undefined =
    seaKingZoneId === 'mar_abierto' ? 'mar_1' : seaKingZoneId;

  const hoverRef = useRef<HoverTarget | null>(null);
  hoverRef.current = hover;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = CHART_W * dpr;
    canvas.height = CHART_H * dpr;

    let raf = 0;
    const start = performance.now();

    const render = (now: number) => {
      const t = (now - start) / 1000;
      ctx.save();
      ctx.scale(dpr, dpr);

      // 1. Deep pelagic ocean bathymetry gradient
      const bg = ctx.createRadialGradient(480, 210, 40, 480, 220, 560);
      bg.addColorStop(0, '#0c4a6e');
      bg.addColorStop(0.55, '#082f49');
      bg.addColorStop(1, '#041a2b');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, CHART_W, CHART_H);

      // Subtle parchment-tinted Grand Line central current band
      const band = ctx.createLinearGradient(0, 320, CHART_W, 130);
      band.addColorStop(0, 'rgba(56, 189, 248, 0.08)');
      band.addColorStop(0.5, 'rgba(125, 211, 252, 0.12)');
      band.addColorStop(1, 'rgba(251, 191, 36, 0.07)');
      ctx.fillStyle = band;
      ctx.beginPath();
      ctx.moveTo(0, 235);
      ctx.bezierCurveTo(300, 145, 620, 290, CHART_W, 125);
      ctx.lineTo(CHART_W, 330);
      ctx.bezierCurveTo(640, 410, 320, 390, 0, 405);
      ctx.closePath();
      ctx.fill();

      // 2. Nautical latitude/longitude grid & frame ticks
      ctx.strokeStyle = 'rgba(217, 178, 102, 0.12)';
      ctx.lineWidth = 1;
      for (let gx = 80; gx < CHART_W; gx += 80) {
        ctx.beginPath();
        ctx.moveTo(gx, 14);
        ctx.lineTo(gx, CHART_H - 14);
        ctx.stroke();
      }
      for (let gy = 70; gy < CHART_H; gy += 70) {
        ctx.beginPath();
        ctx.moveTo(14, gy);
        ctx.lineTo(CHART_W - 14, gy);
        ctx.stroke();
      }

      // 3. Compass Rose (Rosa de los Vientos) in open lower-right water
      drawCompassRose(ctx, 818, 356, 54, t);

      // Subtle title cartouche at top-left
      ctx.save();
      ctx.fillStyle = 'rgba(6, 20, 34, 0.65)';
      ctx.strokeStyle = 'rgba(245, 208, 128, 0.45)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(24, 22, 248, 52, 8);
      ctx.fill();
      ctx.stroke();
      ctx.font = 'bold 17px Georgia, serif';
      ctx.fillStyle = '#fde68a';
      ctx.fillText('Carta Náutica · Grand Line', 38, 45);
      ctx.font = '11px system-ui, sans-serif';
      ctx.fillStyle = '#bae6fd';
      ctx.fillText('Desbloquea cada isla completando misiones', 38, 63);
      ctx.restore();

      // 4. Shimmering ocean wavelets & ambient sea sparkles
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.16)';
      ctx.lineWidth = 1.3;
      for (let i = 0; i < 24; i++) {
        const wx = ((i * 113 + t * (6 + (i % 3) * 2)) % (CHART_W + 40)) - 20;
        const wy = 40 + ((i * 79) % (CHART_H - 80));
        ctx.beginPath();
        ctx.moveTo(wx - 9, wy);
        ctx.quadraticCurveTo(wx - 4, wy - 3, wx, wy);
        ctx.quadraticCurveTo(wx + 4, wy + 3, wx + 9, wy);
        ctx.stroke();
      }

      // 5. Sea Routes (curvilinear dotted lines + clickable midpoint buoys)
      for (const r of seaRoutes) {
        const unlock = getZoneUnlockStatus(player, r.seaZoneId);
        const isHovered = hoverRef.current?.kind === 'sea' && hoverRef.current.zoneId === r.seaZoneId;
        const isPlayerHere = resolvedPlayerZone === r.seaZoneId;
        const hasSeaKing = seaKingActive && resolvedSeaKingZone === r.seaZoneId;

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(r.x0, r.y0);
        ctx.quadraticCurveTo(r.cx, r.cy, r.x1, r.y1);
        ctx.lineCap = 'round';

        if (unlock.unlocked) {
          // Soft outer glow
          ctx.strokeStyle = isHovered ? 'rgba(253, 224, 71, 0.45)' : 'rgba(56, 189, 248, 0.25)';
          ctx.lineWidth = isHovered ? 7 : 5;
          ctx.stroke();

          ctx.strokeStyle = isHovered ? '#fde047' : '#7dd3fc';
          ctx.lineWidth = 2.4;
          ctx.setLineDash([8, 7]);
          ctx.lineDashOffset = -t * 22;
          ctx.stroke();
        } else {
          ctx.strokeStyle = isHovered ? 'rgba(248, 113, 113, 0.7)' : 'rgba(148, 163, 184, 0.36)';
          ctx.lineWidth = 2;
          ctx.setLineDash([5, 7]);
          ctx.stroke();
        }
        ctx.restore();

        // Midpoint clickable sea buoy
        ctx.save();
        ctx.translate(r.mx, r.my);
        if (hasSeaKing) {
          const vortexR = 16 + Math.sin(t * 5) * 4;
          const vg = ctx.createRadialGradient(0, 0, 2, 0, 0, vortexR);
          vg.addColorStop(0, 'rgba(239, 68, 68, 0.8)');
          vg.addColorStop(1, 'rgba(239, 68, 68, 0)');
          ctx.fillStyle = vg;
          ctx.beginPath();
          ctx.arc(0, 0, vortexR, 0, Math.PI * 2);
          ctx.fill();
        }

        if (unlock.unlocked) {
          ctx.fillStyle = isHovered ? '#0369a1' : isPlayerHere ? '#854d0e' : '#082f49';
          ctx.strokeStyle = hasSeaKing ? '#f87171' : isHovered || isPlayerHere ? '#fde047' : '#38bdf8';
          ctx.lineWidth = isHovered ? 2.4 : 1.7;
          ctx.beginPath();
          ctx.arc(0, 0, isHovered ? 11.5 : 9.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          // Tiny anchor / fin icon inside buoy
          if (hasSeaKing) {
            ctx.fillStyle = '#fca5a5';
            ctx.beginPath();
            ctx.moveTo(-4, 3);
            ctx.quadraticCurveTo(0, -6, 5, 3);
            ctx.closePath();
            ctx.fill();
          } else {
            ctx.fillStyle = '#bae6fd';
            ctx.beginPath();
            ctx.moveTo(-4, 1);
            ctx.lineTo(4, 1);
            ctx.lineTo(2.5, 4);
            ctx.lineTo(-2.5, 4);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#fef3c7';
            ctx.beginPath();
            ctx.moveTo(0, -5);
            ctx.lineTo(4, 0);
            ctx.lineTo(0, 0);
            ctx.closePath();
            ctx.fill();
          }
        } else {
          drawLockSeal(ctx, 0, 0, isHovered ? 1.05 : 0.85);
        }
        ctx.restore();

        if (isPlayerHere) {
          drawPlayerPin(ctx, r.mx, r.my + 18, t);
        }
      }

      // 6. Islands with illustrated landmarks + progress pills + pins
      for (const isl of ISLAND_PROGRESSION) {
        const pos = ISLAND_COORDS[isl.id];
        if (!pos) continue;
        const unlock = getZoneUnlockStatus(player, isl.safeZoneId);
        const prog = getIslandQuestProgress(player, isl.combatZoneId);
        const isHovered =
          hoverRef.current?.kind === 'island' &&
          (hoverRef.current.zoneId === isl.safeZoneId || hoverRef.current.zoneId === isl.combatZoneId);
        const isPlayerHere =
          resolvedPlayerZone === isl.safeZoneId || resolvedPlayerZone === isl.combatZoneId;
        const hasWildFruit = wildFruitIslandId === isl.id;

        // Hover halo
        if (isHovered) {
          ctx.save();
          ctx.strokeStyle = unlock.unlocked ? '#fde047' : '#f87171';
          ctx.lineWidth = 2.4;
          ctx.setLineDash([5, 4]);
          ctx.beginPath();
          ctx.ellipse(pos.x, pos.y + 4, 48, 30, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // Wild Devil Fruit violet aura
        if (hasWildFruit) {
          const fr = 38 + Math.sin(t * 4) * 5;
          const fg = ctx.createRadialGradient(pos.x, pos.y, 4, pos.x, pos.y, fr);
          fg.addColorStop(0, 'rgba(192, 132, 252, 0.55)');
          fg.addColorStop(1, 'rgba(168, 85, 247, 0)');
          ctx.fillStyle = fg;
          ctx.beginPath();
          ctx.arc(pos.x, pos.y, fr, 0, Math.PI * 2);
          ctx.fill();
        }

        drawIslandLandmark(ctx, isl.id, pos.x, pos.y, t, unlock.unlocked);

        // Lock seal badge for locked islands
        if (!unlock.unlocked) {
          drawLockSeal(ctx, pos.x + 28, pos.y - 16, 0.95);
        }

        // Wild fruit orb badge
        if (hasWildFruit) {
          const fy = pos.y - 26 + Math.sin(t * 4.5) * 2.5;
          ctx.fillStyle = '#a855f7';
          ctx.strokeStyle = '#f5d0fe';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(pos.x - 28, fy, 7.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#4ade80';
          ctx.fillRect(pos.x - 29, fy - 11, 2, 4);
        }

        // Island nameplate banner + mini quest progress bar
        const labelY = pos.y + pos.labelOffsetY - 12;
        const text = isl.label;
        ctx.font = 'bold 12px Georgia, serif';
        const tw = Math.max(82, ctx.measureText(text).width + 20);
        const bx = pos.x - tw / 2;

        ctx.fillStyle = isPlayerHere
          ? 'rgba(113, 63, 18, 0.92)'
          : unlock.unlocked
            ? 'rgba(6, 20, 34, 0.88)'
            : 'rgba(15, 23, 42, 0.85)';
        ctx.strokeStyle = isPlayerHere
          ? '#fde047'
          : prog.allClaimed
            ? '#4ade80'
            : unlock.unlocked
              ? 'rgba(245, 208, 128, 0.55)'
              : 'rgba(248, 113, 113, 0.45)';
        ctx.lineWidth = isPlayerHere ? 1.8 : 1.1;
        ctx.beginPath();
        ctx.roundRect(bx, labelY - 10, tw, 27, 5);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = unlock.unlocked ? '#fef3c7' : '#cbd5e1';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, pos.x, labelY - 1);

        // Mini progress bar inside nameplate
        const barW = tw - 16;
        const barX = pos.x - barW / 2;
        const barY = labelY + 8;
        ctx.fillStyle = 'rgba(255,255,255,0.14)';
        ctx.fillRect(barX, barY, barW, 4);
        const ratio = prog.total > 0 ? Math.min(1, prog.claimed / prog.total) : 1;
        ctx.fillStyle = prog.allClaimed ? '#4ade80' : '#fbbf24';
        ctx.fillRect(barX, barY, barW * ratio, 4);

        if (isPlayerHere) {
          drawPlayerPin(ctx, pos.x, pos.y, t);
        }
      }

      // 7. Subtle drifting mist clouds at top/bottom corners
      ctx.fillStyle = 'rgba(224, 242, 254, 0.06)';
      for (let c = 0; c < 4; c++) {
        const cx = ((c * 290 + t * (9 + c * 2)) % (CHART_W + 220)) - 110;
        const cy = c % 2 === 0 ? 52 + c * 8 : CHART_H - 42;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 58, 14, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // 8. Antique brass inner border & corner rivets + soft vignette
      const vig = ctx.createRadialGradient(CHART_W / 2, CHART_H / 2, 280, CHART_W / 2, CHART_H / 2, 590);
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, 'rgba(2, 10, 20, 0.55)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, CHART_W, CHART_H);

      // Degree tick border
      ctx.strokeStyle = 'rgba(245, 208, 128, 0.55)';
      ctx.lineWidth = 2;
      ctx.strokeRect(8, 8, CHART_W - 16, CHART_H - 16);
      ctx.strokeStyle = 'rgba(245, 208, 128, 0.25)';
      ctx.lineWidth = 1;
      ctx.strokeRect(13, 13, CHART_W - 26, CHART_H - 26);

      // Corner brass rivets
      ctx.fillStyle = '#fde68a';
      for (const [rx, ry] of [
        [14, 14],
        [CHART_W - 14, 14],
        [14, CHART_H - 14],
        [CHART_W - 14, CHART_H - 14],
      ]) {
        ctx.beginPath();
        ctx.arc(rx, ry, 3, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
      raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [player, seaRoutes, seaKingActive, resolvedSeaKingZone, resolvedPlayerZone, wildFruitIslandId]);

  const hitTest = (clientX: number, clientY: number): HoverTarget | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * CHART_W;
    const y = ((clientY - rect.top) / rect.height) * CHART_H;

    // 1. Islands first (larger hit area)
    for (const isl of ISLAND_PROGRESSION) {
      const pos = ISLAND_COORDS[isl.id];
      if (!pos) continue;
      const dx = x - pos.x;
      const dy = y - pos.y;
      if (dx * dx + dy * dy <= pos.radius * pos.radius) {
        const unlock = getZoneUnlockStatus(player, isl.safeZoneId);
        const prog = getIslandQuestProgress(player, isl.combatZoneId);
        const cZone = ZONE_MAP[isl.combatZoneId];
        const bossName = cZone?.bossId ? ENEMIES[cZone.bossId]?.name : undefined;
        return {
          kind: 'island',
          zoneId: isl.safeZoneId,
          title: isl.label,
          subtitle: pos.tag,
          x: pos.x,
          y: pos.y,
          unlocked: unlock.unlocked,
          unlockMsg: unlock.message,
          claimed: prog.claimed,
          total: prog.total,
          bossName,
          minPower: cZone?.minPower || 0,
          isHere: resolvedPlayerZone === isl.safeZoneId || resolvedPlayerZone === isl.combatZoneId,
          hasWildFruit: wildFruitIslandId === isl.id,
        };
      }
    }

    // 2. Sea route midpoint buoys
    for (const r of seaRoutes) {
      const dx = x - r.mx;
      const dy = y - r.my;
      if (dx * dx + dy * dy <= 18 * 18) {
        const sz = ZONE_MAP[r.seaZoneId];
        const unlock = getZoneUnlockStatus(player, r.seaZoneId);
        return {
          kind: 'sea',
          zoneId: r.seaZoneId,
          title: sz?.name.split(' · ')[0] || 'Ruta Marina',
          subtitle: 'Ruta de Barcos · Bestias Marinas',
          x: r.mx,
          y: r.my,
          unlocked: unlock.unlocked,
          unlockMsg: unlock.message,
          claimed: unlock.claimed,
          total: unlock.total,
          isHere: resolvedPlayerZone === r.seaZoneId,
          hasSeaKing: seaKingActive && resolvedSeaKingZone === r.seaZoneId,
        };
      }
    }

    return null;
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    setHover(hitTest(e.clientX, e.clientY));
  };

  const handleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const target = hitTest(e.clientX, e.clientY);
    if (!target) return;
    onTravel(target.zoneId);
    if (target.unlocked) onClose();
  };

  return (
    <div className="relative w-full overflow-hidden rounded-xl border-2 border-[#b45309]/80 bg-[#041a2b] shadow-[0_8px_32px_rgba(0,0,0,0.55)]">
      <canvas
        ref={canvasRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setHover(null)}
        onClick={handleClick}
        className={`block w-full h-auto ${hover ? 'cursor-pointer' : 'cursor-default'}`}
        style={{ aspectRatio: `${CHART_W} / ${CHART_H}` }}
      />

      {hover && (
        <div
          className="pointer-events-none absolute z-20 w-[235px] rounded-lg border border-[#fbbf24]/65 bg-[#061422]/95 p-2.5 text-xs shadow-2xl backdrop-blur-sm"
          style={{
            left: `${Math.min(Math.max((hover.x / CHART_W) * 100, 14), 86)}%`,
            top: `${(hover.y / CHART_H) * 100 < 48 ? (hover.y / CHART_H) * 100 + 11 : (hover.y / CHART_H) * 100 - 11}%`,
            transform: `translate(-50%, ${(hover.y / CHART_H) * 100 < 48 ? '0%' : '-100%'})`,
          }}
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="font-display font-bold text-[#fde68a] text-[13px] leading-tight">
                {hover.title}
                {hover.isHere && <span className="ml-1 text-[10.5px] font-sans text-[#4ade80]">(Aquí)</span>}
              </div>
              <div className="text-[11px] text-[#7dd3fc]">{hover.subtitle}</div>
            </div>
            <span
              className={`px-1.5 py-0.5 rounded text-[10px] font-bold shrink-0 ${
                hover.unlocked ? 'bg-[#052e16] text-[#86efac]' : 'bg-[#450a0a] text-[#fca5a5]'
              }`}
            >
              {hover.unlocked ? 'Abierta' : 'Bloqueada'}
            </span>
          </div>

          {hover.kind === 'island' && (
            <div className="mt-2 space-y-1">
              <div className="flex items-center justify-between text-[11px] text-[#cbd5e1]">
                <span>Misiones de historia</span>
                <span className="font-mono-num font-bold text-[#fde047]">
                  {hover.claimed}/{hover.total}
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className={`h-full transition-all ${hover.total > 0 && hover.claimed >= hover.total ? 'bg-[#4ade80]' : 'bg-[#fbbf24]'}`}
                  style={{ width: `${hover.total > 0 ? Math.min(100, (hover.claimed / hover.total) * 100) : 100}%` }}
                />
              </div>
              {hover.bossName && (
                <div className="text-[11px] text-[#fca5a5]">Jefe: <span className="font-semibold text-white">{hover.bossName}</span></div>
              )}
              {typeof hover.minPower === 'number' && hover.minPower > 0 && (
                <div className="text-[11px] text-[#94a3b8]">
                  Poder rec.: <span className="font-mono-num text-[#cbd5e1]">{hover.minPower.toLocaleString('es-ES')}</span>
                </div>
              )}
            </div>
          )}

          {hover.hasSeaKing && (
            <div className="mt-1.5 text-[11px] font-bold text-[#f87171]">
              ¡Rey Marino activo en esta ruta!
            </div>
          )}
          {hover.hasWildFruit && (
            <div className="mt-1.5 text-[11px] font-bold text-[#d8b4fe]">
              ¡Árbol de Fruta del Diablo brotando!
            </div>
          )}

          <div className={`mt-2 pt-1.5 border-t border-white/10 text-[11px] font-semibold ${hover.unlocked ? 'text-[#86efac]' : 'text-[#fca5a5]'}`}>
            {hover.unlocked ? 'Clic para zarpar a esta zona' : hover.unlockMsg}
          </div>
        </div>
      )}
    </div>
  );
};
