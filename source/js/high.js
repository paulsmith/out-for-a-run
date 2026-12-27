'use strict';
// What a Runner's High looks like. For seven and a half seconds the whole trail keeps time with the tune that goes with it (audio/hi.mp3: five bars of 160 beats
// a minute, the last one climbing): the sky turns into a poster, the skyline jumps like a level meter, everybody and every tree bobs on the beat, the blue
// rubber runs with color, eight stripes in the colors of the L pour off your heels, and marquee bulbs chase round the screen, going out as the High does.
const High = (() => {
  const { S, ix, clamp, lerp, hex, pack, mix3 } = Gfx, LEN = 7.5, BPS = 160 / 60, SL = 6.6;
  const now = { k: 0, t: 0, beat: 0, up: 0, hit: 0, last: false, blink: false, calm: false }; // k: how far in, 0 to 1. up: how high anything is hopping, 0 to 1. hit: 1 on the beat and gone before the next
  let gone = -9, lit = -9;
  /** Set the clocks from the game's own. A recorded High works the same way, only slower. */
  function sync(G, live) {
    const hi = G.high > 0, n = now; if (hi && live) gone = G.T; n.calm = !!G.calm;
    if (hi) { n.t = Math.max(0, LEN - G.high); n.k = clamp(n.t / .14, 0, 1); } else { const d = G.T - gone; n.k = live && d >= 0 && d < .4 ? 1 - d / .4 : 0; if (live && n.k) n.t = LEN + d; }
    if (hi && live && n.t < .05 && Math.abs(G.T - lit) > 1.2) lit = G.T - n.t; n.fresh = !live || Math.abs(G.T - lit - n.t) < .1; /* one that is topped up in its first second does not go off twice */ if (!n.k) return; n.beat = n.t * BPS; const f = n.beat % 1; n.up = n.calm ? 0 : 4 * f * (1 - f) * n.k; n.hit = n.calm ? .3 : Math.exp(-f * 4.5) * n.k; n.last = hi && G.high < 1.5; n.blink = n.last && !n.calm && (n.t * BPS | 0) & 1 ? true : false; // off for a whole beat, on for a whole beat: twice as fast is more than eyes should be asked to take
  }
  /** How high the thing with this number is off the ground right now, 0 to 1. Half of them go up while the other half come down. */
  const hop = id => { if (!now.k || now.calm) return 0; const f = (now.beat + (id & 1 ? .5 : 0)) % 1; return 4 * f * (1 - f) * now.k; };
  const P32 = h => pack(hex(h)), L8 = ['#e8203c', '#ff6a1c', '#ffe01c', '#18b050', '#18a8f0', '#6a3cc8', '#ff80b4', '#8a5230'].map(P32); // red, orange, yellow, green, blue, purple, pink, brown: every line there is
  const NEON = ['#ff4a8c', '#ff8a2c', '#ffd83c', '#7ce04c', '#34d0f0', '#a070ff'].map(P32);
  const half = (c, s) => (((c >>> 1) & 0x7f7f7f) + ((s >>> 1) & 0x7f7f7f) | 0xff000000) >>> 0;

  // ---- the sky ----------------------------------------------------------------------------------------------------------------------
  // Two gradients, one a step brighter, cut into sixteen rays that turn slowly about the end of the road.
  const G0 = ['#2c1470', '#6a2098', '#c42c8c', '#f85868', '#ff9c44', '#ffd45c'].map(hex), G1 = ['#44248c', '#9030b0', '#ec4898', '#ff8070', '#ffb858', '#fff09c'].map(hex); let ang = null, aw = 0, ah = 0, rows = null, rh = 0;
  function fan(W, H) { if (aw === W && ah === H) return; aw = W; ah = H; ang = new Uint8Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) ang[y * W + x] = Math.atan2(y + 1, x + .5 - W / 2) * 163 & 255; } // 512 steps to the half turn, and a ray is 32 of them
  function rays(fb, W, H, hy, cx) {
    hy = Math.min(H, Math.round(hy) + 3); if (hy <= 0) return; fan(W, H);
    if (rh !== hy) { rh = hy; const n = Math.max(150, H * .42); rows = [new Uint32Array(hy * 2), new Uint32Array(hy * 2)]; for (let y = 0; y < hy; y++) { const f = clamp(1 - (hy - 1 - y) / n, 0, .9999) * 5, k = f | 0, t = f - k; for (let q = 0; q < 2; q++) for (let o = 0; o < 2; o++) { const g = q ? G1 : G0, u = Math.floor(t * 4 + (((y & 1) * 2 + o) * 3 % 4 + .5) / 4) / 4; rows[q][y * 2 + o] = pack(mix3(g[k], g[k + 1], Math.min(1, u))); } } }
    const rot = now.calm ? 0 : now.t * 26 | 0, th = now.k * 16, off = Math.round(cx - W / 2), A = rows[0], B = rows[1]; if (now.k < 1) { for (let y = 0; y < hy; y++) for (let x = 0; x < W; x++) { if (BAY[(y & 3) * 4 + (x & 3)] >= th) continue; const a = ang[(hy - 1 - y) * W + clamp(x - off, 0, W - 1)] + rot; fb[y * W + x] = (a & 32 ? A : B)[y * 2 + (x & 1)]; } return; }
    for (let y = 0; y < hy; y++) { let d = y * W, o = (hy - 1 - y) * W; const a0 = A[y * 2], a1 = A[y * 2 + 1], b0 = B[y * 2], b1 = B[y * 2 + 1]; for (let x = 0; x < W; x++, d++) { const a = ang[o + (off ? clamp(x - off, 0, W - 1) : x)] + rot; fb[d] = a & 32 ? x & 1 ? a1 : a0 : x & 1 ? b1 : b0; } }
  }
  const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  // ---- the skyline: each building is a bar on the meter ---------------------------------------------------------------------------------
  const cuts = new Map();
  function blocks(sp) { // where one building stops and the next begins, going by the roofline
    let B = cuts.get(sp); if (B) return B; const w = sp.w, top = new Int16Array(w); for (let x = 0; x < w; x++) { let y = 0; while (y < sp.h && !sp.src[sp.o + y * sp.pw + x]) y++; top[x] = y; } B = new Uint8Array(w); let id = 0, run = 0; for (let x = 1; x < w; x++) { run++; if (Math.abs(top[x] - top[x - 1]) >= 5 && run >= 7 || run > 26) { id = (id + 1) & 255; run = 0; } B[x] = id; } cuts.set(sp, B); return B;
  }
  /** Do the sums while the ring is still filling, so that nothing hitches when it goes off. */
  function warm(W, H, sp) { fan(W, H); if (sp) blocks(sp); }
  const mist = new Int32Array(512), amp = new Float32Array(256); for (let i = 0; i < 256; i++) amp[i] = .25 + .75 * Math.abs(Math.sin(i * 12.9898) * 43758.5453 % 1);
  /** Draw a strip of city with its feet on the ground and its buildings up and down with the music. */
  function dance(fb, W, H, sp, shift, y, lut, low, NF) {
    const B = blocks(sp), w = sp.w, h = sp.h, y0 = Math.round(y - h), A = (H > W ? 13 : 9) * now.k, src = sp.src, pw = sp.pw; for (let j = 0; j < h; j++) mist[j] = Math.min(NF - 1, clamp(1 - (h - j) / 74, 0, 1) * low | 0) * 256; let u = Math.round(w / 2 - W / 2 + shift) % w; if (u < 0) u += w;
    for (let x = 0; x < W; x++, u = u + 1 === w ? 0 : u + 1) { const id = B[u], f = (now.beat + (id & 1 ? .5 : 0)) % 1, off = Math.round(A * amp[id] * 4 * f * (1 - f)); for (let j = -off; j < h; j++) { const yy = y0 + j; if (yy < 0) continue; if (yy >= H) break; const c = src[sp.o + (j + off < h ? j + off : h - 1) * pw + u]; if (c) fb[yy * W + x] = lut[(j < 0 ? 0 : mist[j]) + c]; } }
  }
  // ---- the ground -----------------------------------------------------------------------------------------------------------------------
  /** The rubber on either side, one row at a time: long bands of color that keep pace with you, half see-through so the texture still streams by. */
  function rubber(fb, W, y, cx, s, z) {
    if (now.blink || now.k < 1 && BAY[(y & 3) * 4] >= now.k * 16) return; const c = NEON[((z * .075 - now.t * (now.calm ? 0 : 1.5)) % 6 + 6) % 6 | 0], edge = (z * .075 * 4 | 0) & 3, w = Math.max(1, Math.round(.3 * s)); void edge;
    for (const sd of [-1, 1]) { const a = cx + sd * 9 * s, b = cx + sd * 12 * s, x0 = Math.max(0, Math.round(Math.min(a, b))), x1 = Math.min(W, Math.round(Math.max(a, b))); for (let x = x0; x < x1; x++) { const d = y * W + x; fb[d] = half(half(fb[d], c), c); } for (const e of [a, b]) for (let i = 0; i < w; i++) { const x = Math.round(e) - (e === (sd > 0 ? b : a) ? 0 : 0) + i; if (x >= x0 - 1 && x < x1 + 1 && x >= 0 && x < W) fb[y * W + x] = 0xffffffff; } }
  }
  /** On every other beat a ring of light leaves your feet and runs ahead up the path. On every one, on top of whatever else is going on, big parts of the picture would flash more than three times a second, and that can hurt people. d: feet in front of the runner. */
  function wave(fb, W, y, x0, x1, d, s) {
    if (now.calm || now.last || now.beat < 2 || !(now.beat & 1)) return; const f = now.beat % 1, r = 10 + f * 230, w = 7 + f * 16, q = Math.abs(d - r); if (q > w) return; const k = (1 - q / w) * (1 - f * .75) * now.k * 74 | 0; void s; if (k < 4) return; x0 = Math.max(0, Math.round(x0)); x1 = Math.min(W, Math.round(x1)); for (let i = y * W + x0, e = y * W + x1; i < e; i++) Gfx.add(i, k, k * .8 | 0, k * .35 | 0);
  }
  /** Eight stripes off your heels, one for every line on the L, following where you have just been. at(d): how much farther across you were, d feet back. */
  function ribbon(x0, y0, hy, s0, zr, at) {
    const W = Gfx.W, H = Gfx.H, fb = Gfx.fb, n = L8.length; if (now.blink) return; for (let y = Math.round(y0) - 2; y < H; y++) {
      const t = clamp((y - y0) / Math.max(1, H - y0), 0, 1), z = zr * (y0 - hy) / Math.max(1, y - hy), s = s0 * zr / z, wv = now.calm ? 0 : Math.sin(t * 7 - now.t * 17) * .42 * clamp(t * 3, 0, 1), xc = x0 + (at(zr - z) + wv) * s, w = Math.max(1, .44 * s * clamp(.35 + t * 2.2, 0, 1) * now.k);
      for (let i = 0; i < n; i++) { const a = Math.max(0, Math.round(xc + (i - n / 2) * w)), b = Math.min(W, Math.round(xc + (i + 1 - n / 2) * w)); for (let x = a; x < b; x++) { const d = y * W + x, c = L8[i]; fb[d] = t > .55 && BAY[(y & 3) * 4 + (x & 3)] < (t - .55) * 34 ? fb[d] : c; } }
      const a = Math.round(xc - n / 2 * w) - 1, b = Math.round(xc + n / 2 * w); if (t < .6) { Gfx.px(a, y, 0xffffffff); Gfx.px(b, y, 0xffffffff); }
    }
  }
  // ---- over the top of everything ----------------------------------------------------------------------------------------------------------
  /** Streaks and bits of paper rushing out from the end of the road. */
  function rush(cx, cy) {
    const W = Gfx.W, H = Gfx.H, R = Math.hypot(W, H) * .62; if (now.calm) return; for (let i = 0; i < 44; i++) { const h = Math.abs(Math.sin(i * 78.233) * 43758.5453 % 1), a = i * 2.39996 + h, f = (now.t * (.8 + h * .7) + h * 7) % 1, r = (.16 + .84 * f * f) * R, c = Math.cos(a), s = Math.sin(a), l = 3 + 22 * f * f | 0, col = NEON[i % 6]; if (r < 60) continue;
      if (i % 3 === 0) { const x = cx + c * r | 0, y = cy + s * r | 0, w = f > .55 ? 3 : 2; if ((now.t * 9 + i | 0) & 1) Gfx.rect(x, y, w, w, col); else Gfx.rect(x, y + 1, w, 1, col); continue; }
      for (let q = 0; q < l; q++) { const x = cx + c * (r + q * 1.6) | 0, y = cy + s * (r + q * 1.6) | 0; if (x >= 0 && x < W && y >= 0 && y < H) Gfx.add(y * W + x, 90, 78, 40); } }
  }
  /** The first instant: a ring of light off the runner, once. */
  function burst(x, y) { const f = now.t / .42; if (f >= 1 || !now.fresh || now.calm && f > .3) return; const W = Gfx.W, H = Gfx.H, r = 16 + f * Math.max(W, H) * .62, w = 5 + 24 * (1 - f), k = 1 - f, y0 = Math.max(0, Math.ceil(y - r - w)), y1 = Math.min(H - 1, y + r + w); for (let j = y0; j <= y1; j++) { const dy = j - y; for (const sd of [-1, 1]) { const o = (r + w) * (r + w) - dy * dy, q = (r - w) * (r - w) - dy * dy; if (o <= 0) continue; const a = Math.sqrt(o), b = q > 0 ? Math.sqrt(q) : 0, l = Math.max(0, Math.round(sd > 0 ? x + b : x - a)), m = Math.min(W, Math.round(sd > 0 ? x + a : x - b)); for (let i = l; i < m; i++) Gfx.add(j * W + i, 190 * k | 0, 160 * k | 0, 80 * k | 0); } } }
  /** Marquee bulbs, down one side, along the foot and up the other, clear of the numbers at the top. They go out from the top right on round: what is still lit is what you have left. */
  const INK = P32('#2a1018'), ON = [P32('#ffffff'), P32('#ffe884')], DIM = [P32('#ffc030'), P32('#d87818')], OFF = [P32('#54424c'), P32('#3c2c36'), 0, P32('#8a7480')];
  function marquee(left) {
    if (now.k <= 0 || left <= 0) return; const W = Gfx.W, H = Gfx.H, m = 3, y0 = 32, nx = Math.round((W - 2 * m) / 12), ny = Math.round((H - y0 - m) / 12), n = nx + 2 * ny + 1, lit = Math.ceil(left / LEN * n), st = now.calm ? 0 : now.beat * 2 | 0;
    for (let i = 0; i < n; i++) { const x = Math.round(i <= ny ? W - 1 - m : i <= ny + nx ? W - 1 - m - (W - 1 - 2 * m) * (i - ny) / nx : m), y = Math.round(i <= ny ? y0 + (H - 1 - m - y0) * i / ny : i <= ny + nx ? H - 1 - m : H - 1 - m - (H - 1 - m - y0) * (i - ny - nx) / ny);
      const on = i >= n - lit, c = !on ? OFF : (i + st) % 3 === 0 ? ON : DIM; Gfx.rect(x - 2, y - 3, 5, 7, INK); Gfx.rect(x - 3, y - 2, 7, 5, INK); if (on && c === ON) Gfx.glow(x + .5, y + .5, 9, [120, 84, 20], 1); Gfx.rect(x - 1, y - 2, 3, 5, c[1]); Gfx.rect(x - 2, y - 1, 5, 3, c[1]); Gfx.rect(x - 1, y - 1, 3, 3, c[0]); if (!on) Gfx.px(x - 1, y - 1, c[3]); }
  }
  /** The words, every letter in its own color and on its own spring. */
  function title(t, st, cx, y, q) {
    const T = Words.tr(String(t)), cap = Gfx.styles[st].cap, w = Gfx.width(st, t); let x = cx - w / 2, i = 0; for (const ch of T) { const cw = ch === ' ' ? 4 : 0, f = now.calm ? 0 : Math.abs(Math.sin((now.beat - i * .13) * Math.PI)), pop = clamp(q * 2.2 - i * .06, 0, 1); if (!cw && pop > 0) { const a = Gfx.text('hi' + (i + (now.calm ? 0 : now.beat * 2 | 0)) % 6 + (cap > 22 ? '' : cap > 17 ? 'm' : 's'), ch, x, y - f * cap * .22 - (1 - pop) * 26, 0, 1); x += a; } else x += cw || Gfx.width(st, ch) + 1; i++; }
  }
  function styles() { const top = ['#ffffff', '#ffffff', '#fffbd0'], F = [['#ff8cc0', '#ff2c7c'], ['#ffb46c', '#ff6a14'], ['#fff06c', '#ffc014'], ['#b8f86c', '#48c428'], ['#8cf0ff', '#1ca8f0'], ['#d0b0ff', '#8a4cf8']]; F.forEach((c, i) => { for (const [k, f] of [['', 'j25'], ['m', 'j20'], ['s', 'j15']]) Gfx.style('hi' + i + k, f, [top[0], top[2], ...c], '#14101c', '#3a1448'); }); }
  return { now, LEN, sync, hop, warm, rays, dance, rubber, wave, ribbon, rush, burst, marquee, title, styles, NEON, L8 };
})();
