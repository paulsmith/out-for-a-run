'use strict';
// Both ends of the trail as they really are, laid out from aerial views: the loop at Ashland, wound around a lawn with a wall of concrete
// planters between it and the avenue, and the observatory at Ridgeway, a green mound with a path spiralling up to a ring of steel.
// The race is run on the straight part in between. These places carry it: you come around the bend to the starting line, and after the
// last line you keep going. Here the ground is a real surface seen from a real camera, not a road drawn in strips, so the view can swing
// all the way around, and climb.
// Plan: x runs outward from where the straight part stops, y to the left of somebody heading out. Feet.
const Ends = (() => {
  const { S, ix, clamp, lerp } = Gfx, KT = World.kit, TX = KT.TX, SL = Course.SL, J = 66, N = 384, OX = -100, RAD = Math.PI / 180, TURN = 1024 / (2 * Math.PI), XC = -96;
  const ease = t => t * t * (3 - 2 * t), sm = (a, b, t) => ease(clamp((t - a) / (b - a), 0, 1)), hash = (i, j) => { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };

  // ---- lines on the ground -----------------------------------------------------------------------------------
  /** Walk a line made of straights and bends, one sample a foot. Parts: [length] or [radius, degrees], left turns positive, or [r0, r1, degrees] for a bend that tightens. */
  function walk(x, y, h, parts) {
    const P = { x: [x], y: [y], a: [h * RAD], n: 0 }; let a = h * RAD, left = 0; const go = (len, k) => { let q = left; for (; q + 1 <= len; q += 1) { const c = k(q + .5); a += c * .5; x += Math.cos(a); y += Math.sin(a); a += c * .5; P.x.push(x); P.y.push(y); P.a.push(a); } left = 0; };
    for (const p of parts) if (p.length === 1) go(p[0], () => 0); else if (p.length === 2) { const L = p[0] * Math.abs(p[1]) * RAD, s = Math.sign(p[1]); go(Math.round(L), () => s * Math.abs(p[1]) * RAD / Math.round(L)); } else { const [r0, r1, d] = p, L = Math.round((r0 + r1) / 2 * Math.abs(d) * RAD); let sum = 0; for (let i = 0; i < L; i++) sum += 1 / lerp(r0, r1, (i + .5) / L); const f = Math.abs(d) * RAD / sum, s = Math.sign(d); go(L, q => s * f / lerp(r0, r1, q / L)); }
    P.n = P.x.length - 1; return P;
  }
  const at = (P, s, k) => { const v = P[k], q = clamp(s - (P.s0 || 0), 0, P.n), i = Math.min(P.n - 1, q | 0); return v[i] + (v[i + 1] - v[i]) * (q - i); };

  // ---- the two sites ------------------------------------------------------------------------------------------------
  const RL = 50, HC = { x: 83.1, y: -8 }, TOP = 19, SITE = {};
  // Ashland Avenue, from the walk along the park to the far curb, and Walsh Park south of the trail: a path along the foot of the bank, another winding off through the grass, the playground, and the dogs' own yard on the corner
  const AV = { walk: 97, curb: 111, mid: 147, far: 183 }, DOGS = { x0: 38, x1: 92, y0: -134, y1: -68 }, PLAY = { x: -44, y: -102 }, bend = y => 12 + 17 * Math.sin((y + 60) / 25);
  // north of the loop: a long workshop under a bowed roof, and a row on Ashland with a tavern on the corner. Front, side, and how high and wide they are
  const ROW = [['tav', 38, 28], ['grey', 33, 23], ['flat3', 42, 24], ['mod', 38, 24]].reduce((r, [k, h, w]) => { const y0 = r.length ? r[r.length - 1].y1 + 2 : 150; r.push({ k, h, x0: 44, x1: 92, y0, y1: y0 + w }); return r; }, []), NORTH = [{ x0: -70, x1: 34, y0: 146, y1: 196, h: 22, bow: 1 }, ...ROW];
  /** Build one site: heights, distances to the path, and what covers the ground, on a grid of feet. deck(x) is the height of the straight part. */
  function build(k, deck) {
    const A = k === 'A', M = N * N, oy = A ? -140 : -200, s = SITE[k] = { k, oy, h: new Float32Array(M), s: new Float32Array(M), d: new Float32Array(M).fill(99), q: new Float32Array(A ? 0 : M), e: new Float32Array(A ? 0 : M).fill(99), g: new Uint8Array(M), l: new Int8Array(M), lamp: new Uint8Array(M), walls: [], props: [], lamps: [], marks: [] };
    const z0 = deck(0), pre = 100, T = walk(-pre, 0, 0, A ? [[pre], [RL, 180], [110]] : [[pre], [40, 60], [56, -150], [96]]); T.s0 = -pre; const end = T.n - pre; T.z = T.x.map((x, i) => { const q = i - pre; return q <= 0 ? deck(q) : A ? lerp(z0, 2.2, sm(0, 172, q)) : lerp(z0, 1, sm(20, 200, q)); }); s.T = T; s.end = end;
    // the ramp up the mound: off the straight to the right, then around and around to the left
    let R = null; if (!A) { R = walk(8.05, 0, 0, [[50, -60.76], [36, 22, 285.76], [9.1, 135], [10]]); R.s0 = 0; const up = R.n - 34, off = R.x.map((x, i) => { let b = 1e9, a = 99, q = 0; for (let k = 0; k <= T.n; k++) { const u = x - T.x[k], v = R.y[i] - T.y[k], g = u * u + v * v; if (g < b) { b = g; q = k - pre; a = Math.abs(u * Math.sin(T.a[k]) - v * Math.cos(T.a[k])); } } return [a, at(T, q, 'z')]; }), i0 = Math.max(0, off.findIndex(o => o[0] > 11)), zj = off[i0][1];
      const up_ = i => lerp(zj, TOP, sm(i0 - 8, up, i) * .5 + .5 * clamp((i - i0) / (up - i0), 0, 1)); R.z = R.x.map((x, i) => i > i0 + 40 ? up_(i) : lerp(off[i][1], up_(i), sm(12.4, 19, off[i][0]))); R.c = R.x.map((x, i) => up_(i)); s.R = R; } // it leaves the trail level with it, and only then starts to climb
    const best = new Float32Array(M), near = (P, L, D, W) => { best.fill(1e9); for (let i = 0; i <= P.n; i++) { const px = P.x[i], py = P.y[i], c = Math.cos(P.a[i]), n = Math.sin(P.a[i]), x0 = Math.max(0, Math.ceil(px - W - OX)), x1 = Math.min(N - 1, px + W - OX), y0 = Math.max(0, Math.ceil(py - W - oy)), y1 = Math.min(N - 1, py + W - oy); for (let j = y0; j <= y1; j++) for (let q = x0; q <= x1; q++) { const u = q + OX - px, v = j + oy - py, al = u * c + v * n; if (al > 1.6 || al < -1.6) continue; const la = u * n - v * c, o = j * N + q, b = u * u + v * v; if (b < best[o]) { best[o] = b; D[o] = la; L[o] = i + P.s0 + al; } } } };
    near(T, s.s, s.d, 46); if (R) near(R, s.q, s.e, 14);
    // lawn, beds, slopes
    const edge = new Float32Array(73).fill(-1); if (!A) { for (let i = 0; i <= T.n; i++) { const u = T.x[i] - HC.x, v = T.y[i] - HC.y, r = Math.hypot(u, v); if (r < 66) edge[Math.round((Math.atan2(v, u) / Math.PI + 1) * 36)] = T.z[i]; } let last = 0; for (let p = 0; p < 146; p++) { const i = p % 73; if (edge[i] >= 0) last = edge[i]; else if (p > 72) edge[i] = last; } for (let i = 0; i < 73; i++) if (i < 18) edge[i] = lerp(z0, 2.4, i / 18); else if (i < 36) edge[i] = lerp(2.4, 2.2, (i - 18) / 18); }
    const free = new Uint8Array(A ? 0 : M);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const o = j * N + i, x = i + OX, y = j + oy, d = s.d[o], q = s.s[o], a = Math.abs(d); let h, g = 0;
      if (A) {
        const flat = lerp(26, 13.6, sm(-34, 6, q)), z = a < 90 ? at(T, q, 'z') : 0, wall = q > WA[0] - 10 && q < WA[1] + 6; h = a <= flat ? z : a < 90 ? Math.max(d < 0 ? 2.2 : 1.2, z - (a - flat) * .44) : d < 0 || x < 60 ? 2.2 : 0;
        if (d > 13 && wall && a < 90) h = d < 22.5 ? z : 0; g = a < 90 && (d < 0 ? a < 17.5 : a < (wall ? 26 : 21)) ? 1 : 0; if (a >= 24.5 && d > 0 && wall && a < 34) g = 1; if (y > 128 && x < AV.walk) { h = 1.4; g = y > 146 ? 0 : y > 133 ? 3 : 2; } if (y < -54 && x < AV.walk) { h = 1.2; const u = (x - PLAY.x) / 34, v = (y - PLAY.y) / 25; g = y > -62 || Math.abs(x - bend(y)) < 3.2 ? 2 : x > DOGS.x0 && x < DOGS.x1 && y > DOGS.y0 && y < DOGS.y1 || u * u + v * v < 1 ? 5 : 0; }
        if (x > AV.walk) { h = 0; g = x < AV.curb - 5 ? 2 : x < AV.curb - 1 ? 0 : x < AV.curb ? 2 : x < AV.far ? 3 : x < AV.far + 10 ? 2 : 3; }
      } else {
        const u = x - HC.x, v = y - HC.y, r = Math.hypot(u, v), an = (Math.atan2(v, u) / Math.PI + 1) * 36, ze = lerp(edge[Math.floor(an) % 73], edge[Math.min(72, Math.floor(an) + 1)], an % 1), flat = lerp(25, 13.4, sm(-30, 4, q)), z = a < 90 ? at(T, q, 'z') : 1.4; let m = r < 43 ? lerp(ze, TOP, ease(clamp((43 - r) / 22, 0, 1))) : Math.max(1.4, ze - (r - 43) * .30);
        const slope = Math.max(1.4, z - (a - flat) * .42); h = a <= flat ? z : d > 0 && r < 60 ? m : a < 90 ? Math.max(slope, r < 70 ? Math.min(m, 9) : 0) : r < 90 ? m : 1.4; if (a > 12.4 && a <= flat && d > 0 && r < 52) h = Math.max(z, m);
        const e = Math.abs(s.e[o]); if (r < 47 && a > 13.2) free[o] = 1; if (e < 7.8 && a > 12.4) { g = 7; if (e < 5.8) { h = lerp(z, at(R, s.q[o], 'c'), a < 90 ? sm(12.4, 19, a) : 1); free[o] = 0; } } if (r < 20.6) { h = TOP; g = 5; free[o] = 0; }
        if (!g) { if (a < 90 && d < 0 && a > 12) g = a < 23 ? 1 : 0; else if (a < 16.5) g = 1; } if (x > 168 && g === 0) { g = 4; h = 1; } if (y > 84 && g === 0) { g = 4; h = Math.min(h, 1.4); } { const cx = x - 139, cy = y + 116; if (cx * cx + cy * cy < 1400 || Math.abs(x - 139) < 17 && y < -116) { if (a > 12.4) { g = 3; h = 1; } } else if (x < 96 && x > -40 && y < -122) { g = 3; h = 1.2; } if (!g && inLot(x, y) && h < 2.4) g = 3; }
      }
      s.h[o] = h; s.g[o] = g;
    }
    if (!A) { const L = []; for (let o = 0; o < M; o++) if (free[o]) L.push(o); for (let n = 0; n < 90; n++) for (const o of L) { const v = (s.h[o - 1] + s.h[o + 1] + s.h[o - N] + s.h[o + N]) / 4; s.h[o] += (v - s.h[o]) * 1.72; } } // the slopes hang between the path, the ramp and the top like a sheet pulled tight
    for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) { const o = j * N + i, gx = (s.h[o + 1] - s.h[o - 1]) / 2, gy = (s.h[o + N] - s.h[o - N]) / 2, w = 1 / Math.sqrt(1 + gx * gx + gy * gy), L = (A ? gx * .55 - gy * .35 : gx * -.5 + gy * .5) * w + .84 * w; s.l[o] = Math.round(clamp((L - .84) * 5.2, -2, 2) * 16); }
    furnish(s); return s;
  }
  const WA = [28, 204]; // the planter wall, in feet along the loop
  /** Everything that stands up: walls as lines with a texture, and things that always face you. */
  function furnish(s) {
    const A = s.k === 'A', T = s.T, side = (q, d) => { const a = at(T, q, 'a'); return [at(T, q, 'x') + Math.sin(a) * d, at(T, q, 'y') - Math.cos(a) * d]; }, W = s.walls, put = (n, x, y, o) => s.props.push({ n, x, y, ...o }), by = (n, q, d, o) => { const [x, y] = side(q, d); put(n, x, y, o); }; let seed = A ? 5 : 9; const R = () => { seed = Math.imul(seed ^ seed >>> 15, 1 | seed); seed ^= seed + Math.imul(seed ^ seed >>> 7, 61 | seed); return ((seed ^ seed >>> 14) >>> 0) / 4294967296; };
    const line = (n, pts, z, h, o = {}) => { let u = o.u || 0; for (let i = 0; i < pts.length - 1; i++) { const [xa, ya] = pts[i], [xb, yb] = pts[i + 1], L = Math.hypot(xb - xa, yb - ya), za = typeof z === 'function' ? z(i) : z, zb = typeof z === 'function' ? z(i + 1) : z; W.push({ n, xa, ya, xb, yb, za, zb, h, ua: u, ub: u + L, ...o }); u += L; } };
    const arc = (q0, q1, d, st = 6) => { const p = [], n = Math.ceil((q1 - q0) / st); for (let i = 0; i <= n; i++) p.push(side(lerp(q0, q1, i / n), d)); return p; };
    if (A) {
      const top = 25.4; line('e_wall', arc(WA[0], WA[1], 24, 5), top - 21.6, 26, { u: 0 }); { const [x, y] = side(WA[1] + 1.5, 23.4); put('e_cap', x, y, { z: top - 21.6, big: 1 }); const [x2, y2] = side(WA[0] - 1.5, 23.4); put('e_cap', x2, y2, { z: top - 21.6, big: 1 }); }
      line('xway', [[262, -240], [214, 240]], 0, 43.8, { u: 40, far: 1 }); line('b_bow_s', [[-70, 146], [60, 146]], 1.4, 26, { tile: 65, sh: 1, low: 1 }); line('b_loft_f', [[76, 158], [132, 158]], 1.4, 48, { tile: 56, low: 1 }); line('b_bow_s', [[-70, 145.6], [34, 145.6]], 0, 23.4, { tile: 26, sh: 1, air: 1 }); line('b_bow_f', [[34.4, 146], [34.4, 196]], 0, 26, { tile: 50, air: 1 }); { const K = Course.KIT; for (const b of ROW) { line('b_' + K[b.k].F, [[b.x1 + .4, b.y0], [b.x1 + .4, b.y1]], 0, b.h, { tile: b.y1 - b.y0, air: 1 }); line('b_' + K[b.k].S, [[b.x0, b.y0 - .4], [b.x1, b.y0 - .4]], 0, b.h, { tile: 48, sh: 1, air: 1 }); } }
      for (let i = 0; i < 7; i++) { const q = 22 + i * 30; if (i < 6) { by('lamp', q, 13.9, { lamp: 1 }); } }
      for (let i = 0; i < 74; i++) { const q = 4 + R() * 236, n = ['bush', 'sage', 'susan', 'grass', 'cone', 'rose', 'grass', 'susan'][R() * 8 | 0]; by(n, q, R() < .55 && q < 214 ? 14.4 + R() * 7 : -13.8 - R() * 4.4, { f: R() * 2 | 0, k: .9 + R() * .4 }); }
      by('serv', 66, -18.5, { k: 1.1 }); by('aspen', 118, -17, { k: .7 }); by('serv', 176, -19, { k: .8 }); put('oak', -58, 40, { k: .5, f: 1 }); put('oak', -84, 58, { k: .6 }); put('serv', -30, 38, { k: .9 }); put('serv', 12, 34, { k: .9 }); put('oak', -90, 84, { k: .55, f: 1 }); put('sumac', 2, 28, { k: 1 });
      by('spruce', 214, 19, { k: .9 }); by('arbor', 222, 25, { k: 1.2 }); by('spruce', 230, 22, { k: .8, f: 1 }); by('arbor', 209, 26, { k: .9 }); by('serv', 240, 19, { k: 1 }); by('spruce', 14, 24, { k: 1.0 }); by('spruce', 4, 28, { k: 1.1, f: 1 }); by('arbor', 20, 21, { k: 1.1 }); by('serv', -6, 24, { k: 1.1 });
      put('e_board', 150, 168, { z: 0, big: 1 }); for (let i = 0; i < 9; i++) put('oak', AV.curb - 3, -126 + i * 34 + R() * 6, { z: 0, k: .5 + R() * .22, f: i & 1 }); by('trash', 58, 15, {}); by('hydrant', 246, 15, {});
      s.marks.push({ sp: 'e_disc', f: 1, s: 34, d: 0, w: 17 });
      // the side towards the avenue, which only the way in from the air ever sees
      line('e_curb', arc(WA[0], WA[1], 24.5, 5), -.3, 4.6, { air: 1 }); { const { x0, x1, y0, y1 } = DOGS, c = [[x0, y0], [x0, y1], [x1, y1], [x1, y0], [x0, y0]]; for (let i = 0; i < 4; i++) line('w_railp', [c[i], c[i + 1]], 1.2, 4.4, { air: 1 }); for (const [n, x, y, f] of [['dg_f', 58, -92, 0], ['df_f', 66, -86, 1], ['dd_f', 74, -101, 0], ['dg_r', 80, -84, 1]]) s.pets = (s.pets || []).concat({ n, x, y, f, pet: 1, air: 1 }); }
      for (let i = 0; i < 46; i++) by(['bush', 'sage', 'grass', 'susan', 'cone', 'grass'][R() * 6 | 0], WA[0] + 2 + R() * (WA[1] - WA[0] - 4), 26 + R() * 7, { f: R() * 2 | 0, k: .8 + R() * .5, air: 1 }); put('play', PLAY.x - 8, PLAY.y + 6, { air: 1 }); put('play', PLAY.x + 12, PLAY.y - 9, { air: 1, flip: 1 }); put('serv', 24, -80, { k: 1.1, air: 1 }); put('oak', -6, -74, { k: .5, air: 1 }); put('oak', 30, -118, { k: .55, f: 1, air: 1 }); put('oak', -84, -72, { k: .6, air: 1 }); put('church', -196, 122, { z: 0, air: 1 }); for (let i = 0; i < 3; i++) put('e_dock', AV.walk + 3.4, 34 + i * 11.8, { z: 0, air: 1 }); put('e_dock', AV.walk + 3.4, 72, { z: 0, f: 1, air: 1 });
      s.cars = [[-19, -23, [['busw', 104], ['sedan', 158], ['suv', 232]]], [-6.5, -31, [['taxi', 82], ['van', 176], ['pickup', 262]]], [6.5, 30, [['sedan', 46], ['taxi', 148], ['suv', 224]]], [19, 27, [['pickup', 12], ['van', 128], ['sedan', 206]]]].flatMap(([q, v, L]) => L.map(([n, y]) => ({ n, v, y0: y + 130, x: AV.mid + q, flip: v < 0, z: 0, car: 1 }))); // the 9 comes down Ashland as you arrive
      s.folk = [['fan0', 12, 14.6], ['fan3', 20, -14.8], ['fan1', 37, 15.2], ['fan2', 47, -15], ['fan4', 78, -15], ['fan0', 97, -15.6], ['fan3', 128, -14.8], ['fan1', 150, -15.2], ['fan2', 171, -14.6], ['fan4', 190, -16], ['fan1', 200, -17.4], ['fan3', 214, -15], ['fan0', 236, 14.6]].map(([n, q, d]) => { const [x, y] = side(q, d); return { n: n + '_f', x, y }; }); for (const [n, x, y] of [['fan2', 30, 62], ['fan4', 22, 57], ['fan0', 38, 44], ['fan3', -4, 60], ['fan1', -12, 66], ['fan2', -46, 70]]) s.folk.push({ n: n + '_f', x, y }); for (const [n, x, y, f] of [['dd_f', 33, 57, 1], ['df_f', -8, 58, 0], ['goose_f', 8, 76, 0], ['goose_f', 12, 79, 1], ['goose_r', 6, 81, 0]]) s.folk.push({ n, x, y, f, pet: 1 });
    } else {
      const C = HC, ringAt = (a, r) => [C.x + Math.cos(a * RAD) * r, C.y + Math.sin(a * RAD) * r], R1 = s.R, gap = [0, 33, -31, 180]; let ea = 0; for (let i = R1.n - 40; i < R1.n; i++) { const u = R1.x[i] - C.x, v = R1.y[i] - C.y; if (Math.hypot(u, v) > 17.4) ea = Math.atan2(v, u) / RAD; } // a notch for each place the sun goes down, and a way in
      for (let a = -180; a < 180; a += 6) { const m = a + 3, off = g => Math.abs(((m - g + 540) % 360) - 180); if (gap.some(g => g !== 180 && off(g) < 3.2) || off(ea) < 17) continue; const [xa, ya] = ringAt(a, 17.4), [xb, yb] = ringAt(a + 6, 17.4), n = m * RAD, lit = Math.cos(n) * -.6 + Math.sin(n) * .55; W.push({ n: 'e_ring', xa, ya, xb, yb, za: TOP, zb: TOP, h: 3.3, ua: 0, ub: 1.9, ring: 1, f: lit > .35 ? 1 : lit > -.2 ? 2 : 3, b: lit > .35 ? 4 : lit > -.2 ? 3 : 1, cx: C.x, cy: C.y }); }
      const curb = []; for (let i = 37; i <= R1.n - 38; i += 5) curb.push(i); line('e_curb', curb.map(i => [R1.x[i] + Math.sin(R1.a[i]) * 5, R1.y[i] - Math.cos(R1.a[i]) * 5]), i => R1.z[curb[Math.min(curb.length - 1, i)]] - .1, 1.7);
      line('e_vine', arc(16, 214, -23.5, 7), i => at(T, 16 + i * 7, 'z') - .5, 10, {}); line('b_loft_s', [[-90, 128], [150, 122]], 1, 44, { tile: 56 }); line('b_bow_s', [[196, 60], [196, 150]], 1, 28, { tile: 65, sh: 1 }); line('b_flat3_f', [[176, -190], [176, -130]], 1, 42, { tile: 24 }); line('b_grey_f', [[104, -196], [104, -146]], 1, 36, { tile: 23, sh: 1 });
      for (let i = 0; i < 6; i++) by('lamp', 26 + i * 34, -13.9, { lamp: 1, flip: 1 });
      for (let i = 0; i < 90; i++) { const q = 4 + R() * 226, n = ['bush', 'lilac', 'grass', 'daff', 'sage', 'bush', 'daff', 'grass'][R() * 8 | 0]; by(n, q, -14.2 - R() * 7.5, { f: R() * 2 | 0, k: .9 + R() * .4 }); }
      for (let i = 0; i < 150; i++) { const a = R() * 360, r = 21.5 + R() * 21, [x, y] = ringAt(a, r), o = Math.round(y - s.oy) * N + Math.round(x - OX); if (Math.abs(s.e[o]) < 7.4 || Math.abs(s.d[o]) < 15) continue; put(['bush', 'sumac', 'bush', 'grass', 'daff', 'bush'][R() * 6 | 0], x, y, { f: R() * 2 | 0, k: .62 + R() * .32 }); }
      by('spruce', 52, -19.5, { k: .9 }); by('spruce', 208, 19, { k: 1.1 }); by('arbor', 216, 16.5, { k: 1.1 }); by('spruce', 226, 21, { k: 1, f: 1 }); by('serv', 238, 17, { k: 1.1 }); by('serv', 218, -18, { k: 1.1 }); by('oak', 104, -30, { k: .8 }); by('serv', 140, -28, { k: 1.2 }); by('oak', 176, -32, { k: .8, f: 1 });
      for (const [x, y, k] of [[30, -70, .9], [-14, -64, 1.0], [64, -78, .8], [-46, -52, .9], [4, -100, 1.1], [58, -108, .9], [-60, -92, 1.2]]) put('oak', x, y, { k, f: x & 1 }); for (const [x, y] of [[20, -54], [100, -66], [44, -60]]) put('spruce', x, y, { k: .9 });
      for (const [i, a, r] of [[0, -27, 13.6], [1, 48, 13.8], [1, -52, 13.6]]) { const [x, y] = ringAt(a, r); put('e_stone', x, y, { f: i, z: TOP }); } by('e_stone', 60, -15.4, { f: 2 }); by('e_stone', 112, -15.4, { f: 3 }); // the two on the path are for the days when day and night are even { const [x, y] = ringAt(74, 12.4), [x2, y2] = ringAt(-80, 12); put('scope', x, y, { z: TOP }); put('scope', x2, y2, { z: TOP, flip: 1 }); }
      s.marks.push({ sp: 'e_disc', f: 0, s: 148, d: 0, w: 17 }); s.folk = [['fan3', 22, -14.4], ['fan0', 34, -15.2], ['fan4', 71, -14.6], ['fan2', 101, -15]].map(([n, q, d]) => { const [x, y] = side(q, d); return { n: n + '_f', x, y }; }); s.folk.push({ n: 'fan1_f', ...xy(ringAt(96, 13)), z: TOP }, { n: 'fan4_f', ...xy(ringAt(108, 14.6)), z: TOP }, { n: 'fan2_f', ...xy(ringAt(-104, 13.6)), z: TOP });
    }
    for (const p of s.props) if (p.lamp) s.lamps.push(p); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { let b = 0, bd = 1e9; for (let q = 0; q < s.lamps.length; q++) { const u = i + OX - s.lamps[q].x, v = j + s.oy - s.lamps[q].y, d = u * u + v * v; if (d < bd) { bd = d; b = q; } } s.lamp[j * N + i] = b; }
    for (const p of [...s.props, ...s.folk, ...s.pets || []]) if (p.z === undefined) p.z = ground(s, p.x, p.y);
  }
  const xy = ([x, y]) => ({ x, y });
  function ground(s, x, y) { const u = clamp(x - OX, 0, N - 1.01), v = clamp(y - s.oy, 0, N - 1.01), i = u | 0, j = v | 0, a = u - i, b = v - j, o = j * N + i, h = s.h; return (h[o] * (1 - a) + h[o + 1] * a) * (1 - b) + (h[o + N] * (1 - a) + h[o + N + 1] * a) * b; }

  // ---- which race this is ----------------------------------------------------------------------------------------------
  /** A view of one site from one race. out: the race runs outward here, so this is its finish. */
  let C = null, st = null, out = 1, zl = 0, kd = null, zb = new Float32Array(1), night = 0;
  const course = x => zl + out * (x + J); // feet along the race for a place on the straight part
  const deckOf = x => World.deckY(course(x));
  function use(course_, isOut) {
    C = course_; out = isOut ? 1 : -1; zl = (isOut ? C.finish : C.start) * SL; const k = (C.dir === 'E') === !!isOut ? 'A' : 'R'; st = SITE[k] || build(k, deckOf); if (!C.ends) C.ends = {}; kd = C.ends[out] || (C.ends[out] = convert()); return st;
  }
  /** The last few hundred feet of the straight part, taken over from the race so that both pictures show the same things. */
  function convert() {
    const c = { walls: [], props: [], y: new Float32Array(260) }, sgn = out, lat = x => -x * sgn; for (let i = 0; i < 260; i++) c.y[i] = deckOf(XC - i * 2); const s0 = Math.floor(course(0) / SL), dir = -out;
    for (let i = 0; i < 74; i++) { const sg = s0 + dir * i; if (sg < 1 || sg >= C.N - 1) break; const x = (sg * SL - zl) * sgn - J, dk = C.y[sg]; if (x > -3) continue;
      for (const o of C.obj[sg]) { if (o.y !== undefined && o.y !== 0 && o.y !== 1 || o.over && o.n !== 'gantry' || Math.abs(o.x) > 120 || o.big || o.hide || Signs.has(o.n) || !S[o.n] || st.k === 'A' && o.y === 1 && lat(o.x) > 0 && x > -92) continue; /* the race plants oaks where the lawn really is */ c.props.push({ n: o.n, x, y: lat(o.x), z: o.y === 1 ? 0 : dk, f: o.f, k: o.k, flip: o.n === 'lamp' ? o.x < 0 : !!o.flip, lamp: o.lamp, tree: o.tree, gate: o.gate, over: o.over, p: o.p, anim: o.anim }); }
      for (const w of C.wal[sg]) { const src = w.art && S['a_' + w.art] ? 'a_' + w.art : (w.a ? 'a_' : w.b ? 'b_' : 'w_') + w.tex; if (!S[src]) continue; const X = w.edge ? C.E[sg] : w.x, y = lat(w.side * X), p = src.startsWith('a_') && w.pa || w.p, o = (w.s0 || 0) * SL, za = w.street ? 0 : dk, zc = w.street ? 0 : C.y[sg + 1], x2 = ((sg + 1) * SL - zl) * sgn - J, m = w.side > 0 ? -1 : 1; c.walls.push({ n: src, xa: x, ya: y, xb: x2, yb: y, za: za + (w.lift || 0), zb: zc + (w.lift || 0), h: w.h, tw: p, ua: m * (sg * SL - o), ub: m * ((sg + 1) * SL - o), sh: w.side > 0 && !w.b ? 1 : 0 }); }
      for (const b of C.bld[sg]) { const y = lat(b.side * b.x), x2 = (b.b * SL - zl) * sgn - J, L = (b.b - b.a) * SL, m = b.side > 0; if (x2 > 6 || x > 6) continue; c.walls.push({ n: 'b_' + b.S, xa: x, ya: y, xb: x2, yb: y, za: 0, zb: 0, h: b.h, tw: b.tile || L, ua: m ? L : 0, ub: m ? 0 : L, sh: b.side < 0 ? 0 : 1 }); if (!b.part) c.walls.push({ n: 'b_' + (b.flipEnds ? b.B : b.F), xa: x, ya: y, xb: x, yb: lat(b.side * (b.x + b.w)), za: 0, zb: 0, h: b.FH || b.h, tw: b.w, ua: m ? 0 : b.w, ub: m ? b.w : 0, sh: b.side < 0 ? 1 : 0 }); }
      for (const r of C.row[sg]) { let q = r.x0; for (const f of r.faces) { c.walls.push({ n: 'b_' + f.t, xa: x, ya: lat(r.side * q), xb: x, yb: lat(r.side * (q + f.w)), za: 0, zb: 0, h: f.h, tw: f.w, ua: r.side < 0 ? f.w : 0, ub: r.side < 0 ? 0 : f.w, sh: r.side < 0 ? 1 : 0 }); q += f.w + 2.4; } }
    }
    return c;
  }

  // ---- the ground, one column of the screen at a time, near to far ----------------------------------------------------------
  const RR = [33, 28, 23, 18.5, 14, 9], NZ = Float32Array.from({ length: 4096 }, (_, i) => hash(i & 63, i >> 6)), modf = (v, k) => { const q = v / k; return (q - Math.floor(q)) * k; }; // modf: the built-in remainder is many times slower, and this runs for every dot of the path
  /** cam: x, y, z, a (which way it faces), f, cx, hy. Draws from z0 to z1 feet away. high: also draw the city beyond, for when the camera is up in the air. */
  function land(cam, z0, z1, high) {
    const W = Gfx.W, H = Gfx.H, fb = Gfx.fb, f = cam.f, hy = cam.hy, cz = cam.z, co = Math.cos(cam.a), si = Math.sin(cam.a), P = KT.pal(cam.stage), sea = C.stages[cam.stage].season, G1 = st.h, D1 = st.d, S1 = st.s, Q1 = st.q, E1 = st.e, K1 = st.g, L1 = st.l, oy = st.oy, ky = kd.y, isR = st.k === 'R', dk = Math.round(6 * night), lz = C.lampZ;
    const lit = P.lit, dim = P.dp, shd = P.sh, CO = ix('CONC', 0), YP = ix('YPNT', 1), WP = ix('WPNT', 1), RAIL = ix('GALV', 3), TIE = ix('BARK', 1), GR = ix('GRASS', 0), T0 = [TX.lawn, sea === 'winter' ? TX.winter : TX[sea], TX.conc, TX.asph, TX.cind, TX.sand], conc = TX.conc, rubr = TX.rubr, E0 = C.E[clamp(course(-90) / SL | 0, 0, C.N)], mk = st.marks[0], ms = mk && S[mk.sp] && S[mk.sp][mk.f][0], faceA = ix('GRYW', 2), faceB = ix('GRASS', 1), north = high && !isR ? 146 - oy : 1e9, ink = lit[256 * 2 + ix('LEAFA', 0)], belt = KT.nearPal[256 * 9 + ix('LEAFA', 1)], top = Math.max(0, hy + 3);
    for (let x = 0; x < W; x++) {
      const q = (x + .5 - cam.cx) / f, dx = co + si * q, dy = si - co * q; let z = z0, h = 0, y = 0, yb = H, first = 1;
      for (; ;) {
        const X = cam.x + dx * z, Y = cam.y + dy * z; let h2, far = 0;
        if (X < XC) { const aY = Y < 0 ? -Y : Y; if (aY <= E0 + .8) { const u = (XC - X) * .5, i = u | 0; h2 = i < 258 ? ky[i] + (ky[i + 1] - ky[i]) * (u - i) : ky[259]; } else if (high) { h2 = city(X, Y, 0); far = 1; } else h2 = 0; }
        else { const u = X - OX, v = Y - oy; if (u < 0 || v < 0 || u >= N - 1 || v >= N - 1 || v > north && X < AV.walk) { if (high) { h2 = city(X, Y, 0); far = 1; } else { h2 = 0; far = 1; } } else { const i = u | 0, j = v | 0, a = u - i, b = v - j, o = j * N + i; h2 = (G1[o] * (1 - a) + G1[o + 1] * a) * (1 - b) + (G1[o + N] * (1 - a) + G1[o + N + 1] * a) * b; } }
        const y2 = hy + f * (cz - h2) / z;
        if (first) { first = 0; h = h2; y = y2 > H ? y2 : H; z = z; if (y2 < H) { yb = H; } }
        else if (y2 < yb) {
          const zp = z - step, ya = y2 <= .5 ? 0 : Math.ceil(y2 - .5);
          if (ya < yb) {
            const sc = f / z, mip = sc > 6.4 ? 0 : sc > 3.2 ? 1 : sc > 1.6 ? 2 : sc > .8 ? 3 : 4, pp = 8 / (1 << mip), m = (128 >> mip) - 1, sh = 7 - mip, fg = KT.fogAt(z), lo = fg * 256, span = y - y2 || 1, iz0 = 1 / zp, iz1 = 1 / z, wide = .5 / sc, dv = z * z / (f * Math.max(2, cz - h2)), cliff = h2 - h > step * 1.7 && h2 - h > 1.6 && (far || X < XC);
            if (cliff) { let c; if (far) c = city(X, Y, 1); else { const n = hash(x >> 1, 7); c = shd[lo + (n < .5 ? faceA : faceB)]; } for (let r = ya, o = ya * W + x; r < yb; r++, o += W) { fb[o] = c; zb[o] = z; } }
            else for (let r = yb - 1, o = r * W + x; r >= ya; r--, o -= W) {
              const t = (y - r - .5) / span, zz = 1 / (iz0 + (iz1 - iz0) * (t < 0 ? 0 : t > 1 ? 1 : t)), xx = cam.x + dx * zz, yy = cam.y + dy * zz; zb[o] = zz; let d, s, k = 0, l = 0, c = 0, lm = -1;
              if (xx < XC) { d = -yy; s = xx; const a = d < 0 ? -d : d; if (a > E0 + .8) { if (high) { fb[o] = city(xx, yy, 2, fg); continue; } k = isR && !C.old && inLot(xx, yy) ? 3 : 0; } else k = a > E0 ? 9 : 1; }
              else {
                const u = xx - OX, v = yy - oy; if (u < 0 || v < 0 || u >= N - 1 || v >= N - 1 || v > north && xx < AV.walk) { fb[o] = high ? city(xx, yy, 2, fg) : ink; continue; }
                const i = u | 0, j = v | 0, a = u - i, b = v - j, p = j * N + i, w0 = (1 - a) * (1 - b), w1 = a * (1 - b), w2 = (1 - a) * b, w3 = a * b; d = D1[p]; s = S1[p]; const dd = D1[p + N + 1] - d; if ((d < 14.2 && d > -14.2 || xx < 8) && dd < 2 && dd > -2) { d = d * w0 + D1[p + 1] * w1 + D1[p + N] * w2 + D1[p + N + 1] * w3; s = s * w0 + S1[p + 1] * w1 + S1[p + N] * w2 + S1[p + N + 1] * w3; } if (dk) lm = st.lamp[p];
                const n1 = NZ[(yy * 6 & 63) << 6 | xx * 6 & 63], pj = (v + n1 * 1.6 - .3 | 0) * N + (u + (n1 * 7 % 1) * 1.6 - .3 | 0); k = (isR || xx < AV.walk - 2 && yy < 126 ? K1[pj] : K1[p]) || 0; l = L1[p] + (n1 * 16 - 8) >> 4; const on7 = K1[p] === 7; if (on7) k = 7; else if (k === 7) k = 0;
                if ((on7 || K1[p + 1] === 7 || K1[p + N] === 7 || K1[p + N + 1] === 7) && !(d < 12.28 && d > -12.28)) { const e = E1[p] * w0 + E1[p + 1] * w1 + E1[p + N] * w2 + E1[p + N + 1] * w3, qq = Q1[p] * w0 + Q1[p + 1] * w1 + Q1[p + N] * w2 + Q1[p + N + 1] * w3, ae = e < 0 ? -e : e; if (ae < 5.15) { c = conc[mip][(((qq + 64) * pp * .34 | 0) & m) << sh | (((e + 64) * pp | 0) & m)]; if (dv < 1.7 && modf(qq, 8) < (dv > .1 ? dv : .1)) c = CO + (dv < .3 ? 1 : 2); if (ae > 4.65) c = CO + 2; } else if (on7) k = 0; }
              }
              const ad = d < 0 ? -d : d; let L = lit;
              if (c) void 0;
              else if (ad < 12.28) {
                const vs = zl + out * (s + J), la = d * out;
                if (ad < 9) {
                  c = conc[mip][((vs * pp * .34 | 0) & m) << sh | (((la + 512) * pp | 0) & m)]; const jm = dv < 1.7 ? modf(vs, 8) : 9; if (jm < (dv > .1 ? dv : .1)) c = CO + (dv < .3 ? 1 : dv < .7 ? 2 : 3); if (ad < (wide > .3 ? wide : .3) && modf(vs, 15) < 4.6) c = YP;
                  if (ms && sc > 2.6 && s > mk.s - 5.5 && s < mk.s + 5.5) { const mu = ((la + 5.5) * ms.ppf | 0), mv = (5.5 - out * (s - mk.s)) * ms.ppf | 0; if (mu >= 0 && mu < ms.w && mv >= 0 && mv < ms.h) { const q = ms.src[ms.o + mv * ms.pw + mu]; if (q) c = q; } }
                } else if (ad < 12) c = rubr[mip][((vs * pp * .34 | 0) & m) << sh | (((la + 512) * pp | 0) & m)]; else c = CO + 2;
              } else if (k === 9) c = CO + 3;
              else if (k === 1) { const on = xx < 8; c = T0[1][mip][(((on ? zl + out * (s + J) : yy + 512) * pp * (on ? .34 : .6) | 0) & m) << sh | ((((on ? d * out : xx) + 512) * pp | 0) & m)]; if (l < 0) L = l < -1 ? shd : dim; }
              else { const kk = k === 7 ? 0 : k, t = T0[kk]; c = t[mip][(((yy + 512) * pp | 0) & m) << sh | (((xx + 512) * pp | 0) & m)]; if (kk === 0) { if (l > 0) { if (c < GR + 5) c++; } else if (l < 0) { if (c > GR && l < -1) c--; L = l < -1 ? shd : dim; } } else if (kk === 3 && !isR && xx > AV.curb) c = paint(xx, yy, c); else if (kk === 4) { const q = modf(xx * .92 + yy * .39, 34); if (q < .7 || q > 4.7 && q < 5.4) c = RAIL; else if (q < 6 && modf(yy * .92 - xx * .39, 2.2) < .9) c = TIE; } }
              let e = lo; if (dk) { let bd; if (lm < 0) { const i = C.lampIx[clamp((zl + out * (s + J)) / SL | 0, 0, C.N)], p = lz[i]; if (p) { const a = zl + out * (s + J) - p.z, b = d * out - p.x; bd = Math.sqrt(a * a + b * b); } else bd = 99; } else { const p = st.lamps[lm], a = xx - p.gx, b = yy - p.gy; bd = Math.sqrt(a * a + b * b); } bd += ((o * 7 + r * r * 3) & 7) * .34 - 1.2; let n = 6; while (n > 0 && bd < RR[6 - n]) n--; e = Math.min(13, fg + Math.round(n * night)) * 256; }
              fb[o] = L[e + c];
            }
            yb = ya;
          }
        }
        if (yb <= 0 || z >= z1) { if (!high && yb > top) for (let r = top, o = r * W + x; r < yb; r++, o += W) { fb[o] = belt; zb[o] = z1; } break; } h = h2; y = y2; const step_ = z < 26 ? .55 : z * (high ? .017 : .021); step = step_; z += step_;
      }
    }
  }
  let step = 0;
  /** The blocks around, for a camera in the air: lots twenty-five feet wide, houses on the street, garages on the alley, a tree for most of them. want 0: height, 1: the face of whatever steps up, 2: the top of it. */
  const YB = Course.YMCA.parts.map(([a, k, d]) => { const K = Course.KIT[k], x = (a - Course.WEST) * SL; return { k, x0: x, x1: x - K.n * SL, y0: -d, y1: -d - K.w, h: K.h }; }).sort((p, q) => q.h - p.h), LOT = { x0: -10, x1: YB[0].x1 - 60, y0: -27, y1: -132 }, inLot = (x, y) => x < LOT.x0 && x > LOT.x1 && y < LOT.y0 && y > LOT.y1;
  /** The Y from the air, and its parking lot. Same arguments as city(), below. */
  function why(x, y, want, fg, P) {
    let h = 0, c = 0, fc = 0; for (const b of YB) if (x < b.x0 && x > b.x1 && y < b.y0 && y > b.y1) { const e = Math.min(b.x0 - x, x - b.x1, b.y0 - y, y - b.y1); if (b.k === 'ymv') { const u = Math.min(1, Math.abs((y - (b.y0 + b.y1) / 2 - 3) / 15.5)); h = 48 + 20 * Math.sqrt(1 - u * u); c = ix('SIDE', u < .3 ? 4 : u < .6 ? 3 : u < .85 ? 2 : 1); if (Math.floor(x / 1.1) % 6 === 0) c = ix('SIDE', 1); fc = ix('SIDE', 2); if (h < 49) continue; } else if (b.k === 'ymp') { h = b.h; const q = modf(x, 14), r = modf(y, 18); c = e < 1.1 ? ix('BBUF', 5) : q > 3 && q < 11 && r > 4 && r < 12 ? ix('GLAS', 3) : ix('GRYW', 3); fc = ix('BBUF', 4); } else { h = b.h; const q = modf(x, 19), r = modf(y, 23); c = e < 1.3 ? ix('TEAL', 3) : q > 7 && q < 12 && r > 8 && r < 14 ? ix('GALV', 3) : ix('ASPH', 1); fc = ix('BRED', 3); } break; }
    if (!h) { const r = modf(-y - 30, 40); c = (r < 1 || r > 17 && r < 18) && 0 || r < 17 && modf(x, 9.5) < 1 ? ix('WPNT', 1) : ix('ASPH', 2 + (hash(x | 0, y | 0) > .8 ? 1 : 0)); fc = ix('CONC', 2); }
    if (want === 0) return h; const lo = Math.min(13, KT.fogAt(cur.zz || 300) + Math.round(3 * night)) * 256; return want === 1 ? P.sh[lo + fc] : P.lit[Math.min(13, fg + Math.round(3 * night)) * 256 + c];
  }
  function city(x, y, want, fg = 0) {
    const bx = ((x + 3310) % 330 + 330) % 330, cx = Math.floor((x + 3310) / 330), by = ((y + 6600 - 60) % 660 + 660) % 660, P = KT.pal(C.stages[0] ? Math.min(4, cur.stage) : 0); if (st.k === 'R' && !C.old && inLot(x, y)) return why(x, y, want, fg, P); if (st.k === 'A') { if (x < -95 && x > -180 && y > 12 && y < 150) return want === 1 ? P.sh[ix('CONC', 2)] : marsh(x, y, want, fg, P); if (y > 146 && y < 262 && x > -96 && x <= AV.walk) return block(x, y, want, fg, P); } if (st.k === 'A' && x > AV.walk && x < AV.far + 10) return want === 0 ? 0 : P.lit[Math.min(13, fg + Math.round(3 * night)) * 256 + (x < AV.curb || x > AV.far ? ix('CONC', 3) : paint(x, y, ix('ASPH', 2)))];
    let h = 0, c = 0, fc = 0; const strX = bx < 33 || bx > 297, d = bx < 165 ? bx - 33 : 297 - bx, lot = Math.floor((y + 9000) / 25), v = (y + 9000) - lot * 25, r = hash(cx * 2 + (bx < 165 ? 0 : 1), lot);
    if (by < 60) { h = 0; c = by > 14 && by < 46 ? ix('ASPH', 2) : ix('CONC', 3); }
    else if (strX) { const e = Math.min(bx, 330 - bx), t = hash(cx + 40, Math.floor((y + 9000) / 34) + (bx < 165 ? 0 : 500)), ty = (y + 9000) % 34 - 17, td = (e - 24) * (e - 24) + ty * ty; if (t < .62 && td < 120) { h = 14 + 12 * Math.sqrt(1 - td / 120); c = ix('LEAFA', 1 + Math.min(3, (1 - td / 120) * 3 + hash(x * 2 | 0, y * 2 | 0) * 1.4 | 0)); fc = ix('LEAFA', 1); } else c = e < 15 ? ix('ASPH', 2) : e < 20 ? ix('GRASS', 2) : ix('CONC', 3); }
    else if (d > 124) c = ix('ASPH', 3); else if (d > 16 && d < 72 && v > 2 && v < 23) { h = r < .3 ? 24 : r < .8 ? 34 : 42; const g = r > .3 && r < .52; if (g) h += 7 - Math.abs(v - 12.5) * .7; c = g ? (v < 12.5 ? ix('ROOF', 2) : ix('ROOF', 1)) : r < .7 ? ix('ASPH', 1) : r < .86 ? ix('GRYW', 3) : ix('BBRN', 2); if (!g && (v < 3.4 || v > 21.6 || d < 17.4 || d > 70.6)) c = ix('BBUF', 3); fc = r < .5 ? ix('BRED', 2) : r < .72 ? ix('BBUF', 2) : r < .9 ? ix('GRYW', 2) : ix('BBRN', 3); }
    else if (d > 100 && d < 121 && v > 2 && v < 22) { h = 11; c = r < .5 ? ix('ASPH', 2) : ix('ROOF', 2); fc = ix('BRED', 1); } else { const t = hash(cx * 3 + 1, lot + 70); if (t < .30 && d > 74) { const a = d - 86, b = v - 12, q = a * a + b * b; if (q < 90) { h = 12 + 9 * Math.sqrt(1 - q / 90); c = ix('LEAFA', 2 + (hash(x * 2 | 0, y * 2 | 0) * 2 | 0)); fc = ix('LEAFA', 1); } else c = ix('GRASS', 2); } else c = ix('GRASS', 1 + (hash(x | 0, y | 0) * 2 | 0)); }
    if (want === 0) return h; const lo = Math.min(13, KT.fogAt(cur.zz || 300) + Math.round(3 * night)) * 256; return want === 1 ? P.sh[lo + (fc || ix('BRED', 1))] : P.lit[Math.min(13, fg + Math.round(3 * night)) * 256 + c];
  }
  /** Marshfield, where the ramp comes down, and the lawn in front of the church. */
  function marsh(x, y, want, fg, P) { if (want !== 2) return 0; const q = Math.abs(x + 121), c = q < 15 ? q < .4 && modf(y, 24) < 9 ? ix('YPNT', 1) : ix('ASPH', 2) : q < 16 || q > 19 && q < 25 ? ix('CONC', 3) : ix('GRASS', 1 + (hash(x | 0, y | 0) * 3 | 0)); return P.lit[Math.min(13, fg + Math.round(3 * night)) * 256 + c]; }
  /** Those houses from above: a parapet round each flat roof, a hatch and a vent on it, and yards in between. Same arguments as city(). */
  function block(x, y, want, fg, P) {
    let h = 0, c = 0; for (const b of NORTH) if (x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1) { const e = Math.min(x - b.x0, b.x1 - x, y - b.y0, b.y1 - y); if (b.bow) { const u = Math.abs((y - (b.y0 + b.y1) / 2) / 25); h = b.h - 1 + 7 * (1 - u * u); c = modf(x, 13) < .8 ? ix('ASPH', 2) : ix('GRYW', u < .3 ? 4 : u < .65 ? 3 : 2); } else { const q = x - b.x0, r = y - b.y0; h = e < 1.2 ? b.h : b.h - 2; c = e < 1.2 ? ix('BBUF', 3) : q > 12 && q < 17 && r > 8 && r < 13 ? ix('GALV', 3) : q > 30 && q < 33 && r > 14 && r < 17 ? ix('BRED', 3) : ix(b.k === 'tav' ? 'GRYW' : 'ASPH', b.k === 'grey' ? 2 : 1); } break; }
    if (!h) c = x > 36 && x < 43 ? ix('ASPH', 3) : ix('GRASS', 1 + (hash(x | 0, y | 0) * 2 | 0)); if (want === 0) return h; const n = Math.round(3 * night); return want === 1 ? P.sh[Math.min(13, KT.fogAt(200) + n) * 256 + ix('BRED', 2)] : P.lit[Math.min(13, fg + n) * 256 + c];
  }
  /** What is painted on Ashland: two yellow lines down the middle, dashes between the lanes, an edge line, and the crossing by the trail. */
  function paint(x, y, c) { const q = Math.abs(x - AV.mid); if (x > AV.far) return c; if (y > -24 && y < -14) return modf(x, 4.4) < 2.3 ? ix('WPNT', 2) : c; if (q < .95 && q > .25) return ix('YPNT', 1); if (q > 12 && q < 12.7 && modf(y, 36) < 11 || q > 25 && q < 25.7) return ix('WPNT', 1); return c; }
  const cur = { stage: 0, zz: 0 };

  // ---- walls and everything that faces you --------------------------------------------------------------------------------------
  function strip(cam, w, P) {
    const src = S[w.n]; if (!src) return; const co = Math.cos(cam.a), si = Math.sin(cam.a), f = cam.f, W = Gfx.W, H = Gfx.H, fb = Gfx.fb; let ax = w.xa - cam.x, ay = w.ya - cam.y, bx = w.xb - cam.x, by = w.yb - cam.y, za = ax * co + ay * si, zc = bx * co + by * si; if (za < 1.4 && zc < 1.4) return; let la = ax * si - ay * co, lb = bx * si - by * co, ua = w.ua, ub = w.ub, ha = w.za, hb = w.zb; const NR = 1.4;
    if (za < NR) { const t = (NR - za) / (zc - za); la += (lb - la) * t; ua += (ub - ua) * t; ha += (hb - ha) * t; za = NR; } else if (zc < NR) { const t = (NR - zc) / (za - zc); lb += (la - lb) * t; ub += (ua - ub) * t; hb += (ha - hb) * t; zc = NR; }
    let xa = cam.cx + f * la / za, xb = cam.cx + f * lb / zc, fr = w.f || 0; if (w.ring) { const inside = (cam.x - w.xa) * (w.cx - w.xa) + (cam.y - w.ya) * (w.cy - w.ya) > 0; if (inside) fr = w.b; } else if (xa > xb && w.back) return;
    const flip = xa > xb; if (flip) { let t = xa; xa = xb; xb = t; t = za; za = zc; zc = t; t = ua; ua = ub; ub = t; t = ha; ha = hb; hb = t; } const x0 = Math.max(0, Math.round(xa)), x1 = Math.min(W, Math.round(xb)); if (x0 >= x1) return;
    const zm = Math.min(za, zc), tex = Gfx.pick(src[fr % src.length], f / Math.max(zm, 2)), fg = Math.min(13, KT.fogAt((za + zc) / 2) + Math.round(w.dim === undefined ? 2 * night : w.dim * night)), lo = fg * 256, lut = w.sh ? P.sh : P.lit, inv = 1 / (xb - xa), ia = 1 / za, ib = 1 / zc, ppu = w.tw ? tex.w / w.tw : w.tile ? tex.w / w.tile : tex.ppf, tw = tex.w, th = tex.h, pw = tex.pw, sr = tex.src;
    for (let x = x0; x < x1; x++) {
      const t = clamp((x + .5 - xa) * inv, 0, 1), iz = ia + (ib - ia) * t, z = 1 / iz; let u = (ua * ia * (1 - t) + ub * ib * t) * z * ppu | 0; u %= tw; if (u < 0) u += tw; const b = ha * ia * (1 - t) + hb * ib * t, base = b * z, y1 = cam.hy + f * (cam.z - base) * iz, y0 = y1 - f * w.h * iz, r0 = Math.round(y0), r1 = Math.round(y1); if (r1 <= r0) continue;
      const dv = th / (r1 - r0), ya = Math.max(0, r0), yb = Math.min(H, r1), o = tex.o + u; for (let y = ya, d = ya * W + x; y < yb; y++, d += W) { if (zb[d] < z - .35) continue; const c = sr[o + ((y - r0 + .5) * dv | 0) * pw]; if (c) { fb[d] = lut[lo + c]; zb[d] = z; } }
    }
  }
  /** A sprite that hides behind whatever is nearer. */
  function stand(sp, x, y, sc, lut, lo, flip, z, gone) {
    const W = Gfx.W, H = Gfx.H, fb = Gfx.fb, dw = Math.max(1, Math.round(sp.w * sc)), dh = Math.max(1, Math.round(sp.h * sc)), x0 = Math.round(x - (flip ? sp.w - 1 - sp.ax : sp.ax) * sc), y0 = Math.round(y - sp.ay * sc), xa = Math.max(0, x0), xb = Math.min(W, x0 + dw), ya = Math.max(0, y0), yb = Math.min(H, y0 + dh); if (xa >= xb || ya >= yb) return; const du = sp.w / dw, dv = sp.h / dh, src = sp.src;
    for (let j = ya; j < yb; j++) { const row = sp.o + ((j - y0 + .5) * dv | 0) * sp.pw; for (let i = xa, d = j * W + xa; i < xb; i++, d++) { if (zb[d] < z) continue; if (gone && ((i + j * 2) & 3) < gone) continue; let u = (i - x0 + .5) * du | 0; if (flip) u = sp.w - 1 - u; const c = src[row + u]; if (c) fb[d] = lut[lo + c]; } }
  }
  const list = [], SERV = { spring: 'serv_b', summer: 'serv_j', fall: 'serv', winter: 'serv_w' };
  function things(cam, P, z0, folk, T) {
    const sv = SERV[C.stages[cam.stage].season];
    const co = Math.cos(cam.a), si = Math.sin(cam.a), W = Gfx.W, f = cam.f, L = World.L, nt = L.night; list.length = 0;
    const add = p => { const u = p.x - cam.x, v = p.y - cam.y, z = u * co + v * si; if (z < 4 || z < z0 || z > 520) return; const la = u * si - v * co, s = f / z, x = cam.cx + la * s; if (x < -260 || x > W + 260) return; list.push({ p, z, x, s, y: cam.hy + (cam.z - p.z) * s }); };
    for (const p of st.props) if (!p.air || cam.air) add(p); if (cam.air && st.cars) { for (const p of st.pets) add(p); for (const p of st.cars) { p.y = modf(p.y0 + p.v * T, 300) - 130; add(p); } } for (const p of kd.props) add(p); if (folk) { for (const p of st.folk) add(p); if (folk.length) for (const p of folk) add(p); } list.sort((a, b) => b.z - a.z);
    for (const q of list) {
      const p = q.p, s = q.s * (p.k || 1), fr = p.set || p.p && S[p.n + 'p'] || S[p.n === 'serv' ? sv : p.n]; if (!fr || s < 1.5 && /^(daff|grass|cone|susan|sage)$/.test(p.n)) continue; const man = p.set || p.n.startsWith('fan') || p.pet, f_ = p.anim || man ? (T * (p.pet ? 1.2 : man ? 7 : p.anim) + Math.abs(p.x) | 0) % fr.length : (p.f || 0) % fr.length, sp = Gfx.pick(fr[f_], s), lo = Math.min(13, KT.fogAt(q.z) + (night > 0 && !p.lamp ? Math.round((man ? 1 : 2) * night) : 0)) * 256, hide = !p.over && q.z < cam.near + 1.5 && Math.abs(q.x - cam.cx) < 46 + 3 * s; if (hide && q.z < cam.near * .8) continue;
      if (p.car) Gfx.shadow(q.x, q.y, sp.w * s / sp.ppf * .46, Math.max(1.5, 1.6 * s));
      stand(sp, q.x, q.y, s / sp.ppf, man ? World.cosPal[p.pal === undefined ? Math.abs(p.x * 7 + p.y * 3 | 0) % World.cosPal.length : p.pal] : P.lit, lo, p.flip, q.z - 1.6, hide ? 2 : 0); if (p.gate !== undefined) Signs.gate(p.gate, q.x, q.y, s, P.lit, lo);
      if (p.lamp && nt > .4) { const k = clamp((nt - .4) * 1.7, 0, 1), hx = q.x + (p.flip ? 1 : -1) * 8.6 * s, hy = q.y - 15.6 * s, r = 6.4 * s; if (r > 1.2) Gfx.glow(hx, hy, Math.min(r, 90), [235, 205, 150], k * (q.z < 14 ? .5 : 1)); if (s < 1.6) Gfx.rect(hx - 1, hy, 2, 1, 0xffd8f8ff); }
    }
  }
  /** One picture of a site: sky, ground, walls, things. cam.turn is how far round the camera has swung from the way the race runs, in the sky's own pixels. */
  function draw(cam, T, o = {}) {
    const W = Gfx.W, H = Gfx.H; if (zb.length < W * H) zb = new Float32Array(W * H); zb.fill(1e9, 0, W * H); night = World.dark; const P = KT.pal(cam.stage); cur.stage = cam.stage; if (night) for (const p of st.lamps) if (p.gx === undefined) { const q = st.d[Math.round(p.y - st.oy) * N + Math.round(p.x - OX)], a = at(st.T, st.s[Math.round(p.y - st.oy) * N + Math.round(p.x - OX)], 'a'), d = 8 * Math.sign(q); p.gx = p.x - Math.sin(a) * d; p.gy = p.y + Math.cos(a) * d; }
    if (!o.only) World.background(cam, T); land(cam, o.z0 || 3.4, o.z1 || 330, !!o.high); if (!o.only) for (const w of kd.walls) strip(cam, w, P); /* from the race, the last blocks are the race's own to draw: these lie in a straight line, and the last bend would swing them across the path */ for (const w of st.walls) if (!(cam.air ? w.low : w.air)) strip(cam, w, P); things(cam, P, o.z0 || 0, o.folk, T);
  }

  // ---- the run in and the run out ---------------------------------------------------------------------------------------------------
  // Both are played with the race's own runner, light and crowd. in: down out of the air, around the bend and up to the starting line while the
  // count runs. out: from the last line into the loop. At Ashland that ends facing you, with the wall and the fireworks behind. At Ridgeway it
  // goes up the mound, all the way around, to the one spot where the sun drops into the notch.
  let show = null, held = null, last_ = null, fade = 0, flash = 0; const view = { near: 12, sink: 0, sink2: 1, turn: 0 }, IN = 4.38, COUNT = 2.46, EASY = IN - 1.5; // one bar of the tune from the landing, then the count
  const HIGH = { A: { x: 206, y: 74, z: 104, a: 183, hf: .25, over: .7 }, R: { x: 200, y: -26, z: 100, a: 172, hf: .25 } }, wrap = a => { a = (a + Math.PI) % (2 * Math.PI); return (a < 0 ? a + 2 * Math.PI : a) - Math.PI; };
  const line_ = () => ({ x: [], y: [], a: [], z: [], n: 0 }), push = (r, x, y, a, z) => { r.x.push(x); r.y.push(y); r.a.push(a); r.z.push(z); }, pick = (v, u) => { const q = clamp(u, 0, v.length - 1.001), i = q | 0; return v[i] + (v[i + 1] - v[i]) * (q - i); };
  /** Heading a few steps ahead, evened out, so the view leans into a bend before the feet get there. */
  function settle(r, back, ahead) { let w = 0; for (let i = 1; i < r.a.length; i++) { let d = r.a[i] + w - r.a[i - 1]; while (d > Math.PI) { w -= 2 * Math.PI; d -= 2 * Math.PI; } while (d < -Math.PI) { w += 2 * Math.PI; d += 2 * Math.PI; } r.a[i] += w; } const n = r.a.length, sum = [0]; for (const a of r.a) sum.push(sum[sum.length - 1] + a); r.h = r.a.map((_, i) => { const p = Math.max(0, i - back), q = Math.min(n - 1, i + ahead); return ((sum[q + 1] - sum[p]) + r.a[n - 1] * (i + ahead - q) + r.a[0] * (p - (i - back))) / (back + ahead + 1); }); r.n = n - 1; return r; }
  const can = (G, kind) => !G.calm && !G.demo && (G.route === 'E' || G.route === 'W' || G.route === 'R' && kind === 'out') && Gfx.hasPack('ends');
  /** Get both ends of a race ready, so nothing has to be built while somebody is running. */
  function prime(c) { if (!c.cut) return; use(c, true); if (!c.old) use(c, false); }
  function begin(kind, G) {
    if (!can(G, kind)) return false; const inn = kind === 'in'; use(G.C, !inn); const r = line_(), T = st.T, P = G.P; show = { kind, t: 0, u: 0, G, r, v: P.v, len: inn ? IN : st.k === 'A' ? 7.4 : 9.2, x0: P.x, stage: G.stage, f0: G.cam.f, sky: G.C.heading[inn ? G.C.start : G.C.finish] * 38, face: 0, step: 0, base: G.cam.sky };
    if (inn) { const s1 = -J + 9 * SL, s0 = s1 + 46 * EASY + 31 * 1.5; for (let s = s0; s >= s1 - 40; s--) push(r, at(T, s, 'x'), at(T, s, 'y'), at(T, s, 'a') + Math.PI, at(T, s, 'z')); show.a0 = Math.PI; settle(r, 3, 24); }
    else { const s0 = P.z - zl - J; if (st.k === 'A') for (let s = s0; s < st.end - 4; s++) push(r, at(T, s, 'x'), at(T, s, 'y'), at(T, s, 'a'), at(T, s, 'z')); else { for (let s = s0; s < 8; s++) push(r, s, 0, 0, at(T, s, 'z')); const R = st.R; for (let i = 0; i <= R.n; i++) push(r, R.x[i], R.y[i], R.a[i], R.z[i]); } show.a0 = 0; settle(r, 4, st.k === 'A' ? 24 : 17); show.fans = Actors.list.filter(a => a.kind === 'fan' && a.z < zl + J && a.z > zl - 30).map(a => ({ n: 'fan', set: a.set, pal: a.pal, x: a.z - zl - J, y: -a.x, z: World.deckY(a.z) })); hold(); flash = 1; }
    return true;
  }
  /** Keep the picture that is on the glass, and let the next one come up through it. */
  function hold() { held = new Uint32Array(Gfx.fb); held.w = Gfx.W; fade = 1; }
  /** Straight to a clean picture, with no flash and nothing left over from the one before. */
  function settle_() { flash = fade = 0; held = null; }
  function stop(soft) { if (show && soft && last_) { held = last_; fade = 1; last_ = null; } show = null; }
  function tick(dt, G) {
    if (!show) return; const w = show, P = G.P; w.t += dt; if (w.kind === 'in') { w.t = clamp(w.t, 0, IN); const t = w.t, a = Math.min(t, EASY), b = Math.max(0, t - EASY); w.u = 46 * a + 46 * b - 10 * b * b; w.v = 46 - 20 * b; }
    else {
      const n = w.r.n; if (st.k === 'A') { const v = w.u < 214 ? 49 : 0; w.v += (v - w.v) * Math.min(1, dt * 3); w.u = Math.min(n, w.u + w.v * dt); if (!w.face && w.u > 214) { w.face = w.t; w.u = 234; w.v = 26; } if (w.face) { w.v = Math.max(0, 26 - (w.t - w.face) * 17); if (P.bike && (w.rang || 0) < 3 && w.t - w.face > [1.3, 1.52, 3.1][w.rang || 0]) { w.rang = (w.rang || 0) + 1; Snd.play('bell', .7, 1.12); } } }
      else { const left = n - w.u, v = left > 40 ? 50 : Math.max(0, Math.min(50, left * 1.15 + 1)); w.v += (v - w.v) * Math.min(1, dt * 4); w.u = Math.min(n, w.u + w.v * dt); if (left < .6 && !w.face) w.face = w.t; }
      P.z = Math.min(P.z + Math.max(w.v, 20) * dt, (G.C.cut - 3) * SL);
    }
    const v = w.v, cad = v < 1.5 ? 0 : P.bike ? .42 + v / 58 * .72 : 1.05 + v / 58 * 1.12, p0 = P.ph; P.ph += cad * Math.max(0, dt); if (v > 3 && dt > 0 && Math.floor(P.ph * 2) !== Math.floor(p0 * 2) && !(w.face && st.k === 'A' && w.t - w.face > 1.2)) { if (P.bike) Snd.play('spin', clamp(v / 74, .3, .8), .95 + v / 240); else Snd.step('conc', clamp(v / 58, .3, 1)); }
  }
  /** Where the camera and the runner are at this moment. */
  function pose(G) {
    const w = show, r = w.r, W = Gfx.W, H = Gfx.H, c = view, inn = w.kind === 'in', gc = G.cam, port = G.port, ppf = G.ppf, f1 = gc.f0; c.stage = w.stage; c.sk = w.stage; c.cx = W / 2; c.f = inn ? f1 : lerp(w.f0, f1, sm(0, .6, w.t)); c.sunX = gc.sunX; c.sunY = gc.sunY; c.hz = Math.max(60, gc.hy0 * .8); c.sky = w.sky;
    const lat = inn ? 3 : lerp(w.x0, st.k === 'A' ? 2.6 : 0, sm(0, 1.1, w.t)), a = pick(r.a, w.u), h = pick(r.h, w.u), x = pick(r.x, w.u), y = pick(r.y, w.u), z = pick(r.z, w.u), sa = Math.sin(a), ca = Math.cos(a); w.px = x + sa * lat; w.py = y - ca * lat; w.pz = z; w.pa = a; w.lean = clamp((pick(r.a, w.u + 6) - pick(r.a, w.u - 2)) / 8 * w.v * -.9, -1, 1);
    const zp = c.f / ppf, up = (G.feet - gc.hy0) / ppf, bx = x + sa * lat * .86, by = y - ca * lat * .86, q = clamp(w.t / 2.3, 0, 1); let cx = bx - Math.cos(h) * zp, cy = by - Math.sin(h) * zp, cz = z + up, ch = h, hy = gc.hy0; c.near = zp; w.high = 0; c.air = inn && st.k === 'A' && q < 1;
    if (inn && q < 1) { // the runner stays in the picture all the way down: the view turns towards them, and only gives up its own opening angle little by little
      const e = 1 - q * q * (3 - 2 * q), k = HIGH[st.k], aim = (X, Y) => Math.atan2(w.py - Y, w.px - X); cx = lerp(cx, k.x, e); cy = lerp(cy, k.y, e); cz = k.over ? lerp(z + up, k.z, Math.pow(e, k.over)) : z + Math.exp(lerp(Math.log(up), Math.log(k.z - z), e)); if (w.d0 === undefined) { w.d0 = wrap(k.a * RAD - aim(k.x, k.y)); const zz = Math.hypot(w.px - k.x, w.py - k.y) * Math.cos(w.d0); w.y0 = H * k.hf + c.f * (k.z - z) / zz; } const da = wrap(h - aim(bx - Math.cos(h) * zp, by - Math.sin(h) * zp)); ch = aim(cx, cy) + lerp(da, w.d0, e); const zz = Math.max(4, (w.px - cx) * Math.cos(ch) + (w.py - cy) * Math.sin(ch)); hy = lerp(G.feet, w.y0, e) - c.f * (cz - z) / zz; w.high = cz - z > (k.over ? 24 : 34) ? 1 : 0; }
    if (!inn && st.k === 'R') { const e = sm(w.r.n - 34, w.r.n, w.u), l = w.face ? sm(0, 2.6, w.t - w.face) : 0, more = 2.2 * e + 3 * l; cz += more; hy -= more * ppf * 0 + 0; c.lift = more; hy = G.feet - c.f * (cz - z) / zp; }
    c.x = cx; c.y = cy; c.z = cz; c.a = ch; c.hy = Math.round(hy); w.front = 0;
    if (!inn && st.k === 'A' && w.face) { // turned around: the runner comes to you
      const t = w.t - w.face, big = 21, run = 26 * t - 8.5 * t * t, d = t < 1.529 ? run : 26 * 1.529 / 2; c.f = f1; const s1 = 234 - d * 0, X = pick(r.x, s1), Y = pick(r.y, s1), far = c.f / big, gap = Math.max(0, 19.9 - d); w.px = X + gap; w.py = Y; w.pz = pick(r.z, s1); const rise = sm(1.2, 4, t); c.x = X - far; c.y = Y + 1.2; c.z = w.pz + lerp(4.6, 6.4, rise); c.a = -6 * RAD; const feet = Math.round(H * (port ? .70 : .90)); c.hy = Math.round(feet - c.f * (c.z - w.pz) / far); w.front = 1; w.s = c.f / (far + gap); c.near = 4; }
    const ang = Math.abs(wrap(c.a - w.a0)) / RAD, west = G.dir === 'W'; c.turn = -(c.a - w.a0) * TURN; c.sink = west && !inn ? 1 : 0; c.sink2 = west && !inn ? 1 - sm(30, 75, ang) : 1; return c;
  }
  const back_ = p => { p = p - 1; return 1 + 2.4 * p * p * p + 1.4 * p * p; };
  const LIFT = [4, 1, 0, 1, 4, 1, 0, 1];
  function render(G) {
    const w = show, c = pose(G), P = G.P, id = P.set; draw(c, G.T, { high: w.high, z1: w.high ? c.air ? 330 + 1370 * Math.pow(clamp((c.z - w.pz - 24) / 72, 0, 1), 1.5) : 900 : 330, folk: w.fans || true });
    const co = Math.cos(c.a), si = Math.sin(c.a), u = w.px - c.x, v = w.py - c.y, z = Math.max(2, u * co + v * si), la = u * si - v * co, s = c.f / z, x = c.cx + la * s, y = c.hy + (c.z - w.pz) * s, f = P.ph * 8 | 0; w.sx = x; w.sy = y; w.sc = s; G.sx = x; G.sy = y; G.cam.px = x;
    let name, fr, wide = false; if (w.front) { const t = w.t - w.face, going = t < 1.35; name = going ? id + '_front' : id + '_cheer'; fr = going ? f % 8 : (G.T * 7 | 0) % 4; } else if (w.face) { const t = (w.t - w.face) % 5.6; name = t < 3.6 ? id + '_win' : id + '_gasp'; fr = t < 3.6 ? (G.T * 7 | 0) % 4 : (G.T * 3.4 | 0) % 4; } else { const q = c.air ? wrap(w.pa - c.a) / RAD : 0, v = Math.min(9, Math.round((q < -170 ? 180 : q) / 20)); wide = v > 1 && v < 8; name = id + (v > 0 ? '_v' + v * 20 : w.lean < -.45 ? '_runL' : w.lean > .45 ? '_runR' : '_runC'); fr = f % 8; }
    const set = S[name][fr], nat = set[Math.min(set.length - 1, G.ps)], sp = Math.abs(s / nat.ppf - 1) < .03 ? nat : Gfx.pick(set, s), k = Math.abs(s / sp.ppf - 1) < .03 ? 1 : s / sp.ppf, lo = night ? Math.min(3, Math.round(night)) * 256 : 0, fly = !w.face && !P.bike ? Math.round(LIFT[fr] * clamp((w.v - 20) / 40, 0, 1) * s / 14.4) : 0, bob = w.front && !P.bike && w.t - w.face >= 1.35 ? 0 : 0, up = P.bike && !w.front ? Math.round(4 * s / 14.4) : 0;
    if (w.face && st.k === 'R') beam(c, w, x, y);
    const behind = c.air && zb[clamp(Math.round(y), 0, Gfx.H - 1) * Gfx.W + clamp(Math.round(x), 0, Gfx.W - 1)] < z - 2; if (!behind) Gfx.shadow(x, y - up + 1, (P.bike ? w.front ? w.t - w.face < 1.35 ? 10 : 17 : wide ? 24 : 9 : 15 - fly * .6) * s / 14.4, Math.max(1.4, (P.bike && !w.front && !wide ? 10 : 4) * s / 14.4)); if (c.air) stand(sp, x, y - up - fly, k, World.runPal, lo, false, z - 1.6, 0); else Gfx.blit(sp, x, y - up - fly - bob, k, World.runPal, lo, false, Gfx.H);
    if (w.kind === 'in') { if (!last_ || last_.length !== Gfx.fb.length) last_ = new Uint32Array(Gfx.fb.length); last_.set(Gfx.fb); last_.w = Gfx.W; }
  }
  /** The last light comes level through the notch: a warm lane across the floor, and one long shadow. */
  function beam(c, w, x, y) {
    const W = Gfx.W, H = Gfx.H, k = sm(0, 1.4, w.t - w.face), y0 = Math.max(0, Math.ceil(c.hy + (c.z - TOP) * c.f / 34)), sx = W / 2 + (x - W / 2) * .2; for (let r = y0; r < H; r++) { const z = (c.z - TOP) * c.f / (r + .5 - c.hy), s = c.f / z, m = (1.5 + (34 - z) * .085) * s, mid = lerp(sx, x, clamp((r - y0) / Math.max(1, y - y0), 0, 1.6)); for (let q = Math.max(0, Math.round(mid - m)), e = Math.min(W, Math.round(mid + m)), o = r * W + q; q < e; q++, o++) { const d = Math.abs(q - mid) / m, a = d < .62 ? 1 : (q + r) & 1 ? 1 : 0; if (a) Gfx.add(o, 48 * k | 0, 30 * k | 0, 5 * k | 0); } }
    const f = Gfx.fb, n = Math.round((H - y) * k); for (let i = 0; i < n; i++) { const r = Math.round(y) + i; if (r >= H) break; const m = (5.5 + i * .075) * c.f / 12.4 / 14.4; for (let q = Math.max(0, Math.round(x - m)), e = Math.min(W, Math.round(x + m)), o = r * W + q; q < e; q++, o++) f[o] = (((f[o] >>> 1) & 0x7f7f7f) + ((f[o] >>> 3) & 0x1f1f1f) | 0xff000000) >>> 0; }
  }
  /** A spot near the runner, for sparks and paper: ahead, to the side, and up. */
  function project(pz, px, py) { const w = show, P = w.G.P, a = w.front ? w.pa : view.a, d = pz - P.z, l = px - P.x, co = Math.cos(view.a), si = Math.sin(view.a), X = w.px + Math.cos(a) * d + si * l - view.x, Y = w.py + Math.sin(a) * d - co * l - view.y, z = Math.max(1, X * co + Y * si), s = view.f / z; return { x: view.cx + (X * si - Y * co) * s, y: view.hy + (view.z - w.pz - py) * s, s }; }
  /** The last picture of the other world, going out dot by dot, and the flash at the line. */
  const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  function cover(dt) {
    const W = Gfx.W, H = Gfx.H, fb = Gfx.fb; if (fade > 0 && held && held.w === W && held.length === W * H) { const k = fade * 16; for (let y = 0, d = 0; y < H; y++) for (let x = 0; x < W; x++, d++) if (BAY[(y & 3) * 4 + (x & 3)] < k) fb[d] = held[d]; fade -= dt * 7; if (fade <= 0) held = null; } else { fade = 0; held = null; }
    if (flash > 0) { const q = flash * 90 | 0; for (let i = 0, e = W * H; i < e; i++) Gfx.add(i, q, q, q * .9 | 0); flash = Math.max(0, flash - dt * 4.5); }
  }
  // ---- seen from the race ----------------------------------------------------------------------------------------------------------------
  const far = { near: 0 };
  /** What lies beyond the last piece of the straight, drawn before the race draws its own ground in front of it. z: how far off that is, ox: how far a bend has carried it sideways. */
  function behind(cm, C_, z, ox) { use(C_, true); Object.assign(far, { x: -z, y: ox - cm.x, z: cm.y, a: 0, f: cm.f, cx: cm.cx, hy: cm.hy, stage: cm.stage, near: -9 }); draw(far, 0, { only: 1, z0: Math.max(4, z - 1), z1: z + 330, folk: true }); }

  const api = { IN, COUNT, clean: settle_, prime, begin, stop, tick, render, project, cover, behind, can, get on() { return !!show; }, get show() { return show; }, get view() { return view; }, get len() { return show ? show.len : 0; }, J, use, draw, build, SITE, at, walk, TURN, course, get st() { return st; }, get out() { return out; }, get kd() { return kd; }, ground, strip, land };
  return api;
})();
