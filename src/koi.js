// Koi behaviour and the bending body. Units are CSS pixels, seconds and radians.
const N = 16;            // spine joints
export const COLS = N, ROWS = 7;
const TAU = Math.PI * 2;
const wrap = (a) => a - TAU * Math.round(a / TAU);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export class Koi {
  constructor(name, i, w, h, aspect) {
    Object.assign(this, { name, aspect, k: 0.86 + ((i * 37) % 10) / 34, seed: i * 12.9, phase: i * 1.7, boost: 0, hold: false, link: null, deep: 0 });
    const a = i * 2.4 + 0.6, r = 0.24 + ((i * 7) % 10) / 45;
    this.x = w * (0.5 + Math.cos(a) * r * 1.35); this.y = h * (0.5 + Math.sin(a) * r * 1.3);
    this.a = a + 1.9; this.v = 30; this.turn = 0;
    this.sx = new Float32Array(N); this.sy = new Float32Array(N);
    this.size(w, h); this.lay();
  }
  size(w, h) { this.len = clamp(Math.min(w, h) * 0.3, 128, 245) * this.k; this.seg = this.len / (N - 1); }
  lay() { // straight-ish body behind the nose with a gentle resting curve
    let a = this.a; this.sx[0] = this.x; this.sy[0] = this.y;
    const c = Math.sin(this.seed) * 0.07;
    for (let i = 1; i < N; i++) { a += c; this.sx[i] = this.sx[i - 1] - Math.cos(a) * this.seg; this.sy[i] = this.sy[i - 1] - Math.sin(a) * this.seg; }
  }
  step(dt, t, pond) {
    const { w, h, all, pull, scares, keep } = pond, L = this.len;
    const wander = this.a + Math.sin(t * 0.23 + this.seed) * 0.9 + Math.sin(t * 0.61 + this.seed * 2) * 0.5;
    let fx = Math.cos(wander), fy = Math.sin(wander), want = 27 + 9 * Math.sin(t * 0.3 + this.seed);
    const mx = Math.min(L * 0.55, w * 0.2), my = Math.min(L * 0.55, h * 0.16);
    fx += 2.6 * Math.max(0, (mx - this.x) / mx) - 2.6 * Math.max(0, (this.x - w + mx) / mx);
    fy += 2.6 * Math.max(0, (my - this.y) / my) - 2.6 * Math.max(0, (this.y - h + my) / my);
    const cx = this.sx[5], cy = this.sy[5];
    for (const o of all) if (o !== this) {
      const dx = cx - o.sx[5], dy = cy - o.sy[5], d = Math.hypot(dx, dy) + 1, reach = this.link && o.link ? L * 1.5 : L * 0.55;
      if (d < reach) { const f = (1 - d / reach) * 1.7; fx += (dx / d) * f; fy += (dy / d) * f; }
    }
    if (this.link) { // labelled koi go around the words
      const ex = (this.x - w / 2) / Math.min(w * 0.5, 460), ey = (this.y - h / 2) / Math.min(h * 0.25, 190), e = Math.hypot(ex, ey) + 0.01;
      if (e < 1.25) { const f = (1.25 - e) * 3; fx += (ex / e) * f; fy += (ey / e) * f; }
    }
    if (this.link) for (const o of keep) { // and stay out from under pads and the moon
      const dx = this.x - o.x, dy = this.y - o.y, d = Math.hypot(dx, dy) + 1, reach = (o.s ? o.s / 2 : o.r) + L * 0.45;
      if (d < reach) { const f = (1 - d / reach) * 3; fx += (dx / d) * f; fy += (dy / d) * f; }
    }
    if (pull.s > 0.01 && !this.link) {
      const dx = pull.x - this.x, dy = pull.y - this.y, d = Math.hypot(dx, dy) + 1, ring = L * 0.45;
      const near = pull.s * clamp(1.5 - d / (Math.max(w, h) * 0.75), 0.25, 1);
      if (d > ring) { fx += (dx / d) * 2.4 * near; fy += (dy / d) * 2.4 * near; want += 34 * near * clamp(d / 260, 0, 1); }
      else { fx += (-dy / d) * 1.3; fy += (dx / d) * 1.3; want *= 0.7; } // circle the fingertip
    }
    for (const s of scares) {
      const dx = this.x - s.x, dy = this.y - s.y, d = Math.hypot(dx, dy) + 1, f = Math.max(0, 1 - d / 430);
      if (!s.hit.has(this)) { s.hit.add(this); this.boost = Math.max(this.boost, f * 1.25); }
      if (s.age < 0.9) { fx += (dx / d) * 9 * f; fy += (dy / d) * 9 * f; }
    }
    this.boost *= Math.exp(-dt * 0.95);
    const off = wrap(Math.atan2(fy, fx) - this.a), ahead = 0.35 + 0.65 * Math.max(0, Math.cos(off)); // turn first, then dart
    if (this.hold) want = 3;
    want += this.boost * 330 * ahead;
    this.v += (want - this.v) * (1 - Math.exp(-dt * (this.boost > 0.2 ? 5 : 1.6)));
    const rate = 0.75 + this.boost * 5, dir = clamp(off * (1.5 + this.boost * 3), -rate, rate);
    this.turn += (dir - this.turn) * (1 - Math.exp(-dt * (3.2 + this.boost * 6)));
    this.a = wrap(this.a + this.turn * dt * (this.hold ? 0.1 : 1));
    this.x = clamp(this.x + Math.cos(this.a) * this.v * dt, -L * 0.2, w + L * 0.2);
    this.y = clamp(this.y + Math.sin(this.a) * this.v * dt, -L * 0.2, h + L * 0.2);
    this.phase += dt * (1.9 + this.v * 0.045);
    // each joint follows the one ahead, so the body traces the turn
    this.sx[0] = this.x; this.sy[0] = this.y;
    let pa = this.a;
    for (let i = 1; i < N; i++) {
      let a = Math.atan2(this.sy[i - 1] - this.sy[i], this.sx[i - 1] - this.sx[i]);
      a = pa + clamp(wrap(a - pa), -0.17, 0.17);
      this.sx[i] = this.sx[i - 1] - Math.cos(a) * this.seg; this.sy[i] = this.sy[i - 1] - Math.sin(a) * this.seg; pa = a;
    }
  }
  // Fills x,y,u,v for a COLS x ROWS grid wrapped around the spine.
  mesh(out, o) {
    const half = (this.len / this.aspect) * 0.5, effort = clamp(0.7 + this.v / 110, 0.7, 1.7);
    for (let i = 0; i < N; i++) {
      const s = i / (N - 1), p = Math.max(0, i - 1), q = Math.min(N - 1, i + 1);
      let tx = this.sx[p] - this.sx[q], ty = this.sy[p] - this.sy[q]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
      const wave = Math.sin(this.phase - s * 4.6) * this.len * (0.006 + 0.05 * s * s) * effort;
      const bx = this.sx[i] - ty * wave, by = this.sy[i] + tx * wave;
      for (let j = 0; j < ROWS; j++) {
        const v = j / (ROWS - 1), y = v * 2 - 1, e = Math.max(0, Math.abs(y) - 0.3) / 0.7;
        const sway = Math.sin(this.phase * 0.62 - s * 3.2 + (y > 0 ? 0.5 : 0)) * e * e;
        const side = y * half * (1 + sway * 0.1), back = -(sway * 0.5 + 0.5) * e * this.len * 0.035;
        out[o++] = bx + ty * side + tx * back; out[o++] = by - tx * side + ty * back; out[o++] = s; out[o++] = v;
      }
    }
    return o;
  }
}
