// Hand-drawn stand-ins with the same filenames, orientation and layout as the final photo art.
import sharp from 'sharp';
const OUT = new URL('../public/pond/', import.meta.url).pathname.replaceAll('%20', ' ');
let seed = 7;
const R = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const rr = (a, b) => a + R() * (b - a);
const save = (svg, name, w, q = 82) =>
  sharp(Buffer.from(svg)).trim({ threshold: 1 }).resize({ width: w }).webp({ quality: q, alphaQuality: 85, effort: 6 }).toFile(`${OUT}${name}.webp`);

function blob(cx, cy, rx, ry) {
  const n = 11, p = [...Array(n)].map((_, i) => {
    const a = (i / n) * 6.283, k = rr(0.72, 1.18);
    return [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k];
  });
  const m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  let d = `M${m(p[n - 1], p[0])}`;
  p.forEach((q, i) => (d += `Q${q} ${m(q, p[(i + 1) % n])}`));
  return d + 'Z';
}

const BODY = 'M28 240C46 190 120 154 236 152C390 150 520 204 628 228L650 240L628 252C520 276 390 330 236 328C120 326 46 290 28 240Z';
const PEC = 'M176 172C172 96 236 22 360 -14C392 10 372 34 398 58C372 74 384 96 356 112C344 136 290 164 244 168Z';
const PELV = 'M396 184C408 130 470 84 560 66C574 92 552 106 562 128C530 146 512 172 462 196Z';
const TAIL = 'M606 230C680 176 770 58 960 -4C1010 12 978 44 1040 52C1016 84 1060 104 1130 112C1096 142 1110 160 1060 176C1030 206 950 214 860 240L620 242Z';
function rays(ox, oy, a0, a1, len, n) {
  let s = '';
  for (let i = 0; i <= n; i++) {
    const a = a0 + ((a1 - a0) * i) / n;
    const x = ox + Math.cos(a) * len, y = oy + Math.sin(a) * len;
    s += `<path d="M${ox} ${oy}Q${ox + Math.cos(a - 0.14) * len * 0.55} ${oy + Math.sin(a - 0.14) * len * 0.55} ${x} ${y}"/>`;
  }
  return s;
}
function koi({ base, edge, fin, ray = '#ffffff', marks = [], net = 0.16, eye = '#15181b' }) {
  const sd = Math.floor(rr(1, 90));
  const half = `
    <g opacity=".86"><path d="${TAIL}" fill="url(#ft)"/><g clip-path="url(#ct)" stroke="${ray}" stroke-width="1.6" fill="none" opacity=".55">${rays(604, 240, -0.72, 0.02, 560, 34)}</g></g>
    <g opacity=".86"><path d="${PELV}" fill="url(#fp)"/><g clip-path="url(#cv)" stroke="${ray}" stroke-width="1.4" fill="none" opacity=".5">${rays(404, 196, -1.05, 0.0, 230, 16)}</g></g>
    <g opacity=".9"><path d="${PEC}" fill="url(#fp)"/><g clip-path="url(#cp)" stroke="${ray}" stroke-width="1.6" fill="none" opacity=".55">${rays(186, 184, -1.4, -0.05, 340, 28)}</g></g>`;
  const m = marks.map(([c, x, y, rx, ry]) => `<path d="${blob(x, y, rx, ry)}" fill="${c}"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="560" viewBox="0 -40 1200 560"><defs>
    <filter id="silk" filterUnits="userSpaceOnUse" x="0" y="-40" width="1200" height="560"><feTurbulence type="fractalNoise" baseFrequency=".011 .02" numOctaves="3" seed="${sd}" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="46" xChannelSelector="R" yChannelSelector="G" result="d"/><feTurbulence type="fractalNoise" baseFrequency=".006 .05" numOctaves="2" seed="${sd + 9}"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 1.25 0 0 .27" result="m"/><feComposite in="d" in2="m" operator="in"/></filter>
    <linearGradient id="ft" gradientUnits="userSpaceOnUse" x1="610" y1="0" x2="1100" y2="0"><stop offset="0" stop-color="${edge}"/><stop offset=".25" stop-color="${fin}" stop-opacity=".85"/><stop offset="1" stop-color="${fin}" stop-opacity=".62"/></linearGradient>
    <linearGradient id="fp" gradientUnits="objectBoundingBox" x1="0" y1="1" x2=".8" y2="0"><stop offset="0" stop-color="${base}"/><stop offset=".4" stop-color="${fin}" stop-opacity=".82"/><stop offset="1" stop-color="${fin}" stop-opacity=".6"/></linearGradient>
    <linearGradient id="sh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b1f28" stop-opacity=".5"/><stop offset=".24" stop-color="#0b1f28" stop-opacity=".08"/><stop offset=".5" stop-color="#fff" stop-opacity=".22"/><stop offset=".76" stop-color="#0b1f28" stop-opacity=".08"/><stop offset="1" stop-color="#0b1f28" stop-opacity=".5"/></linearGradient>
    <pattern id="sc" width="17" height="15" patternUnits="userSpaceOnUse"><path d="M17 0Q5 3.7 17 7.5M8.500 7.500Q-3.500 11.200 8.500 15M17 7.500" fill="none" stroke="#0c2028" stroke-width="1.100"/></pattern>
    <linearGradient id="sf" x1="0" x2="1"><stop offset=".2" stop-color="#000"/><stop offset=".32" stop-color="#fff"/><stop offset=".9" stop-color="#fff"/></linearGradient><mask id="sm"><rect width="1024" height="480" fill="url(#sf)"/></mask>
    <filter id="b2"><feGaussianBlur stdDeviation="2.200"/></filter><filter id="b9"><feGaussianBlur stdDeviation="9"/></filter>
    <clipPath id="cb"><path d="${BODY}"/></clipPath><clipPath id="ct"><path d="${TAIL}"/></clipPath><clipPath id="cp"><path d="${PEC}"/></clipPath><clipPath id="cv"><path d="${PELV}"/></clipPath></defs>
    <g filter="url(#silk)">${half}<g transform="matrix(1 0 0 -1 0 480)">${half}</g></g>
    <path d="${BODY}" fill="${base}"/>
    <g clip-path="url(#cb)"><g filter="url(#b2)">${m}</g><g mask="url(#sm)"><rect width="1024" height="480" fill="url(#sc)" opacity="${net}"/></g>
      <rect y="150" width="700" height="180" fill="url(#sh)"/>
      <ellipse cx="300" cy="226" rx="230" ry="16" fill="#fff" opacity=".34" filter="url(#b9)"/>
      <path d="M150 170Q196 240 150 310" fill="none" stroke="#0b1f28" stroke-opacity=".22" stroke-width="5" filter="url(#b2)"/></g>
    <path d="M270 240C330 226 440 228 520 240C440 252 330 254 270 240Z" fill="${fin}" opacity=".6"/><path d="M270 240H520" stroke="#0b1f28" stroke-opacity=".25" stroke-width="1.500"/>
    <circle cx="82" cy="204" r="7.500" fill="${eye}"/><circle cx="82" cy="276" r="7.500" fill="${eye}"/><circle cx="80" cy="202" r="2.200" fill="#fff"/><circle cx="80" cy="274" r="2.200" fill="#fff"/>
  </svg>`;
}
const W = '#fbf6ef', RED = '#d8402b', INK = '#1c2127', PF = '#fffaf4';
const KOI = {
  kohaku: { base: W, edge: '#f6e4da', fin: PF, marks: [[RED, 150, 238, 58, 52], [RED, 330, 226, 88, 60], [RED, 540, 246, 62, 40]] },
  sanke: { base: W, edge: '#f3e6de', fin: PF, marks: [[RED, 170, 246, 70, 50], [RED, 400, 236, 92, 52], [INK, 280, 204, 20, 14], [INK, 350, 276, 24, 13], [INK, 470, 220, 18, 12], [INK, 580, 246, 22, 11]] },
  showa: { base: '#23272d', edge: '#4a4a4e', fin: '#e8dfda', marks: [[RED, 120, 226, 52, 40], [W, 220, 280, 50, 30], [RED, 320, 220, 70, 42], [W, 440, 262, 52, 26], [RED, 540, 236, 40, 22], [W, 640, 242, 30, 14]] },
  tancho: { base: '#fdfaf5', edge: '#f4eeea', fin: '#ffffff', marks: [['#d5302a', 118, 240, 34, 32]] },
  gold: { base: '#eeb644', edge: '#e9b04a', fin: '#fbe0a0', ray: '#fff3cf', net: 0.26 },
  platinum: { base: '#e6e9ec', edge: '#d9dee3', fin: '#f6f9fb', net: 0.24 },
  pink: { base: '#f5b9c0', edge: '#f3b4bf', fin: '#fddfe3', marks: [['#ee93a3', 330, 236, 120, 40], ['#fbd9dc', 130, 240, 60, 40]] },
  sky: { base: '#a9cfe6', edge: '#9cc5e0', fin: '#dceefa', net: 0.3, marks: [['#7fb0d2', 380, 240, 190, 34], ['#d8ecf7', 120, 240, 60, 40]] },
  lemon: { base: '#f8f5e6', edge: '#f3ecc4', fin: '#fdf9df', marks: [['#f0d25e', 160, 236, 64, 48], ['#f0d25e', 370, 244, 86, 48], ['#f0d25e', 570, 240, 50, 28]] },
  lilac: { base: '#cfc3e2', edge: '#c3b4da', fin: '#ece5f6', net: 0.22, marks: [['#a996c8', 300, 240, 160, 36], ['#f1ebf7', 110, 240, 50, 36]] },
};

function pad(name, c1, c2, rim, notch) {
  const P = [...Array(97)].map((_, i) => {
    const t = i / 96, a = notch + 0.2 + t * (6.283 - 0.4), r = 470 * (1 + 0.012 * Math.sin(a * 9 + notch) + 0.01 * Math.sin(a * 17));
    return [500 + Math.cos(a) * r, 500 + Math.sin(a) * r];
  });
  const cx = 500 + Math.cos(notch) * 40, cy = 500 + Math.sin(notch) * 40;
  const d = `M${cx} ${cy}L${P.map((p) => p.map((v) => v.toFixed(1))).join('L')}Z`;
  let veins = '';
  for (let i = 0; i < 22; i++) {
    const a = notch + 0.32 + (i / 21) * (6.283 - 0.64), x = 500 + Math.cos(a) * 300, y = 500 + Math.sin(a) * 300;
    veins += `<path d="M500 500L${x} ${y}M${x} ${y}L${500 + Math.cos(a - 0.09) * 455} ${500 + Math.sin(a - 0.09) * 455}M${x} ${y}L${500 + Math.cos(a + 0.09) * 455} ${500 + Math.sin(a + 0.09) * 455}"/>`;
  }
  let drops = '';
  for (let i = 0; i < 15; i++) {
    const a = notch + rr(0.5, 5.7), q = rr(90, 400), r = i < 4 ? rr(20, 34) : rr(6, 15), x = 500 + Math.cos(a) * q, y = 500 + Math.sin(a) * q;
    drops += `<ellipse cx="${x + r * 0.25}" cy="${y + r * 0.35}" rx="${r}" ry="${r * 0.94}" fill="#06281c" opacity=".35"/><ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.94}" fill="url(#dr)"/><circle cx="${x - r * 0.35}" cy="${y - r * 0.38}" r="${r * 0.2}" fill="#fff"/>`;
  }
  return save(`<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1000"><defs>
    <radialGradient id="g"><stop offset="0" stop-color="${c1}"/><stop offset=".7" stop-color="${c2}"/><stop offset=".93" stop-color="${c2}"/><stop offset="1" stop-color="${rim}"/></radialGradient>
    <radialGradient id="dr" cx=".6" cy=".68"><stop offset="0" stop-color="#f4fff6" stop-opacity=".75"/><stop offset=".6" stop-color="#cfeeda" stop-opacity=".3"/><stop offset="1" stop-color="#093022" stop-opacity=".4"/></radialGradient>
    <linearGradient id="l" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#04231a" stop-opacity=".25"/></linearGradient>
    <filter id="n"><feTurbulence type="fractalNoise" baseFrequency=".012" numOctaves="4" seed="4"/><feColorMatrix values="0 0 0 0 .02  0 0 0 0 .16  0 0 0 0 .1  .9 0 0 0 -.32"/></filter><clipPath id="c"><path d="${d}"/></clipPath></defs>
    <path d="${d}" fill="url(#g)"/><g clip-path="url(#c)"><rect width="1000" height="1000" filter="url(#n)" opacity=".7"/><g stroke="#e3f3c4" stroke-opacity=".34" stroke-width="3" fill="none">${veins}</g><rect width="1000" height="1000" fill="url(#l)"/></g>${drops}</svg>`, name, 640);
}
const PETAL = 'M0 0C-62 -70 -84 -210 0 -330C84 -210 62 -70 0 0Z';
const pg = (id, a, b) => `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="-330"><stop offset="0" stop-color="${a}"/><stop offset=".55" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
const one = (id) => `<path d="${PETAL}" fill="url(#${id})" stroke="#b9587c" stroke-opacity=".28" stroke-width="2"/><g fill="none" stroke="#c76488" stroke-opacity=".22" stroke-width="2"><path d="M0 -20V-310M-10 -30Q-50 -170 -10 -290M10 -30Q50 -170 10 -290M-18 -40Q-76 -170 -26 -260M18 -40Q76 -170 26 -260"/></g>`;
function lotus(name, a, b) {
  let s = '';
  [[11, 1.4, 0], [10, 1.14, 0.3], [8, 0.86, 0.1], [6, 0.58, 0.4]].forEach(([n, k, o]) => {
    for (let i = 0; i < n; i++) s += `<g filter="url(#ds)" transform="translate(500 500) rotate(${(i / n) * 360 + o * 57 + rr(-4, 4)}) scale(${k * rr(0.95, 1.04)})">${one('p')}</g>`;
  });
  let st = '';
  for (let i = 0; i < 54; i++) { const t = rr(0, 6.283), r = rr(48, 84); st += `<path d="M${500 + Math.cos(t) * 34} ${500 + Math.sin(t) * 34}L${500 + Math.cos(t) * r} ${500 + Math.sin(t) * r}" stroke="#f3c548" stroke-width="5" stroke-linecap="round"/><circle cx="${500 + Math.cos(t) * r}" cy="${500 + Math.sin(t) * r}" r="5" fill="#ffe9a0"/>`; }
  for (let i = 0; i < 9; i++) st += '';
  return save(`<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1000"><defs>${pg('p', a, b)}<filter id="ds" x="-40%" y="-40%" width="180%" height="180%"><feDropShadow dx="0" dy="3" stdDeviation="7" flood-color="#7c2c50" flood-opacity=".35"/></filter></defs>${s}${st}<circle cx="500" cy="500" r="36" fill="#d9c860"/><g fill="#8d8a34">${[...Array(8)].map((_, i) => `<circle cx="${500 + Math.cos(i * 0.785) * 21}" cy="${500 + Math.sin(i * 0.785) * 21}" r="4"/>`).join('')}<circle cx="500" cy="500" r="4"/></g></svg>`, name, 640);
}

// Tileable pebble floor from wrapped cellular noise.
async function floor() {
  const N = 1024, buf = Buffer.alloc(N * N * 3), layers = [[11, 1], [23, 0.8]].map(([g, w]) => ({ g, w, c: [...Array(g * g)].map(() => [R(), R(), R(), R()]) }));
  const pal = [[126, 140, 128], [150, 150, 134], [104, 122, 122], [166, 160, 142], [118, 130, 116]];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let col = [70, 82, 78];
    for (const { g, c } of [layers[1], layers[0]]) {
      const px = (x / N) * g, py = (y / N) * g; let d1 = 9, d2 = 9, id;
      for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) {
        const cx = Math.floor(px) + i, cy = Math.floor(py) + j, q = c[((cy + g) % g) * g + ((cx + g) % g)];
        const d = Math.hypot(cx + 0.15 + q[0] * 0.7 - px, (cy + 0.15 + q[1] * 0.7 - py) * 1.12);
        if (d < d1) { d2 = d1; d1 = d; id = q; } else if (d < d2) d2 = d;
      }
      if (g === 11 && id[3] < 0.45) continue;
      const e = Math.min(1, Math.max(0, (d2 - d1 - 0.05) * 5)), dome = 0.72 + 0.36 * (1 - d1), p = pal[Math.floor(id[2] * 5)];
      col = col.map((v, k) => v * (1 - e) + p[k] * dome * e);
    }
    const n = rr(-4, 4), o = (y * N + x) * 3;
    for (let k = 0; k < 3; k++) buf[o + k] = Math.max(0, Math.min(255, col[k] + n));
  }
  await sharp(buf, { raw: { width: N, height: N, channels: 3 } }).blur(1.6).webp({ quality: 70, effort: 6 }).toFile(`${OUT}floor.webp`);
}

for (const [k, v] of Object.entries(KOI)) await save(koi(v), `koi-${k}`, 900);
await pad('pad-1', '#a4c974', '#4f9355', '#7fae62', 0.6);
await pad('pad-2', '#79ad6b', '#2f7350', '#4c8c5c', 2.4);
await pad('pad-3', '#a9c07c', '#5b8a58', '#b98579', 4.4);
await lotus('lotus-1', '#fff1f2', '#f4a9c0');
await lotus('lotus-2', '#fbd3de', '#e77ba0');
for (const [i, [rot, sx, a, b]] of [[80, 1, '#fff0f2', '#f3a6be'], [100, 1.2, '#fde3e9', '#ee94b2'], [70, 0.86, '#fff4f3', '#f7bccb'], [96, 1.08, '#fbd9e1', '#e987a8']].entries())
  await save(`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800"><defs>${pg('p', a, b)}</defs><g transform="translate(240 400) rotate(${rot}) scale(${sx} 1)">${one('p')}</g></svg>`, `petal-${i + 1}`, 256);
await floor();
