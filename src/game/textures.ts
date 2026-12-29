import * as THREE from 'three';

function makeCanvas(size = 256): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

export function createWaterTexture(anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256);
  const grad = ctx.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0, '#0d6e9e');
  grad.addColorStop(0.5, '#1285b5');
  grad.addColorStop(1, '#0b5c8a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle caustics / ripple highlights
  ctx.strokeStyle = 'rgba(186, 238, 255, 0.22)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 46; i++) {
    const x = (i * 53) % 256;
    const y = (i * 97) % 256;
    const rx = 14 + (i % 18);
    ctx.beginPath();
    ctx.ellipse(x, y, rx, 4 + (i % 4), 0.2, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(220, 248, 255, 0.14)';
  for (let i = 0; i < 32; i++) {
    const x = (i * 71) % 256;
    const y = (i * 39) % 256;
    ctx.beginPath();
    ctx.arc(x, y, 2 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(28, 28);
  tex.anisotropy = anisotropy;
  return tex;
}

export function createWoodTexture(anisotropy: number, base = '#855832'): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);

  const plankH = 32;
  for (let y = 0; y < 256; y += plankH) {
    const shade = (y / plankH) % 2 === 0 ? 12 : -10;
    ctx.fillStyle = shade > 0 ? 'rgba(255,220,175,0.08)' : 'rgba(20,10,0,0.12)';
    ctx.fillRect(0, y, 256, plankH);

    // Grain lines
    ctx.strokeStyle = 'rgba(40, 22, 8, 0.25)';
    ctx.lineWidth = 1.5;
    for (let g = 0; g < 6; g++) {
      ctx.beginPath();
      const gy = y + 4 + g * 4.5;
      ctx.moveTo(0, gy);
      ctx.bezierCurveTo(80, gy + ((g % 2) * 3 - 1.5), 170, gy - 1.5, 256, gy);
      ctx.stroke();
    }

    // Plank seam
    ctx.fillStyle = 'rgba(25, 14, 5, 0.55)';
    ctx.fillRect(0, y + plankH - 2, 256, 2);

    // Nails
    ctx.fillStyle = '#27272a';
    const nx = ((y / plankH) * 64) % 200 + 24;
    ctx.fillRect(nx, y + 6, 3, 3);
    ctx.fillRect(nx, y + plankH - 10, 3, 3);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = anisotropy;
  return tex;
}

export function createStoneTexture(anisotropy: number, base = '#7c8591'): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);

  const rowH = 32;
  for (let row = 0; row < 8; row++) {
    const offset = row % 2 === 0 ? 0 : 32;
    for (let col = -1; col < 5; col++) {
      const x = col * 64 + offset;
      const y = row * rowH;
      const tone = ((row * 7 + col * 13) & 3) * 8 - 12;
      ctx.fillStyle = tone >= 0 ? `rgba(255,255,255,${tone / 220})` : `rgba(0,0,0,${-tone / 200})`;
      ctx.fillRect(x + 2, y + 2, 60, rowH - 4);
      ctx.strokeStyle = 'rgba(15, 23, 34, 0.35)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 1, y + 1, 62, rowH - 2);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = anisotropy;
  return tex;
}

export function createSailTexture(colorHex: string, anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256);
  ctx.fillStyle = '#f5eedc';
  ctx.fillRect(0, 0, 256, 256);

  // Colored pirate bands
  ctx.fillStyle = colorHex;
  ctx.fillRect(0, 0, 256, 36);
  ctx.fillRect(0, 220, 256, 36);

  // Subtle fabric stitch seams
  ctx.strokeStyle = 'rgba(120, 96, 65, 0.25)';
  ctx.lineWidth = 2;
  for (let x = 32; x < 256; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 256);
    ctx.stroke();
  }

  // Stylized skull / compass emblem
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.arc(128, 118, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(108, 138, 40, 22);
  ctx.fillStyle = '#f5eedc';
  ctx.beginPath();
  ctx.arc(115, 118, 8, 0, Math.PI * 2);
  ctx.arc(141, 118, 8, 0, Math.PI * 2);
  ctx.fill();

  // Crossbones
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(78, 82);
  ctx.lineTo(178, 174);
  ctx.moveTo(178, 82);
  ctx.lineTo(78, 174);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128);
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 58);
  grad.addColorStop(0, 'rgba(8, 14, 24, 0.55)');
  grad.addColorStop(0.55, 'rgba(8, 14, 24, 0.25)');
  grad.addColorStop(1, 'rgba(8, 14, 24, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  return tex;
}
