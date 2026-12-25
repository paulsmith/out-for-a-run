'use strict';
// The Blue Line. Just west of Milwaukee Avenue the L really does cut across the trail at about forty degrees, on riveted legs, with open sky and a parking lot
// for neighbors. So it is laid out along a line of its own and drawn a slice at a time, one for every piece of trail, far to near, like everything else here.
// The angle, the steel and the surroundings are the real ones. The size is not: it is about twice what a tape measure would say, because that is how it feels.
const El = (() => {
  const { S, ix, clamp, NF } = Gfx, SL = Course.SL, CU = .634, SU = .7733; // the line's own direction: this much across, this much ahead
  // feet, above the path where they are up in the air: half the width of the structure, foot and head of the girder, top of rail; the middle of each track and half a car
  const HW = 21.4, LO = 26, HI = 37, HAND = 4, RAIL = 37, TRK = 10.4, WIDE = 10.2, CAR = 105.6, GAP = 3.4, CARS = 8, LEN = CARS * (CAR + GAP) - GAP, TALL = 26.84, FOOT = 25, BAY = 48;
  const LAST = 17; // seconds, from the first train's lamps showing in the haze to the second one's going out in it
  let C = null, L = null, cam = null, K = null, z0 = 0, Y0 = 0, oc = 0, sl = 0, T = [], clock = null, flown = false;
  const hash = n => { n = Math.imul(n ^ n >>> 15, 0x2c1b3c6d); n = Math.imul(n ^ n >>> 12, 0x297a2d39); return ((n ^ n >>> 15) >>> 0) / 4294967296; };
  /** Where the trains are, t seconds in. The one on the far track is coming at you; the one on the near track comes over your shoulder and leaves you behind. */
  const trains = t => { const far = 600 - 196 * t, near = -760 + 168 * t; return [{ q: TRK, lo: far, hi: far + LEN, f: 0, art: 3 }, { q: -TRK, lo: near - LEN, hi: near, f: 1, art: 4 }]; };
  const at = (u, q) => [CU * u - SU * q, SU * u + CU * q], xOf = (v, q) => (CU * v - q) / SU;

  // ---- laying it out -----------------------------------------------------------------------------------------------------------
  const ADDR = 2250;
  /** Clear the block and set it again the way it is: east is ahead here, whichever way the run will go. */
  function lay(c, at0, put, wall, r) {
    const a = at0(2296), b = at0(2223), mid = at0(ADDR), old = !!c.old, W = old || c.dir === 'E'; // the old line comes by here in the winters of 1977 to 1990
    for (let s = a; s <= b; s++) { c.bld[s] = []; c.row[s] = []; c.wal[s] = c.wal[s].filter(w => w.edge && !w.lift).map(w => old ? w : { ...w, tex: 'railp', h: 4.2, p: 8, art: undefined }); c.obj[s] = c.obj[s].filter(o => o.n !== 'lgird' && !(old && /^(pole|stack|tank)$/.test(o.n)) && !(o.tree && (o.y || s > at0(2284) && s < at0(2230) && !/^(daff|grass|cone|susan|sage|bush)/.test(o.n)))); if (s > a + 1 && s < b - 1) { const q = Course.WEST - (s - Course.PAD); c.low[s] = q > 2266 || q > 2250 && q < 2253 || q < 2228 ? 0 : 4; } } // two parking lots with a strip of grass between them
    const add = (addr, side, kit, o) => { const k = Course.KIT[kit], q = at0(addr); c.bld[q].push({ side, a: q, b: q + (o.n || k.n), ...k, ...o }); return c.bld[q][c.bld[q].length - 1]; };
    // north: the little brick building that feeds the L its current, then nothing but a street and a lot until the corner block by Milwaukee
    { const w = add(2294, -1, 'blank', { n: 15, x: 30, w: 34, h: 34 }); if (!old) wall(w.a + 4, w.a + 11, -1, 'f_watts', w.x - .2, 31, 0, { a: 1, street: 1, lift: w.h - 32.2, p: 7 * SL }); }
    add(2241, -1, 'flat2', { x: 33, n: 8, h: 31 }); add(2232, -1, 'flat2', { x: 33, n: 8, h: 31 }); // nothing on this block is taller than the tracks, so nothing ever gets in front of the train
    // south: three-story rowhouses that step back from the trail, then trees, parked cars and a one-story clinic
    [[2294, 30], [2284, 35], [2274, 41]].forEach(([q, x]) => add(q, 1, old ? 'cott' : 'mod', old ? { x, n: 8 } : { x, h: 31, n: 9 })); add(2264, 1, 'bow', { x: 104, h: 20, n: 12 });
    if (!old) { const w = c.bld[at0(2284)].find(q => q.side > 0); wall(w.a + 1, w.a + 8, 1, 'f_monarch', w.x - .2, 29, 0, { a: 1, street: 1, lift: .4, p: 7 * SL }); }
    const t = W ? { oak: 'oak_w', low: 'bush_w', serv: 'serv_w' } : { oak: 'oak', low: 'bush', serv: 'serv_b' }, tree = (addr, n, x, y, k) => put(at0(addr), { n: t[n], f: r() * S[t[n]].length | 0, x, k, tree: 1, flip: r() < .5, ...(y ? { y } : {}) });
    for (const [q, n, x, y, k] of [[2268, 'oak', 46, 1, 1.05], [2266, 'oak', -62, 1, 1.1], [2262, 'oak', 66, 1, 1.0], [2246, 'low', -30, 1, 1.5], [2238, 'oak', 36, 1, .95], [2232, 'oak', 52, 1, 1.05], [2229, 'oak', 34, 1, 1.0], [2276, 'serv', -17.5, 0, .9], [2272, 'serv', 17.6, 0, .85], [2234, 'serv', 17.4, 0, .9]]) tree(q, n, x, y, k);
    for (const [q, n, x, f] of [[2261, 'suv', -46, 1], [2259, 'sedan', -72, 0], [2254, 'taxi', -52, 0], [2257, 'van', 50, 0], [2255, 'sedan', 72, 1], [2247, 'pickup', 58, 1], [2246, 'sedan', 80, 0], [2241, 'suv', 40, 0], [2239, 'sedan', 62, 1]]) put(at0(q), { n: old ? { suv: 'sev', van: 'sev', pickup: 'auto', taxi: 'auto2' }[n] || 'auto3' : n, f: 0, x, y: 1, flip: !!f, sided: 1 });
    c.over = { s0: mid - 4, s1: mid + 5 };
  }
  /** Once the run points the right way: stand the line up, and take away whatever it would have to go through. */
  function site(c) {
    const s0 = (c.over.s0 + c.over.s1 - 1) / 2, z = s0 * SL, legs = [], rods = [], rod = (x0, v0, y0, x1, v1, y1, w, k = 0) => rods.push(v0 <= v1 ? { x0, v0, y0, x1, v1, y1, w, k } : { x0: x1, v0: v1, y0: y1, x1: x0, v1: v0, y1: y0, w, k });
    for (const side of [-1, 1]) for (let i = 0; i < 10; i++) {
      const x = side * (FOOT + BAY * i), vn = (SU * x - HW) / CU, vf = (SU * x + HW) / CU, far = i > 5; if (Math.abs(vn) > 560) continue; legs.push({ x, v: vn, i, near: 1 }, { x, v: vf, i });
      rod(x, vn, LO - 1.9, x, vf, LO - 1.9, 3.6, 2); // the cross girder that carries the track from leg to leg
      if (!far) { rod(x, vn, -6, x, vf, LO - 5, 1.5); rod(x, vf, -6, x, vn, LO - 5, 1.5, 1); }
      for (const [v, q] of [[vn, -HW], [vf, HW]]) for (const d of [-1, 1]) { if (i > 3) continue; const u = CU * x + SU * v, [x2, v2] = at(u + d * 8.5, q); rod(x, v, LO - 9.5, x2, v2, LO - .6, 1.4, d < 0 ? 0 : 1); } // knees
      if (i % 2 && i < 8) for (const [v, q] of [[vn, -HW], [vf, HW]]) { const x2 = side * (FOOT + BAY * (i + 1)), v2 = (SU * x2 + q) / CU; rod(x, v, -5, x2, v2, LO - 3, 1.4); rod(x, v, LO - 3, x2, v2, -5, 1.4, 1); } // every other pair of legs is braced into a tower
    }
    const file = (list, lo, hi) => { const m = []; for (const q of list) for (let s = Math.max(0, Math.floor((z + lo(q)) / SL)); s <= Math.min(c.N, Math.floor((z + hi(q)) / SL)); s++) (m[s] || (m[s] = [])).push(q); return m; }; // by the piece of trail they stand over, so that a slice looks at its own and no others
    c.el = { z, s: s0, legs: file(legs, q => q.v, q => q.v), rods: file(rods, q => q.v0, q => q.v1), y: c.y[Math.floor(s0)] + (c.y[Math.floor(s0) + 1] - c.y[Math.floor(s0)]) * (s0 % 1) };
    const off = (s, x) => Math.abs(-SU * x + CU * (s * SL - z)); // feet from the middle of the line
    for (let s = Math.max(0, Math.round(s0 - 75)); s < Math.min(c.N, s0 + 75); s++) { c.obj[s] = c.obj[s].filter(o => !(o.tree && o.y && off(s, o.x) < HW + 15)); c.row[s] = c.row[s].filter(r => { let x = r.x0, ok = 1; for (const f of r.faces) { if (off(s, r.side * (x + f.w / 2)) < HW + 30) ok = 0; x += f.w + 2.4; } return ok; }); }
  }

  // ---- one frame ------------------------------------------------------------------------------------------------------------------
  /** Called once the camera is set and the road ahead is measured. */
  function begin(k, t) {
    K = k; C = k.C; L = C.el; cam = k.cam; if (!L) return; z0 = L.z - cam.z; Y0 = L.y; clock = t; T = t === null ? [] : trains(t); const f = (L.z / SL) - k.base, P = k.po; let i = Math.floor(f);
    if (i < 0) { sl = (P[1] - P[0]) / SL; oc = P[0] + sl * (f * SL); } else if (i <= k.D) { sl = (P[i + 1] - P[i]) / SL; oc = P[i] + (P[i + 1] - P[i]) * (f - i); }
    else { let o = P[k.D + 1], d = P[k.D + 1] - P[k.D]; for (let s = k.base + k.D + 1; s <= Math.floor(L.s); s++) { d += C.curve[Math.min(C.N, s - 1)]; if (s < Math.floor(L.s)) o += d; } sl = d / SL; oc = o + d * (L.s % 1); }
  }
  const sx = (x, v) => cam.cx + (oc + sl * v + x - cam.x) * cam.f / (z0 + v), sy = (y, v) => cam.hy + (cam.y - Y0 - y) * cam.f / (z0 + v);
  const fog = z => Math.min(NF - 1, K.fogAt(z * .74) + (K.dark > 0 ? Math.round(2 * K.dark) : 0)) * 256; // it is too big to lose in the haze
  /** A strip of anything upright that runs along the line, q feet from its middle, between a and b feet of trail. */
  function strip(sp, q, y1, y0, va, vb, ta, tb, lut, lo, wrap) { const xa = sx(xOf(va, q), va), xb = sx(xOf(vb, q), vb); if (xa > K.W && xb > K.W || xa < 0 && xb < 0) return; Gfx.wall(sp, xa, sy(y1, va), sy(y0, va), z0 + va, ta, xb, sy(y1, vb), sy(y0, vb), z0 + vb, tb, lut, lo, wrap); }
  const uAt = (v, q) => CU * xOf(v, q) + SU * v;
  function train(Q, va, vb, lut, lo, s) {
    const q = Q.q - WIDE, ua = uAt(va, q), ub = uAt(vb, q); if (ub <= Q.lo || ua >= Q.hi) return; const own = S.el_car && Gfx.pick(S.el_car[0], s), art = S.trainp && Gfx.pick(S.trainp[0], s * 2.2); if (!own) return;
    for (let i = Math.max(0, Math.floor((ua - Q.lo) / (CAR + GAP))); i < CARS; i++) { const c0 = Q.lo + i * (CAR + GAP), c1 = c0 + CAR; if (c0 >= ub) break; const v = u => va + (vb - va) * clamp((u - ua) / (ub - ua), 0, 1);
      if (c1 > ua) { const a = Math.max(ua, c0), b = Math.min(ub, c1), sp = i === Q.art && art && !C.old ? art : own, t = u => { const f = (u - c0) / CAR; return (i & 1 ? 1 - f : f) * sp.w; }; strip(sp, q, RAIL + TALL, RAIL, v(a), v(b), t(a), t(b), lut, lo, false); }
      if (i < CARS - 1 && c1 + GAP > ua && c1 < ub) { const a = v(Math.max(ua, c1)), b = v(Math.min(ub, c1 + GAP)), x0 = sx(xOf(a, q + 1.5), a), x1 = sx(xOf(b, q + 1.5), b); Gfx.rect(Math.min(x0, x1), sy(RAIL + TALL * .86, a), Math.max(1, Math.abs(x1 - x0) + 1), Math.max(1, (TALL * .6) * cam.f / (z0 + a)), lut[lo + ix('INK', 0)]); } }
  }
  function face(Q, va, vb, lut, lo) { // the end you see, square across the track
    const [xn, vn] = at(Q.lo, Q.q - WIDE), [xf, vf] = at(Q.lo, Q.q + WIDE); if (vf < va || vf >= vb || z0 + vn < 5 || !S.el_face) return; const s = cam.f / (z0 + vn), sp = Gfx.pick(S.el_face[Q.f][0] ? S.el_face[Q.f] : S.el_face[0], s), x0 = sx(xn, vn), x1 = sx(xf, vf); if (x0 < 0 || x1 > K.W) return;
    Gfx.wall(sp, x0, sy(RAIL + TALL, vn), sy(RAIL, vn), z0 + vn, sp.w, x1, sy(RAIL + TALL, vf), sy(RAIL, vf), z0 + vf, 0, lut, lo, false);
    const n = K.L.night; for (const f of [.15, .85]) { const v = vf + (vn - vf) * f, x = sx(xf + (xn - xf) * f, v), y = sy(RAIL + 7.7, v), r = (Q.f ? 3 : 7 + 5 * n) * cam.f / (z0 + v); if (r > 1.5) Gfx.glow(x, y, Math.min(r, 70), Q.f ? [190, 40, 40] : [230, 215, 160], Q.f ? .5 + .4 * n : .55 + .45 * n); }
  }
  /** Ice on the third rail: every so often a shoe lets go of the current and the whole block turns blue for a moment. */
  function spit(Q, va, vb) {
    const w = clock * 7 | 0, id = (w * 31 + (Q.f ? 7 : 3)) | 0; if (hash(id) > .5) return; const a = clock * 7 % 1, u = Q.lo + (hash(id + 1) * CARS | 0) * (CAR + GAP) + (hash(id + 2) < .5 ? 15 : 90), q = Q.q - WIDE + 1, v = SU * u + CU * q; if (v < va || v >= vb || z0 + v < 14 || a > .72) return;
    const k = 1 - a / .72, s = cam.f / (z0 + v), x = sx(CU * u - SU * q, v), y = sy(RAIL + 1.2, v); Gfx.glow(x, y, Math.min(110, 24 * s * (.6 + .4 * k)), [70 * k, 120 * k, 255 * k], 1); Gfx.glow(x, y, Math.min(40, 5 * s), [200, 220, 255], k);
    for (let i = 0; i < 9; i++) { const h = hash(id * 13 + i), g = hash(id * 17 + i), X = x + (h - .5) * 26 * s * a, Y = y - (g * 13 * a - 26 * a * a) * s; Gfx.rect(X, Y, Math.max(1, .3 * s), Math.max(1, .3 * s), i & 1 ? 0xffffffff : 0xffffd890); }
  }
  const over = (u, q) => { for (const Q of T) if ((q > 0) === (Q.q > 0) && u > Q.lo && u < Q.hi) return true; return false; };
  // The underside and its shadow repeat every 30.4 feet, so both are worked out once, six dots to the foot, and looked up from then on. 0 is daylight.
  const PU = 182, PQ = Math.ceil(HW * 2 * 6), PER = PU / 6; let steel = null, rung = null;
  function drawn() {
    steel = new Uint8Array(PU * PQ); rung = new Uint8Array(PU * PQ); for (let j = 0; j < PQ; j++) for (let i = 0; i < PU; i++) { const u = (i + .5) / 6, q = (j + .5) / 6 - HW, w = Math.abs(q), t = Math.abs(w - TRK), g = u / PER, h = (g < .5 ? g * 4 - 1 : 3 - g * 4) * (HW - 2) - q;
      steel[j * PU + i] = w > HW - 1.5 ? 1 : t > 3.1 && t < 4.7 ? 2 : w < .8 ? 3 : u % (PER / 2) < 1.9 ? 4 : h > -.9 && h < .9 ? 5 : u % (PER / 9) < 1.9 ? 6 : 0; rung[j * PU + i] = w >= HW - 2.6 || t < 1.2 || u % (PER / 6) < 2.9 ? 1 : 0; }
  }
  /** Looking up: plate, stringers, cross beams, lattice, and daylight between the ties. */
  function belly(va, vb, lut, lo) {
    const Y = cam.y - Y0 - LO; if (Y > -1.5) return; if (!steel) drawn(); const W = K.W, H = K.H, fb = K.fb, y0 = Math.max(0, Math.ceil(cam.hy + Y * cam.f / (z0 + va) - .5)), y1 = Math.min(H, Math.ceil(cam.hy + Y * cam.f / (z0 + vb) - .5)), IN = lut[lo + ix('INK', 0)]; if (y0 >= y1) return; for (let i = 0; i < 6; i++) tone[i + 1] = lut[lo + TONE[i]];
    for (let y = y0; y < y1; y++) {
      const z = Y * cam.f / (y + .5 - cam.hy), v = z - z0, s = cam.f / z, x0 = Math.max(0, Math.round(sx(xOf(v, HW), v))), x1 = Math.min(W, Math.round(sx(xOf(v, -HW), v))), fine = s > 2.6; if (x0 >= x1) continue; const X0 = (x0 + .5 - cam.cx) / s - oc - sl * v + cam.x, du = CU / s * 6, dq = -SU / s * 6; let u = ((CU * X0 + SU * v) % PER + PER) % PER * 6, q = (CU * v - SU * X0 + HW) * 6, d = y * W + x0; const su = CU * X0 + SU * v;
      for (let x = x0; x < x1; x++, d++, u += du, q += dq) { if (u >= PU) u -= PU; const k = steel[(q < 0 ? 0 : q >= PQ ? PQ - 1 : q | 0) * PU + (u | 0)]; if (k && (fine || k < 6)) fb[d] = tone[k]; else if (!fine && (x + y) & 1) fb[d] = tone[6]; else if (T.length && over(su + (x - x0) * CU / s, q - HW * 6)) fb[d] = IN; }
    }
  }
  const TONE = [ix('BBUF', 1), ix('BBRN', 1), ix('BBRN', 0), ix('BBRN', 2), ix('BBRN', 3), ix('WOOD', 0)], tone = new Uint32Array(7);
  /** One slice: what stands on the line between this piece of trail and the next. */
  function slice(n) {
    if (!L) return; const za = Math.max(K.pz[n], K.NEAR), zb = K.pz[n + 1]; if (zb <= za) return; const va = za - z0, vb = zb - z0; if (va > 520 || vb < -560) return;
    const s = cam.f / za, lo = fog(za), sg = K.base + n, lit = K.litOf(sg, 0), sh = K.litOf(sg, 1); belly(va, vb, sh, lo);
    for (const Q of T) { face(Q, va, vb, lit, lo); train(Q, va, vb, lit, lo, s); if (clock > .4) spit(Q, va, vb); }
    const legs = L.legs[sg], rods = L.rods[sg];
    if (legs) for (const g of legs) if (z0 + g.v > K.NEAR + 1) { const q = cam.f / (z0 + g.v), A = g.i < 2 && !C.old && S.el_legp || S.el_leg, sp = A && Gfx.pick(A[(g.i + (g.near ? 1 : 0)) & 1], q), x = sx(g.x, g.v), w = sp && sp.w / sp.ppf * q / 2; if (sp && x + w > 0 && x - w < K.W) Gfx.blitRect(sp, x - w, sy(LO, g.v), x + w, cam.hy + cam.y * q, g.near ? lit : sh, lo, false); }
    if (rods) { const B = ix('BBRN', 0), BB = ix('BBUF', 0); for (const r of rods) { if (za > 420 && r.k < 2) continue; let a = 0, b = 1; const d = r.v1 - r.v0; if (d > .01) { a = clamp((va - r.v0) / d, 0, 1); b = clamp((vb - r.v0) / d, 0, 1); } const Va = r.v0 + d * a, Vb = r.v0 + d * b; if (z0 + Va < K.NEAR + .5) continue; const X0 = sx(r.x0 + (r.x1 - r.x0) * a, Va), X1 = sx(r.x0 + (r.x1 - r.x0) * b, Vb); if (X0 < -40 && X1 < -40 || X0 > K.W + 40 && X1 > K.W + 40) continue; const P = r.k === 1 ? sh : lit, c = r.k === 2;
      Gfx.beam(X0, sy(r.y0 + (r.y1 - r.y0) * a, Va), r.w * cam.f / (z0 + Va), X1, sy(r.y0 + (r.y1 - r.y0) * b, Vb), r.w * cam.f / (z0 + Vb), P[lo + (c ? BB + 4 : B + 4)], P[lo + (c ? BB + 2 : B + 3)], P[lo + (c ? BB + 1 : B + 1)]); } }
    const G = S.el_g && S.el_g[C.dir === 'W' ? 1 : 0], sp = G && Gfx.pick(G, s); if (sp) strip(sp, -HW, HI + HAND, LO, va, vb, (uAt(va, -HW) + 4800) / 48 * sp.w, (uAt(vb, -HW) + 4800) / 48 * sp.w, lit, lo, true);
  }
  /** What the steel does to the light on the path: rungs, two dark rails, and all of it at a slant. */
  function shade(n) {
    if (!L) return; const za = K.pz[n], zb = K.pz[n + 1], OFF = -7, va = za - z0 - OFF, vb = zb - z0 - OFF, X = 21; if (zb > 330 || vb < (-HW - SU * X) / CU || va > (HW + SU * X) / CU) return; if (!rung) drawn(); const W = K.W, fb = K.fb, y0 = Math.max(0, Math.ceil(K.py[n + 1] - .5)), y1 = Math.min(K.H, Math.ceil(K.py[n] - .5)), yn = K.py[n], yf = K.py[n + 1]; if (yn <= yf) return;
    for (let y = y0; y < y1; y++) { const t = (y + .5 - yf) / (yn - yf), z = 1 / (1 / zb + (1 / za - 1 / zb) * t), s = cam.f / z, v = z - z0 - OFF, cx = K.px[n + 1] + (K.px[n] - K.px[n + 1]) * t, l = Math.max(-X, xOf(v, HW)), r = Math.min(X, xOf(v, -HW)); if (l >= r) continue; const x0 = Math.max(0, Math.round(cx + l * s)), x1 = Math.min(W, Math.round(cx + r * s)), du = CU / s * 6, dq = -SU / s * 6, fine = s > 1.7, X0 = (x0 + .5 - cx) / s, su = CU * X0 + SU * v; let u = (su % PER + PER) % PER * 6, q = (CU * v - SU * X0 + HW) * 6, d = y * W + x0;
      for (let x = x0; x < x1; x++, d++, u += du, q += dq) { if (u >= PU) u -= PU; if (!(fine ? rung[(q < 0 ? 0 : q >= PQ ? PQ - 1 : q | 0) * PU + (u | 0)] : (x + y) & 1) && !(T.length && over(su + (x - x0) * CU / s, q - HW * 6))) continue; const c = fb[d]; fb[d] = (((c >>> 1) & 0x7f7f7f) + ((c >>> 2) & 0x3f3f3f) | 0xff000000) >>> 0; } }
  }
  const WINGS = [['.#...#.', '..#.#..', '...#...'], ['.......', '.#####.', '...#...'], ['.......', '..###..', '.#...#.']];
  /** Last of all, whatever is in the air: snow or rain shaken off the ties, and pigeons, who have never once seen this coming. */
  function after(time) {
    if (!L || z0 > 620 || z0 < -40) return; const W = K.W, H = K.H, win = C.stages[C.stage[Math.floor(L.s)]].season === 'winter', c0 = win ? 0xfffff4ea : 0xffd8c8b0, c1 = win ? 0xffe8d4c0 : 0xffb0a088;
    if (clock !== null && z0 < 330) for (let i = 0; i < 150; i++) { const p = 1.0 + hash(i * 7) * .7, f = (clock / p + hash(i * 3 + 1)) % 1, u = (hash(i * 5 + 2) - .5) * 150, q = (hash(i * 11 + 3) - .5) * 2 * HW; if (!over(u, q)) continue; const [x, v] = at(u + (win ? Math.sin(time * 3 + i) * 1.6 : 0), q), z = z0 + v; if (z < 5) continue; const s = cam.f / z, X = sx(x, v), Y = sy(LO * (1 - f * f), v), w = win ? s > 7 ? 2 : 1 : 1; if (X < 0 || X >= W || Y >= H || Y < 0) continue; Gfx.rect(X, Y, w, win ? w : Math.max(2, s * .5 | 0), i & 1 ? c0 : c1); }
    const t = clock === null ? flown ? 99 : -1 : clock; if (clock !== null) flown = true; if (t > 7) return;
    for (let i = 0; i < 16; i++) { const g = hash(i * 23 + 5), h = hash(i * 29 + 9), go = 1.5 + g * 1.1, d = Math.max(0, t - go), u0 = -58 + i * 6.4 + g * 4, [x0, v0] = at(u0 + (h - .55) * 46 * d, -HW), x = x0 - 3 * d, v = v0 - 26 * d * (.6 + .5 * g), z = z0 + v; if (z < 7) continue; const s = cam.f / z, y = HI + HAND + .3 + 21 * d - 3.2 * d * d + (d ? Math.sin(time * 9 + i) * .5 : 0), X = Math.round(sx(x, v)), Y = Math.round(sy(y, v)); if (X < -8 || X > W + 8 || Y < -8 || Y > H) continue;
      if (!d) { const k = Math.max(1, Math.round(1.1 * s)), l = 0xff3a2c30; Gfx.rect(X, Y - k, k + (k > 1 ? 1 : 0), k, l); if (k > 1) Gfx.rect(X + (i & 1 ? k : -1), Y - k - 1, 1, 2, 0xff54484c); continue; }
      const m = WINGS[(time * 13 + i * .7 | 0) % 3], k = s > 9 ? 3 : s > 4.4 ? 2 : 1, col = i % 5 === 0 ? 0xffe8e4e0 : 0xff4c3c3c; for (let b = 0; b < 3; b++) for (let a = 0; a < 7; a++) if (m[b][a] === '#') Gfx.rect(X + (a - 3) * k, Y + (b - 1) * k, k, k, col); }
  }
  /** A fresh run: the birds are back where they were. */
  function reset() { flown = false; }
  /** How far the lens tips back to take it all in, for somebody z feet along: 0 to 1. */
  const look = z => { if (!L) return 0; const d = L.z - z, a = clamp((560 - d) / 230, 0, 1), b = clamp((d + 10) / 80, 0, 1); return a * a * (3 - 2 * a) * b * b * (3 - 2 * b); };
  /** How hard the ground is shaking under somebody z feet along, 0 to 1. */
  const rumble = z => { if (!L || clock === null || !T.length) return 0; let k = 0; for (const Q of T) if (Q.lo < 40 && Q.hi > -40) k = Math.max(k, Q.f ? 1 : .7); return k * clamp(1.25 - Math.abs(z - L.z) / 170, 0, 1); };
  return { lay, site, begin, slice, shade, after, reset, rumble, look, LAST, ADDR, trains, get on() { return !!L; }, HW, LO, RAIL, TALL };
})();
