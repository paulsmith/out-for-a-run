'use strict';
// The rest of the way. The city means to carry the trail over Ashland and under the expressway to Elston by late 2027, there is money for getting it to the
// river and across, and the greenway on Dickens is already painted on the street. Past the zoo nobody has drawn anything yet, so this does.
const Lake = (() => {
  const { S, ix, clamp, lerp, NF } = Gfx, SL = Course.SL, PAD = Course.PAD, K = World.kit, KIND = Actors.KIND, PAT = Actors.PAT, rnd = Math.random;
  const LEN = 1600, PIER = 1612, at = q => q + PAD, W0 = 1600; // q: feet of the way in addresses, 0 at Ashland and 1600 at the water. Everything else here counts down from 1600, the way the street numbers do

  Object.assign(World.LIGHTS, {
    l1: { sky: ['#0a1236', '#14204e', '#263468', '#4c4c88', '#8a6498', '#d88c90'], amb: [.88, .92, 1.06], add: [4, 4, 14], haze: [92, 92, 142], thick: .86, night: .88, sat: 1.0, far: .44, cloud: ['#8c7ca8', '#5c5888', '#343c68'], cover: 6, kind: 'streak', stars: .55, lamps: 1 },
    l2: { sky: ['#4468ac', '#6c88bc', '#a4a4bc', '#e0b09c', '#ffc078', '#ffe0a0'], amb: [1.08, .97, .86], add: [12, 6, 2], haze: [250, 214, 168], thick: .72, night: .06, sat: 1.12, far: .46, cloud: ['#fff0d0', '#ffc89c', '#d09898'], cover: 7, kind: 'cumulus', sun: [.28, .16, 13, '#fff8d0', '#ffc060'], glow: [90, 56, 16] },
    l3: { sky: ['#0f62c8', '#1c80dc', '#3c9cea', '#6cbcf4', '#a4dcf8', '#dcf4f4'], amb: [1.06, 1.04, .96], add: [2, 2, 0], haze: [198, 228, 238], thick: .60, night: 0, sat: 1.18, far: .36, cloud: ['#ffffff', '#e8f4fa', '#b0d0e4'], cover: 10, kind: 'cumulus' },
    l4: { sky: ['#060818', '#0c1030', '#181c48', '#2c2c64', '#4c3c78', '#6c4c80'], amb: [.94, .96, 1.06], add: [4, 4, 14], haze: [52, 48, 92], thick: .90, night: 1, sat: 1.06, far: .36, cloud: ['#4a4878', '#30305c', '#1c1e40'], cover: 6, kind: 'streak', stars: .5, lamps: 1, moon: [.76, .22, 9] },
    l5: { sky: ['#243c84', '#4c62a4', '#8c80b4', '#dc90a0', '#ffac74', '#ffdc90'], amb: [1.08, .95, .88], add: [10, 4, 6], haze: [255, 200, 152], thick: .70, night: .12, sat: 1.10, far: .42, cloud: ['#ffe0b8', '#ffa88c', '#b47ca4'], cover: 9, kind: 'streak', sun: [.5, .14, 21, '#fff8c8', '#ffb454'], glow: [120, 60, 14] },
  });
  const SAY = { door: ['OH! SORRY!', 'DID NOT SEE YOU'], canoe: ['MIND THE BOW', 'WHICH WAY IS WATER?', 'LEFT! NO, MY LEFT'], yogi: ['NAMASTE'], peng: ['BRAAAY!'] };
  const STAGES = [
    { from: 1600, to: 1300, season: 'fall', light: 'l1', title: 'LATE 2027', name: 'ELSTON' }, { from: 1300, to: 980, season: 'spring', light: 'l2', title: 'SOONER', name: 'RACINE' }, { from: 980, to: 640, season: 'summer', light: 'l3', title: 'OR LATER', name: 'HALSTED' },
    { from: 640, to: 310, season: 'winter', light: 'l4', title: 'SOMEDAY', name: 'THE DRIVE' }, { from: 310, to: 0, season: 'summer', light: 'l5', title: 'ANY DAY NOW', name: 'THE LAKE', still: 1 },
  ];
  Course.STAGES.L = STAGES;

  // ---- the lay of the land --------------------------------------------------------------------------------------------------------
  const CURVES = [
    [30, 64, 4.6], [68, 114, -5.4], [118, 152, 7.0], [156, 184, -7.0], [200, 240, 6.4], [246, 292, -6.6], [306, 342, 6.4], [348, 388, -6.8], [450, 488, -7.2], [494, 530, 7.8], [534, 554, -6.0], [572, 606, 6.0],
    [640, 688, -5.2], [698, 744, 6.4], [752, 786, -4.6], [802, 844, 6.6], [856, 904, -7.2], [912, 950, 5.4], [972, 1022, 3.6], [1046, 1076, 7.4], [1084, 1126, -8.0], [1132, 1174, 7.8], [1182, 1236, -7.2], [1242, 1282, 6.6],
    [1296, 1366, -3.2], [1372, 1408, 6.8], [1412, 1450, -7.4], [1456, 1490, 5.6],
  ];
  const HILLS = [ // feet over the street. It ducks under two railroads and a highway, climbs over a river, walks down a street and leaves town by a bridge
    [-60, 17], [0, 17], [11, 25], [29, 25], [52, 11], [68, 3], [114, 3], [130, 16], [146, 8], [162, 21], [183, 3], [200, 3], [222, 22], [246, 8], [272, 27], [300, 17],
    [328, 8], [360, 27], [394, 15], [442, 15], [458, 7], [482, 25], [510, 8], [536, 27], [556, 19], [568, 19], [590, 6], [606, 2.4],
    [640, 3], [668, 7.4], [700, 2.4], [728, 8.2], [756, 2.6], [788, 3], [820, 8.2], [850, 2.6], [884, 8.4], [916, 2.6], [944, 5], [962, 3], [1000, 3], [1036, 3],
    [1062, 18], [1090, 6], [1122, 23], [1150, 6], [1182, 25], [1212, 8], [1242, 23], [1266, 10], [1290, 22], [1312, 32], [1336, 42], [1360, 32], [1380, 11], [1398, 5], [1428, 14], [1456, 5], [1488, 10], [1506, 6], [1612, 6], [1613, 0], [1900, 0],
  ];
  const BR = { a: 398, tip: 417, far: 420, z: 438, lift: 13, lift2: 9 }; // two leaves over the river, hinged at the banks
  const HUMPS = [650, 694, 734, 822, 864, 936], CROSS = [['RACINE', 628, '1200 W'], ['SEMINARY', 712, '1100 W'], ['SHEFFIELD', 776, '1000 W'], ['FREMONT', 846, '900 W'], ['HALSTED', 969, '800 W'], ['LARRABEE', 1002, '600 W'], ['CLARK', 1035, '400 W']];
  const S2 = [606, 1041]; // where the trail is a street
  const SPOT = [[1600, 'ASHLAND'], [1530, 'THE KENNEDY'], [1300, 'ELSTON'], [1180, 'THE RIVER'], [1090, 'FOUNDRY PARK'], [1038, 'CLYBOURN'], [980, 'RACINE'], [824, 'SHEFFIELD'], [640, 'HALSTED'], [560, 'THE ZOO'], [310, 'THE DRIVE'], [170, 'THE BEACH'], [40, 'THE PIER'], [0, 'THE LAKE']];

  function make(t) {
    const { rng, ease, KIT, FRONTS, BACKS, HB } = t, N = PAD + LEN + 210, R = rng(2027), pick = a => a[R() * a.length | 0], F = () => new Float32Array(N + 1), U = () => new Uint8Array(N + 1);
    const c = { dir: 'E', route: 'L', N, SL, PAD, curve: F(), y: F(), E: F(), lim: F(), edge: F(), via: U(), low: U(), shade: U(), stage: U(), sunk: U(), grade: U(), kind: U(), cross: U(), hump: U(), heading: F(), bld: [], row: [], obj: [], wal: [], decal: [], streets: [], gates: [], cover: [], boards: [], arch: { s0: -9, s1: -9 } };
    for (let i = 0; i <= N; i++) { c.bld.push([]); c.row.push([]); c.obj.push([]); c.wal.push([]); }
    for (const [a, b, k] of CURVES) { const L = b - a, e = Math.min(18, L * .36); for (let q = a; q < b; q++) c.curve[at(q)] += k * .0205 * ease(Math.min(1, (q - a) / e, (b - q) / e)); }
    for (let i = 0; i < HILLS.length - 1; i++) { const [a, y0] = HILLS[i], [b, y1] = HILLS[i + 1]; for (let s = Math.max(0, at(a)); s <= Math.min(N, at(b)); s++) c.y[s] = lerp(y0, y1, b - a < 2 ? s - at(a) : ease((s - at(a)) / (b - a))); }
    const seg = s => s - PAD, put = (q, o) => { const s = Math.round(at(q)); if (s >= 0 && s < N) { c.obj[s].push(o); return o; } }, wall = (q0, q1, side, tex, x, h, o = {}) => { const s0 = Math.max(0, Math.round(at(q0))); for (let s = s0; s < Math.min(N, at(q1)); s++) c.wal[s].push({ side, tex, x, h, y: 0, s0, p: 8, ...o }); };
    const add = (q, side, kit, o = {}) => { const k = typeof kit === 'string' ? KIT[kit] : kit, a = Math.round(at(q)), n = o.n || k.n; if (a < 0 || a + n >= N) return null; const b = { side, x: o.x || 30 + R() * 6, a, b: a + n, ...k, ...o }; c.bld[a].push(b); return b; }, row = (q, side, faces, x0) => c.row[clamp(Math.round(at(q)), 0, N)].push({ side, x0, faces });
    const fronts = n => Array.from({ length: n }, () => { const k = KIT[pick(FRONTS)]; return { t: k.F, w: k.w, h: k.h }; }), backs = n => Array.from({ length: n }, () => { const b = pick(BACKS); return { t: b, w: 23, h: HB[b] }; });
    const inS2 = q => q >= S2[0] && q < S2[1];
    for (let s = 0; s <= N; s++) {
      const q = seg(s); c.stage[s] = q < 300 ? 0 : q < 620 ? 1 : q < 960 ? 2 : q < 1290 ? 3 : 4; c.E[s] = 21; c.lim[s] = 0; c.edge[s] = 12; c.low[s] = 0;
      if (q >= 66 && q < 116 || q >= 184 && q < 199) { c.kind[s] = 1; c.E[s] = 40; c.lim[s] = 14.6; c.low[s] = 5; }
      if (inS2(q)) { c.kind[s] = 2; c.E[s] = 60; c.lim[s] = 12.8; c.edge[s] = 11; c.low[s] = 3; }
      if (q >= S2[1] && q < 1292) { c.E[s] = 44; c.lim[s] = 23; c.low[s] = 3; }
      if (q >= 1378 && q < 1500) { c.kind[s] = 6; c.E[s] = 17; c.low[s] = 7; } if (q >= 1366 && q < 1384) c.low[s] = 3;
      if (q >= 1500 && q < PIER) { c.kind[s] = 5; c.E[s] = 13.4; c.lim[s] = 13.4; c.low[s] = 6; c.via[s] = 1; } if (q >= PIER) { c.kind[s] = 9; c.low[s] = 6; c.E[s] = 13; }
      if (!c.lim[s]) c.lim[s] = c.E[s];
    }
    // --- what it crosses
    const span = (name, m, w, show, o = {}) => { const s0 = at(m) - (w >> 1), s1 = s0 + w; c.streets.push({ name, addr: W0 - m, seg: at(m), s0, s1, show, ...o }); if (!o.flat) { for (let s = s0; s < s1; s++) { c.via[s] = 1; c.E[s] = o.E || 15.5; c.lim[s] = o.E || 15.5; c.low[s] = s === s0 || s === s1 - 1 ? 5 : 1; } for (const sd of [-1, 1]) wall(seg(s0) - 1, seg(s1) + 1, sd, o.tex || 'rail', o.E || 15.5, o.h || 4.4); } };
    span('ASHLAND', 20, 15, '1600 W'); span('ELSTON', 307, 11, '1480 W', { gated: 1 }); span('CLYBOURN', 562, 12, '1260 W'); span('LAKE SHORE DRIVE', 1336, 30, '100 W', { label: 'JEAN BAPTISTE POINTE DUSABLE', gated: 1, E: 16.5, tex: 'rail' });
    for (const [n, m, show] of CROSS) { span(n, m, 7, show, { flat: 1, gated: n === 'HALSTED' || n === 'RACINE' ? 1 : 0 }); for (let s = at(m) - 3; s < at(m) + 4; s++) c.cross[s] = s === at(m) - 3 || s === at(m) + 3 ? 1 : 2; }
    { const s0 = at(BR.a) - 2, s1 = at(BR.z) + 2; c.streets.push({ name: 'THE RIVER', addr: W0 - 418, seg: at(418), s0, s1, show: 'NORTH BRANCH', label: 'CHICAGO RIVER', wet: 1 }); for (let s = s0; s < s1; s++) { c.via[s] = 1; c.low[s] = 6; c.E[s] = 15.5; c.lim[s] = 14; c.kind[s] = seg(s) >= BR.tip && seg(s) < BR.far ? 9 : 4; } for (const sd of [-1, 1]) { wall(BR.a - 1, BR.tip, sd, 'truss', 15.5, 12.4, { p: 22 }); wall(BR.far, BR.z + 1, sd, 'truss', 15.5, 12.4, { p: 22 }); } }
    c.streets.sort((p, q) => p.seg - q.seg);

    // --- the edges
    for (const [a, b, L] of [[-44, 12, ['railp']], [28, 66, ['railp', 'ivy']], [116, 184, 0], [199, 301, ['railp', 'louver', 'railp']], [313, 395, ['railp', 'ivy']], [441, 556, ['railp']], [568, 604, ['railp']], [1292, 1320, ['rail']], [1352, 1379, ['rail']]]) if (L) for (const sd of [-1, 1]) { const x = pick(L); wall(a, b, sd, x, 0, x === 'louver' ? 7.6 : 4.2, { edge: 1, ...(x === 'railp' ? { art: 'para' + (R() * 5 | 0), pa: 24 } : {}) }); }
    ['going', 'bikes', 'rails', 'night2', 'garden', 'tape', 'geese', 'people'].forEach((n, i) => wall(118 + i * 8, 125 + i * 8, -1, 'g_' + n, 0, 8.4, { a: 1, edge: 1, p: 7 * SL })); ['kids', 'geese', 'tri', 'people', 'lines', 'rails', 'half', 'garden'].forEach((n, i) => wall(118 + i * 8, 125 + i * 8, 1, 'g_' + n, 0, 8.4, { a: 1, edge: 1, p: 7 * SL }));

    // --- planting, by season
    const P = { fall: [['oak', 17, 20, .6, .85], ['sumac', 14, 19, .9, 1.15], ['aspen', 15, 20, .8, 1.1], ['grass', 13.4, 17, .9, 1.2], ['grass', 13.4, 18, .9, 1.2], ['bush', 15.5, 19, .8, 1.1]], spring: [['serv_b', 15, 20, .9, 1.1], ['forsy', 15, 19, .9, 1.1], ['lilac', 15, 19, .9, 1.1], ['daff', 13.4, 18, 1.1, 1.4], ['grass', 13.4, 18, .9, 1.2], ['daff', 13.4, 16, 1.1, 1.4]], summer: [['serv', 15, 20, .9, 1.1], ['rose', 15, 19, .9, 1.2], ['cone', 13.4, 18, 1.1, 1.4], ['susan', 13.4, 18, .9, 1.2], ['sage', 13.4, 17, .9, 1.2], ['grass', 13.4, 18, .9, 1.2]] };
    const tree = (q, n, x, k, o = {}) => put(q, { n, f: R() * S[n].length | 0, tree: 1, flip: R() < .5, x, k, ...o }), plant = (a, b, step, L) => { for (let q = a; q < b; q += step * (.7 + R() * .6)) for (const sd of [-1, 1]) { const p = q + R() * 2, s = Math.round(at(p)); if (c.via[s] || c.kind[s] || R() < .12) continue; const [n, x0, x1, k0, k1] = pick(L); tree(p, n, sd * (x0 + R() * (x1 - x0)), k0 + R() * (k1 - k0)); } };
    plant(-44, 298, 3.0, P.fall); plant(314, 604, 2.7, P.spring); plant(1366, 1378, 2, P.summer);
    for (let q = -44; q < 4; q += 4) for (const sd of [-1, 1]) { tree(q, 'oak', sd * (36 + R() * 40), 1.1 + R() * .4, { y: 1 }); c.low[Math.max(0, at(q))] = 3; } for (let q = -44; q < 10; q++) c.low[Math.max(0, at(q))] = 3;

    // --- 0 to 300: down off the embankment and under everything
    c.roofs = [{ s0: at(70), s1: at(112), h: 16.8, c: ['CONC', 1], beam: 11 }, { s0: at(186), s1: at(197), h: 16.8, c: ['BARK', 1], beam: 6 }]; for (let q = 70; q < 112; q++) c.shade[at(q)] = 5; for (let q = 186; q < 197; q++) c.shade[at(q)] = 5;
    for (let i = -2; i < 3; i++) { put(70, { n: 'kenn', f: 0, x: i * 127, over: 1, anim: .8 }); put(186, { n: 'mgird', f: 0, x: i * 127, over: 1 }); }
    for (let q = 73, i = 0; q < 112; q += 8, i++) for (const x of [-50, -33, -15.4, 15.4, 33, 50]) put(q, { n: 'kcol', f: (i + (x > 0 ? 2 : 0) + (Math.abs(x) > 20 ? 1 : 0)) % 4, x });
    put(4, { n: 'barr', f: 0, x: -11.6 }); put(4.6, { n: 'barr', f: 1, x: 11.4 });
    for (const [q, sd, k, x] of [[32, -1, 'loft'], [34, 1, 'condo'], [50, -1, 'flat3b'], [118, 1, 'organ', 40], [122, -1, 'glass', 42], [142, 1, 'loft', 40], [146, -1, 'bow', 40], [164, -1, 'loft', 40], [166, 1, 'bow', 42], [202, 1, 'glass'], [204, -1, 'organ'], [222, 1, 'condo'], [230, -1, 'bow'], [246, 1, 'loft'], [250, -1, 'condo'], [270, 1, 'organ'], [274, -1, 'loft']]) add(q, sd, k, x ? { x } : {});
    for (const [q, sd, L] of [[33, -1, 6], [33, 1, 5], [120, -1, 5], [120, 1, 5], [204, 1, 6], [204, -1, 5], [250, 1, 5]]) row(q, sd, q % 2 ? fronts(L) : backs(L), 92); put(150, { n: 'stack', f: 0, x: 66, y: 1 }); put(238, { n: 'tank', f: 0, x: -48, y: 24 }); put(258, { n: 'tank', f: 0, x: 48, y: 47 });

    // --- 300 to 620: the river, and the park where the steelworks stood
    for (const [q, sd, k] of [[318, -1, 'loft'], [320, 1, 'organ'], [340, -1, 'bow'], [346, 1, 'loft'], [360, -1, 'glass'], [368, 1, 'bow']]) add(q, sd, k, {}); for (const sd of [-1, 1]) row(316, sd, fronts(6), 92);
    put(BR.a - 3, { n: 'bhut', x: 23, y: 12 }); put(BR.z + 4, { n: 'bhut', x: -23, y: 12 }); c.boats = [];
    for (const [q, n, x, v, f] of [[404, 'kayw', -46, 5, 0], [409, 'kayw', -70, 5.4, 1], [413, 'duck', 24, .8, 0], [414, 'duck', 28, .8, 1], [415, 'duck', 32, .8, 0], [424, 'wtaxi', -190, 13, 0], [431, 'kayw', 78, -5, 2], [434, 'duck', -34, -.7, 1]]) { const o = put(q, { n, f, x, y: 1, big: 1, flip: v < 0 }); o.v = v; o.x0 = x; c.boats.push(o); }
    for (let q = 442; q < 556; q++) c.low[at(q)] = 3; const TOW = k => ({ F: `tow${k}_f`, S: `tow${k}_s`, B: `tow${k}_f`, h: 150, w: 56, n: 9 }); for (const [q, sd, k, x] of [[452, 1, 0, 74], [470, -1, 1, 62], [492, 1, 1, 92], [508, -1, 0, 84], [530, 1, 0, 70], [540, -1, 1, 96]]) add(q, sd, TOW(k), { x });
    for (const [q, x] of [[464, 27], [464, -27], [500, 28], [500, -28], [534, 27], [534, -27]]) put(q, { n: 'ladle', x, y: 1 }); put(482, { n: 'crane', x: 0, over: 1 }); put(524, { n: 'crane', x: 0, over: 1, flip: 1 });
    for (let q = 446; q < 554; q += 5) for (const sd of [-1, 1]) if (R() < .7) tree(q, pick(['oak', 'aspen', 'ginkgo', 'serv_b']), sd * (30 + R() * 60), 1 + R() * .5, { y: 1 }); for (const sd of [-1, 1]) { add(570, sd, 'condo', {}); add(589, sd, pick(['grey', 'flat3']), {}); row(570, sd, fronts(5), 94); }

    // --- 606 to 1041: Dickens Avenue, which is a street with people living on it
    const face = k => ({ F: KIT[k].S, S: KIT[k].F, B: KIT[k].S, h: KIT[k].h, w: 62, n: 4, on: 1 }), HOME = ['grey', 'grey2', 'flat3', 'flat2', 'flat3b', 'mod', 'grey', 'grey2'], stops = [[602, 602], ...CROSS.map(([, m]) => [m - 5, m + 5]), [1046, 1046]], MUR = ['f_quilt', 'f_monarch', 'f_lake', 'f_faces', 'f_papel', 'f_roots', 'f_b773'];
    for (let i = 0, mu = 0; i < stops.length - 1; i++) { const q0 = stops[i][1], q1 = stops[i + 1][0]; if (q1 - q0 < 8) continue; const last = i === stops.length - 2;
      for (const sd of [-1, 1]) {
        if (!last) for (let q = q0 + 1; q + 4 <= q1; q += 4) { if (q > 786 && q < 802) continue; const b = add(q, sd, face(pick(HOME)), { x: 33 }); if (b && q === q0 + 1 && b.h > 34 && (i + sd) % 2) b.art = [MUR[mu++ % MUR.length], 8, 46, b.h - 34, 32]; }
        row(q0 + 1, sd, fronts(6), 97); const winter = q0 > 960;
        for (let q = q0 + 2.2, j = 0; q < q1 - 3; q += 3.3, j++) { if (q > 787 && q < 800 || Math.abs(q - 620) < 3 || Math.abs(q - 960) < 4 || q > 872 && q < 900 || last && q > 1036) continue; if (R() < (winter ? .45 : .14)) { if (winter) put(q, { n: 'dibs', f: R() * 3 | 0, x: sd * 14.8 }); continue; } const f = (R() * 4 | 0) + (sd < 0 ? 4 : 0); if (q > S2[0] + 1) put(q, { n: 'pcar', f, x: sd * 14.9, car: 1 }); }
        for (let q = q0 + 3; q < q1 - 2; q += 7 + R() * 3) if (!(q > 784 && q < 804)) tree(q, winter ? 'oak_w' : pick(['oak', 'oak', 'ginkgo']), sd * 21.6, .92 + R() * .3);
        put(q1 - 1, { n: 'stops', x: sd * 20 }); if (!winter) put(q0 + 6, { n: 'lamp', f: 0, x: sd * 20.4, lamp: 1 }); else for (let q = q0 + 4; q < q1; q += 11) put(q, { n: 'lamp', f: 0, x: sd * 20.4, lamp: 1 });
      } }
    for (const q of HUMPS) { const s = at(q); c.y[s] += 1.05; c.y[s + 1] += 1.05; c.hump[s] = 1; put(q - 9, { n: 'hump', x: 20 }); }
    for (const [n, m] of CROSS) { put(m - 1, { n: pick(['sedan', 'suv', 'taxi']), f: 0, x: -27, still: 1 }); put(m + 1, { n: pick(['van', 'sedan', 'pickup']), f: 0, x: 28, flip: 1 }); if (n === 'SHEFFIELD' || n === 'FREMONT') put(m + 1, { n: 'suv', f: 0, x: 46, flip: 1 }); }
    c.over = { s0: at(790), s1: at(797) }; for (let s = c.over.s0 - 1; s < c.over.s1 + 3; s++) c.shade[s] = 4; put(790, { n: 'lgird', f: 0, x: 0, over: 1, ltrain: 1 }); put(797, { n: 'lgird', f: 0, x: 0, over: 1, far: 1 }); c.train = 'trainb';
    put(874, { n: 'bpart', x: 0, over: 1 }); put(892, { n: 'bounce', x: 17.4 }); put(884, { n: 'bounce', x: -17.6, flip: 1 }); put(878, { n: 'lemon', x: 16.4 }); put(760, { n: 'lemon', x: -20.6 });

    // --- 1041 to 1290: the park, and the zoo with the lights on
    put(1046, { n: 'zgate', x: 0, over: 1 }); for (let q = 1078, i = 0; q <= 1116; q += 3, i++) put(q, { n: 'ltun', f: i >> 2 & 1 ? 1 : 0, x: 0, over: 1, ...(i % 4 === 1 ? { lamp: 3 } : {}) }); for (let q = 1196, i = 0; q <= 1232; q += 3, i++) put(q, { n: 'ltun', f: i & 1 ? 2 : 0, x: 0, over: 1, ...(i % 4 === 1 ? { lamp: 3 } : {}) });
    [[1054, -1, 0], [1062, 1, 1], [1072, -1, 2], [1124, 1, 5], [1134, -1, 3], [1142, 1, 4], [1160, -1, 1], [1168, 1, 2], [1178, -1, 0], [1188, 1, 3], [1240, -1, 5], [1250, 1, 0], [1260, -1, 4], [1270, 1, 1], [1280, -1, 2]].forEach(([q, sd, f]) => put(q, { n: 'zoo', f, x: sd * (f === 1 ? 24 : f === 5 ? 30 : 27), flip: sd > 0 }));
    for (let q = 1050, i = 0; q < 1288; q += 5.5 + R() * 3, i++) { const sd = i & 1 ? 1 : -1; if (q > 1074 && q < 1120 || q > 1192 && q < 1236) { put(q, { n: 'ltree', f: i % 3, x: sd * (30 + R() * 12) }); continue; } put(q, { n: 'ltree', f: i % 3, x: sd * (18 + R() * 4), k: .8 }); tree(q + 2, pick(['spruce_w', 'oak_w', 'pine_w']), -sd * (36 + R() * 7), 1 + R() * .4); } for (let q = 1048; q < 1288; q += 11) if (!(q > 1074 && q < 1120 || q > 1192 && q < 1236)) put(q, { n: 'lamp', f: 0, x: ((q / 11 | 0) & 1 ? 1 : -1) * 13.6, lamp: 1 });
    for (const sd of [-1, 1]) for (const q of [1050, 1130, 1210]) row(q, sd, fronts(7), 150);

    // --- 1290 to 1600: over the Drive, across the sand, and out until the addresses stop
    put(1336, { n: 'mast', x: 0, over: 1 }); for (let q = 1292; q < 1322; q += 4) for (const sd of [-1, 1]) tree(q, pick(['oak', 'spruce', 'oak']), sd * (30 + R() * 50), 1.2 + R() * .5, { y: 1 }); for (let q = 1292; q < 1322; q++) c.low[at(q)] = 3; for (let q = 1351; q < 1384; q++) c.low[at(q)] = 3; for (let q = 1354; q < 1382; q += 4) for (const sd of [-1, 1]) tree(q, 'oak', sd * (34 + R() * 60), 1 + R() * .4, { y: 1 });
    put(1424, { n: 'bhaus', x: -112, y: 1 }); for (const [q, n, x, f, k] of [[1388, 'umb', 27, 0], [1393, 'umb', -30, 1], [1399, 'vnet', 40, 0], [1404, 'lifeg', -25, 0], [1410, 'umb', 25, 2], [1415, 'umb', 44, 1], [1430, 'vnet', -44, 0], [1436, 'umb', 28, 0], [1444, 'lifeg', 26, 0], [1450, 'umb', -27, 2], [1458, 'umb', 40, 1], [1464, 'umb', -36, 0], [1470, 'vnet', 52, 0], [1478, 'umb', 26, 2], [1484, 'lifeg', -26, 0], [1490, 'umb', -46, 1]]) put(q, { n, f, x, y: 1, k: k || 1 });
    for (const [q, x, f, v] of [[1520, -70, 0, 2], [1548, 96, 1, -2.4], [1576, -150, 2, 2.6], [1610, 60, 1, -1.6], [1640, -90, 0, 1.8], [1668, 150, 2, -2.2], [1700, -40, 1, 1.4], [1736, 84, 0, -1.8], [1770, -170, 2, 2.4]]) { const o = put(q, { n: 'sail', f, x, y: 1, big: 1, flip: v < 0 }); o.v = v; o.x0 = x; c.boats.push(o); }
    for (let q = 1501, i = 0; q < PIER; q += 3.4, i++) for (const sd of [-1, 1]) put(q, { n: 'ppost', x: sd * 13.1 }); for (let q = 1508, i = 0; q < PIER - 6; q += 17, i++) put(q, { n: 'plamp', x: (i & 1 ? 1 : -1) * 12.9 });

    // --- lamps, benches, signs, gates
    for (let q = -40, i = 0; q < 600; q += 11, i++) { const s = at(q); if (c.via[s] || c.kind[s] > 1) continue; put(q, { n: 'lamp', f: 0, x: ((i / 7 | 0) & 1 ? -1 : 1) * 13.6, lamp: 1 }); } for (const [q, sd] of [[46, 1], [214, -1], [288, 1], [330, 1], [352, -1], [456, 1], [492, -1], [546, 1], [1066, -1], [1156, 1], [1256, -1], [1372, 1]]) put(q, { n: 'bench', f: 0, x: sd * 15.4 });
    [[8, 1, 8], [210, 1, 9], [446, -1, 10], [1058, 1, 11], [1376, -1, 12]].forEach(([q, sd, f]) => put(q, { n: 'finger', f, x: sd * 15.2 })); [[44, 1, 6, 30], [236, -1, 7, 24], [336, 1, 8, 30], [578, -1, 9, 34]].forEach(([q, sd, f, y]) => { put(q, { n: 'board', f, x: sd * 50, y }); c.boards.push([W0 - q, sd, f, y]); });
    [[10, 7], [300, 8], [620, 9], [960, 10], [1290, 11], [1600, 6]].forEach(([q, g]) => put(q, { n: 'gantry', f: g === 6 ? 1 : 0, x: 0, over: 1, gate: g })); for (const [q, sd] of [[-2, 1], [302, -1], [1294, 1], [1504, -1], [1598, 1], [1598, -1]]) put(q, { n: 'flagc', f: 0, x: sd * (q > 1500 ? 12.2 : 14.4), anim: 7 });
    put(PIER - 3, { n: 'street', a: 'N STATE', b: '0 W', x: 11.4 }); // the street everything in the city is counted from would be right about here, if it could swim

    let h = 0; for (let s = 0; s <= N; s++) { h += c.curve[s]; c.heading[s] = h; }
    c.start = at(10); c.finish = at(LEN); c.stages = STAGES; c.gates = STAGES.map((q, i) => ({ i, seg: at(W0 - q.to), stage: q })); c.addr = s => Math.round(W0 - (s - PAD)); c.segOf = a => W0 - a + PAD; c.night = () => false; c.gradeZ = -9999;
    t.tidy(c); t.nameStreets(c); for (let s = 0; s < N; s++) c.obj[s].sort((p, q) => (p.over ? 1 : 0) - (q.over ? 1 : 0) || Math.abs(q.x) - Math.abs(p.x));
    c.floor = floor; c.mid = mid; c.foot = foot; c.tick = tick; c.dress = dress; c.extras = () => flock; c.film = film; c.begin = begin; c.finale = finale; c.pose = pose; c.glint = glint; c.beyond = beyond; c.sunup = sunup; c.rules = RULES; c.cars = cars; c.sign = sign; c.wheels = G => G.stage === 2 || G.stage === 4 && G.P.z < at(1400) * SL; c.base = .26; c.dense = s => { const q = seg(s); return q > 1500 ? .7 : [1.1, 1.15, 1.25, 1.2, 1.1][c.stage[clamp(s, 0, N)]]; };
    c.far = (st, k) => { const off = 28 - c.heading[c.finish] * 38; return st < 4 ? [['sky', 4, 0, 0]] : k < 1 ? [['sky', 4, 0, k], ['skyl', 0, off, 1 - k]] : [['skyl', 0, off, 0]]; }; c.bare = [0, 0, 0, 0, 1]; c.sea = [0, 0, 0, 0, 1]; c.quiet = [[at(386) * SL, at(446) * SL], [at(64) * SL, at(70) * SL]];
    c.hud = G => ['YEAR', G.stage ? '20??' : '2027']; c.headline = 'THE LAKE!'; c.hello = 'used'; c.bye = 'none'; c.song = () => 'new0'; c.menuAt = s => STAGES[c.stage[clamp(s, 0, N)]].light; c.flat = Array.from(c.y); return c;
  }
  const cars = st => st.wet || st.name === 'SEMINARY' || CROSS.some(q => q[0] === st.name) ? null : ['sedan', 'suv', 'van', 'pickup', 'taxi', 'sedan', 'suv'];
  const RULES = { start: 43, ext: [25, 27, 28, 25], walls: [[1350, 'convoy', 'DELIVERIES, IN FORMATION', 'HOP OVER THEM'], [1078, 'portage', 'PORTAGE', 'SHOUT TO GET THROUGH'], [712, 'party', 'BLOCK PARTY', 'SHOUT TO GET THROUGH'], [448, 'waddle', 'PENGUINS HAVE THE RIGHT OF WAY', 'HOP OVER THEM'], [164, 'dawnyoga', 'SUNRISE YOGA', 'HOP OVER THEM, QUIETLY']] };

  // ---- one row of ground --------------------------------------------------------------------------------------------------
  let B = null; const col = () => B || (B = { gal: ix('GALV', 1), gal2: ix('GALV', 2), gal3: ix('GALV', 3), wp: ix('WPNT', 1), yp: ix('YPNT', 1), ink: ix('INK', 0), grn: ix('GRNP', 2), curb: ix('CONC', 5), gut: ix('CONC', 1), wood: ix('WOOD', 3), woodd: ix('WOOD', 0), snow: ix('SNOW', 3) });
  function floor(y, sg, v, cx, s, E, dv) {
    const C = K.C, k = C.kind[sg]; if (!k) return false; if (k === 9) return true; const TX = K.TX, mat = K.mat, sp = K.span, W = K.W, cE = E * s, c = col();
    if (k === 1) { mat(y, 0, W, TX.cind); return 0; } // under a highway: bare ground on both sides, and the path kept swept
    if (k === 6) { mat(y, cx - cE, cx - 12 * s, TX.sand); mat(y, cx + 12 * s, cx + cE, TX.sand); return 0; }
    if (k === 5) { mat(y, cx - cE, cx + cE, boards()); for (const d of [-1, 1]) { const a = cx + d * (E - .5) * s; sp(y, a - .5 * s, a + .5 * s, c.wood); sp(y, cx + d * cE + (d < 0 ? -.5 * s : 0), cx + d * cE + (d > 0 ? .5 * s : 0), c.woodd); } if (v % 15 < 4.6) sp(y, cx - .28 * s, cx + .28 * s, c.yp); return true; }
    if (k === 4) { // an open steel deck, humming underfoot, with the blue still running along both sides
      const q = sg - PAD, lip = q < BR.far ? BR.tip * SL + PAD * SL - v : v - (BR.far + PAD) * SL; mat(y, cx - cE, cx + cE, TX.deck); mat(y, cx - 9 * s, cx + 9 * s, grate()); mat(y, cx - 12 * s, cx - 9 * s, TX.rubr); mat(y, cx + 9 * s, cx + 12 * s, TX.rubr); for (const x of [-9, -4.5, 0, 4.5, 9]) sp(y, cx + (x - .14) * s, cx + (x + .14) * s, c.gal3); if (lip < 7) { const o = (v / 1.6 | 0) & 1; for (let i = -12; i < 12; i += 3) sp(y, cx + (i + (o ? 1.5 : 0)) * s, cx + (i + (o ? 3 : 1.5)) * s, lip < 1 ? c.ink : c.yp); } if (cE < W) { sp(y, cx - cE - .8 * s, cx - cE, c.gal); sp(y, cx + cE, cx + cE + .8 * s, c.gal); } return true;
    }
    // a side street with the parking taken: green lanes, cars, a strip of trees, a sidewalk, somebody's front yard
    const win = C.stage[sg] === 3, X = C.cross[sg], yard = win ? TX.winter : TX.lawn; mat(y, 0, W, TX.asph);
    if (X) { if (X === 1) for (let i = -7; i < 8; i++) sp(y, cx + (i * 3 - .85) * s, cx + (i * 3 + .85) * s, c.wp); if (v % 4 < 2.2) for (const d of [-1, 1]) mat(y, cx + (d > 0 ? 5.4 : -9.2) * s, cx + (d > 0 ? 9.2 : -5.4) * s, bike()); return true; }
    for (const d of [-1, 1]) { const m = (a, b, t) => mat(y, d > 0 ? cx + a * s : cx - b * s, d > 0 ? cx + b * s : cx - a * s, t), l = (a, b, q) => sp(y, d > 0 ? cx + a * s : cx - b * s, d > 0 ? cx + b * s : cx - a * s, q); m(29, 200, yard); m(24, 29, TX.conc); m(19.6, 24, yard); l(19, 19.6, c.curb); if (win) m(11.6, 19, TX.winter); else l(18.3, 19, c.gut); m(5.4, 9.2, bike()); l(5.1, 5.4, c.wp); l(9.2, 9.55, c.wp); if (s > 2 && v % 5.2 < Math.max(.3, dv)) l(24, 29, c.gut); }
    return true;
  }
  const roll = q => () => { q = Math.imul(q ^ q >>> 15, 1 | q); q ^= q + Math.imul(q ^ q >>> 7, 61 | q); return ((q ^ q >>> 14) >>> 0) / 4294967296; };
  /** Boards laid across, a foot and a half apiece, gone silver in the weather. */
  const boards = () => { const TX = K.TX; if (TX.pier) return TX.pier; const a = new Uint8Array(16384), r = roll(31), WO = ix('WOOD', 0), GW = ix('GRYW', 0); for (let b = 0; b < 32; b++) { const t = r(), c = t < .30 ? GW + 3 : t < .55 ? WO + 3 : t < .85 ? ix('BBUF', 3) : ix('BBRN', 3), cut = r() * 128 | 0; for (let y = 0; y < 4; y++) for (let x = 0; x < 128; x++) a[(b * 4 + y) * 128 + x] = y === 3 ? ix('BARK', 2) : x === cut ? ix('BARK', 1) : r() < .10 ? GW + 2 : c; } return TX.pier = TX.from(a); };
  /** Open steel, the kind that sings under a tire. */
  const grate = () => { const TX = K.TX; if (TX.grate) return TX.grate; const a = new Uint8Array(16384), r = roll(5), G0 = ix('GALV', 0); for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) a[y * 128 + x] = y % 8 === 7 ? G0 + 1 : x % 8 < 2 ? G0 + 3 : y % 8 === 0 ? G0 + 3 : r() < .08 ? G0 + 1 : G0; return TX.grate = TX.from(a); };
  /** Green paint, a little worn. */
  const bike = () => { const TX = K.TX; if (TX.bike) return TX.bike; const a = new Uint8Array(16384).fill(ix('GRNP', 2)), r = roll(7); for (let i = 0; i < 700; i++) { const x = r() * 128 | 0, y = r() * 128 | 0, l = 2 + r() * 8 | 0, c = r() < .55 ? ix('GRNP', 1) : r() < .7 ? ix('GRNP', 3) : ix('ASPH', 2); for (let j = 0; j < l; j++) a[((y + j) & 127) * 128 + x] = c; } return TX.bike = TX.from(a); };
  const foot = (x, sg) => { const C = K.C, k = C && C.kind[sg], a = Math.abs(x); if (k === 2) return a > 5.2 && a < 9.4 ? { s: 'rubr', dv: 4, rub: 1 } : { s: 'conc', dv: 0 }; if (k === 4) return a > 9 && a < 12.05 ? { s: 'rubr', dv: 4, rub: 1 } : { s: 'deck', dv: 0 }; if (k === 5) return { s: 'deck', dv: 2 }; return null; };

  // ---- things that move --------------------------------------------------------------------------------------------------------
  let metra = -9999, now = 0, br = {}, last = {}; const flock = [];
  const flyer = (n, x, h, z, o = {}) => { const a = { n, x, h, z, t: rnd() * 3, vx: 0, vh: 0, vz: 0, fps: 9, life: 99, draw(sx, sy, s, lo, a) { const fr = S[a.n]; if (!fr || s < .35) return; const sp = Gfx.pick(fr[(a.t * a.fps | 0) % fr.length], s); Gfx.blit(sp, sx, sy - a.h * s, s / sp.ppf, K.litOf(clamp(a.z / SL | 0, 0, K.C.N - 1), 0), lo, a.vx < 0, K.H); if (a.lamp && ((a.t * 3 | 0) & 1)) Gfx.rect(sx, sy - (a.h + 2) * s, 1, 1, 0xff4040ff); }, ...o }; flock.push(a); return a; };
  function mid(n) {
    const sg = K.base + n, q = sg - PAD; if (K.pz[n] < 4) return;
    if (q === 186 && metra > -2000) { const s = K.ps[n], y = K.py[n] - 27.6 * s, lo = Math.min(NF - 1, K.fogAt(K.pz[n]) + 1) * 256, lut = K.litOf(sg, 0); for (let i = 0; i < 8; i++) { const x = K.px[n] + (metra - i * 87) * s; if (x > K.W + 10 || x + 87 * s < 0) continue; const sp = Gfx.pick(S.bilev[0], s); Gfx.blit(sp, x, y, s / sp.ppf, lut, lo, false, K.H); } }
    if (q >= 1310 && q < 1362) stays(n, q);
  }
  /** Cables from the mast to the deck, each one drawn a segment at a time so that whatever is nearer covers it. */
  function stays(n, q) {
    const { px, ps, py } = K, C = K.C, m = 1336, y0 = C.y[at(m)], lut = K.litOf(at(q), 0), c = lut[K.fogAt(K.pz[n]) * 256 + ix('GRAY', 6)], W = K.W, H = K.H;
    for (let a = m - 25; a <= m + 25; a += 5) { if (a === m || (a < m ? q < a || q >= m : q >= a || q < m)) continue; const ya = C.y[at(a)] + 1, top = y0 + 68 - Math.abs(a - m) * .5, e = u => (u - a) / (m - a); for (const sd of [-1, 1]) { const X = u => sd * lerp(15.4, 2.4, e(u)), Y = u => lerp(ya, top, e(u)), P = (i, u) => { const s = ps[i], sgy = C.y[K.base + i]; return [px[i] + X(u) * s, py[i] - (Y(u) - sgy) * s]; }, [x0, p0] = P(n, q), [x1, p1] = P(n + 1, q + 1), L = Math.min(500, Math.max(Math.abs(x1 - x0), Math.abs(p1 - p0)) + 1 | 0), fat = ps[n] > 7; for (let j = 0; j < L; j++) { const x = x0 + (x1 - x0) * j / L | 0, y = p0 + (p1 - p0) * j / L | 0; if (x >= 0 && x < W - 1 && y >= 0 && y < H) { K.fb[y * W + x] = c; if (fat) K.fb[y * W + x + 1] = c; } } } }
  }
  function begin(G) { metra = -9999; now = 0; br = { t: 0, on: 0 }; last = {}; flock.length = 0; const C = G.C; for (const o of C.boats) o.x = o.x0; for (let s = 0; s <= C.N; s++) C.y[s] = C.flat[s]; if (G.P.z > at(BR.a) * SL) return; }
  /** Set both leaves of the bridge, 0 flat to 1 all the way up. */
  function tilt(C, k) { for (let q = BR.a; q <= BR.tip; q++) C.y[at(q)] = C.flat[at(q)] + BR.lift * k * (q - BR.a) / (BR.tip - BR.a); for (let q = BR.tip + 1; q < BR.far; q++) C.y[at(q)] = C.flat[at(q)] + lerp(BR.lift, BR.lift2, (q - BR.tip) / (BR.far - BR.tip)) * k; for (let q = BR.far; q <= BR.z; q++) C.y[at(q)] = C.flat[at(q)] + BR.lift2 * k * (BR.z - q) / (BR.z - BR.far); }

  function tick(G, dt, T) {
    const P = G.P, C = G.C, sg = clamp(P.z / SL | 0, 0, C.N), q = P.z / SL - PAD; now = G.T;
    if (metra > -9000) { metra += 78 * dt; if (metra > 1500) metra = -9999; } for (const o of C.boats) { o.x += o.v * dt; if (Math.abs(o.x) > 260) o.x = -o.x * .98; }
    for (let i = flock.length - 1; i >= 0; i--) { const a = flock[i]; a.t += dt; a.x += a.vx * dt; a.h += a.vh * dt; a.z += a.vz * dt; if (a.t > a.life || a.z < G.cam.z || a.h > 60 || Math.abs(a.x) > 190) flock.splice(i, 1); } if (flock.length > 1) flock.sort((a, b) => b.z - a.z);
    // the bridge goes up for a boat, and it is not coming down for you
    if (!br.on && q > 322 && q < BR.a) { br.on = 1; T.snd('bell', .8, .8); setTimeout(() => T.snd('bell', .8, .8), 420); setTimeout(() => T.snd('bell', .7, .8), 840); for (const a of Actors.list) if (!a.K.item && a.z > at(380) * SL && a.z < at(446) * SL) a.gone = true; }
    if (br.on && br.t < 1) { br.t = Math.min(1, br.t + dt / 2.6); tilt(C, br.t * br.t * (3 - 2 * br.t)); } if (br.on === 1 && q > 352) { br.on = 2; tell('THE BRIDGE IS UP', 'KEEP RUNNING. JUMP', 3.2); }
    if (br.on === 2 && q > BR.tip - 1.1 && q < BR.tip + 1.4 && (P.mode === 'run' || P.mode === 'trip' || P.mode === 'roll')) { br.on = 3; if (P.v < 52) P.v = 52; br.own = P.h > .05; if (!br.own) { P.vh = 15.5; P.air = 0; P.h = 0; T.snd('hop', .8); } T.snd('whoosh', .7); br.air = 0; }
    if (br.on === 3) { br.air += dt; if (q > BR.far && P.h <= 0) { br.on = 4; T.chain(br.own ? 2027 : 1200, br.own ? 'GOOD JUMP!' : 'MADE IT!', 3); T.cred('bridge'); T.reel('bridge', 16); T.snd('crowd', .5); G.shake = .25; } }
    // speed humps are for cars. For everybody else they are a gift
    if (C.hump[sg] && last.hump !== sg) { last.hump = sg; if (P.h <= 0 && P.v > 40 && P.mode === 'run' && !G.high) { P.vh = 9.4; P.air = 0; T.snd('hop', .4, .9); T.score(120); if (!last.humps) { last.humps = 1; T.pop('SPEED HUMP', 'tgn', '+120'); } } }
    for (const a of Actors.list) { const d = a.z - P.z; if (a.gone || d < -20 || d > 420) continue;
      if (a.kind === 'door') { const f = d < 118 ? 2 : d < 150 ? 1 : 0; if (f !== a.f) { if (f === 2) { T.snd('bump', .35, 1.5); a.talk(SAY.door[a.pal & 1], 1.2); } a.f = f; } if (a.hit && !a.told) { a.told = 1; T.pop('DOORED!', 'trd'); } }
      else if (a.kind === 'gull') { if (d < 46 + a.t % 1 * 40 && d > -4) { a.gone = true; flyer('gulf', a.x, .6, a.z, { vx: (a.x > P.x ? 1 : -1) * (8 + rnd() * 9), vh: 11 + rnd() * 5, vz: 34 + rnd() * 16, fps: 13, life: 6 }); if (!last.gull || now - last.gull > 1.2) { last.gull = now; T.snd('gull', .5, .95 + rnd() * .12); } } }
      else if (a.kind === 'yogi' && a.over && !a.told) { a.told = 1; a.talk(SAY.yogi[0], 1.2); } else if (a.kind === 'peng' && !a.spoke && d < 170 && d > 30 && rnd() < dt * .3) { a.spoke = 1; a.talk(SAY.peng[0], 1.2); } else if (a.kind === 'canoe' && !a.spoke && d < 150 && d > 30 && rnd() < dt * .3) { a.spoke = 1; a.talk(SAY.canoe[rnd() * 3 | 0], 1.6); } }
    if (alert && (alert.t += dt) > alert.d) alert = null;
    { const lv = clamp(1 - Math.abs(P.z - (last.dz || -9e9)) / 200, 0, 1) * .3; if (!G.demo && (lv || last.lv)) { Snd.near('drone', lv, 0); last.lv = lv; } }
  }
  let alert = null; const sign = () => alert, tell = (a, b, d = 2.8) => { alert = { a, b, t: 0, d, ok: 0 }; };

  // ---- the last jump --------------------------------------------------------------------------------------------------------------
  const END = at(PIER) * SL;
  function finale(G, dt, T) {
    const P = G.P, k = P.bike; P.t += dt; if (P.talkT > 0) P.talkT -= dt; P.inv = 0; if (P.bk) { const b = P.bk; b.t += dt; b.v = Math.max(0, b.v - 70 * dt); b.z = Math.min(END - 4, b.z + b.v * dt); }
    if (!P.dive) { // straight down the boards
      P.v += (58 - P.v) * Math.min(1, dt * 1.6); P.x -= clamp(P.x, -9 * dt, 9 * dt); P.lean *= 1 - Math.min(1, dt * 6); const p0 = P.ph; P.ph += (k ? 1.1 : 1.05 + P.v / 58 * 1.12) * dt; P.z += P.v * dt; const d = World.deckY(P.z); if (P.h > 0 || P.vh > 0) { P.vy = (P.vy === undefined ? P.vh : P.vy) - 49 * dt; P.Y = (P.Y === undefined ? d + P.h : P.Y) + P.vy * dt; P.h = P.Y - d; if (P.h <= 0) { P.h = 0; P.vh = 0; } } else { P.Y = d; P.h = 0; if (!G.demo && Math.floor(P.ph * 2) !== Math.floor(p0 * 2)) k ? Snd.play('spin', .7) : Snd.step('deck', 1); }
      if (P.z >= END - 5) { P.dive = 1; P.dt = 0; P.vy = 21; P.Y = World.deckY(END - 5) + P.h; if (k) P.bk = { x: P.x, z: P.z, v: 40, vx: 0, t: 0, flip: false }; T.snd('hop', 1, .8); P.talk = 'CANNONBALL!'; P.talkT = 1.1; }
    } else if (P.dive === 1) { P.dt += dt; P.vy -= 36 * dt; P.Y += P.vy * dt; P.v += (44 - P.v) * Math.min(1, dt * 3); P.z += P.v * dt; P.h = P.Y - World.deckY(P.z); if (P.Y <= .4 && P.z > END + 4) { P.dive = 2; P.dt = 0; P.bk = null; P.sunk = 9; P.h = -9; P.talkT = 0; T.snd('cannon', 1); T.snd('splash', .9, .6); G.shake = .4; T.cred('wet'); if (!G.demo) setTimeout(() => Snd.voice('at_the_lake'), 1500); for (let i = 0; i < 4; i++) flyer('gulf', rnd() * 30 - 15, 4 + rnd() * 6, P.z + 40 + rnd() * 60, { vx: rnd() * 24 - 12, vh: 4 + rnd() * 5, vz: 6, life: 8, fps: 10 }); }
    } else { P.dt += dt; P.v = Math.max(0, P.v - 90 * dt); P.z += P.v * dt; const up = clamp((P.dt - .55) / .5, 0, 1), rest = k ? 4.0 : 3.5, s = lerp(9, rest, up * up * (3 - 2 * up)) - Math.max(0, Math.sin((P.dt - .95) * 5)) * Math.exp(-(P.dt - .95) * 1.6) * 1.2 * (P.dt > .95 ? 1 : 0) + Math.sin(P.dt * 2.1) * .16; P.sunk = s; P.h = -s; }
    return true;
  }
  /** Up, over, tuck. Then, for the rest of the evening, arms in the air. */
  function pose(G, P, a) { if (P.mode !== 'finish' || !P.dive) return null; if (P.dive === 2) return [a + '_win', (G.T * 6 | 0) % 4]; const t = P.dt; return t < .16 ? [a + '_jump', 0] : [a + '_roll', t < .28 ? 2 : t < .40 ? 3 : t < .52 ? 4 : t < .64 ? 5 : 6]; }
  function film(G) {
    const P = G.P; if (P.dive !== 2) return; const t = P.dt, x = G.sx, y = G.sy, k = G.ppf, W = Gfx.W, H = Gfx.H, L = K.pal(4) || K.pal(G.stage), lut = L.lit;
    if (t > .5) for (let i = 0; i < 2; i++) { const r = (1.7 + ((t * .8 + i * .5) % 1) * 3.4) * k, c = lut[ix('WATR', i ? 4 : 3)], a = 1 - ((t * .8 + i * .5) % 1); for (let q = 0; q < 64; q++) { const u = q / 64 * 6.283; if (((q * 7 + i) & 7) / 8 > a) continue; const X = x + Math.cos(u) * r, Y = y + 1 + Math.sin(u) * r * .16; Gfx.px(X, Y, c); Gfx.px(X + 1, Y, c); } }
    const f = t < .07 ? 0 : t < .20 ? 1 : t < .42 ? 2 : t < .72 ? 3 : t < 1.05 ? 4 : -1; if (f >= 0 && S.splash) { const sp = Gfx.pick(S.splash[f], k), z = k / sp.ppf * 1.15; Gfx.blit(sp, x, y + 1, z, lut, 0, false, H); }
    if (!G.calm && t < 2.2) for (let i = 0; i < 9; i++) { const a = clamp(1.5 - t + i * .06, 0, 1); if (a <= 0 || t < .12) continue; const r = (2 + (i * 5) % 6) * W / 234, X = (i * 97 + 31) % W, Y = (i * 151 + 40) % H + t * t * (5 + i % 4 * 5); for (let j = -r | 0; j <= r; j++) for (let q = -r | 0; q <= r; q++) { const d = Math.hypot(q, j * .84); if (d > r || a < .5 && ((q ^ j) & 1)) continue; const xx = X + q | 0, yy = Y + j | 0; if (xx < 0 || xx >= W || yy < 0 || yy >= H) continue; const e = d > r - 1.2 ? 34 : d < r * .4 && q < 0 && j < 0 ? 70 : 12; Gfx.add(yy * W + xx, e, e + 6, e + 10); } }
  }

  // ---- light on the water ------------------------------------------------------------------------------------------------------------
  const sunX = cam => K.W * .5 - cam.sky * .55 + (cam.sunX || 0), sunup = G => (1 - clamp((G.P.z / SL - at(1290)) / 300, 0, 1)) * 40 - Math.min(6, (G.state === 'finish' ? G.finT : 0) * 1.4);
  const spark = (y, w, n, v) => { const W = K.W, x0 = spark.x, f = now * 5 | 0; for (let i = 0; i < n; i++) { const h = Math.imul(y * 73 + i * 151 + (f + (i * 3 & 7) >> 1) * 37, 2654435761) >>> 0, x = x0 + ((h % 2048) / 1024 - 1) * w | 0, l = 1 + (h >>> 12) % 4; for (let j = 0; j < l; j++) if (x + j >= 0 && x + j < W) Gfx.add(y * W + x + j, v, v * .74, v * .30); } };
  function glint(y, z, cam) { if (cam.stage !== 4) return; const d = y - cam.hy; spark.x = sunX(cam); spark(y, 9 + d * .34, clamp(3 + d * .06, 3, 14) | 0, clamp(120 - d * .3, 40, 120)); }
  function beyond(hy) { const cam = K.cam; if (cam.stage !== 4 || K.L.t < 1) return; spark.x = sunX(cam); for (let y = hy - 1; y < hy + 14; y++) if (y >= 0 && y < K.H) spark(y, 8 + (y - hy) * .4, 4, 120); }

  // ---- the company -----------------------------------------------------------------------------------------------------------------
  Object.assign(KIND, {
    canoe: { s: 'can', fps: 8, v: 4.6, hw: 1.55, soft: 1, hear: .62 }, peng: { s: 'peng', fps: 5, v: 1.3, hw: .74, low: 2.3, soft: 1, hear: 0, bird: 1, cry: 'BRAAAY!' }, gull: { s: 'gull', fps: 2, v: 0, hw: .7, low: 1.6, soft: 1, hear: 0, bird: 1, side: 1, still: 1, cry: 'MINE!' },
    yogi: { s: 'yoga', fps: 1.1, v: 0, hw: 2.7, low: 2.7, soft: 1, hear: 0, side: 1, still: 1 }, door: { s: 'door', fps: 0, v: 0, hw: 1.6, still: 1, side: 1 },
  });
  const rr = Actors.rr, pk = Actors.pick, A = Actors.add;
  Object.assign(PAT, {
    robo: z => A('robot', rr(-9, 9), z), convoy3: z => { const x = pk([-7, 0, 7]); for (let i = 0; i < 3; i++) A('robot', x + (i & 1) * .8, z + i * 9); }, carry: z => A('canoe', rr(-8, 8), z), carryOn: z => A('canoe', rr(-9, 0), z, -1), waddle2: z => { const x = rr(-7, 7), n = 2 + (Actors.rnd() * 3 | 0); for (let i = 0; i < n; i++) A('peng', x + i * 2, z + (i & 1) * 3); }, gulls: z => { const x = rr(-7, 7), n = 2 + (Actors.rnd() * 4 | 0); for (let i = 0; i < n; i++) A('gull', x + rr(-3.6, 3.6), z + i * 4, pk([-1, 1])); }, yoga1: z => A('yogi', pk([-7.6, 7.6, 0]), z, pk([-1, 1])),
  });
  Object.assign(Actors.MENU, {
    l1: [['jog', 4], ['jogOn', 4], ['solo', 3], ['walkOn', 2], ['dogR', 2], ['share', 3], ['shareOn', 3], ['robo', 3], ['convoy3', 3, .3], ['cones', 2], ['sqrl', 2], ['racer', 1.2], ['edge', 2]], l2: [['jog', 4], ['jogOn', 4], ['pair', 3], ['carry', 3], ['carryOn', 2], ['geese', 3], ['dogL', 2], ['dogMid', 2], ['share', 2], ['shareOn', 2], ['robo', 2], ['family', 2], ['wheels', 2], ['edge', 3]],
    l3: [['share', 3], ['shareOn', 4], ['kids', 3], ['blade', 3], ['bladeOn', 2], ['pram', 2], ['twin', 2], ['dogMid', 3], ['trio', 2], ['pops', 1.6], ['robo', 3], ['crowd', 2], ['slalom', 2], ['peloton', 2.4], ['family', 2]], l4: [['pair', 4], ['family', 4], ['trio', 3], ['pairOn', 3], ['walkOn', 3], ['waddle2', 3.4], ['ski', 3], ['skiOn', 2], ['twin', 2], ['jog', 2], ['slalom', 2]],
    l5: [['jog', 4], ['jogOn', 4], ['pair', 3], ['gulls', 5], ['dogMid', 3], ['dogL', 2], ['blade', 2], ['share', 2], ['shareOn', 3], ['yoga1', 2.4], ['edge', 2], ['racer', 2]],
  });
  const line = (kinds, z, o = {}) => { const id = 'l' + (z | 0); kinds.forEach(([k, x, d], i) => A(k, x, z + (d || 0), i & 1 ? -1 : 1, { wall: id, hear: 1, ...(k === 'canoe' || KIND[k].v ? { dir: 1 } : {}), ...o })); }, across = (k, n, w) => Array.from({ length: n }, (_, i) => [k, -w + i * 2 * w / (n - 1), (i & 1) * 1.8]);
  Object.assign(Actors.WALL, { convoy: z => line(across('robot', 8, 9.8), z), portage: z => line(across('canoe', 6, 9.8), z, { word: 'PORTAGE!' }), party: z => line([['lad', -10.4], ['ww', -8], ['wa', -5.4, 2], ['tot', -3], ['wl', -.4, 2], ['jb', 2.4], ['tyke', 4.6, 2], ['wh', 7], ['wt', 9.8, 2]], z, { v: 0, spot: .8, word: 'COME ON THROUGH!' }), waddle: z => line(across('peng', 10, 10), z), dawnyoga: z => line(across('yogi', 4, 8.2), z) });

  // ---- what somebody would point out on the way --------------------------------------------------------------------------------------
  function dress(G, T) {
    const C = G.C, P = G.P, z = q => at(q) * SL, ev = (q, fn) => T.ev(W0 - q, () => { if (P.mode !== 'finish') fn(); }), note = (q, a, b) => T.note(W0 - q, a, b), crowd = !(G.test && G.test.crowd === 0);
    ev(12, () => T.cred('east')); if (!G.cont) note(14, 'THE TRAIL USED TO STOP HERE', 'SOMEBODY LEFT THE GATE OPEN'); note(46, 'OVER ASHLAND, UNDER THE KENNEDY', 'THE CITY SAYS LATE 2027'); note(82, 'THAT IS THE KENNEDY UP THERE', 'YOU ARE THE ONE MOVING'); ev(126, () => { metra = -720; T.snd('train', .8, .86); }); note(216, 'TWO METRA LINES RUN UP THERE', 'ONE RUNNER RUNS DOWN HERE');
    note(318, 'SEPTEMBER 2026: $21.5 MILLION', 'TO GET IT TO THE RIVER AND OVER'); note(446, 'CORTLAND STREET BRIDGE, 1902', 'NEXT DOOR. FIRST OF ITS KIND IN THE COUNTRY'); note(478, 'STEEL CAME OUT OF HERE TILL 2014', 'NOW THE CRANES CARRY FLOWERS'); note(540, 'CHICAGO STARTED AS A PORTAGE', 'SOME PEOPLE NEVER STOPPED');
    note(636, 'THE DICKENS AVENUE GREENWAY', 'THIS PART IS ALREADY HERE'); note(704, 'THE CARS STOPPED FOR YOU', 'THAT IS HOW YOU KNOW IT IS THE FUTURE'); ev(719, () => { World.startTrain(); T.snd('train', .9); }); note(806, 'THAT ONE IS THE BROWN LINE', 'IT GOES ROUND THE LOOP BACKWARDS'); note(930, 'LEMONADE, $9', 'SHE SAYS IT IS THE LEMONS');
    ev(1040, () => { if (!G.demo) Snd.voice('at_the_zoo'); }); note(1052, 'FREE EVERY DAY SINCE 1868', 'THE LIGHTS ARE ANOTHER STORY'); note(1186, 'THE PENGUINS WALK AT THREE', 'THEY LOST TRACK OF TIME'); note(1300, 'THIS PART IS STILL ONLY A WISH', 'SO WE DREW ONE'); note(1386, 'THE BEACH HOUSE LOOKS LIKE A SHIP', 'IT HAS NEVER ONCE SAILED'); note(1530, 'THE NUMBERS ARE RUNNING OUT', 'STATE STREET IS ZERO. IT WOULD BE RIGHT THERE');
    for (const [q, x, k] of [[60, 9.6, .3], [418.6, 0, 4.2], [1204, -10.6, .3], [1478, 10.6, .3]]) T.add('star', x, z(q), 1, { lift: k }); for (const [q, k, x] of [[134, 'water', -5], [232, 'pizza', 6], [342, 'water', 0], [470, 'giard', -8], [548, 'water', 5], [672, 'paleta', -7], [760, 'water', 7], [900, 'pizza', 0], [990, 'water', -5], [1100, 'giard', 0], [1172, 'water', 6], [1330, 'water', 0], [1404, 'paleta', -6]]) T.add(k, x, z(q), 1, { lift: .4 });
    for (const [q, x, d] of [[34, 4, -1], [100, -9.6, 0], [152, 0, 1], [206, 9.6, 0], [282, -6, 1], [322, 7.2, 0], [380, 0, 0], [456, -9.6, 0], [500, 0, 1.4], [584, 6, -1.4], [642, 7.3, 0], [686, -7.3, 0], [738, 7.3, 0], [806, -7.3, 0], [854, 7.3, 0], [916, -7.3, 0], [980, 0, 0], [1064, 8, -2], [1086, 0, 0], [1130, -9.6, 0], [1210, 0, 0], [1254, 9.6, 0], [1310, 0, 0], [1366, -6, 1.6], [1420, 9.6, 0], [1510, 0, 0], [1560, -5, 1.4]]) for (let i = 0; i < 7; i++) T.add('token', x + d * i * .9, z(q) + i * 12, 1, { lift: .2 }); for (let i = 0; i < 6; i++) T.add('token', 0, z(BR.tip) + 2 + i * 10, 1, { lift: 3 + 2 * Math.sin((i + 1) / 7 * 3.14) }); for (const h of HUMPS) for (let i = 0; i < 3; i++) T.add('token', 0, z(h) + 12 + i * 9, 1, { lift: 2.2 });
    if (crowd) { for (const [q, sd] of [[668, 1], [702, -1], [746, 1], [818, 1], [832, -1], [858, 1], [908, -1], [948, 1]]) { let best = 0, bd = 99; for (let s = at(q) - 5; s < at(q) + 6; s++) for (const o of C.obj[s]) if (o.car && o.x * sd > 0 && Math.abs(s - at(q)) < bd) { bd = Math.abs(s - at(q)); best = s; } if (best) T.add('door', sd * 9.3, best * SL + 7, sd); } for (let i = 0; i < 10; i++) T.add(['fan', 'fan', 'fan'][i % 3], (i & 1 ? 1 : -1) * (21 + (i % 3) * 1.8), z(874) + i * 13, 1, { v: i % 5 }); }
    for (let i = 0; i < 8; i++) T.add('fan', (i & 1 ? 1 : -1) * (14.3 + (i % 3)), z(302) + i * 7, 1, { v: i % 5 }); for (let i = 0; i < 12; i++) T.add('fan', (i & 1 ? 1 : -1) * 12.0, z(1580) + i * 14, 1, { v: (i * 2) % 5 });
    for (const [a, , f] of C.boards) T.ev(a + 50, () => { G.sign = { a: Signs.BB[f][0], b: Signs.BB[f][1], t: 0, z: C.segOf(a) * SL }; });
    // small freight, overhead
    for (const [q, x, h, v] of [[90, -7, 13, 40], [240, 9, 15, -14], [330, -12, 17, 46], [500, 14, 20, -10], [630, -4, 13.4, 52], [760, 9, 16, -8], [880, -14, 18, 30]]) ev(Math.max(12, q - 40), () => { const a = flyer('drone', x, h, z(q) + (v < 0 ? 340 : 60), { vz: v, fps: 16, lamp: 1, life: 26 }); last.dz = a.z; }); ev(1291, () => { if (!G.demo) Snd.climax(); }); ev(1296, () => { for (let i = 0; i < 7; i++) flyer('gulf', -60 + i * 22, 14 + (i * 7) % 11, z(1400) + i * 46, { vx: (i & 1 ? 1 : -1) * (4 + i), fps: 7, life: 40 }); }); ev(300, () => { for (let i = 0; i < 4; i++) flyer('gulf', -30 + i * 18, 20 + (i * 5) % 9, z(400) + i * 30, { vx: (i & 1 ? 1 : -1) * 6, fps: 7, life: 30 }); }); ev(1492, () => T.snd('gull', .6)); ev(1380, () => T.snd('gull', .45, 1.1)); ev(1440, () => T.snd('wave', .5)); ev(1500, () => T.snd('wave', .6, .92));
    const wp = ix('WPNT', 1), yp = ix('YPNT', 2); for (const [g, w] of [[300, 9], [620, 11], [960, 11], [1290, 9]]) T.dec(z(g), 2.4, w, (y, v, cx, s, sp) => sp(y, cx - w * s, cx + w * s, yp)); for (const h of HUMPS) T.dec(z(h) - 3, 6.6, 9, (y, v, cx, s, sp) => { const k = (v - z(h) + 3) / 6.6; for (const x of [-7.4, -2.5, 2.5, 7.4]) { const w = 2.0 * (1 - k) + .3; sp(y, cx + (x - w) * s, cx + (x - w + .55) * s, wp); sp(y, cx + (x + w - .55) * s, cx + (x + w) * s, wp); } });
    for (const [q, t, x] of [[56, 'ELSTON', 4.4], [640, 'BIKES', 7.3], [724, 'SLOW', -7.3], [812, 'BIKES', 7.3], [1572, '0 W', 0]]) T.stencil(z(q), t, x, 7, wp); T.dec(C.start * SL, 6, 9, (y, v, cx, s, sp) => { const r = (v - C.start * SL) / 2 | 0; for (let i = -9; i < 9; i++) sp(y, cx + i * s, cx + (i + 1) * s, (i + r) & 1 ? wp : ix('GRAY', 0)); }); T.dec(C.finish * SL, 8, 13, (y, v, cx, s, sp) => { const r = (v - C.finish * SL) / 2 | 0; for (let i = -12; i < 12; i++) sp(y, cx + i * s, cx + (i + 1) * s, (i + r) & 1 ? wp : ix('GRAY', 0)); });
    for (const [q, x] of [[985, 4], [1012, -5], [1058, -4], [1126, 5], [1178, -6], [1246, 3], [1272, -5]]) T.blob(z(q), x, 11, 2.3, ix('SNOW', 2), ix('SNOW', 4), 'ice');
  }

  // ---- the drawing it is all based on --------------------------------------------------------------------------------------------------
  function plan(T, k, ok) {
    const { RGB, box } = UI, W = Gfx.W, H = Gfx.H, rect = Gfx.rect, text = Gfx.text, bg = RGB('#0f3a7c'), g1 = RGB('#1b4a92'), g2 = RGB('#2a5cac'), wh = RGB('#eaf4ff'), lt = RGB('#9cc4f4'), yl = RGB('#ffe07a'); rect(0, 0, W, H, bg); for (let x = 6; x < W; x += 12) rect(x, 0, 1, H, x % 60 === 6 ? g2 : g1); for (let y = 6; y < H; y += 12) rect(0, y, W, 1, y % 60 === 6 ? g2 : g1);
    const w = Math.min(W - 20, 420), x0 = Math.round((W - w) / 2), port = W < H, y0 = Math.round(H * (port ? .40 : .44)), sx = w / 1720, X = q => x0 + (q + 40) * sx, ln = (P, c, dash = 0) => { let d = 0; for (let i = 1; i < P.length; i++) { const [a, b] = P[i - 1], [e, f] = P[i], n = Math.max(1, Math.hypot(e - a, f - b)); for (let j = 0; j < n; j++) { if (!dash || ((d + j) % (dash * 2)) < dash) Gfx.px(a + (e - a) * j / n, b + (f - b) * j / n, c); } d += n; } };
    const hh = port ? 78 : 46, st = (q, tilt, c = lt) => ln([[X(q) - tilt, y0 - hh], [X(q) + tilt, y0 + hh]], c); st(20, 0); st(300, 13); st(562, 15); st(628, 0); st(776, 0); st(969, 0); st(1035, -12); for (const d of [-3, 3]) ln([[X(91) - 18 + d, y0 - hh], [X(91) + 14 + d, y0 + hh]], lt); for (const d of [-2, 2]) ln([[X(192) - 18 + d, y0 - hh], [X(192) + 14 + d, y0 + hh]], lt, 2);
    for (const d of [-5, 5]) ln(Array.from({ length: 13 }, (_, i) => [X(418) + d + Math.sin(i * .8) * 5, y0 - hh + i * hh / 6]), RGB('#5ca8e8')); const shore = i => X(1500) + Math.sin(i * .5 + .4) * 5 - (12 - i) * .9; for (let i = 0; i < 48; i++) { const y = y0 - hh + i * hh / 24, a = shore(i / 4); for (let x = a | 0; x < x0 + w + 8; x += 5) if ((i & 1) === ((x / 5 | 0) & 1)) rect(x, y, 2, 1, RGB('#3c7cc8')); } ln(Array.from({ length: 13 }, (_, i) => [shore(i), y0 - hh + i * hh / 6]), wh);
    const Y = q => y0 + (q < 300 ? 0 : q < 606 ? -Math.sin((q - 300) / 306 * 3.1) * 7 : q < 1040 ? 9 * clamp((q - 606) / 30, 0, 1) : 9 - 9 * clamp((q - 1040) / 120, 0, 1)), e = Math.min(1, T / (ok > 0 && T > 2.2 ? 2.2 : 2.4)), q1 = e * 1600; for (let q = 0; q < q1; q += 1 / sx / 2) { const kind = q < 300 ? 0 : q < 606 ? 1 : q < 1040 ? 0 : 2, p = q * sx; if (kind === 1 && p % 8 > 5 || kind === 2 && p % 6 > 2) continue; rect(X(q), Y(q) - 1, 1, 3, yl); } if (e < 1 || (T * 4 | 0) & 1) { rect(X(q1) - 2, Y(q1) - 2, 5, 5, wh); }
    [[0, 'ASHLAND', -1], [300, 'ELSTON', 1], [606, 'RACINE', -1], [969, 'HALSTED', 1], [1160, 'ZOO', -1], [1600, 'LAKE', 1]].forEach(([q, n, sd]) => { if (q > q1) return; const y = Y(q) + (sd < 0 ? -hh + 8 : hh - 12); ln([[X(q), Y(q) + sd * 4], [X(q), y + (sd < 0 ? 8 : -2)]], wh, 2); text('sp', n, clamp(X(q), Gfx.width('sp', n) / 2 + 4, W - Gfx.width('sp', n) / 2 - 4), y, .5); });
    const t = 'THE REST OF THE WAY', f = Gfx.fit(['h', 'ty', 'sy'], t, W - 12); text(f, t, W / 2, port ? Math.round(H * .14) : 12, .5); const L = [['ON ITS WAY, OR HERE ALREADY', 0], ['MONEY APPROVED', 1], ['STILL ONLY A WISH', 2]], ly = port ? Math.round(H * .64) : H - 54; L.forEach(([s, d], i) => { if (T < .5 + i * .35) return; const y = ly + i * (port ? 15 : 12), lx = Math.round(W / 2 - 88); for (let p = 0; p < 24; p++) if (!(d === 1 && p % 8 > 5 || d === 2 && p % 6 > 2)) rect(lx + p, y + 2, 1, 3, yl); text(Gfx.fit(['sp', 'm'], s, W - lx - 34), s, lx + 31, y); });
    if (ok < 0) { box(W / 2 - 70, H * .86, 140, 18, bg, yl); text('sp', 'NO CONNECTION. TRY AGAIN.', W / 2, H * .86 + 6, .5); } else if (port) text('sp', 'SHEET 1 OF WHO KNOWS', W / 2, Math.round(H * .80), .5);
  }
  const spot = a => { let b = SPOT[0]; for (const s of SPOT) if (a <= s[0] + 14) b = s; return b[1]; };
  Object.assign(Course.ROUTES, { L: { dir: 'E', name: 'The rest of the way', line: 'Ashland to the lake, any day now', a: 1600, b: 0, make, pack: 'lake', extra: 1, plan, card: ['THE REST OF THE WAY', 'UNDER THE KENNEDY, OVER THE RIVER, PAST THE ZOO AND INTO THE LAKE. SOME OF IT IS EVEN PLANNED.', 'SOON', 'FOOTWORK, 160 TO THE MINUTE'], spot, won: ['ALL THE WAY!', 'FROM ASHLAND TO THE LAKE'], head: 'HOW MUCH OF THAT IS REAL', tale: 'THE CITY PLANS TO REACH ELSTON BY LATE 2027, AND HAS PUT UP MONEY TO GET IT OVER THE RIVER. THE GREENWAY ON DICKENS IS THERE NOW. THE BRIDGE TO THE BEACH IS ONLY A WISH, SO FAR.', marks: [['ASHLAND', 1600], ['ELSTON', 1300], ['RACINE', 980], ['HALSTED', 640], ['THE DRIVE', 310], ['LAKE', 0]] } });
  return { STAGES, SAY, CURVES, HILLS, make, RULES, BR, HUMPS, CROSS, plan, spot, tilt, flock, get alert() { return alert; }, sign };
})();
