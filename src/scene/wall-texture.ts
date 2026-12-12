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
