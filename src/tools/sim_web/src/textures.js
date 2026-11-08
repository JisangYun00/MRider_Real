// Canvas-drawn textures: labels, silkscreen, tread, chequer plate. No image assets to ship.
import * as THREE from 'three';

const cache = new Map();
function canvasTex(key, w, h, draw, repeat) {
  if (cache.has(key)) return cache.get(key);
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  cache.set(key, t);
  return t;
}

// Centred lines of text on a flat background — labels, plates, silkscreen.
// lines: [[text, sizeFraction, color?, weight?], ...]
export function label(key, w, h, bg, fg, lines, border) {
  return canvasTex(key, w, h, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    if (border) { const i = h * 0.05; g.strokeStyle = border; g.lineWidth = h * 0.04; g.strokeRect(i, i, w - 2 * i, h - 2 * i); }
    const total = lines.reduce((a, l) => a + l[1], 0);
    let y = (1 - total) / 2 * h;
    for (const [text, size, color, weight] of lines) {
      g.font = `${weight || 700} ${size * h * 0.8}px "Helvetica Neue", Arial, sans-serif`;
      g.fillStyle = color || fg; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(text, w / 2, y + size * h / 2);
      y += size * h;
    }
  });
}

// Tyre sidewall/tread band: dark rubber with blocks, wraps round a cylinder.
export const tread = () => canvasTex('tread', 512, 64, (g, w, h) => {
  g.fillStyle = '#151515'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#262626';
  for (let x = 0; x < w; x += 16) { g.fillRect(x, 6, 9, h * 0.38); g.fillRect(x + 8, h * 0.56, 9, h * 0.38); }
});

// Diamond chequer plate (hood corners on the Defender).
export const chequer = () => canvasTex('chequer', 128, 128, (g, w, h) => {
  g.fillStyle = '#1b1b1b'; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#3a3a3a'; g.lineWidth = 5;
  for (let y = 8; y < h; y += 32) for (let x = 8; x < w; x += 32) {
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + 14, y + 14); g.stroke();
    g.beginPath(); g.moveTo(x + 16, y + 30); g.lineTo(x + 30, y + 16); g.stroke();
  }
}, [4, 2]);

// Horizontal-slat grille / vent.
export const slats = (key, n, bg = '#0c0c0c', fg = '#2c2c2c') => canvasTex(key, 64, 256, (g, w, h) => {
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.fillStyle = fg;
  for (let i = 0; i < n; i++) g.fillRect(0, (i + 0.25) * h / n, w, h / n * 0.4);
});

// Mesh grille (lower bumper).
export const mesh = () => canvasTex('mesh', 128, 128, (g, w, h) => {
  g.fillStyle = '#0d0d0d'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#2a2a2a';
  for (let y = 0; y < h; y += 8) for (let x = (y / 8) % 2 ? 4 : 0; x < w; x += 8) g.fillRect(x, y, 4, 4);
}, [6, 1]);

// Ribbed rubber floor mat.
export const floorMat = () => canvasTex('floormat', 128, 128, (g, w, h) => {
  g.fillStyle = '#181818'; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#262626'; g.lineWidth = 6;
  for (let i = -h; i < w; i += 20) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.stroke(); }
}, [3, 3]);
