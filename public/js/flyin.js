'use strict';
// The opening: a souvenir map of Chicago is shaken open, the landmarks stand up off the page, the trail draws itself across town,
// and the view drops to the starting line. The ground is a printed sheet seen in perspective; everything on it is a paper cut-out.
// Places are street addresses: a is west of State, n is north of Madison, and one unit is 6.6 feet.
const Fly = (() => {
  const { S, clamp, lerp } = Gfx, LATE = ART.late, K = LATE.col, RGB = LATE.pal.map(Gfx.hex), NC = RGB.length, NH = 12, U0 = 22, DEG = Math.PI / 180, DUR = 7.7;
  // The two ends are printed bigger than life, 2.6 to 1, and the drop stops where ends.js takes the picture over: same place, same angle, so the paper turns into the real thing.
  const ENDA = 1641, ENDR = 3751, FT = .394, LAND = { E: { a: 3750 + 202 * FT, n: 1800 + 26 * FT, h: 100 * FT, th: 98, sky: -23 }, W: { a: 1642 - 206 * FT, n: 1800 + 74 * FT, h: 104 * FT, th: -93, sky: 9 } };
  const ease = t => t * t * (3 - 2 * t), ss = (a, b, t) => ease(clamp((t - a) / (b - a), 0, 1)), back = p => { p = clamp(p, 0, 1) - 1; return 1 + 2.9 * p * p * p + 1.9 * p * p; }; // back: goes a little too far, then settles
  let ready = false, wait = null, T = 0, E = true, lv = [], flat = null, flatW = 0, cast = [], blocks = [], said = 0, sky = null; const lut = new Uint32Array(NC * NH);

  /** Fetch the sheets while the title is up. Until they arrive there is simply no opening. */
  function prep() { return wait || (wait = Gfx.loadLate('assets/').then(() => { ready = true; }).catch(() => { wait = null; })); }

  // ---- ink, faded towards whatever the light is doing at the bottom of the drop --------------------------------
  function light(k) { // k: 0 plain print, 1 the first stage's own light
    const L = World.LIGHTS[Course.STAGES[E ? 'E' : 'W'][0].light], hz = L.haze; sky = L; for (let f = 0; f < NH; f++) for (let i = 1; i < NC; i++) { const c = RGB[i], t = Math.pow(f / (NH - 1), 1.1) * .86; let r = c[0] * lerp(1, L.amb[0], k) + L.add[0] * k, g = c[1] * lerp(1, L.amb[1], k) + L.add[1] * k, b = c[2] * lerp(1, L.amb[2], k) + L.add[2] * k; lut[f * NC + i] = Gfx.pack([lerp(r, hz[0], t), lerp(g, hz[1], t), lerp(b, hz[2], t)]); }
  }

  // ---- the lens -----------------------------------------------------------------------------------------------------
  let q = null; // x, y: where the lens hangs over the sheet; h: how high; F: which way it faces; ph: how far down it looks
  function lens(a, n, D, ph, th) { const W = Gfx.W, H = Gfx.H, sp = Math.sin(ph), cp = Math.cos(ph), Fx = Math.sin(th), Fy = Math.cos(th); q = { x: -a - Fx * D * cp, y: n - Fy * D * cp, h: D * sp, sp, cp, Fx, Fy, Rx: Fy, Ry: -Fx, f: H > W * .68 ? clamp(W * .76, 160, 215) : H * .72, cx: W / 2, cy: H / 2 }; }
  function see(a, n, up = 0) { const vx = -a - q.x, vy = n - q.y, fw = vx * q.Fx + vy * q.Fy, sd = vx * q.Rx + vy * q.Ry, d = q.h - up, z = fw * q.cp + d * q.sp; return z < 1.2 ? null : { x: q.cx + q.f * sd / z, y: q.cy - q.f * (fw * q.sp - d * q.cp) / z, z }; }

  const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  /** The printed sheet, one row at a time, from whichever drawing suits that distance. Rows between two drawings are dithered from one to the other. */
  let rough = false, soft = 0, fx = 0, fy = 0; // soft: 0 crisp pixels, 1 averaged so nothing crawls; fx, fy: how far one screen row reaches over the sheet
  const mix = (a, b, w) => { const v = 256 - w; return (((Math.imul(a & 0xff00ff, v) + Math.imul(b & 0xff00ff, w) | 0) >>> 8 & 0xff00ff) | ((Math.imul(a >>> 8 & 255, v) + Math.imul(b >>> 8 & 255, w)) & 0xff00) | 0xff000000) >>> 0; };
  function sheet() {
    const W = Gfx.W, H = Gfx.H, fb = Gfx.fb, far = clamp(1 - q.sp * 1.22, 0, 1); let hy = 0;
    for (let y = 0; y < H; y++) {
      const py = (y + .5 - q.cy) / q.f, den = q.sp + py * q.cp; if (den < .006) { hy = y + 1; continue; } const t = q.h / den; if (t > 26000) { hy = y + 1; continue; } const r = t / q.f, fw = t * (q.cp - py * q.sp), p1 = py + 1 / q.f, fd = fw - q.h / (q.sp + p1 * q.cp) * (q.cp - p1 * q.sp), X = q.x + q.Fx * fw + q.Rx * r * (.5 - q.cx), Y = q.y + q.Fy * fw + q.Ry * r * (.5 - q.cx), dX = q.Rx * r, dY = q.Ry * r;
      fx = q.Fx * fd; fy = q.Fy * fd; const lo = Math.round(far * clamp((t - 500) / 9000, 0, 1) * (NH - 1)) * NC, lf = clamp(Math.log2(U0 / r) + .5 * Math.log2(den / Math.hypot(1, py)) - .24, 0, 6), l = Math.round(lf), e = lf - Math.floor(lf);
      if (e > .42 && e < .58) { const L = Math.floor(lf); fill(y, 0, W, L, X, Y, dX, dY, lo, -1); fill(y, 0, W, L + 1, X, Y, dX, dY, lo, (e - .42) / .16 * 256 | 0); } else fill(y, 0, W, l, X, Y, dX, dY, lo, -1);
      trail(y, X, Y, dX, dY, lo, r, Math.hypot(dY, fy));
    }
    if (hy > 0) heavens(hy, far);
  }
  function fill(y, x0, x1, l, X, Y, dX, dY, lo, th) { // th: how much of it to lay over what is there, of 256, or -1 for solid
    const W = Gfx.W, fb = Gfx.fb, m = lv[l], k = 1 / m.u, U = (m.a + X) * k, V = (m.v - Y) * k, dU = dX * k, dV = -dY * k, w = m.w, h = m.h, src = m.src, pw = m.pw, o = m.o; let a = x0, b = x1;
    const cut = (p, d, n) => { if (Math.abs(d) < 1e-9) { if (p < 0 || p >= n) b = a; return; } let s = -p / d, e = (n - p) / d; if (s > e) { const z = s; s = e; e = z; } a = Math.max(a, Math.ceil(s + 1e-6)); b = Math.min(b, Math.floor(e - 1e-6) + 1); }; const hu = soft * Math.min(1, Math.max(Math.abs(dU), Math.abs(fx * k))) / 2, hv = soft * Math.min(1, Math.max(Math.abs(dV), Math.abs(fy * k))) / 2, blur = hu + hv > .04, g = blur ? 1 : 0; cut(U - g, dU, w - 2 * g); cut(V - g, dV, h - 2 * g); if (b < a) b = a;
    if (l > 0) { if (th < 0) { if (a >= b) return fill(y, x0, x1, l - 1, X, Y, dX, dY, lo, th); if (a > x0) fill(y, x0, a, l - 1, X, Y, dX, dY, lo, th); if (b < x1) fill(y, b, x1, l - 1, X, Y, dX, dY, lo, th); } }
    else { const edge = (p, z) => { for (let x = p; x < z; x++) { const c = src[o + clamp(V + dV * x | 0, 0, h - 1) * pw + clamp(U + dU * x | 0, 0, w - 1)]; fb[y * W + x] = lut[lo + c]; } }; if (th < 0) { edge(x0, Math.min(a, x1)); edge(Math.max(b, a), x1); } }
    if (blur) {
      let u = U + dU * a, v = V + dV * a; const e = y * W + b, ku = 128 / Math.max(hu, .004), kv = 128 / Math.max(hv, .004);
      for (let d = y * W + a; d < e; d++, u += dU, v += dV) {
        const iu = u - hu | 0, iv = v - hv | 0, p = o + iv * pw + iu, A = src[p], B = src[p + 1], C = src[p + pw], D = src[p + pw + 1]; if (A === B && A === C && A === D) { fb[d] = th < 0 ? lut[lo + A] : mix(fb[d], lut[lo + A], th); continue; }
        let wx = (u + hu - iu - 1) * ku | 0, wy = (v + hv - iv - 1) * kv | 0; wx = wx < 0 ? 0 : wx > 256 ? 256 : wx; wy = wy < 0 ? 0 : wy > 256 ? 256 : wy; const t = A === B ? lut[lo + A] : mix(lut[lo + A], lut[lo + B], wx), m = C === D ? lut[lo + C] : mix(lut[lo + C], lut[lo + D], wx); const f = t === m ? t : mix(t, m, wy); fb[d] = th < 0 ? f : mix(fb[d], f, th);
      } return;
    }
    let u = (U + dU * a) * 65536 | 0, v = (V + dV * a) * 65536 | 0, d = y * W + a; const du = dU * 65536 | 0, dv = dV * 65536 | 0, e = y * W + b;
    if (th < 0) { if (dv === 0) { const row = o + clamp(v >> 16, 0, h - 1) * pw; for (; d < e; d++, u += du) fb[d] = lut[lo + src[row + (u >> 16)]]; } else for (; d < e; d++, u += du, v += dv) fb[d] = lut[lo + src[o + (v >> 16) * pw + (u >> 16)]]; }
    else for (; d < e; d++, u += du, v += dv) fb[d] = mix(fb[d], lut[lo + src[o + (v >> 16) * pw + (u >> 16)]], th);
  }
  /** The trail across one row: hedge, grass, blue shoulders, path and centre dashes, as spans of the row between two north addresses. */
  function trail(y, X, Y, dX, dY, lo, r, g) { // g: units of north per pixel, any direction
    if (soft > .02 && r > .8) { const W = Gfx.W, fb = Gfx.fb, w = 8.6 + 1.25 * r, out = w + 1.5 * r, B = r > 7 ? [[out, K.park[2]], [w, K.park[0]], [w * .42, K.white[0]]] : [[out, r > 1.6 ? K.park[2] : K.park[1]], [w, K.park[0]], [w * .52, K.blue[0]], [w * .37, K.pap[0]]], k = 1 / Math.max(g, 1e-6); let x0 = 0, x1 = W; if (Math.abs(dY) > 1e-7) { let u = (1800 - out - g - Y) / dY, v = (1800 + out + g - Y) / dY; if (u > v) { const z = u; u = v; v = z; } x0 = Math.max(0, Math.floor(u)); x1 = Math.min(W, Math.ceil(v) + 1); } else if (Math.abs(Y - 1800) > out + g) return;
      for (let x = x0, d = y * W + x0; x < x1; x++, d++) { const a = -X - dX * x; if (a < ENDA || a > ENDR) continue; const n = Math.abs(Y + dY * x - 1800); let c = fb[d]; for (const [h, i] of B) { const v = (h - n) * k + .5; if (v <= 0) break; c = v >= 1 ? lut[lo + i] : mix(c, lut[lo + i], v * 256 | 0); } fb[d] = c; } return; }
    const W = Gfx.W, fb = Gfx.fb, w = 8.6 + 1.25 * r, ink = r > .5 ? 1.5 * r : .7, cut = (p, d, a, b, s) => { if (Math.abs(d) < 1e-7) return p >= a && p <= b ? s : null; let u = (a - p) / d, v = (b - p) / d; if (u > v) { const z = u; u = v; v = z; } return [Math.max(s[0], u), Math.min(s[1], v)]; };
    const A = cut(-X, -dX, ENDA, ENDR, [0, W]); if (!A || A[0] >= A[1]) return; const band = (h, c, dash, on, c2) => { const s = cut(Y, dY, 1800 - h, 1800 + h, A); if (!s) return; let a = Math.max(0, Math.ceil(s[0] - .5)), b = Math.min(W, Math.floor(s[1] - .5) + 1); if (dash) { for (; a < b; a++) { const q = (-X - dX * a) / dash; if (q - Math.floor(q) < on) fb[y * W + a] = lut[lo + c]; else if (c2) fb[y * W + a] = lut[lo + c2]; } } else for (; a < b; a++) fb[y * W + a] = lut[lo + c]; };
    band(w + ink, r > 1.6 ? K.park[2] : K.park[1]); band(w, K.park[0]); if (r < 3) band(w * .84, K.park[2], 6.1, .78, K.park[1]); if (r < 3) band(w * .62, K.park[0]); if (r > 7) return band(w * .42, K.white[0]); band(w * .52, K.blue[0]); band(w * .37, K.pap[0]); if (r < 4) band(Math.max(.16, r * .5), K.gold[1], 11, .34);
  }
  function heavens(hy, k) { const W = Gfx.W, fb = Gfx.fb, C = sky.sky.map(Gfx.hex), n = Math.max(70, Gfx.H * .42); for (let y = 0; y < hy; y++) { const f = clamp(1 - (hy - y) / n, 0, .9999) * 5, i = f | 0, t = f - i, c = [0, 1, 2, 3].map(x => Gfx.pack(Gfx.mix3(C[i], C[Math.min(5, i + 1)], Math.min(1, Math.floor(t * 4 + (BAY[(y & 3) * 4 + x] + .5) / 16) / 4)))); for (let x = 0; x < W; x++) fb[y * W + x] = c[x & 3]; } void k; }

  // ---- paper cut-outs ---------------------------------------------------------------------------------------------------
  /** Draw a cut-out standing at x, y with its own width and height, so it can squash and stretch as it pops. */
  function stick(sp, x, y, sx, sy, lo, flip, clip) {
    if (!rough && (soft > .02 || sx !== sy || sx !== Math.round(sx))) return melt(sp, x, y, sx, sy, lo, flip, clip);
    const W = Gfx.W, H = Gfx.H, fb = Gfx.fb, dw = Math.round(sp.w * sx), dh = Math.round(sp.h * sy); if (dw < 1 || dh < 1) return; const x0 = Math.round(x - (flip ? sp.w - 1 - sp.ax : sp.ax) * sx), y0 = Math.round(y - sp.ay * sy), xa = Math.max(0, x0), xb = Math.min(W, x0 + dw), ya = Math.max(0, y0), yb = Math.min(H, y0 + dh), du = sp.w / dw, dv = sp.h / dh; if (xa >= xb) return;
    for (let j = ya; j < yb; j++) { const row = sp.o + ((j - y0 + .5) * dv | 0) * sp.pw; for (let i = xa, d = j * W + xa; i < xb; i++, d++) { let u = (i - x0 + .5) * du | 0; if (flip) u = sp.w - 1 - u; const c = sp.src[row + u]; if (c) fb[d] = lut[lo + c]; } }
  }
  const TX = new Int32Array(4096), TW = new Int32Array(4096), TN = new Int32Array(2048), TF = new Uint8Array(2048); // for each screen column: which texels it covers, and how much of each
  function melt(sp, x, y, sx, sy, lo, flip, clip = 9999) {
    const W = Gfx.W, H = Gfx.H, fb = Gfx.fb, x0 = x - (flip ? sp.w - sp.ax : sp.ax) * sx, y0 = y - sp.ay * sy, xa = Math.max(0, Math.floor(x0)), xb = Math.min(W, Math.ceil(x0 + sp.w * sx)), ya = Math.max(0, Math.floor(y0)), yb = Math.min(H, clip, Math.ceil(y0 + sp.h * sy)), du = 1 / sx, dv = 1 / sy, src = sp.src; if (xa >= xb || ya >= yb || sx < .03 || sy < .03) return; let nt = 0;
    for (let i = xa; i < xb; i++) { TN[i - xa] = nt; const u0 = Math.max(0, (i - x0) * du), u1 = Math.min(sp.w, (i + 1 - x0) * du); for (let u = u0 | 0; u < u1 && nt < 4090; u++) { const w = (Math.min(u1, u + 1) - Math.max(u0, u)) * sx * 256 + .5 | 0; if (w > 0) { TX[nt] = flip ? sp.w - 1 - u : u; TW[nt++] = w; } } TF[i - xa] = i >= x0 && i + 1 <= x0 + sp.w * sx && nt > TN[i - xa] ? 1 : 0; } TN[xb - xa] = nt;
    for (let j = ya; j < yb; j++) {
      const v0 = Math.max(0, (j - y0) * dv), v1 = Math.min(sp.h, (j + 1 - y0) * dv), va = v0 | 0, vb = Math.min(sp.h, Math.ceil(v1 - 1e-6)), whole = j >= y0 && j + 1 <= y0 + sp.h * sy && vb > va, r0 = sp.o + va * sp.pw, r1 = sp.o + (vb - 1) * sp.pw;
      for (let i = xa, d = j * W + xa; i < xb; i++, d++) {
        const t0 = TN[i - xa], t1 = TN[i - xa + 1]; if (whole && TF[i - xa] && !sp.fine) { const a = TX[t0], b = TX[t1 - 1], c = src[r0 + a]; if (c === src[r0 + b] && c === src[r1 + a] && c === src[r1 + b]) { if (c) fb[d] = lut[lo + c]; continue; } } let R = 0, G = 0, B = 0, A = 0; for (let v = va; v < vb; v++) { const wv = (Math.min(v1, v + 1) - Math.max(v0, v)) * sy, row = sp.o + v * sp.pw; for (let t = t0; t < t1; t++) { const c = src[row + TX[t]]; if (c) { const p = lut[lo + c], w = TW[t] * wv; A += w; R += (p & 255) * w; G += (p >>> 8 & 255) * w; B += (p >>> 16 & 255) * w; } } }
        if (A < 6) continue; if (A > 250) { A = 1 / A; fb[d] = (0xff000000 | (B * A & 255) << 16 | (G * A & 255) << 8 | R * A & 255) >>> 0; } else { const p = fb[d], z = 256 - A; fb[d] = (0xff000000 | ((B + (p >>> 16 & 255) * z) / 256 & 255) << 16 | ((G + (p >>> 8 & 255) * z) / 256 & 255) << 8 | (R + (p & 255) * z) / 256 & 255) >>> 0; }
      }
    }
  }
  const size = (fr, s) => { let b = fr[0]; for (const f of fr) if (f.ppf >= s * .80) b = f; return b; };
  const along = (P, d) => { // a point d units down a line of addresses
    for (let i = 0; i < P.length - 1; i++) { const l = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]); if (d <= l) return [lerp(P[i][0], P[i + 1][0], d / l), lerp(P[i][1], P[i + 1][1], d / l), P[i + 1][0] < P[i][0]]; d -= l; } return null; };
  const BLUE = [[5400, 4600], [4320, 4290], [3560, 3880], [3180, 2580], [2440, 1940], [2040, 1580], [1640, 1190], [650, 560], [330, 120], [320, -520], [420, -640], [1200, -705], [2600, -765], [4200, -825]], RED = [[1200, 6100], [1010, 4850], [950, 3650], [925, 2550], [660, 1650], [330, 1450], [20, 900], [20, -1850], [130, -2350], [250, -2900], [250, -5000]];
  // what stands where, and on which sixteenth of the tune it stands up. [name, a, n, step, size, frames a second]
  const PLACES = [['sears', 480, -330, 6], ['hancock', -170, 1060, 7], ['diamond', -290, -90, 8, .9], ['cobs', 40, 430, 8, .9], ['glassy', 290, 800, 7, .9], ['redslab', 800, 230, 9, .85], ['deco', 190, 40, 9, .85], ['lowrise', 640, -760, 10, .85], ['ferris', -620, 640, 10, .9, 7], ['light', -1500, 330, 11, .8], // the Loop is given a little elbow room
    ['ballpark', 1060, 3600, 11, 1], ['ballpark', 330, -3230, 12, 1], ['rex', -330, -1300, 12, .95], ['fount', -300, -560, 12, .75, 5], ['palms', 3650, 330, 13, .95], ['gator', 2960, 1240, 13, .95, 2.4], ['flag', 2620, 1130, 14, .8, 6], ['eagle', 3160, 2640, 12, .85], ['domes', 2220, 760, 14, .85], ['pizza', 1500, -760, 13, .8], ['turtle', 1050, 1420, 14, .8], ['goose', 520, 2280, 14, .85], ['gatec', 200, -2250, 13, .85], ['coyote', 1900, 1345, 14, .75], ['goat', 2205, 1905, 15, .72],
    ['boat', -1300, 2300, 10, .9], ['boat2', -640, 3300, 11, .9], ['boat', -2500, 1300, 11, .9], ['crib', -2300, 2600, 12, .95], ['serpent', -3000, 300, 13, 1.05, 2], ['tree', 5950, 1500, 12, 1], ['tank', 4700, 200, 13, 1.1], ['tank', 5700, 1950, 11, .9]];
  const STEPS = [...new Set(PLACES.map(p => p[3]))];
  const SKY = new Set('sears hancock diamond cobs glassy redslab deco lowrise eagle tank tree'.split(' ')); // what is left standing on the horizon at the end
  // where each tower stands in the race's own skyline: pixels from the middle of the screen, and how big. The paper ones end up exactly there.
  const END = { hancock: [-111, 1.28], deco: [-94, .95], redslab: [-84, 1.05], glassy: [-21, 1.33], cobs: [-4, 1.02], diamond: [13, 1.2], lowrise: [50, 1.3], sears: [113, 1.35] };
  const FRONT = Object.keys(END).sort((a, b) => END[a][0] - END[b][0]), JUMP = 6.62; // heading west the Loop is behind you, so the skyline gets up again in front, the way it stands there all through the race
  const HOP = [['SPAULDING', 3300], ['CALIFORNIA', 2800], ['WESTERN', 2400], ['DAMEN', 2000]], HOODS = [['LOGAN SQUARE', 3160, 2800, 0], ['HUMBOLDT PARK', 3000, 905, 0], ['BUCKTOWN', 2440, 2560, 0], ['WICKER PARK', 1900, 1345, 0]];
  const BARE = [[[[1230, 1360], [1430, 1690], [1800, 2060]], 27], [[[1480, 1190], [1330, 1700], [1540, 1900], [1800, 2130]], 34], [[[1050, 1340], [1620, 2010]], 15]]; // no paper houses on the Kennedy, in the river, or on Elston
  const bare = (a, n) => BARE.some(([P, w]) => P.some(([x, y], i) => { if (!i) return false; const [u, v] = P[i - 1], dx = x - u, dy = y - v, t = clamp(((a - u) * dx + (n - v) * dy) / (dx * dx + dy * dy), 0, 1); return Math.hypot(a - u - dx * t, n - v - dy * t) < w; }));
  let seed = 7; const rnd = () => { seed = Math.imul(seed ^ seed >>> 15, 1 | seed); seed ^= seed + Math.imul(seed ^ seed >>> 7, 61 | seed); return ((seed ^ seed >>> 14) >>> 0) / 4294967296; };
  /** The neighbourhood you land in: a paper house for every lot printed on the sheet near the trailhead, trees along the bank and in the park. */
  const yard = (a, v) => E ? Math.hypot(a - 3783, v - 1803) < 37 || a > 3752 && Math.abs(v - 1804) < 48 : Math.hypot(a - 1642, v - 1820) < 38 || a > 1604 && a < 1694 && v > 1764 && v < 1862;
  function street() {
    blocks = []; seed = E ? 11 : 23; const a0 = E ? 3752 : 1598, d = E ? -1 : 1, wave = (a, v) => 5.98 + Math.hypot(a - a0, (v - 1800) * .8) / 430, put = (n, f, a, v, k, at = wave(a, v) + rnd() * .08) => blocks.push({ n, f, a, v, k, at });
    for (let c = -2; c < 7; c++) for (const sd of [13, 37]) { const a = (E ? 3700 - c * 50 : 1600 + c * 50) + sd; if ((a - a0) * d < 2 && c > -1) continue; for (let n = 1600; n < 2000; n += 100) for (let j = 0; j < 8; j++) { const v = n + 13 + j * 9.7 + 3.4, off = Math.abs(v - 1800); if (off < 12.2 || off > 118 || (a - a0) * d < 2 && off < (v > 1800 ? E ? 54 : 40 : E ? 46 : 40) || bare(a, v) || yard(a, v)) continue; const f = rnd() * 5 | 0; put('house', f, a, v, .60 + rnd() * .06); if (rnd() < .045) put('tank', 0, a + 6, v, .62); } }
    for (const sd of [-1, 1]) for (let a = E ? 5 : 58; a < 330; a += 5.2 + rnd() * 3.4) put('tree', rnd() < .2 ? 1 : E && rnd() < .5 ? 2 : 0, a0 + d * a, 1800 + sd * (8 + rnd() * 2), .36 + rnd() * .12);
    if (E) for (let i = 0; i < 60; i++) { const a = a0 - d * (5 + rnd() * 138), v = 1762 + rnd() * 84, t = Math.abs(a - a0), path = t < 25 ? 1800 : t < 84 ? 1800 + (t - 25) * .45 : 1828; if (yard(a, v) || Math.abs(v - path) < 9 || Math.abs(v - 1800) < 10 && t < 44) continue; put('tree', i % 6 === 0 ? 1 : i % 4 === 0 ? 2 : 0, a, v, .40 + rnd() * .16); }
    else for (let i = 0; i < 9; i++) put('tree', i % 4 === 2 ? 1 : 0, 1606 + rnd(), 1752 + i * 14 + rnd() * 3, .32 + rnd() * .08); // down the walk on Ashland, never on the Kennedy
    if (!E) { blocks = blocks.filter(b => b.n === 'tree' && Math.abs(b.v - 1800) < 13 || Math.abs(b.a - 1728) > 17 || Math.abs(b.v - 1838) > 22); put('mary', 0, 1728, 1836, .84); }
    else { blocks = blocks.filter(b => b.n === 'tree' && Math.abs(b.v - 1800) < 13 || Math.abs(b.a - 3722) > 24 || Math.abs(b.v - 1840) > 24); put('ymca', 0, 3722, 1834, .84); } // the Y, right by the trailhead
    put('arch', E ? 0 : 1, E ? 3738 : 1656, 1800, .42, 5.9);
  }

  // ---- before the drop ---------------------------------------------------------------------------------------------------------
  let quiet = false; // on the title screen it plays without a sound
  function start(dir, from = 0, hush = false) {
    quiet = hush; T = from; held = null; load = 0; tired = false; E = dir === 'E'; api.done = false; said = from; lv = []; for (const m of LATE.maps) if (!m.d || m.d === (E ? 'E' : 'W')) { const s = S[m.n][0][0]; lv[m.l] = { src: s.src, pw: s.pw, o: s.o, w: s.w, h: s.h, u: m.u, a: m.a, v: m.v }; } flat = null; light(0); street(); for (const f of [...S.mp_arch, ...S.mp_ymca]) for (const q of f) q.fine = true; /* lettering: every pixel counts */
    cast = PLACES.map(([n, a, v, st, s, fps]) => ({ n, f: n === 'ballpark' && v < 0 ? 1 : 0, a, v, at: (st + 2) * .12, s: s || 1, fps, city: SKY.has(n) })); for (let i = 0, h = LATE.huts; i < h.length; i += 3) if (!PLACES.some(p => Math.abs(p[1] - h[i]) < 240 && h[i + 1] - p[2] > -200 && h[i + 1] - p[2] < 430)) cast.push({ n: 'hut', f: h[i + 2], a: h[i], v: h[i + 1], at: .95 + (7000 - h[i] - h[i + 1] * .4) / 12500, s: 1, hut: 1, thin: h[i + 1] > 2650 && i % 6 }); clouds = []; for (let i = 0; i < 7; i++) clouds.push([(i % 2 ? 1 : -1) * (.35 + rnd() * .6), rnd() * .9 - .3, i % 3, 5.0 + i * .17]);
  }
  let clouds = [], roof = new Int16Array(1);
  function shot() { // where the lens is at this moment
    const W = Gfx.W, H = Gfx.H, port = H > W * .68, f = port ? clamp(W * .76, 160, 215) : H * .72, r0 = port ? Math.max(U0, 5148 / W) : Math.min(U0, 11800 / W), a0 = port ? 3990 - W / 2 * r0 : 1560, n0 = port ? 1240 : 1420;
    const r1 = 2138 / (W * (port ? .85 : .60)), a1 = 2674, n1 = port ? 1870 : 1790, p1 = 57 * DEG, g = ss(1.95, 3.05, T), z = clamp((T - 4.95) / (DUR - .15 - 4.95), 0, 1), zz = z * z * (3 - 2 * z), G = LAND[E ? 'E' : 'W'], pe = 35.3 * DEG, De = G.h / Math.sin(pe), eth = G.th * DEG, aE = G.a - Math.sin(eth) * De * Math.cos(pe), nE = G.n + Math.cos(eth) * De * Math.cos(pe);
    let D = Math.exp(lerp(Math.log(r0 * f), Math.log(r1 * f), g)), ph = lerp(90 * DEG, p1, ss(2.0, 3.2, T)), a = 0, n = 0, th = 0; const rN = D / f; { const k = (r0 - rN) / (r0 - r1 || 1); a = lerp(a0, a1, k); n = lerp(n0, n1, k); }
    if (z > 0) { const D1 = r1 * f, zD = Math.pow(z, 1.25), e = zD * zD * (3 - 2 * zD), k = Math.pow(1 - ss(0, .86, z), 1.1); D = Math.exp(lerp(Math.log(D1), Math.log(De), e)); a = aE + (a1 - aE) * (D / D1) * k; n = nE + (n1 - nE) * (D / D1) * k; th = eth * ss(.10, .82, z); ph = lerp(p1, pe, ss(.30, 1, z)); } void zz;
    lens(a, n, D, ph, th); return { r0, port, z };
  }

  // ---- shaken open: four panels, or six on a wide screen, folded like an accordion ---------------------------------------------
  function unfold(p) {
    const W = Gfx.W, H = Gfx.H, fb = Gfx.fb, n = H > W * .68 ? 4 : 6, th = (1 - p) * 83 * DEG, co = Math.cos(th), sn = Math.sin(th), M = 12, wf = W + 2 * M, pw = wf / n * co, xl = (W - wf * co) / 2, lift = Math.round((1 - clamp(p * 3.4, 0, 1)) * H * .6);
    for (let x = 0; x < W; x++) {
      const t = (x + .5 - xl) / pw, i = Math.floor(t), u = t - i, on = t >= 0 && t < n, s = 1 + .12 * Math.abs(sn) * ((i & 1 ? 1 - u : u) * 2 - 1), mx = Math.floor((i + u) * wf / n) - M, k = i & 1 ? 256 * (1 - .36 * Math.max(0, sn) + .1 * Math.max(0, -sn)) | 0 : 256 * (1 + .05 * sn) | 0;
      for (let y = 0, d = x; y < H; y++, d += W) {
        const my = on ? Math.floor((y - lift - H / 2) / s + H / 2) : -999; if (my < -M || my >= H + M) { fb[d] = (x + y) % 22 < 11 ? 0xff5c3a1c : 0xff643f1f; continue; }
        let c = mx < 0 || mx >= W || my < 0 || my >= H ? (mx === -1 || mx === W || my === -1 || my === H ? 0xff38181d : 0xffdef7ff) : flat[my * W + mx]; if (k !== 256) { const a = Math.min(255, (c & 255) * k >> 8), b = Math.min(255, (c >> 8 & 255) * k >> 8), e = Math.min(255, (c >> 16 & 255) * k >> 8); c = (0xff000000 | e << 16 | b << 8 | a) >>> 0; } fb[d] = c;
      }
    }
  }
  function creases(r0, k) { // the folds never quite come out
    if (k <= 0) return; const W = Gfx.W, H = Gfx.H, fb = Gfx.fb, n = H > W * .68 ? 4 : 6, wf = W + 24, a0 = H > W * .68 ? 3990 - W / 2 * r0 : 1560; for (let j = 1; j < n; j++) { const a = a0 + W / 2 * r0 - (j * wf / n - 12) * r0, p = see(a, 9000), t = see(a, -7000); if (!p || !t) continue; for (let y = 0; y < H; y++) { const u = (y - p.y) / (t.y - p.y || 1), x = Math.round(p.x + (t.x - p.x) * u); if (x > 0 && x < W && BAY[(y & 3) * 4 + (x & 3)] < k * 13) { const d = y * W + x; Gfx.add(d, 26, 26, 24); fb[d - 1] = ((fb[d - 1] >>> 1 & 0x7f7f7f) + (fb[d - 1] >>> 2 & 0x3f3f3f) + (fb[d - 1] >>> 3 & 0x1f1f1f) | 0xff000000) >>> 0; } } }
  }

  // ---- lettering and markers ------------------------------------------------------------------------------------------------------
  const PAPER = UI.RGB('#fff3cf'), C = UI.C, plate = (t, x, y, st, c0, c1) => { const w = Gfx.width(st, t) + 7, h = (st[0] === 't' ? 10 : 5) + 5, X = clamp(Math.round(x - w / 2), 2, Gfx.W - w - 2); UI.box(X, y, w, h, c0, c1); Gfx.text(st, t, X + w / 2 + .5, y + (st[0] === 't' ? 2 : 3), .5); };
  function ribbon(t, cx, y, p, st) { // a banner that unrolls from the middle
    const w0 = Gfx.width(st, t) + 18, w = Math.round(w0 * p), x = Math.round(cx - w / 2), h = 22, red = UI.RGB('#e2343c'), dk = UI.RGB('#a81d38'), lt = UI.RGB('#ff7a6c'); if (w < 4) return;
    if (p > .7) for (const sd of [-1, 1]) { const e = Math.round(13 * (p - .7) / .3), X = sd < 0 ? x - e : x + w; Gfx.rect(X - 1, y + 4, e + 2, h + 1, C.ink); Gfx.rect(X, y + 5, e, h - 1, dk); for (let i = 0; i < 6 && i < e; i++) { const Y = y + 5 + (h - 1) / 2; Gfx.rect(sd < 0 ? X - 1 + i : X + e - i, Y - (5 - i) - 1, 1, 2 * (5 - i) + 2, i ? C.ink : C.ink); } }
    Gfx.rect(x - 1, y - 1, w + 2, h + 2, C.ink); Gfx.rect(x, y, w, h, red); Gfx.rect(x, y, w, 2, lt); Gfx.rect(x, y + h - 2, w, 2, dk); if (p >= 1) Gfx.text(st, t, cx, y + (h - (st === 'h' ? 15 : 10)) / 2, .5);
  }
  function route(aFrom, aTo, k, w = 2) { const A = see(aFrom, 1800), B = see(aTo, 1800); if (!A || !B) return; const n = Math.max(1, Math.ceil(Math.hypot(B.x - A.x, B.y - A.y))); if (n > 900) return; for (let pass = 0; pass < 2; pass++) for (let i = 0; i <= n; i++) { const x = lerp(A.x, B.x, i / n), y = lerp(A.y, B.y, i / n); if (k < 1 && BAY[(Math.round(y) & 3) * 4 + (Math.round(x) & 3)] >= k * 16) continue; if (!pass) Gfx.rect(x - w - 1, y - w - 1, 2 * w + 3, 2 * w + 3, C.ink); else Gfx.rect(x - w, y - w, 2 * w + 1, 2 * w + 1, ((i - T * 46) % 14 + 14) % 14 < 5 ? C.white : C.yel); } }

  // ---- one frame of it --------------------------------------------------------------------------------------------------------------------
  const cue = (t, fn) => { if (!quiet && said < t && T >= t) fn(); };
  let held = null, heldW = 0, heldRough = false, began = 0, load = 0, tired = false; // tired: a phone that cannot keep up gets hard pixels instead of a slow show
  function frame(dt) {
    began = performance.now();
    T += dt; const beat = quiet ? 0 : Snd.clock('fly'); if (beat) T += Math.max((beat - T) * .2, -dt * .5); /* the band sets the pace, not the frame rate */ const W = Gfx.W, H = Gfx.H, o = shot(), port = o.port, z = o.z, dr = E ? 1 : -1, aS = E ? 3742 : 1650, aF = E ? 1648 : 3742; cue(.02, () => Snd.play('paper', .9)); cue(5.15, () => Snd.play('whoosh', .8, .45));
    rough = tired || T > DUR - .42; soft = rough ? 0 : ss(1.95, 2.1, T); if (z > .25) light(ss(.3, .95, z)); if (T < .86) { if (!flat || flatW !== W || flat.length !== W * H) { sheet(); flat = new Uint32Array(Gfx.fb); flatW = W; } const p = T / .86; unfold(clamp(p < .72 ? 1.04 * Math.sin(p / .72 * 1.5708) : 1.04 - .04 * ss(.72, 1, p), .02, 1.04)); if (T > .5) banner(port); said = T; return done(); }
    // twice the lens hangs still, and then the sheet under it need not be drawn again
    if (T < 1.95 && flat && flatW === W && flat.length === W * H) Gfx.fb.set(flat); else if (T > 3.22 && T < 4.93) { if (held && heldW === W && held.length === W * H && !rough === !heldRough) Gfx.fb.set(held); else { sheet(); held = new Uint32Array(Gfx.fb); heldW = W; heldRough = rough; } } else { held = null; sheet(); }
    creases(o.r0, 1 - ss(2.6, 4, T));
    for (const st of STEPS) cue((st + 2) * .12, () => Snd.play('pop', .36, .8 + (st - 6) * .07)); // one pop per beat, however many stand up on it
    // everything standing, far to near
    const list = []; for (const b of cast) { const end = END[b.n]; if (!E && end && T > 6.2) { const p = (T - JUMP - FRONT.indexOf(b.n) * .05) / .32; if (p > 0) list.push({ z: 9e4, x: q.cx + end[0] + LAND.W.sky, y: q.cy - q.f * q.sp / q.cp + 3, b, s: end[1], p: back(p) }); continue; } let p = Math.min((T - b.at) / .34, end || b.city ? 9 : (6.35 - T) / .3); if (b.hut && b.thin) p = Math.min(p, (2.6 - T) / .3); if (p <= 0) continue; const v = see(b.a, b.v); if (!v) continue; const r = v.z / q.f; let s = b.s * Math.pow(o.r0 / r, .40) * Math.min(1, U0 / o.r0 * 1.12); if (end && T > 6.2) { const m = ss(6.25, 7.1, T); v.x = lerp(v.x, q.cx + end[0] + LAND[E ? 'E' : 'W'].sky, m); v.y = lerp(v.y, q.cy - q.f * q.sp / q.cp + 3, m); s = lerp(s, end[1], m); v.z = lerp(v.z, 9e4, m); } list.push({ z: v.z, x: v.x, y: v.y, b, s, p: back(p) }); }
    { const d = ((T + 2) * 900) % 9000, m = along(BLUE, d); if (m && T > 1) { const v = see(m[0], m[1]); if (v) list.push({ z: v.z, x: v.x, y: v.y, b: { n: 'lcar', f: 0 }, s: .62 * Math.pow(o.r0 / (v.z / q.f), .4), p: 1, flat: 1 }); } const m2 = along(RED, ((T + 1.2) * 800) % 11000); if (m2 && T > 1) { const v = see(m2[0], m2[1]); if (v) list.push({ z: v.z, x: v.x, y: v.y, b: { n: 'lcar', f: 1 }, s: .62 * Math.pow(o.r0 / (v.z / q.f), .4), p: 1, flat: 1 }); } }
    if (z > 0) for (let i = 0; i < 6; i++) cue(6.0 + i * .12, () => Snd.play('pop', .26, 1 + i * .09)); if (!E) for (let i = 0; i < 4; i++) cue(JUMP + .1 + i * .12, () => Snd.play('pop', .3, 1.35 + i * .1)); if (z > 0) for (const b of blocks) { const p = (T - b.at) / .3; if (p <= 0) continue; const v = see(b.a, b.v); if (!v || v.z < 4) continue; const s = b.k * q.f / v.z; if (s < .12) continue; list.push({ z: v.z, x: v.x, y: v.y, b, s, p: back(p) }); }
    if (T > .9 && T < 3.1 && !quiet) list.push({ z: 9e9, x: port ? 27 : 34, y: H - (port ? 34 : 14) + ss(2.1, 2.9, T) * 90, b: { n: 'rose', f: 0 }, s: 1, p: back((T - .9) / .34), flat: 1 });
    list.sort((a, b) => a.y - b.y || b.z - a.z); const far = clamp(1 - q.sp * 1.22, 0, 1), route0 = T > 2.6 && T < 5.7, p2 = ss(2.7, 4.7, T), aN = lerp(aS, aF, p2); if (route0) route(aS, aN, 1 - ss(5.1, 5.6, T)); else if (T > 1.44 && T < 2.6 && (T / .12 | 0) & 1) route(aS, aF, 1, 1);
    if (roof.length !== W) roof = new Int16Array(W); roof.fill(H + 40);
    for (let i = list.length - 1; i >= 0; i--) { // near to far: a house hides whatever stands behind it from its eaves down, so that part is never drawn
      const m = list[i], b = m.b, fr = S['mp_' + b.n], f = b.fps ? (T * b.fps | 0) % fr.length : b.f % fr.length, sp = m.sp = size(fr[f], b.n === 'arch' || b.n === 'ymca' ? 4 : m.s); m.sy = m.s / sp.ppf * m.p; m.sx = m.s / sp.ppf * (1 + (1 - m.p) * .45); if (!b.k) continue;
      const w = sp.w * m.sx, x0 = m.x - sp.ax * m.sx, a = Math.max(0, Math.floor(x0)), e = Math.min(W, Math.ceil(x0 + w)); let c = -99; for (let x = a; x < e; x++) if (roof[x] > c) c = roof[x]; m.clip = c; if (b.n === 'house') { const t = Math.ceil(m.y - sp.ay * m.sy + sp.h * m.sy * .34); for (let x = Math.max(0, Math.ceil(x0 + w * .16)), q = Math.min(W, Math.floor(x0 + w * .8)); x < q; x++) if (t < roof[x]) roof[x] = t; }
    }
    for (const m of list) { const b = m.b, sp = m.sp, sx = m.sx, sy = m.sy; if (m.clip <= m.y - sp.ay * sy) continue; const lo = Math.round(far * clamp((m.z - 500) / 9000, 0, 1) * (NH - 1) * .8) * NC, bob = /boat|serpent/.test(b.n) ? Math.sin(T * 3 + b.a) * 1.2 : 0; if (m.x < -140 || m.x > W + 140) continue; if (!m.flat && !/boat|crib|serpent|gator|light/.test(b.n) && (!b.hut || m.s > 1.05)) Gfx.shadow(m.x + 2 * m.s, m.y, sp.w * sx * .52, Math.max(1.4, 2.6 * m.s)); stick(sp, m.x, m.y + bob, sx, sy, lo, b.n === 'goose', m.clip); }
    // checkpoints drop in as the marker goes by, on the bells
    const hold = 1 - ss(5.5, 5.8, T); if (T > 2.2 && hold > 0) {
      const pin = (a, k, on, t, st, up) => { const v = see(a, 1800); if (!v || on <= 0) return; const e = clamp(on, 0, 1), fall = (1 - e) * (1 - e) * 46 - Math.abs(Math.sin(e * 6.28)) * (1 - e) * 10, fr = S.mp_pin[k], sp = size(fr, 1.15); Gfx.shadow(v.x, v.y, 5, 2); stick(sp, v.x, v.y - fall, 1.15 / sp.ppf, 1.15 / sp.ppf, 0, false); if (on > .9) plate(t, v.x, Math.round(v.y) + (up > 0 ? -26 - up : 6), st, k ? C.teal : C.red, C.white); };
      if (hold === 1 || (T * 24 | 0) & 1) { pin(aS, 0, (T - 2.25) / .3, 'START', 'tp', E ? 11 : 26); HOP.forEach(([t, a], i) => { const at = (E ? 3742 - a : a - 1608) / 2136, tm = 2.7 + inv(at) * 2; pin(a, 1, (T - tm + (E ? .24 : .16)) / .26, t, 'sp', i & 1 ? 8 : 0); }); pin(aF, 0, (T - 4.62) / .26, 'FINISH', 'tp', E ? 26 : 11); }
      if (T > 2.9 && hold === 1) HOODS.forEach(([t, a, n, side], i) => { if (T < 2.9 + i * .14) return; const v = see(a, n), w = Gfx.width('s', t); if (v && v.x > 10 && v.x < W - 10 && v.y < H - 20) plate(t, v.x, Math.round(v.y) + 3, 'sk', PAPER, C.ink); void w; void side; });
      if (p2 > 0 && p2 < 1) { const v = see(aN, 1800), who = Game.save.opt.runner === 2 ? 'cycle' : 'shoe', sp = size(S['mp_' + who][(T * 11 | 0) % 2], 1.25); if (v) { stick(sp, v.x, v.y - 5 - Math.abs(Math.sin(T * 15)) * (who === 'shoe' ? 5 : 1), 1.25 / sp.ppf, 1.25 / sp.ppf, 0, !E); } }
    }
    if (T > 1.1 && T < 4) { const u = (T - 1.1) / 2.3, a = lerp(-1700, 5200, u), n = lerp(2150, 5000, u), g = see(a, n), v = see(a, n, 420); if (g && v) { Gfx.shadow(g.x, g.y, 11, 3); const sp = size(S.mp_plane[0], 1.1); stick(sp, v.x, v.y, 1.1 / sp.ppf, 1.1 / sp.ppf, 0, true); } } // on its way to O'Hare
    // clouds go by on the way down
    for (const [cx, cy, f, at] of clouds) { const t = (T - at) / 1.0; if (t <= 0 || t >= 1) continue; const s = .5 + t * t * 4.6, sp = size(S.mp_cloud[f], s); stick(sp, W / 2 + cx * W * (.30 + t * t * 1.15), H * (.46 + cy * .4) + cy * H * t * t * .9, s / sp.ppf, s / sp.ppf, 0, cx < 0); }
    banner(port); said = T; done();
  }
  const inv = y => { let a = 0, b = 1; for (let i = 0; i < 18; i++) { const m = (a + b) / 2; if (ease(m) < y) a = m; else b = m; } return (a + b) / 2; };
  function banner(port) { // the one place that owns up to the other name
    const W = Gfx.W, k = clamp((T - .5) / .32, 0, 1) * (1 - (port ? ss(5.0, 5.3, T) : ss(3.1, 3.4, T))); if (k <= 0) return; const y = port ? Math.round(Gfx.H * .035) : 8, st = Gfx.fit(['h', 'ty'], 'BLOOMINGDALE TRAIL', W - 48); ribbon('BLOOMINGDALE TRAIL', W / 2, y, k < 1 ? 1 - Math.pow(1 - k, 3) : 1, st); if (k === 1 && T > .95) { const a = 'AKA THE 606', b = '2.7 MILES, ONE STORY UP', w = Math.max(Gfx.width('tk', a), Gfx.width('sk', b)) + 14, two = T > 1.2; UI.box(W / 2 - w / 2, y + 25, w, two ? 25 : 15, UI.RGB('#fff7de'), C.ink); Gfx.text('tk', a, W / 2 + .5, y + 28, .5); if (two) Gfx.text('sk', b, W / 2 + .5, y + 41, .5); }
  }
  function done() { load += (performance.now() - began - load) * .12; if (load > 19) tired = true; mosaic(ss(DUR - .5, DUR, T)); if (T >= DUR) api.done = true; return T / DUR; }

  /** Blocky dissolve, k in 0..1 is how chunky the picture gets. */
  function mosaic(k) { const n = Math.round(1 + k * 17); if (n < 2) return; const W = Gfx.W, H = Gfx.H, fb = Gfx.fb; for (let y = 0; y < H; y += n) for (let x = 0; x < W; x += n) { const c0 = fb[Math.min(H - 1, y + (n >> 1)) * W + Math.min(W - 1, x + (n >> 1))], x1 = Math.min(W, x + n), y1 = Math.min(H, y + n); for (let j = y; j < y1; j++) fb.fill(c0, j * W + x, j * W + x1); } }
  const api = { prep, start, frame, mosaic, DUR, done: false, get ready() { return ready; }, get t() { return T; }, skip() { T = Math.max(T, DUR); api.done = true; } };
  return api;
})();
