import { SPRITE_VS, SPRITE_FS, WATER_VS, WATER_FS } from './shaders.js';
import { Koi, COLS, ROWS } from './koi.js';
import { LINKS } from './links.js';

const KOI = ['kohaku', 'tancho', 'gold', 'sanke', 'sky', 'platinum', 'pink', 'showa', 'lilac', 'lemon'];
const EXTRA = ['kohaku', 'sanke', 'platinum', 'tancho']; // more fish on big screens, some swimming deeper
const THEMES = {
  night: { floor: [.12, .255, .24], deep: [.04, .125, .122], light: [.66, .86, .8], koi: [.94, .96, .95], surf: [.84, .86, .84], moon: [.97, .96, .87], n: [.17, .38, .8], milk: [.12, .3], bar: '#12302f' },
  day: { floor: [.65, .77, .69], deep: [.765, .865, .795], light: [1, 1, .97], koi: [1, 1, 1], surf: [1, 1, 1], moon: [1, .995, .93], n: [.105, .4, .3], milk: [.68, .34], bar: '#c9dfd0' },
  rose: { floor: [.8, .62, .66], deep: [.92, .775, .81], light: [1, .96, .95], koi: [1, .99, .99], surf: [1, .97, .98], moon: [1, .96, .93], n: [.15, .42, .35], milk: [.6, .34], bar: '#ecc9d1' },
};
const $ = (id) => document.getElementById(id), root = document.documentElement;
const canvas = $('pond'), moonBtn = $('moon'), lotusBtn = ['a', 'b', 'c', 'd'].map((k) => {
  const b = document.createElement('button'); b.className = 'spot'; b.id = `lotus-${k}`; b.setAttribute('aria-label', 'Lotus bloom'); document.body.append(b); return b;
});
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const phone = matchMedia('(pointer: coarse)').matches;

const pills = LINKS.map((l) => {
  const a = document.createElement('a'); a.href = l.href; a.dataset.koi = l.koi; a.style.setProperty('--tint', l.tint || '#fff');
  const s = document.createElement('span'); s.textContent = l.label; s.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2 8 8 2M3.4 2H8v4.600"/></svg>'); a.append(s); $('links').append(a);
  if (l.href === '#') a.addEventListener('click', (e) => e.preventDefault());
  return a;
});

const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'low-power' });
if (!gl) root.classList.add('no-gl'); else start();

function start() {
  let W = innerWidth, H = innerHeight, scale = Math.min(devicePixelRatio || 1, phone ? 1.6 : 1.5);
  let prog, water, vbo, quad, ibo, fbo, sceneTex, tex = {}, koi = [], floats = [], ripples = [], scares = [], keep = [], words = { x: 0, y: 0, w: 0, h: 0 };
  const moon = { x: 0, y: 0, r: 40 };
  const pull = { x: 0, y: 0, s: 0, on: false, until: 0 };
  let checked = performance.now(), mode = 'night', rose = false, petals = 0, pal, target, t = 20, last = 0, raf = 0, slow = 0, before = 0, settled = false, ready = false;
  const copy = (k) => structuredClone(THEMES[k]);
  pal = copy('night'); target = THEMES.night;
  const mesh = new Float32Array(COLS * ROWS * 4), box = new Float32Array(16);

  function program(vs, fs) {
    const p = gl.createProgram();
    for (const [k, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(k); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s));
    }
    gl.linkProgram(p);
    const u = {}; for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) { const n = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[n] = gl.getUniformLocation(p, n); }
    return { p, u };
  }
  async function load(name) {
    const r = await fetch(`${import.meta.env.BASE_URL}pond/${name}.webp`); if (!r.ok) throw new Error(`${name}: ${r.status}`);
    const img = await createImageBitmap(await r.blob(), { premultiplyAlpha: 'premultiply' });
    const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    const wrapMode = name === 'floor' ? gl.MIRRORED_REPEAT : gl.CLAMP_TO_EDGE;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrapMode); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrapMode);
    tex[name] = { x, aspect: img.width / img.height, w: img.width }; img.close();
  }
  async function init() {
    ready = false; tex = {};
    prog = program(SPRITE_VS, SPRITE_FS); water = program(WATER_VS, WATER_FS);
    vbo = gl.createBuffer(); quad = gl.createBuffer(); ibo = gl.createBuffer(); fbo = gl.createFramebuffer(); sceneTex = gl.createTexture();
    gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    const id = []; for (let i = 0; i < COLS - 1; i++) for (let j = 0; j < ROWS - 1; j++) { const a = i * ROWS + j; id.push(a, a + 1, a + ROWS, a + 1, a + ROWS + 1, a + ROWS); }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(id), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    resize();
    await Promise.all(['floor', 'pad-1', 'pad-2', 'pad-3', 'lotus-1', 'lotus-2', 'petal-1', 'petal-2', 'petal-3', 'petal-4', ...KOI.map((k) => `koi-${k}`)].map(load));
    if (!koi.length) {
      koi = [...KOI, ...(W * H > 6e5 ? EXTRA : [])].map((k, i) => new Koi(k, i, W, H, tex[`koi-${k}`].aspect));
      koi.forEach((k, i) => { if (i >= KOI.length || k.name === 'lilac') { k.deep = .42; k.k *= .82; k.size(W, H); k.lay(); } });
      pills.forEach((el, i) => { // start labelled koi in separate corners
        const f = koi.find((k) => k.name === el.dataset.koi); if (!f) return;
        f.link = el; f.x = W * [.3, .74, .24, .8][i % 4]; f.y = H * [.2, .3, .7, .76][i % 4]; f.a = [2.9, .3, 3.4, -.3][i % 4]; f.lay();
        el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') f.hold = true; }); el.addEventListener('pointerleave', () => (f.hold = false));
        el.addEventListener('focus', () => (f.hold = true)); el.addEventListener('blur', () => (f.hold = false));
      });
      koi.sort((a, b) => b.deep - a.deep || !!a.link - !!b.link);
    }
    ready = true; wake();
  }
  function resize() {
    const oW = W, oH = H; W = innerWidth; H = innerHeight;
    canvas.width = Math.round(W * scale); canvas.height = Math.round(H * scale);
    gl.bindTexture(gl.TEXTURE_2D, sceneTex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, canvas.width, canvas.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, sceneTex, 0);
    for (const k of koi) { k.x *= W / oW; k.y *= H / oH; k.size(W, H); k.lay(); }
    const tall = H > W, S = tall ? Math.min(W * .4, H * .24) : Math.min(H * .33, W * .22), old = floats;
    const P = tall
      ? [['pad-3', .13, .1, .52], ['pad-1', .93, .335, .46], ['pad-2', .05, .69, .6], ['pad-1', .86, .8, .66], ['pad-3', .33, .945, .5], ['lotus-1', .15, .735, .4], ['lotus-2', .72, .845, .42], ['lotus-1', .235, .125, .27], ['lotus-2', .47, .925, .3], ['petal-1', .46, .2, .1], ['petal-2', .62, .65, .1], ['petal-3', .3, .63, .085], ['petal-4', .52, .78, .1], ['petal-1', .85, .57, .085], ['petal-3', .2, .3, .09]]
      : [['pad-3', .265, .105, .4], ['pad-1', .05, .6, .6], ['pad-2', .165, .87, .47], ['pad-2', .955, .47, .44], ['pad-1', .85, .87, .62], ['pad-3', .545, .925, .42], ['lotus-1', .092, .69, .34], ['lotus-2', .787, .815, .35], ['lotus-1', .305, .15, .22], ['lotus-2', .588, .885, .25], ['petal-1', .4, .2, .085], ['petal-2', .67, .76, .09], ['petal-3', .33, .72, .075], ['petal-4', .62, .11, .085], ['petal-1', .13, .32, .08], ['petal-2', .91, .28, .075], ['petal-3', .44, .8, .08], ['petal-4', .24, .62, .075]];
    floats = P.map(([name, x, y, s], i) => ({ name, hx: x * W, hy: y * H, x: x * W, y: y * H, vx: 0, vy: 0, r: old[i]?.r ?? i * 1.3, vr: 0, s: s * S, free: name[1] === 'e', i }));
    keep = [...floats.filter((f) => !f.free), moon];
    moon.r = Math.max(30, Math.min(W, H) * .058); moon.x = W * (tall ? .74 : .8); moon.y = H * (tall ? .17 : .2);
    place(moonBtn, moon.x, moon.y, moon.r * 2.3);
    measure(); if (ready && calm.matches) wake();
  }
  function measure() { // the words' box, for labels to avoid
    const r = document.createRange(); let x0 = W, x1 = 0, y0 = H, y1 = 0;
    for (const el of document.querySelectorAll('main > *')) { r.selectNodeContents(el); const b = r.getBoundingClientRect(); x0 = Math.min(x0, b.left); x1 = Math.max(x1, b.right); y0 = Math.min(y0, b.top); y1 = Math.max(y1, b.bottom); }
    words = { x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: (x1 - x0) / 2 + 6, h: (y1 - y0) / 2 };
  }
  const place = (el, x, y, d) => { if (el.d !== d) { el.style.width = el.style.height = `${d}px`; el.d = d; } el.style.transform = `translate(${x - d / 2}px,${y - d / 2}px)`; };

  // --- life
  function update(dt) {
    t += dt;
    for (const r of ripples) r.age += dt; ripples = ripples.filter((r) => r.age < 4.5);
    for (const s of scares) s.age += dt; scares = scares.filter((s) => s.age < 1);
    const wantPull = pull.on || t < pull.until ? 1 : 0; pull.s += (wantPull - pull.s) * (1 - Math.exp(-dt * 1.4));
    const pond = { w: W, h: H, all: koi, pull, scares, keep };
    for (const k of koi) k.step(dt, t, pond);
    for (const f of floats) {
      const q = f.i * 2.1;
      if (f.free) {
        f.vx += (Math.sin(t * .11 + q) * 5 + 3 - f.vx) * dt * .5; f.vy += (Math.cos(t * .13 + q) * 5 - f.vy) * dt * .5;
        const m = f.s; if (f.x > W + m) f.x = -m; if (f.x < -m) f.x = W + m; if (f.y > H + m) f.y = -m; if (f.y < -m) f.y = H + m;
      } else {
        const gx = f.hx + Math.sin(t * .13 + q) * 13, gy = f.hy + Math.cos(t * .1 + q) * 11;
        f.vx += ((gx - f.x) * .35 - f.vx * .9) * dt; f.vy += ((gy - f.y) * .35 - f.vy * .9) * dt;
      }
      f.vr += ((f.free ? .05 : Math.cos(t * .09 + q) * .012) - f.vr) * dt * .7;
      f.x += f.vx * dt; f.y += f.vy * dt; f.r += f.vr * dt;
    }
    const e = 1 - Math.exp(-dt * 1.7);
    for (const k in pal) if (Array.isArray(pal[k])) pal[k] = pal[k].map((v, i) => v + (target[k][i] - v) * e);
  }

  // --- drawing
  const setTex = (x) => gl.bindTexture(gl.TEXTURE_2D, x);
  function attribs(buf, stride) { gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, stride, 0); if (stride) { gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, stride, 8); } else gl.disableVertexAttribArray(1); }
  function sprite(f, ox, oy, k, m = 0) { // m: extra margin around the image, for soft shadows
    const T = tex[f.name], w = f.s * k / 2, h = w / T.aspect, c = Math.cos(f.r), s = Math.sin(f.r); let o = 0;
    for (const [u, v] of [[-m, -m], [1 + m, -m], [-m, 1 + m], [1 + m, 1 + m]]) { const x = (u * 2 - 1) * w, y = (v * 2 - 1) * h; box[o++] = f.x + ox + x * c - y * s; box[o++] = f.y + oy + x * s + y * c; box[o++] = u; box[o++] = v; }
    setTex(T.x); gl.bufferData(gl.ARRAY_BUFFER, box, gl.DYNAMIC_DRAW); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  function draw() {
    const { u } = prog, d = pal.deep, shade = [d[0] * .3, d[1] * .34, d[2] * .38, 1];
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.useProgram(prog.p); attribs(vbo, 16);
    gl.uniform2f(u.uRes, W, H); gl.uniform1f(u.uFlip, 1); gl.uniform1f(u.uAlpha, 1); gl.uniform1f(u.uFin, 0);
    // pond floor
    gl.disable(gl.BLEND); gl.uniform1f(u.uFloor, 1); gl.uniform1f(u.uLod, 2); gl.uniform3fv(u.uTint, pal.floor); gl.uniform4f(u.uFlat, d[0], d[1], d[2], pal.milk[0]);
    const fs = Math.max(430, Math.min(W, H) * .62); box.set([0, 0, 0, 0, W, 0, W / fs, 0, 0, H, 0, H / fs, W, H, W / fs, H / fs]);
    setTex(tex.floor.x); gl.bufferData(gl.ARRAY_BUFFER, box, gl.DYNAMIC_DRAW); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.uniform1f(u.uFloor, 0); gl.enable(gl.BLEND);
    // soft shadows: the same shapes from a blurry mip level
    gl.uniform4fv(u.uFlat, shade); gl.uniform1f(u.uAlpha, .26); gl.uniform1f(u.uLod, 4.4);
    for (const f of floats) sprite(f, f.s * .07 + 5, f.s * .1 + 8, 1, .15);
    gl.uniform1f(u.uAlpha, pal.milk[1]); gl.uniform1f(u.uLod, 4); gl.uniform1f(u.uFin, 1);
    const fish = (k, ox, oy) => { k.mesh(mesh, 0); if (ox) for (let i = 0; i < mesh.length; i += 4) { mesh[i] += ox; mesh[i + 1] += oy; } setTex(tex[`koi-${k.name}`].x); gl.bufferData(gl.ARRAY_BUFFER, mesh, gl.DYNAMIC_DRAW); gl.drawElements(gl.TRIANGLES, (COLS - 1) * (ROWS - 1) * 6, gl.UNSIGNED_SHORT, 0); };
    for (const k of koi) fish(k, k.len * .07, k.len * .12);
    gl.uniform4f(u.uFlat, d[0], d[1], d[2], .1); gl.uniform1f(u.uAlpha, 1); gl.uniform1f(u.uLod, 0); gl.uniform3fv(u.uTint, pal.koi);
    for (const k of koi) { gl.uniform4f(u.uFlat, d[0], d[1], d[2], .06 + k.deep); fish(k, 0, 0); }
    // water surface
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.disable(gl.BLEND); gl.useProgram(water.p); attribs(quad, 0);
    const w = water.u; setTex(sceneTex); gl.uniform2f(w.uRes, W, H); gl.uniform1f(w.uT, t);
    const R = new Float32Array(40); ripples.slice(-10).forEach((r, i) => R.set([r.x, r.y, r.age, r.k], i * 4));
    gl.uniform4fv(w.uRip, R); gl.uniform1i(w.uRipN, Math.min(10, ripples.length));
    gl.uniform3fv(w.uDeep, d); gl.uniform3fv(w.uLight, pal.light); gl.uniform3fv(w.uMoonCol, pal.moon); gl.uniform3f(w.uMoon, moon.x, moon.y, moon.r);
    gl.uniform1f(w.uCaustic, pal.n[0]); gl.uniform1f(w.uScrim, pal.n[1]); gl.uniform1f(w.uVig, pal.n[2]);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    // things that float on top
    gl.enable(gl.BLEND); gl.useProgram(prog.p); attribs(vbo, 16);
    gl.uniform4f(u.uFlat, 0, 0, 0, 0); gl.uniform1f(u.uFin, 0); gl.uniform3fv(u.uTint, pal.surf);
    for (const f of floats) sprite(f, 0, 0, 1);
  }
  function labels() {
    floats.filter((f) => f.name[0] === 'l').forEach((f, i) => place(lotusBtn[i], f.x, f.y, Math.max(48, Math.round(f.s * .9))));
    const put = [];
    for (const k of koi) if (k.link) {
      const el = k.link; el.w ||= el.offsetWidth; const hw = el.w / 2 + 6;
      const hx = Math.min(W - hw, Math.max(hw, k.sx[5])), hy = Math.min(H - 30, Math.max(30, k.sy[5] + k.len * .2));
      let x = hx, y = hy;
      for (const r of [words, ...put]) { // slide off the words and other labels by the shortest way
        const dx = x - r.x, dy = y - r.y, ox = r.w + hw + 4 - Math.abs(dx), oy = r.h + 27 - Math.abs(dy);
        if (ox > 0 && oy > 0) { if (ox < oy) x += dx < 0 ? -ox : ox; else y += dy < 0 ? -oy : oy; }
      }
      const e = k.px === undefined || calm.matches ? 1 : .22;
      k.px = (k.px ?? 0) + (x - hx - (k.px ?? 0)) * e; k.py = (k.py ?? 0) + (y - hy - (k.py ?? 0)) * e;
      put.push({ x: hx + k.px, y: hy + k.py, w: hw, h: 21 });
      el.style.transform = `translate(${(hx + k.px - el.w / 2).toFixed(2)}px,${(hy + k.py - 22).toFixed(2)}px)`;
    }
  }
  function frame(now) {
    raf = 0; if (!ready || document.hidden) return;
    const gap = now - last, dt = Math.min(.05, gap / 1000); last = now;
    if (!calm.matches) {
      update(dt);
      slow = gap < 200 ? slow * .96 + gap * .04 : slow; // drop resolution if frames run long
      if (!settled && now - checked > 2500) {
        checked = now;
        if (before && slow > before * .88) { scale /= .8; settled = true; resize(); } // no faster, so it isn't the pixels: undo
        else if (slow > 21 && scale > .8) { before = slow; scale *= .8; resize(); }
        else if (before) settled = true;
      }
    }
    draw(); labels();
    if (!calm.matches) raf = requestAnimationFrame(frame);
  }
  function wake() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }

  // --- touch, cursor, secrets
  function tap(x, y) {
    if (calm.matches) return;
    ripples.push({ x, y, age: 0, k: 1 }); scares.push({ x, y, age: 0, hit: new Set() });
    for (const f of floats) { const dx = f.x - x, dy = f.y - y, l = Math.hypot(dx, dy) + 1, k = Math.max(0, 1 - l / 380) * 42; f.vx += dx / l * k; f.vy += dy / l * k; f.vr += (dx > 0 ? 1 : -1) * k * .006; }
    pull.s = 0;
  }
  function theme() {
    const k = rose ? 'rose' : mode; target = THEMES[k]; root.dataset.theme = k;
    document.querySelector('meta[name=theme-color]').content = target.bar;
    if (calm.matches) { pal = copy(k); wake(); }
  }
  let trail = { x: -99, y: -99 };
  addEventListener('pointermove', (e) => {
    pull.x = e.clientX; pull.y = e.clientY; pull.on = true;
    if (!calm.matches && Math.hypot(e.clientX - trail.x, e.clientY - trail.y) > 90) { trail = { x: e.clientX, y: e.clientY }; if (ripples.length < 9) ripples.push({ ...trail, age: .12, k: .2 }); }
  });
  addEventListener('pointerdown', (e) => {
    if (e.button || e.target.closest?.('a')) return;
    pull.x = e.clientX; pull.y = e.clientY; tap(e.clientX, e.clientY);
  });
  const release = (e) => { if (e.pointerType !== 'mouse') { pull.on = false; pull.until = t + 6; } }; // koi come back to look at a touch
  addEventListener('pointerup', release); addEventListener('pointercancel', release);
  root.addEventListener('pointerleave', () => (pull.on = false));
  moonBtn.addEventListener('click', () => { mode = mode === 'night' ? 'day' : 'night'; rose = false; petals = 0; theme(); });
  let lastLotus = 0;
  lotusBtn.forEach((b) => b.addEventListener('click', (e) => {
    if (e.timeStamp - lastLotus > 2500) petals = 0; lastLotus = e.timeStamp;
    if (++petals === 5) { petals = 0; rose = !rose; theme(); }
  }));
  addEventListener('resize', resize);
  document.addEventListener('visibilitychange', () => document.hidden || wake());
  calm.addEventListener('change', () => { ripples = []; theme(); wake(); });
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); ready = false; });
  canvas.addEventListener('webglcontextrestored', () => init());
  document.fonts?.ready.then(() => { pills.forEach((p) => (p.w = 0)); measure(); if (ready) wake(); });
  if (import.meta.env.DEV) window.__pond = () => koi.map((k) => ({ name: k.name, x: k.x, y: k.y, link: !!k.link }));
  init().catch((e) => { console.error(e); root.classList.add('no-gl'); });
}
