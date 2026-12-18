/**
 * The vessel wall's picture, drawn once with a 2D canvas (no image files to download).
 * Dark red tissue with soft blotches and thin branching capillaries. Everything is drawn
 * "wrapped" (again one tile to each side) so the picture repeats along the tube without seams.
 */

import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three';
import { seeded } from '../game/random';

const W = 512;
const H = 256;

/** base = background colour, capillary = "r, g, b" of the thin vessels (from the chosen look). */
export function makeWallTexture(base = '#4a0a12', capillary = '255, 120, 125'): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const g = canvas.getContext('2d')!;
  const rand = seeded(20261212);

  g.fillStyle = base;
  g.fillRect(0, 0, W, H);

  const wrapped = (draw: (ox: number, oy: number) => void) => {
    for (const ox of [-W, 0, W]) for (const oy of [-H, 0, H]) draw(ox, oy);
  };

  // soft blotches of lighter and darker tissue
  for (let i = 0; i < 140; i++) {
    const x = rand() * W;
    const y = rand() * H;
    const r = 10 + rand() * 46;
    const light = rand() < 0.55;
    const colour = light ? `rgba(150, 32, 44, ${0.18 + rand() * 0.22})` : `rgba(28, 3, 8, ${0.25 + rand() * 0.3})`;
    wrapped((ox, oy) => {
      const grad = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
      grad.addColorStop(0, colour);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = grad;
      g.beginPath();
      g.arc(x + ox, y + oy, r, 0, Math.PI * 2);
      g.fill();
    });
  }

  // long folds running along the vessel
  for (let i = 0; i < 26; i++) {
    const y = rand() * H;
    const amp = 2 + rand() * 6;
    const freq = (1 + Math.floor(rand() * 3)) * ((Math.PI * 2) / W);
    const ph = rand() * Math.PI * 2;
    g.strokeStyle = `rgba(${rand() < 0.5 ? '255, 110, 110' : '20, 0, 4'}, ${0.08 + rand() * 0.12})`;
    g.lineWidth = 1 + rand() * 3;
    wrapped((_ox, oy) => {
      g.beginPath();
      for (let x = 0; x <= W; x += 8) {
        const yy = y + oy + Math.sin(x * freq + ph) * amp;
        if (x === 0) g.moveTo(x, yy);
        else g.lineTo(x, yy);
      }
      g.stroke();
    });
  }

  // thin branching capillaries
  const branch = (x: number, y: number, angle: number, len: number, width: number, depth: number) => {
    let cx = x;
    let cy = y;
    let a = angle;
    const steps = Math.floor(len / 6);
    const path: [number, number][] = [[cx, cy]];
    for (let s = 0; s < steps; s++) {
      a += (rand() - 0.5) * 0.7;
      cx += Math.cos(a) * 6;
      cy += Math.sin(a) * 6;
      path.push([cx, cy]);
      if (depth < 3 && rand() < 0.09) branch(cx, cy, a + (rand() < 0.5 ? 0.9 : -0.9), len * 0.55, width * 0.6, depth + 1);
    }
    g.strokeStyle = `rgba(${capillary}, ${0.22 + 0.1 * (3 - depth)})`;
    g.lineWidth = width;
    g.lineCap = 'round';
    wrapped((ox, oy) => {
      g.beginPath();
      path.forEach(([px, py], k) => (k === 0 ? g.moveTo(px + ox, py + oy) : g.lineTo(px + ox, py + oy)));
      g.stroke();
    });
  };
  for (let i = 0; i < 16; i++) branch(rand() * W, rand() * H, rand() * Math.PI * 2, 90 + rand() * 140, 1.2 + rand() * 1.6, 0);

  const tex = new CanvasTexture(canvas);
  tex.wrapS = RepeatWrapping;
  tex.wrapT = RepeatWrapping;
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Oyun Aşaması 5: the heart muscle seen from inside: long muscle ridges (in the ventricles they stand
 * out as thick bands) over dark red tissue with a few capillaries. Wrapped like the vessel wall.
 */
export function makeMuscleTexture(base = '#5a0e18', ridge = '170, 40, 52', seed = 5): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const g = canvas.getContext('2d')!;
  const rand = seeded(seed);
  g.fillStyle = base;
  g.fillRect(0, 0, W, H);
  const wrapped = (draw: (ox: number, oy: number) => void) => {
    for (const ox of [-W, 0, W]) for (const oy of [-H, 0, H]) draw(ox, oy);
  };
  for (let i = 0; i < 90; i++) {
    const x = rand() * W;
    const y = rand() * H;
    const r = 14 + rand() * 50;
    const colour = rand() < 0.5 ? `rgba(${ridge}, ${0.12 + rand() * 0.15})` : `rgba(25, 2, 6, ${0.25 + rand() * 0.3})`;
    wrapped((ox, oy) => {
      const grad = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
      grad.addColorStop(0, colour);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = grad;
      g.beginPath();
      g.arc(x + ox, y + oy, r, 0, Math.PI * 2);
      g.fill();
    });
  }
  // muscle ridges: broad, soft bands (a light edge over a dark shadow), like the walls of a real heart
  for (let i = 0; i < 16; i++) {
    const y = rand() * H;
    const amp = 8 + rand() * 22;
    const freq = (1 + Math.floor(rand() * 2)) * ((Math.PI * 2) / W);
    const ph = rand() * Math.PI * 2;
    const width = 10 + rand() * 16;
    for (const [colour, dy, w] of [
      ['rgba(18, 1, 4, 0.32)', width * 0.5, width * 1.4],
      [`rgba(${ridge}, 0.3)`, 0, width],
      ['rgba(255, 160, 160, 0.08)', -width * 0.25, width * 0.4],
    ] as [string, number, number][]) {
      g.strokeStyle = colour;
      g.lineWidth = w;
      g.lineCap = 'round';
      wrapped((_ox, oy) => {
        g.beginPath();
        for (let x = 0; x <= W; x += 8) {
          const yy = y + oy + dy + Math.sin(x * freq + ph) * amp;
          if (x === 0) g.moveTo(x, yy);
          else g.lineTo(x, yy);
        }
        g.stroke();
      });
    }
  }
  // a few thin capillaries
  for (let i = 0; i < 10; i++) {
    let x = rand() * W;
    let y = rand() * H;
    let a = rand() * Math.PI * 2;
    const path: [number, number][] = [[x, y]];
    for (let s = 0; s < 26; s++) {
      a += (rand() - 0.5) * 0.7;
      x += Math.cos(a) * 6;
      y += Math.sin(a) * 6;
      path.push([x, y]);
    }
    g.strokeStyle = `rgba(255, 120, 125, ${0.18 + rand() * 0.15})`;
    g.lineWidth = 1 + rand() * 1.4;
    wrapped((ox, oy) => {
      g.beginPath();
      path.forEach(([px, py], k) => (k === 0 ? g.moveTo(px + ox, py + oy) : g.lineTo(px + ox, py + oy)));
      g.stroke();
    });
  }
  const tex = new CanvasTexture(canvas);
  tex.wrapS = RepeatWrapping;
  tex.wrapT = RepeatWrapping;
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Oyun Aşaması 5: inside the lungs the vessel runs between air sacs (alveoli): light pink, round
 * pockets with fine capillaries around them, where the blood takes oxygen.
 */
export function makeLungTexture(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const g = canvas.getContext('2d')!;
  const rand = seeded(77);
  g.fillStyle = '#8a3442';
  g.fillRect(0, 0, W, H);
  const wrapped = (draw: (ox: number, oy: number) => void) => {
    for (const ox of [-W, 0, W]) for (const oy of [-H, 0, H]) draw(ox, oy);
  };
  for (let i = 0; i < 70; i++) {
    const x = rand() * W;
    const y = rand() * H;
    const r = 12 + rand() * 22;
    wrapped((ox, oy) => {
      const grad = g.createRadialGradient(x + ox - r * 0.2, y + oy - r * 0.2, r * 0.1, x + ox, y + oy, r);
      grad.addColorStop(0, 'rgba(255, 214, 220, 0.85)');
      grad.addColorStop(0.7, 'rgba(232, 150, 165, 0.55)');
      grad.addColorStop(1, 'rgba(110, 30, 45, 0.9)');
      g.fillStyle = grad;
      g.beginPath();
      g.arc(x + ox, y + oy, r, 0, Math.PI * 2);
      g.fill();
    });
  }
  for (let i = 0; i < 40; i++) {
    let x = rand() * W;
    let y = rand() * H;
    let a = rand() * Math.PI * 2;
    const path: [number, number][] = [[x, y]];
    for (let s = 0; s < 22; s++) {
      a += (rand() - 0.5) * 0.9;
      x += Math.cos(a) * 6;
      y += Math.sin(a) * 6;
      path.push([x, y]);
    }
    g.strokeStyle = `rgba(200, 30, 50, ${0.35 + rand() * 0.3})`;
    g.lineWidth = 1 + rand() * 1.5;
    wrapped((ox, oy) => {
      g.beginPath();
      path.forEach(([px, py], k) => (k === 0 ? g.moveTo(px + ox, py + oy) : g.lineTo(px + ox, py + oy)));
      g.stroke();
    });
  }
  const tex = new CanvasTexture(canvas);
  tex.wrapS = RepeatWrapping;
  tex.wrapT = RepeatWrapping;
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
