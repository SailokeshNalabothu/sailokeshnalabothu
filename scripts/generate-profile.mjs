#!/usr/bin/env node
/**
 * Generates the complete animated SVG suite for SailokeshNalabothu's GitHub Profile README.
 * Visual fusion of:
 *  - Pixel Studio developer room & terminal cards (cozy room, scrolling git log, pixel books, cat, pixel matrix)
 *  - Night City isometric neon skyline (moonlit purple sky, 3D contribution skyline, driving lights, skyscraper bars, landmark cards, neon buttons)
 *
 * Usage:
 *   node scripts/generate-profile.mjs          # offline using scripts/profile-data.json
 *   node scripts/generate-profile.mjs --live   # fetch fresh GitHub data & weather, update cache, regenerate SVGs
 *
 * Zero external npm dependencies. 100% pure GitHub-safe SVG SMIL animations (no JS).
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const ASSETS_DIR = path.join(ROOT, 'assets');
const DATA_PATH = path.join(__dirname, 'profile-data.json');

const USERNAME = 'SailokeshNalabothu';

// ---------------------------------------------------------------------------
// Palette — Unified Night City × Pixel Studio Theme
// ---------------------------------------------------------------------------
const C = {
  bgDeep: '#070512',
  bgMid: '#100a24',
  bgHigh: '#1b0f3b',
  bgCard: '#0c091c',
  border: '#2e2257',
  borderGlow: '#4c3582',
  terminalGreen: '#4ade80',
  teal: '#2dd4bf',
  cyan: '#38bdf8',
  purple: '#a855f7',
  violet: '#8b5cf6',
  indigo: '#818cf8',
  emerald: '#34d399',
  gold: '#facc15',
  amber: '#fbbf24',
  rose: '#fb7185',
  white: '#f8fafc',
  textSoft: '#cbd5e1',
  textMuted: '#94a3b8',
  textDim: '#64748b',
  moonCore: '#fff9d6',
  moonGlow: '#fde68a',
  winAmber: '#fde047',
  winPink: '#f472b6',
  winCyan: '#67e8f9',
  winCream: '#fef3c7',
};

const LANG_COLORS = {
  JavaScript: { top: '#2dd4bf', left: '#122c3c', right: '#1a4256', glow: '#2dd4bf' },
  Dart:       { top: '#38bdf8', left: '#122544', right: '#1a3864', glow: '#38bdf8' },
  HTML:       { top: '#a855f7', left: '#231642', right: '#352164', glow: '#a855f7' },
  Java:       { top: '#facc15', left: '#2c2214', right: '#42331b', glow: '#facc15' },
  Python:     { top: '#34d399', left: '#112c2c', right: '#18423f', glow: '#34d399' },
  TypeScript: { top: '#818cf8', left: '#1d1c45', right: '#2c2a68', glow: '#818cf8' },
  Astro:      { top: '#f472b6', left: '#2f1632', right: '#47204a', glow: '#f472b6' },
  CSS:        { top: '#c084fc', left: '#251842', right: '#392464', glow: '#c084fc' },
};

const FONT_SANS = "'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif";
const FONT_MONO = "'JetBrains Mono', 'Cascadia Code', 'SF Mono', Consolas, 'Liberation Mono', 'Courier New', monospace";

// ---------------------------------------------------------------------------
// Utilities
// ---------------------------------------------------------------------------
function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function n(v, d = 1) {
  return Number(v.toFixed(d));
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

function rgbToHex(r, g, b) {
  const clamp = x => Math.max(0, Math.min(255, Math.round(x)));
  return '#' + [clamp(r), clamp(g), clamp(b)].map(v => v.toString(16).padStart(2, '0')).join('');
}

function wrapText(text, maxChars) {
  const words = String(text).split(/\s+/);
  const lines = [];
  let cur = '';
  for (const w of words) {
    if (!cur) cur = w;
    else if (cur.length + 1 + w.length <= maxChars) cur += ' ' + w;
    else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

// ---------------------------------------------------------------------------
// Handcrafted 5x7 Pixel Bitmap Font (100% OS-independent crisp rendering)
// ---------------------------------------------------------------------------
const PIXEL_FONT = {
  A: ['01110','10001','10001','11111','10001','10001','10001'],
  B: ['11110','10001','10001','11110','10001','10001','11110'],
  C: ['01111','10000','10000','10000','10000','10000','01111'],
  D: ['11110','10001','10001','10001','10001','10001','11110'],
  E: ['11111','10000','10000','11110','10000','10000','11111'],
  F: ['11111','10000','10000','11110','10000','10000','10000'],
  G: ['01111','10000','10000','10111','10001','10001','01110'],
  H: ['10001','10001','10001','11111','10001','10001','10001'],
  I: ['11111','00100','00100','00100','00100','00100','11111'],
  J: ['00111','00010','00010','00010','10010','10010','01100'],
  K: ['10001','10010','10100','11000','10100','10010','10001'],
  L: ['10000','10000','10000','10000','10000','10000','11111'],
  M: ['10001','11011','10101','10101','10001','10001','10001'],
  N: ['10001','11001','10101','10011','10001','10001','10001'],
  O: ['01110','10001','10001','10001','10001','10001','01110'],
  P: ['11110','10001','10001','11110','10000','10000','10000'],
  Q: ['01110','10001','10001','10001','10101','10010','01101'],
  R: ['11110','10001','10001','11110','10100','10010','10001'],
  S: ['01111','10000','10000','01110','00001','00001','11110'],
  T: ['11111','00100','00100','00100','00100','00100','00100'],
  U: ['10001','10001','10001','10001','10001','10001','01110'],
  V: ['10001','10001','10001','10001','01010','01010','00100'],
  W: ['10001','10001','10001','10101','10101','11011','10001'],
  X: ['10001','10001','01010','00100','01010','10001','10001'],
  Y: ['10001','10001','01010','00100','00100','00100','00100'],
  Z: ['11111','00001','00010','00100','01000','10000','11111'],
  '0': ['01110','10011','10101','10101','11001','10001','01110'],
  '1': ['00100','01100','00100','00100','00100','00100','01110'],
  '2': ['01110','10001','00001','00110','01000','10000','11111'],
  '3': ['11110','00001','00001','01110','00001','00001','11110'],
  '4': ['00010','00110','01010','10010','11111','00010','00010'],
  '5': ['11111','10000','11110','00001','00001','10001','01110'],
  '6': ['01110','10000','10000','11110','10001','10001','01110'],
  '7': ['11111','00001','00010','00100','01000','01000','01000'],
  '8': ['01110','10001','10001','01110','10001','10001','01110'],
  '9': ['01110','10001','10001','01111','00001','00001','01110'],
  '>': ['10000','01000','00100','00010','00100','01000','10000'],
  '<': ['00010','00100','01000','10000','01000','00100','00010'],
  ':': ['00000','00100','00100','00000','00100','00100','00000'],
  '.': ['00000','00000','00000','00000','00000','00100','00100'],
  ',': ['00000','00000','00000','00000','00100','00100','01000'],
  '-': ['00000','00000','00000','11111','00000','00000','00000'],
  '/': ['00001','00010','00010','00100','01000','01000','10000'],
  '+': ['00000','00100','00100','11111','00100','00100','00000'],
  '%': ['11001','11010','00010','00100','01000','01011','10011'],
  ' ': ['00000','00000','00000','00000','00000','00000','00000'],
};

function measurePixelText(text, px, letterGap = 1) {
  const s = String(text).toUpperCase();
  if (!s.length) return 0;
  let cols = 0;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    cols += ch === ' ' ? 3 : 5;
    if (i < s.length - 1) cols += letterGap;
  }
  return cols * px;
}

function renderPixelText(text, x, y, px, fill, { letterGap = 1, opacity = 1, rx = 0, extra = '' } = {}) {
  const s = String(text).toUpperCase();
  let col = 0;
  const parts = [];
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch === ' ') {
      col += 3 + letterGap;
      continue;
    }
    const glyph = PIXEL_FONT[ch] || PIXEL_FONT[' '];
    for (let r = 0; r < glyph.length; r++) {
      const row = glyph[r];
      let c = 0;
      while (c < 5) {
        if (row[c] === '1') {
          let run = 1;
          while (c + run < 5 && row[c + run] === '1') run++;
          const rxAttr = rx ? ` rx="${rx}"` : '';
          parts.push(`<rect x="${n(x + (col + c) * px)}" y="${n(y + r * px)}" width="${n(run * px + (rx ? 0 : 0.15))}" height="${n(px + (rx ? 0 : 0.15))}"${rxAttr}/>`);
          c += run;
        } else {
          c++;
        }
      }
    }
    col += 5 + letterGap;
  }
  const op = opacity < 1 ? ` fill-opacity="${opacity}"` : '';
  return `<g fill="${fill}"${op}${extra ? ' ' + extra : ''}>${parts.join('')}</g>`;
}

// Terminal section header combining Pixel Studio green `>` + Night City uppercase label
function renderTerminalHeader(label, x, y, { px = 2.4, color = C.terminalGreen, labelColor = C.terminalGreen, letterGap = 1.4, opacity = 1 } = {}) {
  const prompt = renderPixelText('>', x, y, px, color, { letterGap: 1 });
  const text = renderPixelText(label, x + 7.5 * px, y, px, labelColor, { letterGap, opacity });
  return `${prompt}${text}`;
}

// Crisp pixel star icon (for project cards)
function renderPixelStar(x, y, s, fill) {
  const art = [
    '00100',
    '00100',
    '11111',
    '01110',
    '01010',
  ];
  const rects = [];
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 5; c++) {
      if (art[r][c] === '1') {
        rects.push(`<rect x="${n(x + c * s)}" y="${n(y + r * s)}" width="${n(s + 0.1)}" height="${n(s + 0.1)}"/>`);
      }
    }
  }
  return `<g fill="${fill}">${rects.join('')}</g>`;
}

// ---------------------------------------------------------------------------
// Shared Night City Building Blocks
// ---------------------------------------------------------------------------
function renderStars(count, x0, y0, w, h, seed, { maxR = 1.6, sparkles = 4 } = {}) {
  const rng = mulberry32(seed);
  const colors = ['#ffffff', '#e9d5ff', '#bae6fd', '#fef3c7', '#c4b5fd'];
  const parts = [];
  for (let i = 0; i < count; i++) {
    const x = n(x0 + rng() * w);
    const y = n(y0 + rng() * h);
    const r = n(0.55 + rng() * (maxR - 0.55), 2);
    const fill = colors[Math.floor(rng() * colors.length)];
    const baseOp = n(0.28 + rng() * 0.62, 2);
    const dur = n(2.1 + rng() * 3.8);
    const begin = n(rng() * 4.5);
    const shouldTwinkle = rng() < 0.72;
    if (shouldTwinkle) {
      parts.push(
        `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" opacity="${baseOp}">` +
        `<animate attributeName="opacity" values="${baseOp};${n(Math.max(0.08, baseOp * 0.22), 2)};${n(Math.min(1, baseOp * 1.25), 2)};${baseOp}" dur="${dur}s" begin="${begin}s" repeatCount="indefinite"/>` +
        `</circle>`
      );
    } else {
      parts.push(`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" opacity="${baseOp}"/>`);
    }
  }
  for (let i = 0; i < sparkles; i++) {
    const x = n(x0 + rng() * w);
    const y = n(y0 + rng() * (h * 0.85));
    const s = n(3.2 + rng() * 2.5);
    const dur = n(3.4 + rng() * 3.0);
    const begin = n(rng() * 4);
    parts.push(
      `<g transform="translate(${x},${y})" opacity="0.55">` +
      `<path d="M0,${-s} L0.7,-0.7 L${s},0 L0.7,0.7 L0,${s} L-0.7,0.7 L${-s},0 L-0.7,-0.7 Z" fill="#fef9c3"/>` +
      `<animate attributeName="opacity" values="0.2;0.9;0.2" dur="${dur}s" begin="${begin}s" repeatCount="indefinite"/>` +
      `</g>`
    );
  }
  return parts.join('');
}

/**
 * Generates an isometric 3D tower with front-bottom vertex at (cx, cy).
 * Uses 2:1 isometric projection: left step = (-w, -w/2), right step = (+d, -d/2).
 */
function renderIsoTower(cx, cy, w, d, h, colors, opts = {}) {
  const {
    winColsL = 0,
    winColsR = 0,
    winRows = 0,
    winSeed = 1,
    beacon = false,
    beaconColor = '#fb7185',
    animateRise = false,
    riseDelay = 0,
    riseDur = 0.85,
    topHighlight = true,
    windowColors = [C.winAmber, C.winCyan, C.winPink, C.winCream],
    litProb = 0.42,
    opacity = 1,
    dimWindows = false,
  } = opts;

  const fb = [cx, cy];
  const lb = [cx - w, cy - w * 0.5];
  const rb = [cx + d, cy - d * 0.5];
  const bb = [cx - w + d, cy - (w + d) * 0.5];

  const ft = [fb[0], fb[1] - h];
  const lt = [lb[0], lb[1] - h];
  const rt = [rb[0], rb[1] - h];
  const bt = [bb[0], bb[1] - h];

  const pts = arr => arr.map(([x, y]) => `${n(x)},${n(y)}`).join(' ');

  const out = [];
  // Left facade (darker)
  out.push(`<polygon points="${pts([lb, fb, ft, lt])}" fill="${colors.left}"/>`);
  // Right facade (slightly lighter)
  out.push(`<polygon points="${pts([fb, rb, rt, ft])}" fill="${colors.right}"/>`);
  // Top rooftop face
  out.push(`<polygon points="${pts([bt, rt, ft, lt])}" fill="${colors.top}"/>`);
  if (topHighlight && w >= 6) {
    // Subtle inner glowing bevel line on front edges of rooftop
    out.push(`<polyline points="${pts([lt, ft, rt])}" fill="none" stroke="#ffffff" stroke-opacity="0.32" stroke-width="0.65"/>`);
  }

  // Isometric parallelogram windows
  const rng = mulberry32(winSeed);
  if (winRows > 0 && winColsL > 0) {
    for (let r = 0; r < winRows; r++) {
      const vt0 = 0.12 + (r / winRows) * 0.78;
      const vt1 = vt0 + (0.48 / winRows) * 0.78;
      for (let c = 0; c < winColsL; c++) {
        if (rng() > litProb) continue;
        const u0 = 0.14 + (c / winColsL) * 0.72;
        const u1 = u0 + (0.46 / winColsL) * 0.72;
        const p = (u, v) => [
          fb[0] - u * w,
          fb[1] - u * w * 0.5 - v * h,
        ];
        const wColor = windowColors[Math.floor(rng() * windowColors.length)];
        const baseOp = dimWindows ? n(0.28 + rng() * 0.25, 2) : n(0.68 + rng() * 0.30, 2);
        const tw = rng() < 0.35;
        const anim = tw
          ? `<animate attributeName="opacity" values="${baseOp};${n(baseOp * 0.22, 2)};${baseOp}" dur="${n(2.4 + rng() * 4.2)}s" begin="${n(rng() * 5)}s" repeatCount="indefinite"/>`
          : '';
        out.push(`<polygon points="${pts([p(u0, vt0), p(u1, vt0), p(u1, vt1), p(u0, vt1)])}" fill="${wColor}" opacity="${baseOp}">${anim}</polygon>`);
      }
    }
  }
  if (winRows > 0 && winColsR > 0) {
    for (let r = 0; r < winRows; r++) {
      const vt0 = 0.12 + (r / winRows) * 0.78;
      const vt1 = vt0 + (0.48 / winRows) * 0.78;
      for (let c = 0; c < winColsR; c++) {
        if (rng() > litProb) continue;
        const u0 = 0.14 + (c / winColsR) * 0.72;
        const u1 = u0 + (0.46 / winColsR) * 0.72;
        const p = (u, v) => [
          fb[0] + u * d,
          fb[1] - u * d * 0.5 - v * h,
        ];
        const wColor = windowColors[Math.floor(rng() * windowColors.length)];
        const baseOp = dimWindows ? n(0.32 + rng() * 0.28, 2) : n(0.75 + rng() * 0.25, 2);
        const tw = rng() < 0.38;
        const anim = tw
          ? `<animate attributeName="opacity" values="${baseOp};${n(baseOp * 0.2, 2)};${baseOp}" dur="${n(2.2 + rng() * 4.5)}s" begin="${n(rng() * 5)}s" repeatCount="indefinite"/>`
          : '';
        out.push(`<polygon points="${pts([p(u0, vt0), p(u1, vt0), p(u1, vt1), p(u0, vt1)])}" fill="${wColor}" opacity="${baseOp}">${anim}</polygon>`);
      }
    }
  }

  // Rooftop antenna spire & pulsing red aviation beacon
  if (beacon) {
    const ax = n((lt[0] + rt[0]) * 0.5);
    const ay = n((lt[1] + rt[1]) * 0.5);
    const topY = n(ay - Math.max(9, w * 0.65));
    const bDelay = n(rng() * 2.2);
    out.push(`<line x1="${ax}" y1="${ay}" x2="${ax}" y2="${topY}" stroke="#cbd5e1" stroke-opacity="0.7" stroke-width="1"/>`);
    out.push(
      `<circle cx="${ax}" cy="${topY}" r="2.2" fill="${beaconColor}" opacity="0.5">` +
      `<animate attributeName="r" values="1.6;5.2;1.6" dur="2.2s" begin="${bDelay}s" repeatCount="indefinite"/>` +
      `<animate attributeName="opacity" values="0.65;0;0.65" dur="2.2s" begin="${bDelay}s" repeatCount="indefinite"/>` +
      `</circle>`
    );
    out.push(
      `<circle cx="${ax}" cy="${topY}" r="1.8" fill="${beaconColor}">` +
      `<animate attributeName="opacity" values="1;0.35;1" dur="2.2s" begin="${bDelay}s" repeatCount="indefinite"/>` +
      `</circle>`
    );
  }

  const inner = out.join('');
  const opAttr = opacity < 1 ? ` opacity="${opacity}"` : '';

  if (animateRise) {
    return (
      `<g${opAttr} transform="translate(${n(cx)},${n(cy)})">` +
      `<g>` +
      `<animateTransform attributeName="transform" type="scale" values="1 0.16; 1 1" dur="${n(riseDur, 2)}s" begin="${n(riseDelay, 2)}s" calcMode="spline" keyTimes="0;1" keySplines="0.16 1 0.3 1" fill="freeze"/>` +
      `<g transform="translate(${n(-cx)},${n(-cy)})">${inner}</g>` +
      `</g></g>`
    );
  }
  return `<g${opAttr}>${inner}</g>`;
}

/**
 * Generates the signature animated mini isometric skyline strip along the bottom edge of cards.
 */
function renderMiniSkylineStrip(x0, yBase, width, maxH, seed, { density = 14, withCars = true, clipId = null } = {}) {
  const rng = mulberry32(seed);
  const topPalette = ['#2dd4bf', '#38bdf8', '#a855f7', '#8b5cf6', '#c084fc', '#5eead4'];
  const towers = [];
  const count = Math.ceil(width / density) + 3;

  // Two rows: back row first for painter's algorithm
  for (let row = 0; row < 2; row++) {
    for (let i = 0; i < count; i++) {
      const bx = x0 - 8 + i * density + (row === 0 ? density * 0.48 : 0) + (rng() - 0.5) * 4;
      const w = 6 + rng() * 5;
      const d = 6 + rng() * 5;
      const h = row === 0
        ? (maxH * (0.35 + rng() * 0.65))
        : (maxH * (0.18 + rng() * 0.48));
      const by = yBase + (row === 0 ? -4 : 6);
      const top = topPalette[Math.floor(rng() * topPalette.length)];
      const isTeal = top === '#2dd4bf' || top === '#5eead4' || top === '#38bdf8';
      const colors = isTeal
        ? { top, left: '#121b38', right: '#1b2952' }
        : { top, left: '#1a1238', right: '#291c56' };
      towers.push(renderIsoTower(bx, by, w, d, h, colors, {
        winColsL: h > 16 ? 1 : 0,
        winColsR: h > 14 ? 2 : (h > 10 ? 1 : 0),
        winRows: Math.min(4, Math.max(1, Math.floor(h / 7))),
        winSeed: seed + row * 1000 + i * 17,
        litProb: 0.42,
        topHighlight: false,
        opacity: row === 0 ? 0.72 : 0.96,
      }));
    }
  }

  // Passing street lights / glowing hover-cars along the bottom edge
  const cars = [];
  if (withCars) {
    const carConfigs = [
      { color: '#fb7185', y: yBase - 1, dir: 1, dur: 9.5, begin: 0.2, r: 1.8 },
      { color: '#fde047', y: yBase + 1, dir: -1, dur: 11.8, begin: 3.1, r: 1.6 },
      { color: '#22d3ee', y: yBase - 2, dir: 1, dur: 14.2, begin: 6.4, r: 1.5 },
      { color: '#f472b6', y: yBase + 0.5, dir: -1, dur: 8.6, begin: 1.9, r: 1.5 },
    ];
    for (const c of carConfigs) {
      const fromX = c.dir > 0 ? x0 - 20 : x0 + width + 20;
      const toX = c.dir > 0 ? x0 + width + 20 : x0 - 20;
      cars.push(
        `<g>` +
        `<ellipse cx="0" cy="${c.y}" rx="${c.r * 3.4}" ry="${c.r * 1.1}" fill="${c.color}" opacity="0.28"/>` +
        `<circle cx="0" cy="${c.y}" r="${c.r}" fill="${c.color}"/>` +
        `<animateTransform attributeName="transform" type="translate" from="${fromX},0" to="${toX},0" dur="${c.dur}s" begin="${c.begin}s" repeatCount="indefinite"/>` +
        `</g>`
      );
    }
  }

  const clipAttr = clipId ? ` clip-path="url(#${clipId})"` : '';
  return `<g${clipAttr}>${towers.join('')}${cars.join('')}</g>`;
}

// ---------------------------------------------------------------------------
// Data Loading & Analytics
// ---------------------------------------------------------------------------
function computeStats(data) {
  const days = data.contribDays || [];
  let bestStreak = 0;
  let cur = 0;
  let activeDays = 0;
  let peakDay = { date: '', count: 0 };

  for (const d of days) {
    const val = d.count || 0;
    if (val > 0 || d.level > 0) {
      activeDays++;
      cur++;
      if (cur > bestStreak) bestStreak = cur;
      if (val > peakDay.count) peakDay = { date: d.date, count: val };
    } else {
      cur = 0;
    }
  }

  let currentStreak = 0;
  for (let i = days.length - 1; i >= 0; i--) {
    const d = days[i];
    if ((d.count || 0) > 0 || d.level > 0) currentStreak++;
    else if (i === days.length - 1) continue;
    else break;
  }

  // Top 6 real languages (filtering tiny config/shell noise)
  const wanted = ['JavaScript', 'Dart', 'HTML', 'Java', 'Python', 'TypeScript', 'Astro', 'CSS', 'Kotlin', 'R', 'C++'];
  const langTotals = data.langTotals || {};
  const entries = Object.entries(langTotals)
    .filter(([k, v]) => wanted.includes(k) && v > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);

  const sum = entries.reduce((s, [, v]) => s + v, 0) || 1;
  const topLangs = entries.map(([name, bytes]) => ({
    name,
    bytes,
    pct: Math.max(1, Math.round((bytes / sum) * 100)),
    colors: LANG_COLORS[name] || { top: C.purple, left: '#1f163b', right: '#2f2159', glow: C.purple },
  }));

  // Adjust rounding so topLangs percentages sum to 100%
  const pctSum = topLangs.reduce((s, l) => s + l.pct, 0);
  if (topLangs.length && pctSum !== 100) {
    topLangs[0].pct += (100 - pctSum);
  }

  const contribTotal = data.contribTotal || days.reduce((s, d) => s + (d.count || 0), 0);

  return {
    contribTotal,
    activeDays,
    bestStreak,
    currentStreak,
    peakDay,
    publicRepos: data.user?.public_repos ?? (data.repos?.length || 0),
    topLangs,
  };
}

function formatCommitLabel(commit) {
  const repo = String(commit.repo || 'repo')
    .replace(/^SailokeshNalabothu\.github\.io$/i, 'portfolio')
    .replace(/^sailokeshnalabothu$/i, 'profile')
    .replace(/^ITA1427---ETHICAL-HACKING$/i, 'ethical-hack')
    .slice(0, 12);
  const rawMsg = String(commit.message || '').replace(/\s+/g, ' ').trim();
  const full = `${repo}: ${rawMsg}`;
  return full.length > 36 ? full.slice(0, 35) + '…' : full;
}

function commitAccentColor(msg) {
  const m = String(msg).toLowerCase();
  if (m.startsWith('feat')) return C.teal;
  if (m.startsWith('fix')) return C.amber;
  if (m.startsWith('docs')) return C.indigo;
  if (m.startsWith('ci')) return C.purple;
  return C.cyan;
}

// ---------------------------------------------------------------------------
// 1. HERO: Pixel Studio Room × Night City Outside Window (960 × 448)
// ---------------------------------------------------------------------------
function generateHeroStudio(data, stats) {
  const W = 960;
  const H = 448;
  const rng = mulberry32(20261231);

  // Striped midnight-indigo studio wallpaper
  const stripes = [];
  for (let x = 0; x < W; x += 28) {
    stripes.push(`<rect x="${x}" y="0" width="14" height="354" fill="#13112d" fill-opacity="0.58"/>`);
  }

  // Night City mini skyline visible through the pixel window
  const winX = 68, winY = 82, winW = 176, winH = 148;
  const winSkyline = [];
  const winBldgs = [
    [72, 20, 48, '#2dd4bf'], [90, 18, 66, '#a855f7'], [106, 22, 42, '#38bdf8'],
    [126, 20, 82, '#818cf8'], [144, 18, 56, '#2dd4bf'], [160, 24, 92, '#c084fc'],
    [182, 20, 62, '#38bdf8'], [200, 18, 74, '#facc15'], [216, 28, 50, '#2dd4bf'],
  ];
  for (let i = 0; i < winBldgs.length; i++) {
    const [bx, bw, bh, cap] = winBldgs[i];
    const by = winY + winH - bh;
    winSkyline.push(`<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" fill="#14102f"/>`);
    winSkyline.push(`<rect x="${bx}" y="${by}" width="${bw}" height="3" fill="${cap}" fill-opacity="0.9"/>`);
    // Pixel lit windows
    for (let wy = by + 8; wy < winY + winH - 6; wy += 9) {
      for (let wx = bx + 3; wx < bx + bw - 4; wx += 6) {
        if (rng() < 0.45) {
          const wc = rng() < 0.55 ? C.winAmber : (rng() < 0.65 ? C.winCyan : C.winPink);
          const tw = rng() < 0.35
            ? `<animate attributeName="opacity" values="0.9;0.2;0.9" dur="${n(2.8 + rng() * 3.5)}s" begin="${n(rng() * 4)}s" repeatCount="indefinite"/>`
            : '';
          winSkyline.push(`<rect x="${wx}" y="${wy}" width="3" height="4" fill="${wc}" opacity="${n(0.65 + rng() * 0.32, 2)}">${tw}</rect>`);
        }
      }
    }
  }
  // Tiny passing car lights along bottom of window skyline
  const winCars =
    `<rect x="68" y="${winY + winH - 5}" width="5" height="2" fill="#fb7185">` +
    `<animate attributeName="x" values="60;250" dur="7.5s" repeatCount="indefinite"/></rect>` +
    `<rect x="200" y="${winY + winH - 3}" width="5" height="2" fill="#fde047">` +
    `<animate attributeName="x" values="250;60" dur="9.2s" begin="2s" repeatCount="indefinite"/></rect>`;

  // Drifting pixel clouds inside window
  const cloud1 = `<g fill="#c4b5fd" fill-opacity="0.22"><rect x="0" y="0" width="28" height="6"/><rect x="6" y="-6" width="16" height="6"/><animateTransform attributeName="transform" type="translate" from="38,118" to="256,118" dur="28s" repeatCount="indefinite"/></g>`;
  const cloud2 = `<g fill="#bae6fd" fill-opacity="0.18"><rect x="0" y="0" width="36" height="6"/><rect x="8" y="-6" width="18" height="6"/><animateTransform attributeName="transform" type="translate" from="245,146" to="30,146" dur="34s" repeatCount="indefinite"/></g>`;

  // Monitor scrolling git commits (real data!)
  const rawCommits = (data.recentCommits && data.recentCommits.length)
    ? data.recentCommits.slice(0, 12)
    : [
        { repo: 'ParcelPolicy', message: 'feat: add streaming pipeline engine' },
        { repo: 'Orvix', message: 'feat: Kafka FinOps billing ledger' },
        { repo: 'AuthX', message: 'feat: dual-token rotation + TOTP 2FA' },
        { repo: 'DevprepAI', message: 'feat: Redis Pub/Sub live rooms' },
      ];
  const lineH = 12;
  const listHeight = rawCommits.length * lineH;
  const commitLines = (offsetY) => rawCommits.map((c, idx) => {
    const label = formatCommitLabel(c);
    const col = commitAccentColor(c.message);
    return `<text x="380" y="${offsetY + idx * lineH}" font-family="${FONT_MONO}" font-size="8.6" font-weight="600" fill="${col}">${esc(label)}</text>`;
  }).join('');

  // Right shelf top: 6 proportional pixel books (matching Built With colors!)
  const shelfBooks = stats.topLangs.map((l, i) => {
    const bw = Math.round(14 + Math.max(0, (l.pct - 4) * 0.48));
    const bh = Math.round(32 + Math.min(26, l.pct * 0.92));
    return { name: l.name, w: Math.min(26, bw), h: Math.min(58, bh), color: l.colors.top };
  });
  let bxCursor = 716;
  const booksSvg = shelfBooks.map((b, i) => {
    const x = bxCursor;
    const y = 186 - b.h;
    bxCursor += b.w + 4;
    return (
      `<g>` +
      `<rect x="${x}" y="${y}" width="${b.w}" height="${b.h}" fill="${b.color}" fill-opacity="0.92"/>` +
      `<rect x="${x + b.w - 4}" y="${y}" width="4" height="${b.h}" fill="#000000" fill-opacity="0.24"/>` +
      `<rect x="${x + 2}" y="${y + 7}" width="${b.w - 6}" height="3" fill="#ffffff" fill-opacity="0.45"/>` +
      `<rect x="${x + 2}" y="${y + b.h - 10}" width="${b.w - 6}" height="3" fill="#0f172a" fill-opacity="0.45"/>` +
      `<rect x="${x + 2}" y="${y + 1}" width="${b.w - 6}" height="2" fill="#ffffff" fill-opacity="0.28"/>` +
      `</g>`
    );
  }).join('');

  // Right shelf bottom: 3 gleaming golden pixel trophies
  const trophiesSvg = [726, 774, 822].map((tx, i) => {
    const delay = n(i * 1.1);
    return (
      `<g>` +
      // Cup body
      `<rect x="${tx}" y="226" width="24" height="6" fill="#fde047"/>` +
      `<rect x="${tx + 2}" y="232" width="20" height="8" fill="#facc15"/>` +
      `<rect x="${tx + 4}" y="240" width="16" height="4" fill="#eab308"/>` +
      // Handles
      `<rect x="${tx - 4}" y="229" width="4" height="6" fill="#ca8a04"/>` +
      `<rect x="${tx + 24}" y="229" width="4" height="6" fill="#ca8a04"/>` +
      // Stem & base
      `<rect x="${tx + 9}" y="244" width="6" height="8" fill="#eab308"/>` +
      `<rect x="${tx + 4}" y="252" width="16" height="6" fill="#a16207"/>` +
      // Gleam highlight
      `<rect x="${tx + 4}" y="228" width="4" height="10" fill="#fef9c3" opacity="0.25">` +
      `<animate attributeName="opacity" values="0.15;0.95;0.15" dur="3.6s" begin="${delay}s" repeatCount="indefinite"/>` +
      `</rect>` +
      `</g>`
    );
  }).join('');

  // Floating dust motes in lamp beam + moonlight
  const motes = [];
  for (let i = 0; i < 12; i++) {
    const mx = n(90 + rng() * 520);
    const my = n(110 + rng() * 210);
    const mc = mx < 280 ? '#bae6fd' : '#fde68a';
    motes.push(
      `<rect x="${mx}" y="${my}" width="2" height="2" fill="${mc}" opacity="0.45">` +
      `<animate attributeName="y" values="${my};${n(my - 18)};${my}" dur="${n(4.5 + rng() * 3.5)}s" begin="${n(rng() * 3)}s" repeatCount="indefinite"/>` +
      `<animate attributeName="opacity" values="0.15;0.75;0.15" dur="${n(4.5 + rng() * 3.5)}s" begin="${n(rng() * 3)}s" repeatCount="indefinite"/>` +
      `</rect>`
    );
  }

  // Hardwood floor planks & seams
  const floorPlanks = [];
  for (let py = 354; py < H; py += 16) {
    const alt = ((py - 354) / 16) % 2 === 0;
    floorPlanks.push(`<rect x="0" y="${py}" width="${W}" height="16" fill="${alt ? '#221520' : '#1b1019'}"/>`);
    floorPlanks.push(`<rect x="0" y="${py}" width="${W}" height="1.5" fill="#321f2e" fill-opacity="0.7"/>`);
    const offset = alt ? 40 : 120;
    for (let px = offset; px < W; px += 180) {
      floorPlanks.push(`<rect x="${px}" y="${py}" width="2" height="16" fill="#0f0810" fill-opacity="0.55"/>`);
    }
  }

  // Wall sign text centered
  const signText = 'SAI LOKESH';
  const signPx = 3.2;
  const signW = measurePixelText(signText, signPx, 1);
  const signX = Math.round(480 - signW / 2);

  // Subtle status tag in window sill (live weather friendly!)
  const weatherLabel = data.weather?.label || 'NIGHT CITY';

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Sai Lokesh Nalabothu — Pixel Studio Developer Room overlooking Night City">
  <defs>
    <clipPath id="heroClip"><rect width="${W}" height="${H}" rx="16"/></clipPath>
    <clipPath id="winClip"><rect x="${winX}" y="${winY}" width="${winW}" height="${winH}"/></clipPath>
    <clipPath id="screenClip"><rect x="374" y="156" width="214" height="84"/></clipPath>
    <linearGradient id="wallGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#0b091a"/>
      <stop offset="70%" stop-color="#14102b"/>
      <stop offset="100%" stop-color="#1a1236"/>
    </linearGradient>
    <linearGradient id="winSky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#090518"/>
      <stop offset="55%" stop-color="#1e1348"/>
      <stop offset="100%" stop-color="#351a63"/>
    </linearGradient>
    <radialGradient id="lampGlow" cx="50%" cy="10%" r="75%">
      <stop offset="0%" stop-color="#fde047" stop-opacity="0.34"/>
      <stop offset="45%" stop-color="#f59e0b" stop-opacity="0.12"/>
      <stop offset="100%" stop-color="#f59e0b" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="screenGlow" cx="50%" cy="50%" r="60%">
      <stop offset="0%" stop-color="#2dd4bf" stop-opacity="0.22"/>
      <stop offset="55%" stop-color="#8b5cf6" stop-opacity="0.10"/>
      <stop offset="100%" stop-color="#000000" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="moonBeam" cx="25%" cy="15%" r="75%">
      <stop offset="0%" stop-color="#fef3c7" stop-opacity="0.45"/>
      <stop offset="35%" stop-color="#c4b5fd" stop-opacity="0.14"/>
      <stop offset="100%" stop-color="#8b5cf6" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="floorMoon" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.14"/>
      <stop offset="100%" stop-color="#a855f7" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="borderGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#2dd4bf" stop-opacity="0.5"/>
      <stop offset="50%" stop-color="#a855f7" stop-opacity="0.55"/>
      <stop offset="100%" stop-color="#38bdf8" stop-opacity="0.45"/>
    </linearGradient>
  </defs>

  <g clip-path="url(#heroClip)">
    <!-- Wallpaper -->
    <rect width="${W}" height="354" fill="url(#wallGrad)"/>
    ${stripes.join('')}

    <!-- Ambient glow behind monitor & window -->
    <ellipse cx="481" cy="204" rx="180" ry="100" fill="url(#screenGlow)"/>
    <polygon points="68,230 244,230 330,354 24,354" fill="url(#moonBeam)" opacity="0.22"/>

    <!-- Baseboard -->
    <rect x="0" y="344" width="${W}" height="10" fill="#181124"/>
    <rect x="0" y="344" width="${W}" height="2" fill="#3a284e" fill-opacity="0.65"/>

    <!-- Hardwood Floor -->
    ${floorPlanks.join('')}
    <polygon points="24,354 330,354 360,448 0,448" fill="url(#floorMoon)"/>

    <!-- Window: Looking out onto animated Night City! -->
    <rect x="${winX - 8}" y="${winY - 8}" width="${winW + 16}" height="${winH + 16}" fill="#1a142e" stroke="#362856" stroke-width="2"/>
    <g clip-path="url(#winClip)">
      <rect x="${winX}" y="${winY}" width="${winW}" height="${winH}" fill="url(#winSky)"/>
      ${renderStars(22, winX + 4, winY + 4, winW - 8, 92, 9101, { maxR: 1.3, sparkles: 1 })}
      <!-- Moon in upper right pane -->
      <circle cx="204" cy="112" r="26" fill="#fde68a" fill-opacity="0.18">
        <animate attributeName="r" values="24;28;24" dur="5s" repeatCount="indefinite"/>
      </circle>
      <circle cx="204" cy="112" r="14" fill="${C.moonCore}"/>
      <circle cx="200" cy="109" r="2.2" fill="#e2d9a5" fill-opacity="0.5"/>
      <circle cx="209" cy="115" r="1.8" fill="#e2d9a5" fill-opacity="0.4"/>
      ${cloud1}
      ${cloud2}
      ${winSkyline.join('')}
      ${winCars}
      <!-- Subtle glass glint -->
      <polygon points="${winX},${winY} ${winX + 42},${winY} ${winX},${winY + 62}" fill="#ffffff" fill-opacity="0.045"/>
    </g>
    <!-- Window cross mullions -->
    <rect x="${winX + winW / 2 - 4}" y="${winY}" width="8" height="${winH}" fill="#19132b"/>
    <rect x="${winX}" y="${winY + winH / 2 - 4}" width="${winW}" height="8" fill="#19132b"/>
    <!-- Window wooden sill -->
    <rect x="${winX - 18}" y="${winY + winH}" width="${winW + 36}" height="14" fill="#5c3b34"/>
    <rect x="${winX - 18}" y="${winY + winH}" width="${winW + 36}" height="3" fill="#7a5146"/>
    <!-- Subtle pixel tag neatly above window -->
    ${renderPixelText(weatherLabel, winX + Math.round((winW - measurePixelText(weatherLabel, 1.5, 1)) / 2), winY - 26, 1.5, C.cyan, { opacity: 0.78, letterGap: 1 })}

    <!-- Framed Name Sign -->
    <rect x="342" y="54" width="276" height="58" fill="#0d0a1a" fill-opacity="0.7"/>
    <rect x="346" y="56" width="268" height="52" fill="#ece4c6" stroke="#3b2f4d" stroke-width="5"/>
    <rect x="351" y="61" width="258" height="42" fill="none" stroke="#c9bf9d" stroke-width="1.5"/>
    ${renderPixelText(signText, signX, 71, signPx, '#18142a', { letterGap: 1 })}
    <!-- Sign corner pixel pins -->
    <rect x="354" y="64" width="4" height="4" fill="#7c6d4e"/>
    <rect x="602" y="64" width="4" height="4" fill="#7c6d4e"/>
    <rect x="354" y="96" width="4" height="4" fill="#7c6d4e"/>
    <rect x="602" y="96" width="4" height="4" fill="#7c6d4e"/>

    <!-- Pixel Analog Wall Clock (right wall) -->
    <g transform="translate(792, 92)">
      <rect x="-24" y="-32" width="48" height="64" fill="#32274a"/>
      <rect x="-32" y="-24" width="64" height="48" fill="#32274a"/>
      <rect x="-20" y="-28" width="40" height="56" fill="#ede8d0"/>
      <rect x="-28" y="-20" width="56" height="40" fill="#ede8d0"/>
      <!-- 12 / 3 / 6 / 9 ticks -->
      <rect x="-2" y="-24" width="4" height="5" fill="#1e1b2e"/>
      <rect x="-2" y="19" width="4" height="5" fill="#1e1b2e"/>
      <rect x="-24" y="-2" width="5" height="4" fill="#1e1b2e"/>
      <rect x="19" y="-2" width="5" height="4" fill="#1e1b2e"/>
      <!-- Hour hand (~10 o'clock) -->
      <line x1="0" y1="0" x2="-11" y2="-8" stroke="#1e1b2e" stroke-width="3.5" stroke-linecap="square"/>
      <!-- Minute hand -->
      <line x1="0" y1="0" x2="2" y2="-18" stroke="#1e1b2e" stroke-width="2.5" stroke-linecap="square">
        <animateTransform attributeName="transform" type="rotate" from="0 0 0" to="360 0 0" dur="3600s" repeatCount="indefinite"/>
      </line>
      <!-- Sweeping cyan second hand -->
      <line x1="0" y1="0" x2="0" y2="-21" stroke="#a855f7" stroke-width="1.5">
        <animateTransform attributeName="transform" type="rotate" from="0 0 0" to="360 0 0" dur="60s" repeatCount="indefinite"/>
      </line>
      <rect x="-2.5" y="-2.5" width="5" height="5" fill="#2dd4bf"/>
    </g>

    <!-- Right Wall Shelves -->
    <!-- Top Shelf: Language Books -->
    ${booksSvg}
    <rect x="698" y="186" width="194" height="10" fill="#5e3d35"/>
    <rect x="698" y="186" width="194" height="2.5" fill="#7d5347"/>
    <rect x="708" y="196" width="12" height="6" fill="#3a231e"/>
    <rect x="870" y="196" width="12" height="6" fill="#3a231e"/>

    <!-- Bottom Shelf: 3 Golden Trophies -->
    ${trophiesSvg}
    <rect x="698" y="258" width="194" height="10" fill="#5e3d35"/>
    <rect x="698" y="258" width="194" height="2.5" fill="#7d5347"/>
    <rect x="708" y="268" width="12" height="6" fill="#3a231e"/>
    <rect x="870" y="268" width="12" height="6" fill="#3a231e"/>

    <!-- Desk Lamp (Warm glow cone) -->
    <polygon points="310,206 346,206 382,272 280,272" fill="url(#lampGlow)">
      <animate attributeName="opacity" values="0.88;1;0.84;0.96;0.88" dur="4.8s" repeatCount="indefinite"/>
    </polygon>
    <rect x="294" y="262" width="24" height="6" fill="#3b3652"/>
    <rect x="300" y="220" width="5" height="42" fill="#4f486e"/>
    <rect x="305" y="206" width="18" height="5" fill="#4f486e"/>
    <rect x="309" y="188" width="32" height="20" fill="#facc15"/>
    <rect x="313" y="204" width="24" height="5" fill="#fef08a"/>

    <!-- Desk -->
    <rect x="274" y="268" width="406" height="18" fill="#5f3e35"/>
    <rect x="274" y="268" width="406" height="3.5" fill="#825649"/>
    <rect x="292" y="286" width="16" height="82" fill="#422a24"/>
    <rect x="646" y="286" width="16" height="82" fill="#422a24"/>
    <rect x="292" y="286" width="16" height="6" fill="#2c1b17"/>
    <rect x="646" y="286" width="16" height="6" fill="#2c1b17"/>
    <!-- Subtle keyboard & mouse on desk -->
    <rect x="424" y="263" width="66" height="5" fill="#2c314c"/>
    <rect x="428" y="264" width="58" height="2" fill="#38bdf8" fill-opacity="0.5"/>
    <rect x="518" y="264" width="12" height="4" fill="#38bdf8" fill-opacity="0.65"/>

    <!-- Wide Pixel Monitor -->
    <rect x="468" y="254" width="26" height="14" fill="#334155"/>
    <rect x="454" y="264" width="54" height="4" fill="#475569"/>
    <rect x="364" y="146" width="234" height="114" fill="#2d334d" stroke="#4f567a" stroke-width="2.5"/>
    <rect x="372" y="154" width="218" height="98" fill="#080c17"/>
    <!-- Status bar LED -->
    <circle cx="582" cy="256" r="1.8" fill="${C.teal}">
      <animate attributeName="opacity" values="1;0.3;1" dur="2.5s" repeatCount="indefinite"/>
    </circle>

    <!-- Scrolling Terminal Git Log -->
    <g clip-path="url(#screenClip)">
      <g>
        ${commitLines(168)}
        ${commitLines(168 + listHeight)}
        <animateTransform attributeName="transform" type="translate" from="0,0" to="0,${-listHeight}" dur="22s" repeatCount="indefinite"/>
      </g>
      <!-- Subtle top fade inside terminal -->
      <rect x="372" y="154" width="218" height="14" fill="#080c17" fill-opacity="0.55"/>
    </g>
    <!-- Fixed bottom command prompt -->
    <rect x="374" y="236" width="214" height="15" fill="#0c1222"/>
    <text x="380" y="246.5" font-family="${FONT_MONO}" font-size="8.6" font-weight="700" fill="${C.terminalGreen}">$ git log --oneline</text>
    <rect x="486" y="239" width="5.5" height="9" fill="${C.teal}">
      <animate attributeName="opacity" values="1;1;0;0" keyTimes="0;0.5;0.51;1" dur="1s" repeatCount="indefinite"/>
    </rect>

    <!-- Coffee Mug + Rising Animated Steam -->
    <g transform="translate(612, 240)">
      <rect x="0" y="4" width="20" height="24" fill="#e2e8f0"/>
      <rect x="2" y="6" width="16" height="4" fill="#3b261d"/>
      <rect x="20" y="9" width="6" height="14" fill="none" stroke="#cbd5e1" stroke-width="3.5"/>
      <rect x="0" y="4" width="5" height="24" fill="#ffffff" fill-opacity="0.35"/>
      <!-- Rising pixel steam -->
      <rect x="4" y="-4" width="3" height="6" fill="#e2e8f0" fill-opacity="0.6">
        <animate attributeName="y" values="0;-20" dur="2.6s" repeatCount="indefinite"/>
        <animate attributeName="opacity" values="0.65;0" dur="2.6s" repeatCount="indefinite"/>
      </rect>
      <rect x="11" y="-8" width="3" height="7" fill="#c4b5fd" fill-opacity="0.55">
        <animate attributeName="y" values="-1;-24" dur="3.1s" begin="0.9s" repeatCount="indefinite"/>
        <animate attributeName="opacity" values="0.55;0" dur="3.1s" begin="0.9s" repeatCount="indefinite"/>
      </rect>
      <rect x="7" y="-2" width="3" height="5" fill="#bae6fd" fill-opacity="0.5">
        <animate attributeName="y" values="1;-18" dur="2.8s" begin="1.7s" repeatCount="indefinite"/>
        <animate attributeName="opacity" values="0.5;0" dur="2.8s" begin="1.7s" repeatCount="indefinite"/>
      </rect>
    </g>

    <!-- Ergonomic Desk Chair (tucked below monitor line so git log stays 100% unobstructed) -->
    <g transform="translate(504, 272)">
      <rect x="-24" y="0" width="48" height="12" rx="2" fill="#313350"/>
      <rect x="-28" y="14" width="56" height="10" rx="2" fill="#25273e"/>
      <rect x="-4" y="24" width="8" height="54" fill="#1e2033"/>
      <rect x="-22" y="74" width="44" height="6" fill="#2a2d47"/>
      <rect x="-24" y="80" width="6" height="4" fill="#0f111c"/>
      <rect x="18" y="80" width="6" height="4" fill="#0f111c"/>
    </g>

    <!-- Potted Pixel Plant (Left floor, gently swaying) -->
    <g transform="translate(154, 314)">
      <rect x="-20" y="8" width="40" height="36" fill="#7c422c"/>
      <rect x="-24" y="0" width="48" height="10" fill="#9a5438"/>
      <rect x="-24" y="0" width="48" height="2.5" fill="#b86948"/>
      <g>
        <animateTransform attributeName="transform" type="rotate" values="-1.4 0 0; 1.4 0 0; -1.4 0 0" dur="5.5s" repeatCount="indefinite"/>
        <rect x="-3" y="-62" width="6" height="62" fill="#15803d"/>
        <rect x="-28" y="-22" width="25" height="9" fill="#22c55e"/>
        <rect x="-22" y="-44" width="19" height="9" fill="#34d399"/>
        <rect x="3" y="-32" width="25" height="9" fill="#2dd4bf"/>
        <rect x="3" y="-56" width="22" height="9" fill="#22c55e"/>
        <rect x="-10" y="-68" width="18" height="9" fill="#4ade80"/>
      </g>
    </g>

    <!-- Sleeping Orange Pixel Cat on Hardwood Floor -->
    <g transform="translate(744, 326)">
      <!-- Tail subtle curl wag -->
      <rect x="-28" y="12" width="22" height="7" fill="#d97706">
        <animate attributeName="y" values="12;10;12" dur="3.8s" repeatCount="indefinite"/>
      </rect>
      <rect x="-34" y="8" width="8" height="7" fill="#f59e0b">
        <animate attributeName="y" values="8;5;8" dur="3.8s" repeatCount="indefinite"/>
      </rect>
      <!-- Body (gentle breathing) -->
      <g>
        <animateTransform attributeName="transform" type="scale" values="1 1; 1.02 0.94; 1 1" dur="3.4s" repeatCount="indefinite" additive="sum"/>
        <rect x="-8" y="2" width="46" height="20" fill="#ea9b4e"/>
        <rect x="0" y="2" width="6" height="10" fill="#c26425"/>
        <rect x="14" y="2" width="6" height="10" fill="#c26425"/>
        <rect x="28" y="2" width="6" height="10" fill="#c26425"/>
      </g>
      <!-- Head & ears -->
      <rect x="30" y="-6" width="22" height="22" fill="#f2a65a"/>
      <rect x="32" y="-13" width="6" height="7" fill="#f2a65a"/>
      <rect x="44" y="-13" width="6" height="7" fill="#f2a65a"/>
      <!-- Closed sleepy eye -->
      <rect x="41" y="2" width="7" height="2" fill="#2e180c"/>
      <!-- Paws -->
      <rect x="26" y="18" width="30" height="5" fill="#fde6c4"/>
      <!-- Floating Z z glyphs -->
      <g opacity="0.8">
        ${renderPixelText('Z', 56, -24, 1.8, '#c4b5fd')}
        <animateTransform attributeName="transform" type="translate" values="0,6; 10,-26" dur="3.4s" repeatCount="indefinite"/>
        <animate attributeName="opacity" values="0;0.9;0" dur="3.4s" repeatCount="indefinite"/>
      </g>
      <g opacity="0.6">
        ${renderPixelText('Z', 64, -14, 1.3, '#67e8f9')}
        <animateTransform attributeName="transform" type="translate" values="0,8; 14,-22" dur="3.4s" begin="1.7s" repeatCount="indefinite"/>
        <animate attributeName="opacity" values="0;0.8;0" dur="3.4s" begin="1.7s" repeatCount="indefinite"/>
      </g>
    </g>

    <!-- Floating dust motes -->
    ${motes.join('')}

    <!-- Subtle bottom signature -->
    <text x="${W - 22}" y="${H - 14}" text-anchor="end" font-family="${FONT_MONO}" font-size="9.5" fill="#94a3b8" fill-opacity="0.58">sailokeshnalabothu · live studio</text>

    <!-- Crisp neon border -->
    <rect x="0.75" y="0.75" width="${W - 1.5}" height="${H - 1.5}" rx="15.5" fill="none" stroke="url(#borderGrad)" stroke-width="1.5"/>
  </g>
</svg>`;
}

// ---------------------------------------------------------------------------
// 2. ABOUT CARD: Pixel Avatar × Glowing Moon Halo × Night City Strip (960 × 218)
// ---------------------------------------------------------------------------
function generateAboutCard(data, stats) {
  const W = 960;
  const H = 240;

  // Convert 28×28 real GitHub avatar pixels into crisp pixel portrait inside moon circle!
  const pxGrid = (data.avatarPixels || []).map(row => Array.isArray(row) ? row : (row?.value || []));
  const pxSize = 3.92;
  const gridDim = (pxGrid.length || 28) * pxSize;
  const avX = 830 - gridDim / 2;
  const avY = 104 - gridDim / 2;
  const avatarRects = [];
  for (let r = 0; r < pxGrid.length; r++) {
    const row = pxGrid[r];
    for (let c = 0; c < row.length; c++) {
      let hex = row[c];
      // Warm gentle moon-cream rim boost on near-white studio background pixels
      const { r: cr, g: cg, b: cb } = hexToRgb(hex);
      if (cr > 195 && cg > 195 && cb > 205 && (r < 6 || c < 5 || c > 22)) {
        hex = rgbToHex(cr + 16, cg + 8, cb - 18);
      }
      avatarRects.push(`<rect x="${n(avX + c * pxSize)}" y="${n(avY + r * pxSize)}" width="${n(pxSize + 0.18)}" height="${n(pxSize + 0.18)}" fill="${hex}"/>`);
    }
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="About Sai Lokesh Nalabothu">
  <defs>
    <clipPath id="aboutClip"><rect width="${W}" height="${H}" rx="16"/></clipPath>
    <clipPath id="moonAvClip"><circle cx="830" cy="104" r="53"/></clipPath>
    <linearGradient id="aboutBg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0b071a"/>
      <stop offset="55%" stop-color="#140c2f"/>
      <stop offset="100%" stop-color="#0d1129"/>
    </linearGradient>
    <radialGradient id="moonHalo" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#fff9d6" stop-opacity="0.92"/>
      <stop offset="52%" stop-color="#fde68a" stop-opacity="0.34"/>
      <stop offset="100%" stop-color="#a855f7" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="aboutBorder" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#2dd4bf" stop-opacity="0.45"/>
      <stop offset="50%" stop-color="#8b5cf6" stop-opacity="0.5"/>
      <stop offset="100%" stop-color="#38bdf8" stop-opacity="0.45"/>
    </linearGradient>
  </defs>

  <g clip-path="url(#aboutClip)">
    <rect width="${W}" height="${H}" fill="url(#aboutBg)"/>
    ${renderStars(36, 0, 0, W, 175, 2201, { maxR: 1.5, sparkles: 3 })}

    <!-- Bottom animated Night City strip (clear below bio!) -->
    ${renderMiniSkylineStrip(0, 238, W, 36, 4401, { density: 17, withCars: true, clipId: 'aboutClip' })}

    <!-- Terminal prompt & handle -->
    ${renderTerminalHeader('ABOUT', 34, 24, { px: 2.0, color: C.terminalGreen, labelColor: C.terminalGreen })}
    <text x="158" y="37" font-family="${FONT_MONO}" font-size="12.5" font-weight="600" fill="${C.violet}">@SailokeshNalabothu</text>

    <!-- Bold geometric display name -->
    <text x="34" y="84" font-family="${FONT_SANS}" font-size="38" font-weight="800" fill="${C.white}" letter-spacing="-0.8">Sai Lokesh Nalabothu</text>

    <!-- Concise recruiter-ready bio -->
    <text x="34" y="114" font-family="${FONT_SANS}" font-size="14.5" font-weight="500" fill="#cbd5e1">Final-year B.Tech CSE (Cyber Security) · Former Cyber Security Intern @ <tspan fill="${C.teal}" font-weight="700">Edu Tantr</tspan></text>
    <text x="34" y="136" font-family="${FONT_SANS}" font-size="14" fill="#94a3b8">Backend Engineering &amp; Distributed Systems — APIs, microservices, Kafka, Redis &amp; zero-trust IAM.</text>
    <text x="34" y="160" font-family="${FONT_MONO}" font-size="11.5" fill="#94a3b8">Andhra Pradesh / Chennai, India  ·  Oracle SQL Certified  ·  <tspan fill="${C.amber}">Open to SDE / Backend Roles</tspan></text>

    <!-- Glowing Full-Moon Halo + Pixelated Portrait (Fusion of 1.mp4 & 2.mp4!) -->
    <circle cx="830" cy="104" r="96" fill="url(#moonHalo)">
      <animate attributeName="r" values="90;102;90" dur="5.5s" repeatCount="indefinite"/>
    </circle>
    <circle cx="830" cy="104" r="57.5" fill="${C.moonCore}" fill-opacity="0.92"/>
    <g clip-path="url(#moonAvClip)">
      ${avatarRects.join('')}
    </g>
    <circle cx="830" cy="104" r="54" fill="none" stroke="${C.moonCore}" stroke-width="2.5"/>

    <rect x="0.75" y="0.75" width="${W - 1.5}" height="${H - 1.5}" rx="15.5" fill="none" stroke="url(#aboutBorder)" stroke-width="1.3"/>
  </g>
</svg>`;
}

// ---------------------------------------------------------------------------
// 3. AFTER HOURS STATS BAR: Pixel Numerals × Night City Base (960 × 136)
// ---------------------------------------------------------------------------
function generateStatsBar(stats) {
  const W = 960;
  const H = 158;

  const items = [
    { value: String(stats.contribTotal), label: 'CONTRIBUTIONS', color: C.teal },
    { value: String(stats.publicRepos),  label: 'REPOSITORIES',  color: C.cyan },
    { value: String(stats.activeDays),   label: 'NIGHTS LIT',    color: C.purple },
    { value: String(stats.peakDay.count || stats.bestStreak), label: stats.peakDay.count > 0 ? 'PEAK NIGHT' : 'BEST STREAK', color: C.gold },
  ];

  const cols = items.map((it, i) => {
    const cx = 34 + i * 228;
    return (
      `<g>` +
      `<rect x="${cx}" y="44" width="32" height="3.5" rx="1.75" fill="${it.color}"/>` +
      renderPixelText(it.value, cx, 55, 3.8, C.white, { letterGap: 1.2 }) +
      `<text x="${cx}" y="99" font-family="${FONT_MONO}" font-size="10.5" font-weight="600" letter-spacing="1.4" fill="#94a3b8">${esc(it.label)}</text>` +
      `</g>`
    );
  }).join('');

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="After Hours GitHub Stats">
  <defs>
    <clipPath id="statsClip"><rect width="${W}" height="${H}" rx="16"/></clipPath>
    <linearGradient id="statsBg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0b0718"/>
      <stop offset="100%" stop-color="#130c2b"/>
    </linearGradient>
  </defs>
  <g clip-path="url(#statsClip)">
    <rect width="${W}" height="${H}" fill="url(#statsBg)"/>
    ${renderStars(16, 0, 0, W, 95, 3102, { maxR: 1.2, sparkles: 1 })}
    ${renderMiniSkylineStrip(0, 156, W, 24, 3109, { density: 18, withCars: true, clipId: 'statsClip' })}
    ${renderTerminalHeader('AFTER HOURS', 34, 18, { px: 1.9, color: C.terminalGreen, labelColor: '#cbd5e1', letterGap: 1.6 })}
    ${cols}
    <rect x="0.75" y="0.75" width="${W - 1.5}" height="${H - 1.5}" rx="15.5" fill="none" stroke="${C.borderGlow}" stroke-opacity="0.55" stroke-width="1.2"/>
  </g>
</svg>`;
}

// ---------------------------------------------------------------------------
// 4. NIGHT CITY: 3D Isometric Contribution Skyline Centerpiece (960 × 416)
// ---------------------------------------------------------------------------
function generateNightCity(data, stats) {
  const W = 960;
  const H = 416;
  const days = data.contribDays || [];

  // Map last 52 weeks (or 364 days) into 52 columns × 7 rows (Sun..Sat)
  const targetDays = 52 * 7;
  const padded = [];
  const slice = days.slice(-targetDays);
  const padLen = Math.max(0, targetDays - slice.length);
  for (let i = 0; i < padLen; i++) padded.push({ date: `pad-${i}`, count: 0, level: 0 });
  padded.push(...slice);

  const cols = 52;
  const rows = 4; // Condense 7 days/wk cleanly into 4 lush skyline avenues (matching 2.mp4 readability!)

  const originX = 112;
  const originY = 160;
  const stepCX = 13.6;
  const stepCY = 3.55;
  const stepRX = -11.4;
  const stepRY = 5.95;

  const towers = [];
  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < rows; r++) {
      // Group the 7 days of week c across 4 skyline rows (paired evenly)
      const dStart = Math.floor((r * 7) / rows);
      const dEnd = Math.floor(((r + 1) * 7) / rows);
      let count = 0;
      let maxLevel = 0;
      let dateKey = `${c}-${r}`;
      for (let dIdx = dStart; dIdx < dEnd; dIdx++) {
        const entry = padded[c * 7 + dIdx];
        if (entry) {
          count += entry.count || 0;
          if ((entry.level || 0) > maxLevel) maxLevel = entry.level;
          dateKey = entry.date || dateKey;
        }
      }

      const rng = mulberry32(hashStr(dateKey));
      const cx = originX + c * stepCX + r * stepRX;
      const cy = originY + c * stepCY + r * stepRY;

      let h;
      let colors;
      let beacon = false;
      let litProb = 0.28;
      let dimWindows = false;

      if (count <= 0) {
        // Quiet nights form the moody low-rise twilight city district underneath
        h = 6 + rng() * 11;
        colors = {
          top: rng() < 0.35 ? '#4c1d95' : (rng() < 0.65 ? '#312e81' : '#1e3a5f'),
          left: '#120d26',
          right: '#1c1538',
        };
        litProb = 0.14;
        dimWindows = true;
      } else {
        // Active nights soar upward into vibrant glowing skyscrapers (log-scaled!)
        const norm = Math.min(1, Math.log1p(count) / Math.log1p(Math.max(12, stats.peakDay.count || 20)));
        h = 26 + norm * 108;
        if (count >= 12) {
          colors = { top: '#5eead4', left: '#0f283c', right: '#18445c' };
          beacon = true;
          litProb = 0.56;
        } else if (count >= 6) {
          colors = { top: '#38bdf8', left: '#122142', right: '#1c3466' };
          beacon = rng() < 0.55;
          litProb = 0.48;
        } else if (count >= 3) {
          colors = { top: '#a855f7', left: '#201340', right: '#331e66' };
          beacon = rng() < 0.22;
          litProb = 0.42;
        } else {
          colors = { top: '#8b5cf6', left: '#1a1138', right: '#291a54' };
          litProb = 0.34;
        }
      }

      const w = 7.4;
      const d = 7.4;
      const winRows = h > 22 ? Math.min(14, Math.max(2, Math.floor(h / 7.5))) : (h > 11 ? 1 : 0);

      towers.push(renderIsoTower(cx, cy, w, d, h, colors, {
        winColsL: h > 22 ? 2 : (h > 11 ? 1 : 0),
        winColsR: h > 22 ? 2 : (h > 11 ? 1 : 0),
        winRows,
        winSeed: 7000 + c * 31 + r * 7,
        beacon,
        beaconColor: count >= 12 ? '#fb7185' : '#f472b6',
        animateRise: true,
        riseDelay: 0.06 + c * 0.015 + r * 0.02,
        riseDur: 0.62,
        litProb,
        dimWindows,
      }));
    }
  }

  // Diagonal glowing avenue road along front edge (row = rows - 1)
  const rStartX = originX + (rows - 1) * stepRX - 24;
  const rStartY = originY + (rows - 1) * stepRY + 16;
  const rEndX = originX + (cols - 1) * stepCX + (rows - 1) * stepRX + 30;
  const rEndY = originY + (cols - 1) * stepCY + (rows - 1) * stepRY + 16;

  // Cars cruising along the diagonal isometric boulevard
  const roadCars = [
    { color: '#fb7185', dur: 8.4, begin: 0.0, dir: 1, r: 2.3 },
    { color: '#fde047', dur: 10.2, begin: 2.1, dir: -1, r: 2.0 },
    { color: '#2dd4bf', dur: 12.6, begin: 4.5, dir: 1, r: 1.9 },
    { color: '#f472b6', dur: 9.4, begin: 6.2, dir: -1, r: 2.1 },
    { color: '#38bdf8', dur: 11.1, begin: 1.4, dir: 1, r: 1.8 },
  ].map(car => {
    const p1 = car.dir > 0 ? `${n(rStartX)},${n(rStartY)}` : `${n(rEndX)},${n(rEndY)}`;
    const p2 = car.dir > 0 ? `${n(rEndX)},${n(rEndY)}` : `${n(rStartX)},${n(rStartY)}`;
    const offY = car.dir > 0 ? 1 : -3;
    return (
      `<g transform="translate(0,${offY})">` +
      `<ellipse cx="0" cy="0" rx="7" ry="2.5" fill="${car.color}" opacity="0.28"/>` +
      `<circle cx="0" cy="0" r="${car.r}" fill="${car.color}"/>` +
      `<animateTransform attributeName="transform" type="translate" from="${p1}" to="${p2}" dur="${car.dur}s" begin="${car.begin}s" repeatCount="indefinite"/>` +
      `</g>`
    );
  }).join('');

  // Shooting star animation across the upper sky
  const shootingStar =
    `<g opacity="0">` +
    `<line x1="0" y1="0" x2="-46" y2="-16" stroke="url(#shootGrad)" stroke-width="2" stroke-linecap="round"/>` +
    `<circle cx="0" cy="0" r="1.8" fill="#ffffff"/>` +
    `<animateTransform attributeName="transform" type="translate" from="210,38" to="560,128" dur="1.15s" begin="3.2s" repeatCount="indefinite"/>` +
    `<animate attributeName="opacity" values="0;0.95;0;0;0" keyTimes="0;0.08;0.18;0.99;1" dur="9.5s" begin="3.2s" repeatCount="indefinite"/>` +
    `</g>`;

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Night City — Animated 3D Isometric Contribution Skyline">
  <defs>
    <clipPath id="cityClip"><rect width="${W}" height="${H}" rx="16"/></clipPath>
    <linearGradient id="citySky" x1="0" y1="0" x2="0.4" y2="1">
      <stop offset="0%" stop-color="#060411"/>
      <stop offset="48%" stop-color="#110927"/>
      <stop offset="100%" stop-color="#221047"/>
    </linearGradient>
    <radialGradient id="bigMoonGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#fffbe0" stop-opacity="0.98"/>
      <stop offset="32%" stop-color="#fde68a" stop-opacity="0.52"/>
      <stop offset="68%" stop-color="#a855f7" stop-opacity="0.14"/>
      <stop offset="100%" stop-color="#a855f7" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="shootGrad" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.95"/>
      <stop offset="100%" stop-color="#38bdf8" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="roadGlow" x1="0" y1="0" x2="1" y2="0.3">
      <stop offset="0%" stop-color="#6d28d9" stop-opacity="0.55"/>
      <stop offset="50%" stop-color="#38bdf8" stop-opacity="0.65"/>
      <stop offset="100%" stop-color="#2dd4bf" stop-opacity="0.6"/>
    </linearGradient>
    <linearGradient id="cityBorder" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.5"/>
      <stop offset="50%" stop-color="#a855f7" stop-opacity="0.55"/>
      <stop offset="100%" stop-color="#2dd4bf" stop-opacity="0.5"/>
    </linearGradient>
  </defs>

  <g clip-path="url(#cityClip)">
    <rect width="${W}" height="${H}" fill="url(#citySky)"/>
    ${renderStars(68, 0, 0, W, 240, 5502, { maxR: 1.7, sparkles: 6 })}
    ${shootingStar}

    <!-- Pulsing Full Moon (upper right) -->
    <circle cx="808" cy="96" r="108" fill="url(#bigMoonGlow)">
      <animate attributeName="r" values="102;114;102" dur="6s" repeatCount="indefinite"/>
    </circle>
    <circle cx="808" cy="96" r="36" fill="${C.moonCore}"/>
    <circle cx="798" cy="88" r="5" fill="#e5d9a8" fill-opacity="0.45"/>
    <circle cx="819" cy="103" r="4" fill="#e5d9a8" fill-opacity="0.35"/>

    <!-- Soft atmospheric horizon glow behind the skyline -->
    <ellipse cx="520" cy="274" rx="440" ry="72" fill="#6d28d9" fill-opacity="0.16"/>

    <!-- Isometric Base Slab & Glowing Boulevard -->
    <polygon points="${n(originX - 24)},${n(originY + 8)} ${n(originX + cols * stepCX + 8)},${n(originY + cols * stepCY + 8)} ${n(rEndX + 10)},${n(rEndY + 8)} ${n(rStartX - 10)},${n(rStartY + 8)}" fill="#160f30" fill-opacity="0.88"/>
    <line x1="${n(rStartX)}" y1="${n(rStartY)}" x2="${n(rEndX)}" y2="${n(rEndY)}" stroke="url(#roadGlow)" stroke-width="5" stroke-linecap="round"/>
    <line x1="${n(rStartX)}" y1="${n(rStartY)}" x2="${n(rEndX)}" y2="${n(rEndY)}" stroke="#ffffff" stroke-opacity="0.16" stroke-width="1" stroke-dasharray="6 8"/>

    <!-- 3D Isometric Contribution Towers (Painter's order: back to front) -->
    ${towers.join('')}

    <!-- Live cruising boulevard light trails -->
    ${roadCars}

    <!-- Subtle bottom-left vignette for crisp legibility -->
    <rect x="0" y="316" width="420" height="100" fill="url(#citySky)" fill-opacity="0.22"/>

    <!-- Overlay Typography -->
    ${renderTerminalHeader('NIGHT CITY', 34, 314, { px: 1.9, color: C.terminalGreen, labelColor: '#cbd5e1', letterGap: 1.5 })}
    ${renderPixelText(String(stats.contribTotal), 34, 336, 4.4, C.white, { letterGap: 1.2 })}
    <text x="34" y="388" font-family="${FONT_MONO}" font-size="12" fill="#cbd5e1">contributions · <tspan fill="${C.teal}" font-weight="700">${stats.activeDays}</tspan> nights lit · peak <tspan fill="${C.gold}" font-weight="700">${stats.peakDay.count}</tspan></text>

    <!-- Bottom-right handle & neon skyline intensity legend -->
    <text x="${W - 34}" y="374" text-anchor="end" font-family="${FONT_MONO}" font-size="11.5" font-weight="600" fill="${C.violet}">@${USERNAME}</text>
    <g transform="translate(${W - 170}, 386)">
      <text x="0" y="8" font-family="${FONT_MONO}" font-size="9.5" fill="#94a3b8">quiet</text>
      <rect x="36" y="1" width="9" height="8" rx="1.5" fill="#312e81"/>
      <rect x="49" y="1" width="9" height="8" rx="1.5" fill="#8b5cf6"/>
      <rect x="62" y="1" width="9" height="8" rx="1.5" fill="#a855f7"/>
      <rect x="75" y="1" width="9" height="8" rx="1.5" fill="#38bdf8"/>
      <rect x="88" y="1" width="9" height="8" rx="1.5" fill="#5eead4"/>
      <text x="103" y="8" font-family="${FONT_MONO}" font-size="9.5" fill="#94a3b8">peak</text>
    </g>

    <rect x="0.75" y="0.75" width="${W - 1.5}" height="${H - 1.5}" rx="15.5" fill="none" stroke="url(#cityBorder)" stroke-width="1.3"/>
  </g>
</svg>`;
}

// ---------------------------------------------------------------------------
// 5. BUILT WITH: Isometric Skyscraper Language Chart + Tech Stack Pills (960 × 356)
// ---------------------------------------------------------------------------
function generateBuiltWith(stats) {
  const W = 960;
  const H = 376;

  const maxPct = Math.max(...stats.topLangs.map(l => l.pct), 1);
  const slotW = (W - 92) / stats.topLangs.length;

  const towers = stats.topLangs.map((lang, i) => {
    const cx = 76 + i * slotW + slotW * 0.25;
    const baseY = 252;
    const h = Math.round(30 + (lang.pct / maxPct) * 124);
    const w = 27;
    const d = 27;
    const winRows = Math.max(2, Math.floor(h / 14));
    return (
      `<g>` +
      renderIsoTower(cx, baseY, w, d, h, lang.colors, {
        winColsL: 2,
        winColsR: 2,
        winRows,
        winSeed: 8800 + i * 73,
        beacon: i === 0,
        beaconColor: lang.colors.top,
        animateRise: true,
        riseDelay: 0.08 + i * 0.07,
        riseDur: 0.65,
        litProb: 0.45,
      }) +
      // Crisp percentage right beside each tower
      `<text x="${n(cx + d + 10)}" y="${baseY - 4}" font-family="${FONT_MONO}" font-size="18" font-weight="800" fill="${C.white}">${lang.pct}%</text>` +
      // Language name & color indicator dot below
      `<circle cx="${n(cx - w + 4)}" cy="${baseY + 20}" r="3.8" fill="${lang.colors.top}"/>` +
      `<text x="${n(cx - w + 14)}" y="${baseY + 24}" font-family="${FONT_SANS}" font-size="13.5" font-weight="600" fill="#cbd5e1">${esc(lang.name)}</text>` +
      `</g>`
    );
  }).join('');

  // Sleek integrated Backend / Security / DevOps stack pills (preserving full recruiter keywords!)
  const stackRow1 = [
    ['Spring Boot', C.teal], ['Apache Kafka', C.purple], ['Redis Lua / PubSub', C.rose],
    ['PostgreSQL', C.cyan], ['pgvector', C.indigo], ['Node.js & Express', C.emerald], ['Socket.IO', C.amber],
  ];
  const stackRow2 = [
    ['Zero-Trust IAM', C.gold], ['OAuth 2.0 / JWT', C.teal], ['TOTP 2FA & RBAC', C.cyan],
    ['OWASP LLM01', C.rose], ['Docker & K8s', C.indigo], ['AWS & NGINX', C.purple], ['GitHub Actions', C.emerald],
  ];

  function renderPillRow(items, y) {
    let px = 34;
    const out = [];
    for (const [label, col] of items) {
      const pw = Math.round(label.length * 6.8 + 28);
      out.push(
        `<g>` +
        `<rect x="${px}" y="${y}" width="${pw}" height="24" rx="12" fill="#151030" stroke="${col}" stroke-opacity="0.45" stroke-width="1"/>` +
        `<circle cx="${px + 12}" cy="${y + 12}" r="3" fill="${col}"/>` +
        `<text x="${px + 21}" y="${y + 16}" font-family="${FONT_MONO}" font-size="10.2" font-weight="600" fill="#e2e8f0">${esc(label)}</text>` +
        `</g>`
      );
      px += pw + 8;
    }
    return out.join('');
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Built With — Languages Skyscrapers and Tech Stack">
  <defs>
    <clipPath id="builtClip"><rect width="${W}" height="${H}" rx="16"/></clipPath>
    <linearGradient id="builtBg" x1="0" y1="0" x2="0.4" y2="1">
      <stop offset="0%" stop-color="#090617"/>
      <stop offset="65%" stop-color="#130b2c"/>
      <stop offset="100%" stop-color="#1b0e3a"/>
    </linearGradient>
  </defs>

  <g clip-path="url(#builtClip)">
    <rect width="${W}" height="${H}" fill="url(#builtBg)"/>
    ${renderStars(34, 0, 0, W, 250, 6201, { maxR: 1.4, sparkles: 3 })}
    ${renderTerminalHeader('BUILT WITH', 34, 24, { px: 2.0, color: C.terminalGreen, labelColor: '#e2e8f0', letterGap: 1.6 })}
    <text x="${W - 34}" y="38" text-anchor="end" font-family="${FONT_MONO}" font-size="10.5" fill="#94a3b8">matched to shelf books above ↑</text>

    ${towers}

    <!-- Subtle divider -->
    <line x1="34" y1="296" x2="${W - 34}" y2="296" stroke="#3b2c68" stroke-opacity="0.55" stroke-width="1"/>
    ${renderPillRow(stackRow1, 308)}
    ${renderPillRow(stackRow2, 339)}

    <rect x="0.75" y="0.75" width="${W - 1.5}" height="${H - 1.5}" rx="15.5" fill="none" stroke="${C.borderGlow}" stroke-opacity="0.55" stroke-width="1.2"/>
  </g>
</svg>`;
}

// ---------------------------------------------------------------------------
// 6. SECTION HEADER BAR (Skyline Landmarks / Find Me Downtown) (960 × 62)
// ---------------------------------------------------------------------------
function generateSectionHeader(title, filename, seed) {
  const W = 960;
  const H = 62;
  const clipId = `hdrClip_${seed}`;
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${esc(title)}">
  <defs>
    <clipPath id="${clipId}"><rect width="${W}" height="${H}" rx="14"/></clipPath>
    <linearGradient id="hdrBg_${seed}" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#140d2d"/>
      <stop offset="65%" stop-color="#1f1244"/>
      <stop offset="100%" stop-color="#0f112a"/>
    </linearGradient>
  </defs>
  <g clip-path="url(#${clipId})">
    <rect width="${W}" height="${H}" fill="url(#hdrBg_${seed})"/>
    ${renderStars(12, 0, 0, W, H, seed + 19, { maxR: 1.2, sparkles: 0 })}
    ${renderMiniSkylineStrip(610, 62, 355, 34, seed + 41, { density: 17, withCars: false, clipId })}
    ${renderTerminalHeader(title, 30, 23, { px: 2.2, color: C.terminalGreen, labelColor: '#f1f5f9', letterGap: 1.6 })}
    <rect x="0.75" y="0.75" width="${W - 1.5}" height="${H - 1.5}" rx="13.5" fill="none" stroke="${C.borderGlow}" stroke-opacity="0.5" stroke-width="1.1"/>
  </g>
</svg>`;
}

// ---------------------------------------------------------------------------
// 7. PROJECT LANDMARK CARDS (470 × 214) — Pixel Icon × Corner Skyscraper!
// ---------------------------------------------------------------------------
const PIXEL_ICONS = {
  // Shield / AI gateway node for Orvix
  orvix: [
    '0111110',
    '1101011',
    '1011101',
    '1010101',
    '1101011',
    '0111110',
    '0011100',
  ],
  // Lock / IAM key for AuthX
  authx: [
    '0011100',
    '0100010',
    '0100010',
    '1111111',
    '1101011',
    '1101011',
    '1111111',
  ],
  // Code terminal brackets for DevprepAI
  devprep: [
    '0000100',
    '0101001',
    '1001010',
    '1001010',
    '0101001',
    '0010000',
    '0000000',
  ],
  // Rule flow / box engine for ParcelPolicy
  parcelpolicy: [
    '0111110',
    '1010101',
    '1111111',
    '1001001',
    '1011101',
    '1001001',
    '0111110',
  ],
};

function renderPixelIcon(key, x, y, s, color) {
  const grid = PIXEL_ICONS[key] || PIXEL_ICONS.orvix;
  const rects = [];
  for (let r = 0; r < grid.length; r++) {
    for (let c = 0; c < grid[r].length; c++) {
      if (grid[r][c] === '1') {
        rects.push(`<rect x="${n(x + c * s)}" y="${n(y + r * s)}" width="${n(s + 0.1)}" height="${n(s + 0.1)}"/>`);
      }
    }
  }
  return (
    `<rect x="${x - 7}" y="${y - 7}" width="${n(7 * s + 14)}" height="${n(7 * s + 14)}" rx="8" fill="${color}" fill-opacity="0.13" stroke="${color}" stroke-opacity="0.45" stroke-width="1.2"/>` +
    `<g fill="${color}">${rects.join('')}</g>`
  );
}

function generateProjectCard(proj, idx) {
  const W = 470;
  const H = 214;
  const clipId = `projClip_${proj.id}`;
  const rng = mulberry32(9000 + idx * 111);

  // Cluster of tiny city blocks around the landmark skyscraper base
  const cluster = [
    [358, 198, 12, 12, 22, '#3b2c68'],
    [378, 206, 11, 11, 15, '#2dd4bf'],
    [340, 212, 11, 11, 18, '#8b5cf6'],
    [438, 206, 12, 12, 28, '#38bdf8'],
    [422, 218, 11, 11, 14, '#a855f7'],
  ].map(([cx, cy, w, d, h, top], i) => renderIsoTower(cx, cy, w, d, h, {
    top,
    left: '#151030',
    right: '#221a4c',
  }, {
    winColsL: 1,
    winColsR: 1,
    winRows: 2,
    winSeed: 9100 + idx * 50 + i * 9,
    litProb: 0.45,
    topHighlight: false,
  })).join('');

  // Main dramatic landmark skyscraper (2.mp4 signature!)
  const mainTower = renderIsoTower(402, 210, 24, 24, proj.towerH, proj.colors, {
    winColsL: 2,
    winColsR: 2,
    winRows: Math.max(5, Math.floor(proj.towerH / 12)),
    winSeed: 9500 + idx * 97,
    beacon: true,
    beaconColor: '#fb7185',
    animateRise: true,
    riseDelay: 0.25 + idx * 0.14,
    riseDur: 0.85,
    litProb: 0.48,
  });

  const descLines = wrapText(proj.desc, 40).slice(0, 2);

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(proj.name)} — ${esc(proj.desc)}">
  <defs>
    <clipPath id="${clipId}"><rect width="${W}" height="${H}" rx="14"/></clipPath>
    <linearGradient id="pbg_${proj.id}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0b081a"/>
      <stop offset="65%" stop-color="#140d2d"/>
      <stop offset="100%" stop-color="#1f1142"/>
    </linearGradient>
    <radialGradient id="pglow_${proj.id}" cx="85%" cy="75%" r="55%">
      <stop offset="0%" stop-color="${proj.colors.top}" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="${proj.colors.top}" stop-opacity="0"/>
    </radialGradient>
  </defs>

  <g clip-path="url(#${clipId})">
    <rect width="${W}" height="${H}" fill="url(#pbg_${proj.id})"/>
    <rect width="${W}" height="${H}" fill="url(#pglow_${proj.id})"/>
    ${renderStars(16, 0, 0, W, 150, 9600 + idx * 33, { maxR: 1.3, sparkles: 1 })}

    <!-- Pixel badge + Project Title -->
    ${renderPixelIcon(proj.id, 30, 31, 3.6, proj.colors.top)}
    <text x="72" y="42" font-family="${FONT_SANS}" font-size="23" font-weight="800" fill="${C.white}" letter-spacing="-0.4">${esc(proj.name)}</text>
    <text x="72" y="59" font-family="${FONT_MONO}" font-size="10.2" font-weight="600" fill="${proj.colors.top}">${esc(proj.subtitle)}</text>

    <!-- Description -->
    <text x="24" y="96" font-family="${FONT_SANS}" font-size="13.2" fill="#cbd5e1">${esc(descLines[0] || '')}</text>
    ${descLines[1] ? `<text x="24" y="114" font-family="${FONT_SANS}" font-size="13.2" fill="#cbd5e1">${esc(descLines[1])}</text>` : ''}

    <!-- Key architecture highlights -->
    <rect x="24" y="130" width="${Math.min(286, Math.round(proj.metric.length * 6.4 + 18))}" height="22" rx="6" fill="#0d1124" stroke="${proj.colors.top}" stroke-opacity="0.32" stroke-width="1"/>
    <text x="33" y="145" font-family="${FONT_MONO}" font-size="9.8" font-weight="600" fill="#e2e8f0">${esc(proj.metric)}</text>

    <!-- Bottom metadata (Pixel star + Language badge) -->
    ${renderPixelStar(24, 174, 2.5, C.terminalGreen)}
    <text x="43" y="185" font-family="${FONT_MONO}" font-size="11" font-weight="700" fill="${C.terminalGreen}">${esc(proj.badge)}</text>
    <circle cx="24" cy="199" r="3.6" fill="${proj.langColor}"/>
    <text x="34" y="203" font-family="${FONT_MONO}" font-size="10.5" fill="#94a3b8">${esc(proj.lang)}</text>

    <!-- Corner Landmark Skyscraper -->
    ${cluster}
    ${mainTower}

    <!-- Subtle hover-like glow dot -->
    <circle cx="${n(345 + rng() * 10)}" cy="198" r="1.8" fill="${C.rose}" opacity="0.8">
      <animate attributeName="opacity" values="0.85;0.25;0.85" dur="2.4s" repeatCount="indefinite"/>
    </circle>

    <rect x="0.75" y="0.75" width="${W - 1.5}" height="${H - 1.5}" rx="13.5" fill="none" stroke="${proj.colors.top}" stroke-opacity="0.38" stroke-width="1.2"/>
  </g>
</svg>`;
}

// ---------------------------------------------------------------------------
// 8. ACTIVITY MATRIX: Pixel Contribution Heatmap (1.mp4) × Night City Palette (960 × 198)
// ---------------------------------------------------------------------------
function generateActivityMatrix(data, stats) {
  const W = 960;
  const H = 198;
  const days = data.contribDays || [];

  // Display last 34 weeks cleanly (238 days) with generous glowing rounded pixel cells!
  const weeks = 34;
  const needed = weeks * 7;
  const slice = days.slice(-needed);
  const pad = Math.max(0, needed - slice.length);
  const padded = [];
  for (let i = 0; i < pad; i++) padded.push({ count: 0, level: 0 });
  padded.push(...slice);

  const cell = 14;
  const gap = 4.2;
  const startX = 34;
  const startY = 56;
  const levelColors = ['#18122f', '#3b2069', '#1e7573', '#2dd4bf', '#5eead4'];

  const cells = [];
  for (let w = 0; w < weeks; w++) {
    for (let d = 0; d < 7; d++) {
      const entry = padded[w * 7 + d] || { count: 0, level: 0 };
      const lvl = Math.min(4, entry.level || (entry.count >= 10 ? 4 : entry.count >= 5 ? 3 : entry.count >= 2 ? 2 : entry.count > 0 ? 1 : 0));
      const x = n(startX + w * (cell + gap));
      const y = n(startY + d * (cell + gap));
      const fill = levelColors[lvl];
      let inner = '';
      if (lvl >= 2) {
        const delay = n((w * 0.08 + d * 0.05) % 4.2);
        inner = `<animate attributeName="opacity" values="0.72;1;0.72" dur="${lvl === 4 ? '2.2s' : '3.4s'}" begin="${delay}s" repeatCount="indefinite"/>`;
      }
      cells.push(`<rect x="${x}" y="${y}" width="${cell}" height="${cell}" rx="2.8" fill="${fill}">${inner}</rect>`);
    }
  }

  // Right metrics column (dynamically shows Current Streak if >= 2, else Peak Night!)
  const topLabel = stats.currentStreak >= 2 ? 'CURRENT STREAK' : 'PEAK NIGHT';
  const topVal = stats.currentStreak >= 2 ? `${stats.currentStreak} DAYS` : `${stats.peakDay.count} COMMITS`;

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Activity Matrix — GitHub Contribution Heatmap">
  <defs>
    <clipPath id="actClip"><rect width="${W}" height="${H}" rx="16"/></clipPath>
    <linearGradient id="actBg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0b0918"/>
      <stop offset="100%" stop-color="#130c2b"/>
    </linearGradient>
  </defs>
  <g clip-path="url(#actClip)">
    <rect width="${W}" height="${H}" fill="url(#actBg)"/>
    ${renderTerminalHeader('ACTIVITY', 34, 24, { px: 2.0, color: C.terminalGreen, labelColor: C.terminalGreen, letterGap: 1.5 })}
    <text x="190" y="38" font-family="${FONT_MONO}" font-size="10.5" fill="#94a3b8">last 34 weeks · pixel matrix</text>

    ${cells.join('')}

    <!-- Right-side streak & summary column -->
    <line x1="686" y1="48" x2="686" y2="178" stroke="#312456" stroke-width="1"/>
    <g transform="translate(712, 54)">
      <text x="0" y="0" font-family="${FONT_MONO}" font-size="10" font-weight="600" letter-spacing="1.2" fill="#94a3b8">${esc(topLabel)}</text>
      <text x="0" y="23" font-family="${FONT_SANS}" font-size="21" font-weight="800" fill="${C.teal}">${esc(topVal)}</text>

      <text x="0" y="51" font-family="${FONT_MONO}" font-size="10" font-weight="600" letter-spacing="1.2" fill="#94a3b8">BEST STREAK</text>
      <text x="0" y="74" font-family="${FONT_SANS}" font-size="21" font-weight="800" fill="${C.white}">${stats.bestStreak} days</text>

      <text x="0" y="102" font-family="${FONT_MONO}" font-size="10" font-weight="600" letter-spacing="1.2" fill="#94a3b8">THIS YEAR</text>
      <text x="0" y="125" font-family="${FONT_SANS}" font-size="21" font-weight="800" fill="${C.gold}">${stats.contribTotal}</text>
    </g>

    <rect x="0.75" y="0.75" width="${W - 1.5}" height="${H - 1.5}" rx="15.5" fill="none" stroke="${C.borderGlow}" stroke-opacity="0.55" stroke-width="1.2"/>
  </g>
</svg>`;
}

// ---------------------------------------------------------------------------
// 9. NEON DOWNTOWN BUTTONS (182 × 54 each) — Sleek Night City Glow
// ---------------------------------------------------------------------------
function generateNeonButton(btn, idx) {
  const W = 164;
  const H = 50;
  const id = `nb_${btn.id}`;
  const delay = n(idx * 0.55);

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(btn.label)}">
  <defs>
    <clipPath id="${id}_clip"><rect x="5" y="5" width="${W - 10}" height="${H - 10}" rx="10"/></clipPath>
    <linearGradient id="${id}_bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0b081a"/>
      <stop offset="100%" stop-color="#171033"/>
    </linearGradient>
    <linearGradient id="${id}_shimmer" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="${btn.color}" stop-opacity="0"/>
      <stop offset="50%" stop-color="${btn.color}" stop-opacity="0.28"/>
      <stop offset="100%" stop-color="${btn.color}" stop-opacity="0"/>
    </linearGradient>
  </defs>

  <!-- Outer soft neon halo -->
  <rect x="2.5" y="2.5" width="${W - 5}" height="${H - 5}" rx="12" fill="none" stroke="${btn.color}" stroke-opacity="0.22" stroke-width="3.6">
    <animate attributeName="stroke-opacity" values="0.14;0.34;0.14" dur="3.4s" begin="${delay}s" repeatCount="indefinite"/>
  </rect>
  <!-- Button face -->
  <rect x="5" y="5" width="${W - 10}" height="${H - 10}" rx="10" fill="url(#${id}_bg)" stroke="${btn.color}" stroke-width="1.8" stroke-opacity="0.9"/>

  <!-- Sweeping neon sheen -->
  <g clip-path="url(#${id}_clip)">
    <rect x="-80" y="5" width="60" height="${H - 10}" fill="url(#${id}_shimmer)" transform="skewX(-20)">
      <animate attributeName="x" values="-90;220" dur="4.2s" begin="${delay}s" repeatCount="indefinite"/>
    </rect>
  </g>

  <!-- Icon -->
  <g transform="translate(22, 17)" fill="${btn.color}">${btn.icon}</g>
  <!-- Crisp Label -->
  <text x="94" y="30" text-anchor="middle" font-family="${FONT_SANS}" font-size="14" font-weight="700" fill="${C.white}" letter-spacing="0.2">${esc(btn.label)}</text>
</svg>`;
}

// ---------------------------------------------------------------------------
// Optional Live Fetch Mode (--live) for GitHub Actions Auto-Refresh
// ---------------------------------------------------------------------------
async function fetchLive(existing) {
  const getJson = async (url) => {
    const res = await fetch(url, { headers: { 'User-Agent': 'readme-studio-generator/1.0', Accept: 'application/vnd.github+json' } });
    if (!res.ok) throw new Error(`${url} -> ${res.status}`);
    return res.json();
  };
  const getText = async (url) => {
    const res = await fetch(url, { headers: { 'User-Agent': 'readme-studio-generator/1.0' } });
    if (!res.ok) throw new Error(`${url} -> ${res.status}`);
    return res.text();
  };

  const user = await getJson(`https://api.github.com/users/${USERNAME}`);
  const repos = await getJson(`https://api.github.com/users/${USERNAME}/repos?per_page=100&sort=updated`);
  const ownRepos = repos.filter(r => !r.fork);

  const langTotals = {};
  for (const r of ownRepos.slice(0, 30)) {
    try {
      const langs = await getJson(r.languages_url);
      for (const [k, v] of Object.entries(langs)) langTotals[k] = (langTotals[k] || 0) + v;
    } catch {}
  }

  let contribDays = existing.contribDays || [];
  let contribTotal = existing.contribTotal || 0;
  try {
    const html = await getText(`https://github.com/users/${USERNAME}/contributions`);
    const cellMap = {};
    let m;
    const re = /data-date="([^"]+)"[^>]*data-level="(\d+)"/g;
    while ((m = re.exec(html)) !== null) cellMap[m[1]] = { date: m[1], level: parseInt(m[2], 10), count: 0 };
    const idToDate = {};
    for (const pat of [/id="([^"]+)"[^>]*data-date="([^"]+)"/g, /data-date="([^"]+)"[^>]*id="([^"]+)"/g]) {
      while ((m = pat.exec(html)) !== null) {
        if (pat.source.startsWith('id=')) idToDate[m[1]] = m[2];
        else idToDate[m[2]] = m[1];
      }
    }
    const tipRe = /<tool-tip[^>]*for="([^"]+)"[^>]*>([^<]+)<\/tool-tip>/g;
    while ((m = tipRe.exec(html)) !== null) {
      const date = idToDate[m[1]];
      if (date && cellMap[date]) {
        const cm = m[2].match(/(\d+)\s+contribution/);
        cellMap[date].count = cm ? parseInt(cm[1], 10) : 0;
      }
    }
    const parsed = Object.values(cellMap).sort((a, b) => a.date.localeCompare(b.date));
    if (parsed.length) {
      contribDays = parsed;
      const h2 = html.match(/([\d,]+)\s+contributions?\s+in\s+the\s+last\s+year/i);
      contribTotal = h2 ? parseInt(h2[1].replace(/,/g, ''), 10) : parsed.reduce((s, d) => s + d.count, 0);
    }
  } catch (e) {
    console.warn('Contributions refresh skipped:', e.message);
  }

  const commits = [];
  const sorted = [...ownRepos].sort((a, b) => new Date(b.pushed_at) - new Date(a.pushed_at));
  for (const r of sorted.slice(0, 6)) {
    try {
      const rc = await getJson(`https://api.github.com/repos/${USERNAME}/${r.name}/commits?per_page=4`);
      for (const c of rc) {
        const msg = (c.commit?.message || '').split('\n')[0].trim();
        if (msg && !commits.some(x => x.sha === (c.sha || '').slice(0, 7))) {
          commits.push({ repo: r.name, message: msg, sha: (c.sha || '').slice(0, 7), date: c.commit?.author?.date });
        }
      }
    } catch {}
  }
  commits.sort((a, b) => (b.date || '').localeCompare(a.date || ''));

  // Optional live Chennai weather via Open-Meteo (free, no key needed)
  let weather = existing.weather || { label: 'NIGHT CITY' };
  try {
    const w = await getJson('https://api.open-meteo.com/v1/forecast?latitude=13.08&longitude=80.27&current_weather=true');
    const temp = Math.round(w.current_weather.temperature);
    const code = w.current_weather.weathercode;
    const desc = code === 0 ? 'CLEAR' : code <= 3 ? 'CLOUDY' : code <= 67 ? 'RAINY' : code <= 82 ? 'SHOWERS' : 'STORM';
    weather = { label: `CHENNAI ${temp}C ${desc}` };
  } catch {}

  const updated = {
    ...existing,
    fetchedAt: new Date().toISOString(),
    user: {
      ...existing.user,
      name: user.name || existing.user.name,
      bio: user.bio || existing.user.bio,
      location: user.location || existing.user.location,
      followers: user.followers,
      following: user.following,
      public_repos: user.public_repos,
    },
    langTotals: Object.keys(langTotals).length ? langTotals : existing.langTotals,
    contribTotal,
    contribDays,
    recentCommits: commits.length ? commits.slice(0, 14) : existing.recentCommits,
    weather,
  };
  fs.writeFileSync(DATA_PATH, JSON.stringify(updated, null, 2));
  return updated;
}

// ---------------------------------------------------------------------------
// Main Build Pipeline
// ---------------------------------------------------------------------------
async function main() {
  fs.mkdirSync(ASSETS_DIR, { recursive: true });
  let data = JSON.parse(fs.readFileSync(DATA_PATH, 'utf8'));

  if (process.argv.includes('--live')) {
    console.log('Fetching live GitHub profile data...');
    try {
      data = await fetchLive(data);
    } catch (e) {
      console.warn('Live fetch failed; falling back to cached scripts/profile-data.json:', e.message);
    }
  }

  const stats = computeStats(data);

  const projects = [
    {
      id: 'orvix',
      name: 'Orvix',
      subtitle: 'AI Control Plane & FinOps',
      desc: 'Distributed AI gateway with Zero-Trust PII firewall & Kafka FinOps ledger.',
      metric: '<1ms p99 · 84.46% cache · 76 RPS',
      badge: 'Spring Boot · Kafka · pgvector',
      lang: 'Java 21',
      langColor: '#facc15',
      towerH: 132,
      colors: { top: '#facc15', left: '#271e14', right: '#3d2e1b' },
    },
    {
      id: 'authx',
      name: 'AuthX',
      subtitle: 'Enterprise Zero-Trust IAM',
      desc: 'Production IAM with TOTP 2FA, RBAC, dual-token rotation & HMAC webhooks.',
      metric: '71 / 71 CI tests · Anomaly Guard',
      badge: 'Node.js · OAuth 2.0 · JWT',
      lang: 'JavaScript',
      langColor: '#2dd4bf',
      towerH: 118,
      colors: { top: '#2dd4bf', left: '#122839', right: '#1a3f57' },
    },
    {
      id: 'devprep',
      name: 'DevprepAI',
      subtitle: 'Real-Time AI Interviewer',
      desc: 'Collaborative coding rooms, sandboxed runs & streaming Gemini reviews.',
      metric: 'Socket.IO · Redis Pub/Sub · SSE',
      badge: 'React · Judge0 · Gemini',
      lang: 'JavaScript',
      langColor: '#38bdf8',
      towerH: 112,
      colors: { top: '#38bdf8', left: '#122244', right: '#1c3568' },
    },
    {
      id: 'parcelpolicy',
      name: 'ParcelPolicy',
      subtitle: 'Deterministic Rule Engine',
      desc: 'Fault-isolated return decision engine with strict JSON schema validation.',
      metric: 'Streaming I/O · Strict JSON',
      badge: 'Java · Maven · jqwik Tests',
      lang: 'Java',
      langColor: '#c084fc',
      towerH: 106,
      colors: { top: '#c084fc', left: '#231642', right: '#352266' },
    },
  ];

  const buttons = [
    {
      id: 'portfolio',
      label: 'Portfolio',
      color: '#2dd4bf',
      icon: '<path d="M8 1a7 7 0 1 0 0 14A7 7 0 0 0 8 1zm4.9 4.5H10.7a10.4 10.4 0 0 0-1.1-2.9A5.53 5.53 0 0 1 12.9 5.5zM8 2.2c.65.9 1.17 2.04 1.46 3.3H6.54C6.83 4.24 7.35 3.1 8 2.2zM2.3 9.5a5.4 5.4 0 0 1 0-3h2.36a13 13 0 0 0 0 3H2.3zm.8 1h2.2c.3 1.1.7 2.08 1.1 2.9A5.53 5.53 0 0 1 3.1 10.5zm2.2-5H3.1a5.53 5.53 0 0 1 3.3-2.9A10.4 10.4 0 0 0 5.3 5.5zM8 13.8c-.65-.9-1.17-2.04-1.46-3.3h2.92c-.29 1.26-.81 2.4-1.46 3.3zm1.7-4.3H6.3a11.5 11.5 0 0 1 0-3h3.4a11.5 11.5 0 0 1 0 3zm.1 3.9c.4-.82.8-1.8 1.1-2.9h2.2a5.53 5.53 0 0 1-3.3 2.9zm1.54-3.9a13 13 0 0 0 0-3h2.36a5.4 5.4 0 0 1 0 3h-2.36z"/>',
    },
    {
      id: 'linkedin',
      label: 'LinkedIn',
      color: '#38bdf8',
      icon: '<path d="M2.5 2A1.5 1.5 0 1 0 2.5 5 1.5 1.5 0 1 0 2.5 2zM1 6.5h3v8.5H1V6.5zm5 0h2.8v1.2h.04c.4-.75 1.38-1.5 2.84-1.5C14.7 6.2 15 8.1 15 10.6V15h-3v-3.9c0-.95-.02-2.15-1.32-2.15-1.32 0-1.52 1.03-1.52 2.08V15H6V6.5z"/>',
    },
    {
      id: 'github',
      label: 'GitHub',
      color: '#a855f7',
      icon: '<path d="M8 .8a7.2 7.2 0 0 0-2.28 14.03c.36.07.49-.16.49-.35v-1.22c-2 .43-2.42-.96-2.42-.96-.33-.83-.8-1.05-.8-1.05-.65-.45.05-.44.05-.44.72.05 1.1.74 1.1.74.64 1.1 1.68.78 2.09.6.06-.46.25-.78.45-.96-1.6-.18-3.28-.8-3.28-3.56 0-.79.28-1.43.74-1.94-.07-.18-.32-.91.07-1.9 0 0 .6-.19 1.98.74a6.8 6.8 0 0 1 3.6 0c1.37-.93 1.97-.74 1.97-.74.39.99.14 1.72.07 1.9.46.51.74 1.15.74 1.94 0 2.77-1.68 3.38-3.29 3.56.26.22.49.66.49 1.33v1.97c0 .19.13.42.5.35A7.2 7.2 0 0 0 8 .8z"/>',
    },
    {
      id: 'leetcode',
      label: 'LeetCode',
      color: '#facc15',
      icon: '<path d="M5.8 3.2L1.4 8l4.4 4.8 1.1-1-3.4-3.8 3.4-3.8-1.1-1zm4.4 0l-1.1 1L12.5 8l-3.4 3.8 1.1 1L14.6 8l-4.4-4.8z"/>',
    },
    {
      id: 'email',
      label: 'Email',
      color: '#34d399',
      icon: '<path d="M2 3.5h12A1.5 1.5 0 0 1 15.5 5v6a1.5 1.5 0 0 1-1.5 1.5H2A1.5 1.5 0 0 1 .5 11V5A1.5 1.5 0 0 1 2 3.5zm0 1.4l6 3.8 6-3.8V5L8 8.7 2 5v-.1z"/>',
    },
  ];

  const outputs = [
    ['hero-studio.svg',      generateHeroStudio(data, stats)],
    ['about-card.svg',       generateAboutCard(data, stats)],
    ['stats-bar.svg',        generateStatsBar(stats)],
    ['night-city.svg',       generateNightCity(data, stats)],
    ['built-with.svg',       generateBuiltWith(stats)],
    ['landmarks-header.svg', generateSectionHeader('SKYLINE LANDMARKS', 'landmarks-header.svg', 701)],
    ...projects.map((p, i) => [`project-${p.id}.svg`, generateProjectCard(p, i)]),
    ['activity-matrix.svg',  generateActivityMatrix(data, stats)],
    ['downtown-header.svg',  generateSectionHeader('FIND ME DOWNTOWN', 'downtown-header.svg', 802)],
    ...buttons.map((b, i) => [`neon-${b.id}.svg`, generateNeonButton(b, i)]),
  ];

  for (const [name, svg] of outputs) {
    fs.writeFileSync(path.join(ASSETS_DIR, name), svg, 'utf8');
  }

  console.log(`Generated ${outputs.length} animated SVG assets in assets/:`);
  for (const [name, svg] of outputs) {
    console.log(`  - ${name} (${(Buffer.byteLength(svg, 'utf8') / 1024).toFixed(1)} KB)`);
  }
  console.log('Stats summary:', {
    contribTotal: stats.contribTotal,
    activeDays: stats.activeDays,
    bestStreak: stats.bestStreak,
    peakDay: stats.peakDay,
    publicRepos: stats.publicRepos,
    topLangs: stats.topLangs.map(l => `${l.name}:${l.pct}%`),
  });
}

main().catch(e => {
  console.error(e);
  process.exit(1);
});
