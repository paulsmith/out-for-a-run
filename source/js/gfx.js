'use strict';
// Software renderer: a 32-bit framebuffer, 8-bit indexed art, and palettes rebuilt
// for season, time of day and distance haze, in the spirit of the old sprite-scaler boards.
const Gfx = (() => {
  const NF = 14, RAW = ART.pal, R = ART.ramps;
  const S = {};
  let W = 0, H = 0, fb = null, img = null, ctx = null, cv = null, scale = 1;

  const ix = (n, k = 0) => { const [b, c] = R[n]; return b + Math.max(0, Math.min(c - 1, k < 0 ? k + c : k)); };
  const rgb = (r, g, b) => (255 << 24 | (b & 255) << 16 | (g & 255) << 8 | (r & 255)) >>> 0;
  const hex = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
  const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
  const lerp = (a, b, t) => a + (b - a) * t;
  const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  const pack = c => rgb(clamp(c[0], 0, 255) | 0, clamp(c[1], 0, 255) | 0, clamp(c[2], 0, 255) | 0);

  function attach(canvas) { cv = canvas; ctx = cv.getContext('2d', { alpha: false }); }
  function resize(w, h) {
    if (w === W && h === H) return;
    W = w; H = h; cv.width = w; cv.height = h; img = ctx.createImageData(w, h); fb = new Uint32Array(img.data.buffer);
  }
  const present = () => ctx.putImageData(img, 0, 0);
  /** Point every drawing call at another buffer, w by h. Called with nothing, it goes back to whatever it was drawing on before. */
  const before = []; function aim(w, h, b) { if (b) { before.push([W, H, fb]); W = w; H = h; fb = b; } else if (before.length) [W, H, fb] = before.pop(); }
  /** Back to drawing on the screen itself, for when something broke halfway through a picture. */
  const home = () => { while (before.length) aim(); };
  /** Copy a buffer onto the screen at x, y. */
  function paste(b, w, h, x, y) { for (let j = 0; j < h; j++) { const Y = y + j; if (Y >= 0 && Y < H) { const x0 = Math.max(0, -x), x1 = Math.min(w, W - x); if (x1 > x0) fb.set(b.subarray(j * w + x0, j * w + x1), Y * W + x + x0); } } }

  async function load(base, onProgress, from = ART, pages = []) {
    // px: the public site's packed pictures (js/px.js). Otherwise PNG sheets.
    let done = 0; const bags = [], files = from.px || from.pages.map((f, i) => ({ f, n: from.bytes && from.bytes[i], lo: i }));
    await Promise.all(files.map(async (q, i) => {
      for (let go = 0; ; go++) try { const early = !go && window.EARLY && EARLY[base + q.f] /* the public page asks for the first ones before this script is here */, r = await (early || fetch(base + q.f, go ? { cache: 'reload' } : undefined)); if (!r.ok) throw new Error(q.f + ' ' + r.status); const b = await r.arrayBuffer(); if ((q.t || go < 2 || from !== ART) && q.n && b.byteLength !== q.n) throw new Error('stale ' + q.f); /* a cached sheet from an older build */ if (q.t) bags[i] = await Px.open(b, q); else pages[q.lo] = await PNG.decode(b); break; } catch (e) { if (go > 1) throw e; await new Promise(k => setTimeout(k, 400 + go * 900)); }
      onProgress(++done / files.length);
    }));
    if (from.px) Object.assign(S, ...bags); else for (const n in from.spr) S[n] = from.spr[n].map(fr => fr.map(([p, x, y, w, h, ax, ay, ppf]) => ({ src: pages[p].px, pw: pages[p].w, o: y * pages[p].w + x, w, h, ax, ay, ppf })));
  }

  /** Art that belongs to one route only is fetched the first time somebody goes there. */
  const packs = {}; function loadPack(k, onProgress = () => {}) { return packs[k] || (packs[k] = load('assets/', onProgress, ART.packs[k]).then(() => { packs[k].done = true; return true; }).catch(e => { packs[k] = null; throw e; })); }
  const hasPack = k => !!(packs[k] && packs[k].done);

  // ---- lighting ----------------------------------------------------------
  // light: { amb, add, haze: [r,g,b], thick: 0..1, night: 0..1, sat }
  const EMIT = new Uint8Array(256), NIGHT = [];
  for (const n of ['LAMP', 'NEON']) for (let k = 0; k < R[n][1]; k++) EMIT[R[n][0] + k] = 1;
  ['#ffb868', '#ffd488', '#ffe4ac', '#fff2d0'].forEach((c, k) => { EMIT[R.WLIT[0] + k] = 2; NIGHT[R.WLIT[0] + k] = hex(c); });
  const fogT = i => { const t = i / (NF - 1); return t * t * .35 + t * .65; };
  function litColor(i, base, L, sh) {
    let r = base[0], g = base[1], b = base[2];
    const y = r * .3 + g * .55 + b * .15; r = y + (r - y) * L.sat; g = y + (g - y) * L.sat; b = y + (b - y) * L.sat;
    let R1 = r * L.amb[0] * sh + L.add[0], G1 = g * L.amb[1] * sh + L.add[1], B1 = b * L.amb[2] * sh + L.add[2];
    if (EMIT[i] === 1) { const t = L.night; R1 = lerp(R1, base[0], t); G1 = lerp(G1, base[1], t); B1 = lerp(B1, base[2], t); }
    else if (EMIT[i] === 2) { const n = NIGHT[i], t = L.night; R1 = lerp(R1, n[0], t); G1 = lerp(G1, n[1], t); B1 = lerp(B1, n[2], t); }
    return [R1, G1, B1];
  }
  /** Fill a palette: NF haze steps of 256 colours. `over` maps index -> [r,g,b]. */
  const FT = Float64Array.from({ length: NF }, (_, i) => fogT(i));
  function palette(out, L, over, sh = 1, thick = 1) {
    const h0 = L.haze[0], h1 = L.haze[1], h2 = L.haze[2], sat = L.sat, a0 = L.amb[0] * sh, a1 = L.amb[1] * sh, a2 = L.amb[2] * sh, d0 = L.add[0], d1 = L.add[1], d2 = L.add[2], nt = L.night, tk = L.thick * thick;
    for (let i = 1; i < RAW.length; i++) {
      const c = over && over[i] || RAW[i], y = c[0] * .3 + c[1] * .55 + c[2] * .15, m = EMIT[i]; let r = (y + (c[0] - y) * sat) * a0 + d0, g = (y + (c[1] - y) * sat) * a1 + d1, b = (y + (c[2] - y) * sat) * a2 + d2, e = tk;
      if (m) { const q = m === 1 ? c : NIGHT[i]; r += (q[0] - r) * nt; g += (q[1] - g) * nt; b += (q[2] - b) * nt; e = tk * (1 - .55 * nt); }
      for (let f = 0; f < NF; f++) { let t = FT[f] * e; if (t > 1) t = 1; let R1 = r + (h0 - r) * t, G1 = g + (h1 - g) * t, B1 = b + (h2 - b) * t; R1 = R1 < 0 ? 0 : R1 > 255 ? 255 : R1; G1 = G1 < 0 ? 0 : G1 > 255 ? 255 : G1; B1 = B1 < 0 ? 0 : B1 > 255 ? 255 : B1; out[f * 256 + i] = (-16777216 | (B1 & 255) << 16 | (G1 & 255) << 8 | R1 & 255) >>> 0; }
    }
    return out;
  }
  const newPal = () => new Uint32Array(256 * NF);
  const over = spec => { const o = {}; for (const n in spec) { const [b, c] = R[n]; spec[n].forEach((h, k) => { if (k < c) o[b + k] = hex(h); }); } return o; };
  const flat = new Uint32Array(256); for (let i = 1; i < RAW.length; i++) flat[i] = pack(RAW[i]);

  // ---- sprites -------------------------------------------------------------
  /** Pick the native-size drawing closest to (but not much smaller than) s pixels per foot. */
  function pick(sizes, s) { let b = sizes[0]; for (let i = 1; i < sizes.length; i++) if (sizes[i].ppf >= s * .86) b = sizes[i]; else break; return b; }
  function blit(sp, x, y, sc, lut, lo, flip, yMax) {
    const dw = Math.max(1, Math.round(sp.w * sc)), dh = Math.max(1, Math.round(sp.h * sc));
    const x0 = Math.round(x - (flip ? sp.w - 1 - sp.ax : sp.ax) * sc), y0 = Math.round(y - sp.ay * sc);
    const xa = x0 < 0 ? 0 : x0, xb = x0 + dw > W ? W : x0 + dw, ya = y0 < 0 ? 0 : y0; let yb = y0 + dh; if (yb > yMax) yb = yMax; if (yb > H) yb = H;
    if (xa >= xb || ya >= yb) return;
    const src = sp.src, pw = sp.pw, fu = (sp.w << 16) / dw | 0, dv = sp.h / dh, us = flip ? -fu : fu; let u0 = ((xa - x0) * fu + (fu >> 1)) | 0; if (flip) u0 = (sp.w << 16) - 1 - u0;
    for (let yy = ya; yy < yb; yy++) {
      const row = sp.o + ((yy - y0 + .5) * dv | 0) * pw; let u = u0, d = yy * W + xa;
      for (let xx = xa; xx < xb; xx++, d++, u += us) { const c = src[row + (u >> 16)]; if (c) fb[d] = lut[lo + c]; }
    }
  }
  // Leaves that will not keep still. Every leaf has its moment to turn over and show its pale side, and a breath of wind runs down the crown.
  let PHASE = null; const LFB = ix('LEAFB', 0);
  function quake(sp, x, y, sc, lut, lo, flip, yMax, t) {
    if (!PHASE) { PHASE = new Uint8Array(4096); let q = 77; for (let i = 0; i < 4096; i++) { q = Math.imul(q, 1103515245) + 12345 >>> 0; PHASE[i] = q >>> 20 & 31; } }
    const dw = Math.max(1, Math.round(sp.w * sc)), dh = Math.max(1, Math.round(sp.h * sc)), x0 = Math.round(x - (flip ? sp.w - 1 - sp.ax : sp.ax) * sc), y0 = Math.round(y - sp.ay * sc), xa = x0 < 0 ? 0 : x0, xb = x0 + dw > W ? W : x0 + dw, ya = y0 < 0 ? 0 : y0; let yb = y0 + dh; if (yb > yMax) yb = yMax; if (yb > H) yb = H; if (xa >= xb || ya >= yb) return;
    const src = sp.src, pw = sp.pw, fu = (sp.w << 16) / dw | 0, dv = sp.h / dh, us = flip ? -fu : fu, tick = t * 13 | 0, wind = 3 + 2.4 * Math.sin(t * 1.7 + x0 * .01); let u0 = ((xa - x0) * fu + (fu >> 1)) | 0; if (flip) u0 = (sp.w << 16) - 1 - u0;
    for (let yy = ya; yy < yb; yy++) {
      const v = (yy - y0 + .5) * dv | 0, row = sp.o + v * pw, pr = (v & 63) << 6, gust = tick + (v >> 3); let u = u0, d = yy * W + xa;
      for (let xx = xa; xx < xb; xx++, d++, u += us) { let c = src[row + (u >> 16)]; if (!c) continue; if (c >= LFB && c < LFB + 6) { const q = PHASE[pr | u >> 16 & 63] + gust & 31; if (q < wind) c = c < LFB + 4 ? c + 2 : LFB + 5; else if (q > 29 && c > LFB) c--; } fb[d] = lut[lo + c]; }
    }
  }
  // Coins are rasterized at the size they are shown, one odd diameter at a time, so the ring of ink never breaks up in scaling.
  const GLY = ['K.K/.K./.K.', 'K...K/.K.K./..K../..K../..K..', 'K...K/KK.KK/.KKK./..K../..K../..K../..K..', 'KK...KK/.KK.KK./..KKK../...K.../...K.../...K.../...K...', 'KK.....KK/.KK...KK./..KK.KK../...KKK.../....K..../....K..../....K..../....K..../....K....'].map(g => g.split('/'));
  const SLIM = [GLY[0], ['K.K', 'K.K', '.K.', '.K.', '.K.'], 'K...K/.K.K./.KKK./..K../..K../..K../..K..'.split('/'), GLY[2], 'KK...KK/.KK.KK./.KK.KK./..KKK../...K.../...K.../...K.../...K.../...K...'.split('/')], coins = [];
  function coin(D, q) { // diameter in pixels and an eighth of a turn
    const key = D * 8 + q; if (coins[key]) return coins[key]; const C = { I: ix('INK', 0), H: ix('YELO', 3), Y: ix('YELO', 2), G: ix('YELO', 1), O: ix('ORNG', 2), B: ix('ORNG', 1), P: ix('ORNG', 3), K: ix('GRAY', 1) };
    const odd = v => Math.max(1, Math.round((v - 1) / 2) * 2 + 1), a = q / 8 * Math.PI, co = Math.abs(Math.cos(a)), left = q < 4; let f = odd(D * co), th = q ? Math.max(1, Math.round(D * .13 * Math.sin(a))) : 0; if (f + th > D) f -= 2; const side = q === 4 || f + th < 3 || f < 2; if (side) { f = odd(Math.max(3, D * .24)); th = 0; }
    const w = f + th, h = D, src = new Uint8Array(w * h), fx = left ? 0 : th; const el = (x, y, ew, eh, ox, oy) => { const u = (x + .5 - ox - ew / 2) / (ew / 2), v = (y + .5 - oy - eh / 2) / (eh / 2); return x >= ox && x < ox + ew && y >= oy && y < oy + eh && u * u + v * v <= 1.02; };
    const body = (x, y) => { if (side) return x >= 0 && x < w && y >= 0 && y < h && !((x === 0 || x === w - 1) && (y === 0 || y === h - 1)); for (let o = 0; o <= th; o++) if (el(x, y, f, h, o, 0)) return true; return false; }, rim = D < 13 ? 0 : D < 19 ? 3 : 4, iw = f - 2 * Math.max(2, Math.round(rim * co)), inn = (x, y) => rim && iw > 2 && el(x, y, iw, h - 2 * rim, fx + (f - iw) / 2, rim);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (body(x, y)) {
      const v = (y + .5 - h / 2) / (h / 2), l = (x + .5 - fx - f / 2) / (f / 2) * .55 + v * .83; let c;
      if (!body(x - 1, y) || !body(x + 1, y) || !body(x, y - 1) || !body(x, y + 1)) c = 'I'; else if (side || !el(x, y, f, h, fx, 0)) c = v < -.3 ? 'H' : v < .35 ? 'Y' : 'G';
      else if (inn(x, y)) c = !inn(x - 1, y) || !inn(x + 1, y) || !inn(x, y - 1) || !inn(x, y + 1) ? l < -.15 ? 'B' : l < .22 ? 'O' : 'P' : left ? 'Y' : 'G'; else c = l < -.36 ? 'H' : l < .3 ? 'Y' : D < 9 ? 'O' : 'G'; src[y * w + x] = C[c];
    }
    if (D >= 9 && co > .5) { const g = (co > .8 ? GLY : SLIM)[D < 13 ? 0 : D < 17 ? 1 : D < 21 ? 2 : D < 25 ? 3 : 4], gw = g[0].length, x0 = fx + (f - gw) / 2, y0 = (h - g.length) >> 1; g.forEach((r, j) => { for (let i = 0; i < gw; i++) { const p = (y0 + j) * w + x0 + i; if (r[i] === 'K' && src[p] && src[p] !== C.I) src[p] = C.K; } }); }
    return coins[key] = { w, h, ax: w >> 1, ay: h >> 1, src, pw: w, o: 0, ppf: 1 };
  }
  /** Same as blit, but averages with what is already there. Ghosts and after-images. */
  function blitHalf(sp, x, y, sc, color, flip, yMax) {
    const dw = Math.max(1, Math.round(sp.w * sc)), dh = Math.max(1, Math.round(sp.h * sc)), x0 = Math.round(x - (flip ? sp.w - 1 - sp.ax : sp.ax) * sc), y0 = Math.round(y - sp.ay * sc);
    const xa = Math.max(0, x0), xb = Math.min(W, x0 + dw), ya = Math.max(0, y0), yb = Math.min(H, y0 + dh, yMax); if (xa >= xb || ya >= yb) return;
    const src = sp.src, pw = sp.pw, du = sp.w / dw, dv = sp.h / dh;
    for (let yy = ya; yy < yb; yy++) { const row = sp.o + ((yy - y0 + .5) * dv | 0) * pw; let d = yy * W + xa; for (let xx = xa; xx < xb; xx++, d++) { let u = (xx - x0 + .5) * du | 0; if (flip) u = sp.w - 1 - u; const c = src[row + u]; if (c) { const s = typeof color === 'number' ? color : color[c]; fb[d] = (((fb[d] >>> 1) & 0x7f7f7f) + ((s >>> 1) & 0x7f7f7f) | 0xff000000) >>> 0; } } }
  }
  /** Silhouette in one flat colour: keylines and flashes. */
  function blitSolid(sp, x, y, sc, color, flip, yMax) {
    const dw = Math.max(1, Math.round(sp.w * sc)), dh = Math.max(1, Math.round(sp.h * sc)), x0 = Math.round(x - (flip ? sp.w - 1 - sp.ax : sp.ax) * sc), y0 = Math.round(y - sp.ay * sc), xa = Math.max(0, x0), xb = Math.min(W, x0 + dw), ya = Math.max(0, y0), yb = Math.min(H, y0 + dh, yMax), du = sp.w / dw, dv = sp.h / dh;
    for (let yy = ya; yy < yb; yy++) { const row = sp.o + ((yy - y0 + .5) * dv | 0) * sp.pw; for (let xx = xa; xx < xb; xx++) { let u = (xx - x0 + .5) * du | 0; if (flip) u = sp.w - 1 - u; if (sp.src[row + u]) fb[yy * W + xx] = color; } }
  }
  /** A sprite on its way out: gone runs 0 to 1, and pixels drop away on a 4 x 4 ordered pattern that stays put on the sprite. */
  const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  function blitDither(sp, x, y, sc, lut, lo, flip, yMax, gone) {
    const dw = Math.max(1, Math.round(sp.w * sc)), dh = Math.max(1, Math.round(sp.h * sc)), x0 = Math.round(x - (flip ? sp.w - 1 - sp.ax : sp.ax) * sc), y0 = Math.round(y - sp.ay * sc), xa = Math.max(0, x0), xb = Math.min(W, x0 + dw), ya = Math.max(0, y0), yb = Math.min(H, y0 + dh, yMax), du = sp.w / dw, dv = sp.h / dh, th = gone * 16;
    for (let yy = ya; yy < yb; yy++) { const row = sp.o + ((yy - y0 + .5) * dv | 0) * sp.pw; for (let xx = xa; xx < xb; xx++) { if (B4[((yy - y0) & 3) * 4 + ((xx - x0) & 3)] < th) continue; let u = (xx - x0 + .5) * du | 0; if (flip) u = sp.w - 1 - u; const c = sp.src[row + u]; if (c) fb[yy * W + xx] = lut[lo + c]; } }
  }
  /** Shrinks lettering by averaging, so a far-off sign blurs the way it would to the eye instead of dropping strokes. */
  function blitSoft(sp, x, y, sc, lut, lo, yMax) {
    const dw = Math.max(1, Math.round(sp.w * sc)), dh = Math.max(1, Math.round(sp.h * sc)), x0 = Math.round(x - sp.ax * sc), y0 = Math.round(y - sp.ay * sc), xa = Math.max(0, x0), xb = Math.min(W, x0 + dw), ya = Math.max(0, y0), yb = Math.min(H, y0 + dh, yMax), du = sp.w / dw, dv = sp.h / dh, n = sc < .55 ? 4 : 3;
    for (let yy = ya; yy < yb; yy++) for (let xx = xa; xx < xb; xx++) { let r = 0, g = 0, b = 0, k = 0; for (let j = 0; j < n; j++) { const row = sp.o + ((yy - y0 + (j + .5) / n) * dv | 0) * sp.pw; for (let i = 0; i < n; i++) { const c = sp.src[row + ((xx - x0 + (i + .5) / n) * du | 0)]; if (c) { const q = lut[lo + c]; r += q & 255; g += q >> 8 & 255; b += q >> 16 & 255; k++; } } } if (k * 2 > n * n) fb[yy * W + xx] = (0xff000000 | (b / k) << 16 | (g / k) << 8 | (r / k)) >>> 0; }
  }
  /** Scale a texture into an arbitrary rectangle (building fronts). */
  function blitRect(sp, x0, y0, x1, y1, lut, lo, flip) {
    if (x1 < x0) { const t = x0; x0 = x1; x1 = t; flip = !flip; }
    x0 = Math.round(x0); x1 = Math.round(x1); y0 = Math.round(y0); y1 = Math.round(y1);
    const xa = Math.max(0, x0), xb = Math.min(W, x1), ya = Math.max(0, y0), yb = Math.min(H, y1); if (xa >= xb || ya >= yb) return;
    const src = sp.src, pw = sp.pw, du = sp.w / (x1 - x0), dv = sp.h / (y1 - y0);
    for (let yy = ya; yy < yb; yy++) { const row = sp.o + ((yy - y0 + .5) * dv | 0) * pw; let d = yy * W + xa; for (let xx = xa; xx < xb; xx++, d++) { let u = (xx - x0 + .5) * du | 0; if (flip) u = sp.w - 1 - u; const c = src[row + u]; if (c) fb[d] = lut[lo + c]; } }
  }
  /** Perspective-correct wall strip between a near edge (a) and a far edge (b). u is in texels. */
  function wall(sp, xa, ta, ba, za, ua, xb, tb, bb, zb, ub, lut0, lo, wrap, soft) { // soft(lut, z): other colors for a column that is only z feet away
    let L = xa, Rr = xb; if (xa > xb) { L = xb; Rr = xa; }
    const x0 = Math.max(0, Math.round(L)), x1 = Math.min(W, Math.round(Rr)); if (x0 >= x1) return;
    const inv = 1 / (xb - xa), ia = 1 / za, ib = 1 / zb, src = sp.src, pw = sp.pw, th = sp.h, tw = sp.w;
    for (let x = x0; x < x1; x++) {
      let t = (x + .5 - xa) * inv; t = t < 0 ? 0 : t > 1 ? 1 : t;
      const iz = ia + (ib - ia) * t; let u = (ua * ia * (1 - t) + ub * ib * t) / iz | 0; if (wrap) { u %= tw; if (u < 0) u += tw; } else u = u < 0 ? 0 : u >= tw ? tw - 1 : u;
      const top = ta + (tb - ta) * t, bot = ba + (bb - ba) * t, y0 = Math.round(top), y1 = Math.round(bot); if (y1 <= y0) continue;
      const dv = (th << 16) / (y1 - y0) | 0, ya = y0 < 0 ? 0 : y0, yb = y1 > H ? H : y1; let v = (ya - y0) * dv + (dv >> 1), d = ya * W + x; const o = sp.o + u;
      const lut = soft && soft(lut0, 1 / iz) || lut0; for (let y = ya; y < yb; y++, d += W, v += dv) { const c = src[o + (v >> 16) * pw]; if (c) fb[d] = lut[lo + c]; }
    }
  }
  // ---- primitives -------------------------------------------------------------
  function rect(x, y, w, h, c) { x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h); const x0 = Math.max(0, x), x1 = Math.min(W, x + w), y0 = Math.max(0, y), y1 = Math.min(H, y + h); if (x0 < x1) for (let j = y0; j < y1; j++) fb.fill(c, j * W + x0, j * W + x1); }
  const px = (x, y, c) => { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < W && y < H) fb[y * W + x] = c; };
  function dim(x, y, w, h, k = 1) { // darken by 50% (k=1) or 75% (k=2)
    x = Math.round(x); y = Math.round(y); const x0 = Math.max(0, x), x1 = Math.min(W, x + w | 0), y0 = Math.max(0, y), y1 = Math.min(H, y + h | 0), m = k === 1 ? 0x7f7f7f : 0x3f3f3f;
    for (let j = y0; j < y1; j++) for (let i = j * W + x0, e = j * W + x1; i < e; i++) fb[i] = ((fb[i] >>> k) & m | 0xff000000) >>> 0;
  }
  function shadow(x, y, rx, ry) { // soft contact shadow, keeps 5/8 of the light
    const y0 = Math.max(0, Math.ceil(y - ry)), y1 = Math.min(H - 1, Math.floor(y + ry));
    for (let j = y0; j <= y1; j++) { const q = (j - y) / ry, w = rx * Math.sqrt(Math.max(0, 1 - q * q)), a = Math.max(0, Math.round(x - w)), b = Math.min(W, Math.round(x + w)); for (let i = j * W + a, e = j * W + b; i < e; i++) { const c = fb[i]; fb[i] = (((c >>> 1) & 0x7f7f7f) + ((c >>> 3) & 0x1f1f1f) | 0xff000000) >>> 0; } }
  }
  function add(i, r, g, b) { const c = fb[i]; let R1 = (c & 255) + r, G1 = (c >> 8 & 255) + g, B1 = (c >> 16 & 255) + b; fb[i] = ((B1 > 255 ? 255 : B1) << 16 | (G1 > 255 ? 255 : G1) << 8 | (R1 > 255 ? 255 : R1) | 0xff000000) >>> 0; }
  /** Banded additive glow, three rings with a checker dither between them. */
  function glow(x, y, r, c, k = 1) {
    if (r < 1.5) return; const x0 = Math.max(0, Math.floor(x - r)), x1 = Math.min(W - 1, Math.ceil(x + r)), y0 = Math.max(0, Math.floor(y - r)), y1 = Math.min(H - 1, Math.ceil(y + r)), i2 = 1 / (r * r);
    const A = [[c[0] * .10 * k, c[1] * .10 * k, c[2] * .10 * k], [c[0] * .22 * k, c[1] * .22 * k, c[2] * .22 * k], [c[0] * .42 * k, c[1] * .42 * k, c[2] * .42 * k]].map(q => q.map(v => v | 0));
    for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) { const dx = i + .5 - x, dy = j + .5 - y; let q = (dx * dx + dy * dy) * i2; q += ((i + j) & 1 ? .07 : 0) + ((i & 1) === 0 && (j & 1) === 0 ? .10 : 0) * q; if (q >= 1) continue; const a = q < .10 ? A[2] : q < .34 ? A[1] : q < 1 ? A[0] : null; if (a) add(j * W + i, a[0], a[1], a[2]); }
  }
  /** Shaded beam between two screen points with its own width at each end. */
  function beam(x0, y0, w0, x1, y1, w1, hi, md, lo) {
    if (Math.abs(y1 - y0) >= Math.abs(x1 - x0)) {
      if (y0 > y1) { let t = x0; x0 = x1; x1 = t; t = y0; y0 = y1; y1 = t; t = w0; w0 = w1; w1 = t; }
      const a = Math.max(0, Math.round(y0)), b = Math.min(H, Math.round(y1) + 1); for (let y = a; y < b; y++) { const t = clamp((y - y0) / (y1 - y0 || 1), 0, 1), w = Math.max(1, lerp(w0, w1, t)), x = lerp(x0, x1, t) - w / 2; const p = Math.round(x), n = Math.max(1, Math.round(w)); for (let i = 0; i < n; i++) px(p + i, y, i < n * .3 ? hi : i < n * .7 ? md : lo); }
    } else {
      if (x0 > x1) { let t = x0; x0 = x1; x1 = t; t = y0; y0 = y1; y1 = t; t = w0; w0 = w1; w1 = t; }
      const a = Math.max(0, Math.round(x0)), b = Math.min(W, Math.round(x1) + 1); for (let x = a; x < b; x++) { const t = clamp((x - x0) / (x1 - x0 || 1), 0, 1), w = Math.max(1, lerp(w0, w1, t)), y = lerp(y0, y1, t) - w / 2; const p = Math.round(y), n = Math.max(1, Math.round(w)); for (let i = 0; i < n; i++) px(x, p + i, i < n * .3 ? hi : i < n * .7 ? md : lo); }
    }
  }
  // ---- type -----------------------------------------------------------------------
  const styles = {}, NONE = { ppf: 4, w: 0, h: 0 }; let spy = null; // spy: a listener for tests and the word bench, told about every line drawn
  /** Register a text style: font, colours top to bottom, optional outline and drop shadow. */
  function style(name, font, fill, line, drop) { const f = S['font_' + font]; styles[name] = { f, x: S['font_' + font + 'x'], fill: fill.map(c => pack(hex(c))), line: line ? pack(hex(line)) : 0, drop: drop ? pack(hex(drop)) : 0, cap: f[40][0].h, sp: line ? 1 : 0, g: new Map() }; }
  // Letters beyond plain English: accents come with each face, Chinese comes as a sheet of its own, fetched the first time it is wanted.
  const HAN = {}; let hanNow = null;
  async function han(l) { if (!HAN[l]) { const A = ART.han[l], keep = {}; await load('assets/', () => {}, { pages: A.pages, bytes: A.bytes, spr: {} }, keep.p = []); HAN[l] = { px: keep.p[0], at: new Map([...A.chars].map((c, i) => [c, i])), box: A.box, cols: A.cols }; } hanNow = HAN[l]; return hanNow; }
  /** One Chinese character, sized to sit with capitals of this height, and thickened where the Latin face beside it is heavy. */
  function hanzi(cap, ch, lined) {
    const H0 = hanNow, i = H0 && H0.at.get(ch); if (i === undefined) return null; const n = cap < 8 ? 0 : 1, big = cap > 17 ? 2 : 1, bold = cap > 12 ? 1 : 0, [z, y0, zh] = H0.box[n], punct = ch.charCodeAt(0) < 127 || /[，。！？、：；）]/.test(ch), wd = z * big + bold, src = new Uint8Array(wd * zh * big), P = H0.px; let r1 = 0, r0 = 0; if (punct) { r0 = z; for (let y = 0; y < zh; y++) for (let x = 0; x < r0; x++) if (P.px[(y0 + (i / H0.cols | 0) * zh + y) * P.w + (i % H0.cols) * z + x]) r0 = x; r0 = Math.max(0, r0 - 1); } // full stops hug the word they follow
    for (let y = 0; y < zh; y++) for (let x = 0; x < z - r0; x++) if (P.px[(y0 + (i / H0.cols | 0) * zh + y) * P.w + (i % H0.cols) * z + x + r0]) for (let b = 0; b < big; b++) for (let a = 0; a < big + bold; a++) { const X = x * big + a; if (X < wd) { src[(y * big + b) * wd + X] = 1; r1 = Math.max(r1, X); } }
    return { w: wd, h: zh * big, ax: 0, ay: Math.round((cap + z * big) / 2), src, pw: wd, o: 0, ppf: (punct ? Math.min(wd, r1 + 2) : wd) + (lined ? 0 : 1) };
  }
  const CJK = /[\u2e80-\uffff]/;
  function glyph(s, ch, mix) { // mix: small Latin letters among Chinese ones take their shape from the same sheet
    const key = mix ? ch + '~' : ch; let g = s.g.get(key); if (g) return g; const c = ch.charCodeAt(0), i = c < 127 ? -1 : ART.more.indexOf(ch); g = mix && c > 32 && c < 127 ? hanzi(s.cap, ch, s.line) : null; if (!g) g = c < 127 ? s.f[c - 32] && s.f[c - 32][0] : i >= 0 && s.x ? s.x[i][0] : c > 0x2e7f ? hanzi(s.cap, ch, s.line) : null; if (!g || c === 32 && mix) g = NONE; s.g.set(key, g); return g; }
  /** Another language brings its own letters: forget the ones kept so far. */
  const relang = () => { for (const n in styles) styles[n].g.clear(); };
  const wide = (s, t) => { const mix = s.cap < 8 && CJK.test(t); let w = 0; for (let i = 0; i < t.length; i++) { const g = glyph(s, t[i], mix); w += g === NONE ? 4 : g.ppf + s.sp; } return w - s.sp; }, width = (st, t) => wide(styles[st], Words.tr(String(t)));
  /** How much taller than its capitals this style really is, above and below, in the language of the moment. */
  const rise = st => Words.tight ? Math.max(0, ((styles[st].cap < 8 ? 10 : styles[st].cap > 17 ? 24 : 12) - styles[st].cap) / 2) : 0;
  function text(st, t, x, y, al = 0, raw) { // al: 0 left, .5 centre, 1 right; y is the cap top
    const s = styles[st]; t = raw ? String(t) : Words.tr(String(t)); const mix = s.cap < 8 && CJK.test(t); x = Math.round(x - wide(s, t) * al); y = Math.round(y); const x0 = x, n = t.length; if (spy) spy(st, t, x, y, wide(s, t), s.cap);
    const pass = (c, ox, oy, grad) => { x = x0; for (let i = 0; i < n; i++) { const g = glyph(s, t[i], mix); if (g === NONE) { x += 4; continue; } const gx = x - g.ax + ox, gy = y + s.cap - g.ay + oy; for (let j = 0; j < g.h; j++) { const yy = gy + j; if (yy < 0 || yy >= H) continue; const o = g.o + j * g.pw, col = grad ? s.fill[clamp((yy - y) * s.fill.length / s.cap | 0, 0, s.fill.length - 1)] : c; for (let k = 0; k < g.w; k++) if (g.src[o + k]) { const xx = gx + k; if (xx >= 0 && xx < W) fb[yy * W + xx] = col; } } x += g.ppf + s.sp; } };
    if (s.drop) { if (s.line) for (const [a, b] of [[1, 2], [2, 1], [2, 2], [0, 2], [1, 1]]) pass(s.drop, a, b); else pass(s.drop, 1, 1); }
    if (s.line) for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (a || b) pass(s.line, a, b);
    pass(0, 0, 0, true); return x - x0;
  }
  /** The first of these styles that fits in w. The last one is used if none do. */
  const fit = (sts, t, w) => sts.find(q => width(q, t) <= w) || sts[sts.length - 1];
  return { quake, hasPack, set spy(f) { spy = f; }, han, relang, rise, styles, fit, NF, S, R, RAW, ix, rgb, hex, pack, clamp, lerp, mix3, attach, resize, present, aim, home, paste, load, loadLate: base => load(base, () => {}, ART.late), loadPack, palette, newPal, over, flat, pick, coin, blit, blitDither, blitSoft, blitHalf, blitSolid, blitRect, wall, rect, px, dim, shadow, add, glow, beam, style, text, width, has: n => !!styles[n], EMIT, litColor,
    get W() { return W; }, get H() { return H; }, get fb() { return fb; } };
})();
