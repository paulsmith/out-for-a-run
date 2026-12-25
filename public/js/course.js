'use strict';
// The Bloomingdale Trail at 1:1 length. One road segment is one Chicago address number (6.6 ft),
// so segment 0 is 3750 W (Ridgeway) and segment 2150 is 1600 W (Ashland): 2.69 miles, 40 cross streets.
// Curves and hills are exaggerated; the order and spacing of streets, parks and plantings are not.
const Course = (() => {
  const SL = 6.6, PAD = 46, TAIL = 170, WEST = 3750, EAST = 1600, N = WEST - EAST + PAD + TAIL;
  const at = a => WEST - a + PAD;

  // name, grid position (halfway streets sit at 50s), right-of-way in segments, kind
  const STREETS = [
    ['LAWNDALE', 3700, 10], ['MONTICELLO', 3650, 10], ['CENTRAL PARK', 3600, 12], ['DRAKE', 3550, 10], ['ST LOUIS', 3500, 10], ['KIMBALL', 3400, 13],
    ['SPAULDING', 3300, 10], ['SAWYER', 3250, 10], ['KEDZIE', 3200, 14], ['ALBANY', 3100, 10], ['WHIPPLE', 3050, 10], ['HUMBOLDT BLVD', 3000, 26], ['RICHMOND', 2950, 10], ['FRANCISCO', 2900, 10], ['MOZART', 2850, 10],
    ['CALIFORNIA', 2800, 13], ['FAIRFIELD', 2750, 10], ['WASHTENAW', 2700, 10], ['TALMAN', 2650, 10], ['ROCKWELL', 2600, 10], ['MAPLEWOOD', 2550, 10], ['CAMPBELL', 2500, 10], ['ARTESIAN', 2450, 10],
    ['WESTERN', 2400, 17], ['CLAREMONT', 2350, 10], ['OAKLEY', 2300, 10], ['MILWAUKEE', 2212, 20], ['HOYNE', 2100, 10],
    ['DAMEN', 2000, 14], ['WINCHESTER', 1950, 10], ['WOLCOTT', 1900, 10], ['HONORE', 1850, 10], ['WOOD', 1800, 11], ['HERMITAGE', 1750, 10], ['PAULINA', 1700, 10], ['MARSHFIELD', 1650, 10], ['ASHLAND', 1600, 15],
  ];

  // [from, to, strength]: positive bends right when running east. Overlaps add up, which is how a bend tightens.
  // No two stages dance to the same beat: a sweeper and a flick, a chicane, three quick switches, one bend that will not stop.
  const CURVES = [
    [3700, 3655, 2.2], [3648, 3600, -2.6], [3560, 3482, 3.2], [3474, 3444, -5.0], // between Kimball and Spaulding the bend is worked out from LAWN, below
    [3268, 3176, -4.8], [3164, 3134, 6.6], [3130, 3104, -6.4], [3100, 3062, 6.6], [2962, 2908, -5.8], [2900, 2844, 6.4],
    [2784, 2700, 6.0], [2692, 2652, -7.8], [2600, 2556, -5.4], [2542, 2512, 7.8], [2508, 2478, -8.4], [2474, 2440, 7.8], [2434, 2408, -6.0],
    [2384, 2332, -7.2], [2328, 2284, 8.4], [2192, 2144, 8.6], [2134, 2014, -4.0], [2092, 2014, -2.6], [2056, 2014, -2.6],
    [1990, 1926, 8.2], [1918, 1886, -8.8], [1880, 1850, 9.0], [1830, 1786, -9.0], [1782, 1744, 9.6], [1738, 1690, -8.6], [1684, 1654, 5.0],
  ];
  // deck height above the street, in feet. The real line sits near 17 ft; the dips are real too, just gentler.
  const HILLS = [
    [3800, 9], [3745, 9], [3712, 17], [3676, 9], [3650, 19], [3622, 12], [3600, 21], [3570, 10], [3548, 24], [3516, 11], [3498, 20], [3462, 27], [3436, 12], [3400, 20], [3366, 8], [3338, 25], [3300, 15],
    [3276, 25], [3250, 16], [3222, 8], [3200, 21], [3168, 11], [3134, 23], [3098, 17], [3070, 9], [3046, 20], [3014, 31], [2986, 31], [2954, 14], [2924, 24], [2898, 17], [2874, 4], [2836, 3], [2800, 26],
    [2768, 11], [2740, 23], [2700, 14], [2672, 28], [2642, 12], [2600, 20], [2570, 14], [2530, 17], [2490, 13], [2450, 18], [2424, 11], [2400, 27], [2372, 13], [2346, 24], [2318, 10], [2292, 20], [2262, 14], [2238, 20], [2212, 30], [2182, 13], [2156, 26], [2122, 9], [2098, 20], [2066, 7], [2046, 9], [2014, 21],
    [1986, 21], [1962, 12], [1942, 23], [1918, 11], [1896, 22], [1868, 30], [1846, 16], [1820, 8], [1798, 23], [1766, 12], [1740, 32], [1712, 16], [1700, 18], [1676, 8], [1650, 23], [1638, 13], [1622, 15], [1400, 15], // the last block stays up on the bank: the way down is around the loop
  ];
  // Two places where the old right-of-way was never narrow. At Damen the bridge deck spreads south into a plaza for sculpture; past Kimball, where the
  // freight cars used to wait, the trail swings north around a lawn while a second path goes straight on along the south edge, and they meet again at Spaulding.
  // Widths are feet south of the middle of the trail. The real ones are 27 to 63 and about 100.
  const PLAZA = { a: 2014, b: 1986, x0: 57, x1: 31, art: 1999, ax: 23.8 }, LAWN = { a: 3402, b: 3298, x: 6, out: 42, half: 5.2 };
  // Between Drake and St. Louis a footpath of crushed stone slips off along the south edge, in among the quaking aspens, while the trail leans north; two hundred and fifty feet later they are one path again.
  const SPUR = { a: 3544, b: 3506, x: 8, out: 17, half: 3.1, lean: 8 }, spurT = a => Math.max(0, Math.min(1, (SPUR.a - a) / (SPUR.a - SPUR.b))), spurX = a => { const t = spurT(a), q = Math.min(1, t / .38, (1 - t) / .38); return SPUR.x + SPUR.out * q * q * (3 - 2 * q); }, spurN = a => SPUR.lean * Math.pow(Math.sin(spurT(a) * Math.PI), 2);
  const YMCA = { a: 3727, b: 3706, parts: [[3727, 'ymw', 46], [3727, 'ymv', 82], [3721, 'ymp', 41], [3712, 'yme', 46], [3712, 'ymv', 82]] }; // by address: which piece, how far from the middle of the trail its wall stands
  const lawnX = a => { const t = (LAWN.a - a) / (LAWN.a - LAWN.b); return t <= 0 || t >= 1 ? LAWN.x : LAWN.x + LAWN.out * Math.pow(Math.sin(t * Math.PI), 3); };
  const STAGES = {
    E: [
      { from: 3750, to: 3300, season: 'spring', light: 'dawn', title: 'SPRING', gate: 1, name: 'SPAULDING' },
      { from: 3300, to: 2800, season: 'summer', light: 'noon', title: 'SUMMER', gate: 2, name: 'CALIFORNIA' },
      { from: 2800, to: 2400, season: 'fall', light: 'gold', title: 'FALL', gate: 3, name: 'WESTERN' },
      { from: 2400, to: 2000, season: 'winter', light: 'frost', title: 'WINTER', gate: 4, name: 'DAMEN' },
      { from: 2000, to: 1600, season: 'summer', light: 'night', title: 'SUMMER NIGHT', gate: 6, name: 'ASHLAND' },
    ],
    W: [
      { from: 1600, to: 2000, season: 'summer', light: 'noon', title: 'SUMMER', gate: 4, name: 'DAMEN' },
      { from: 2000, to: 2400, season: 'spring', light: 'storm', title: 'SPRING STORM', gate: 3, name: 'WESTERN' },
      { from: 2400, to: 2800, season: 'fall', light: 'crisp', title: 'FALL', gate: 2, name: 'CALIFORNIA' },
      { from: 2800, to: 3300, season: 'winter', light: 'polar', title: 'POLAR VORTEX', gate: 1, name: 'SPAULDING' },
      { from: 3300, to: 3750, season: 'summer', light: 'sunset', title: 'BLOOMHENGE', gate: 6, name: 'RIDGEWAY' },
    ],
  };

  const rng = s => () => { s = Math.imul(s ^ s >>> 15, 1 | s); s ^= s + Math.imul(s ^ s >>> 7, 61 | s); return ((s ^ s >>> 14) >>> 0) / 4294967296; };
  const ease = t => t * t * (3 - 2 * t), lift = h => h > 17 ? 17 + (h - 17) * 1.9 : Math.max(1.2, 17 - (17 - h) * 1.12); // steeper than life, on purpose

  // Building kits: street front, flank, back porch, height, widths in feet, segments long
  const KIT = {
    grey:  { F: 'grey_f', S: 'brk33_s', B: 'porch2', h: 33, w: 23, n: 9 }, grey2: { F: 'grey2_f', S: 'brk36_s', B: 'porch2', h: 36, w: 23, n: 9 },
    flat3: { F: 'flat3_f', S: 'brk42_s', B: 'porch3', h: 42, w: 24, n: 9 }, flat3b: { F: 'flat3b_f', S: 'brk42_s', B: 'porch3', h: 42, w: 24, n: 9 }, flat2: { F: 'flat2_f', S: 'brk32_s', B: 'porch2', h: 32, w: 24, n: 9 },
    soda:  { F: 'flat3_f', S: 'sign1_s', B: 'porch3', h: 42, w: 24, n: 9 }, pickle: { F: 'flat3b_f', S: 'sign2_s', B: 'porch3', h: 42, w: 24, n: 9 },
    cott:  { F: 'cott_f', S: 'cott_s', B: 'porchc', h: 27, w: 22, n: 8, gable: 1 }, mod: { F: 'mod_f', S: 'mod_s', B: 'porchm', h: 38, w: 24, n: 9 }, tav: { F: 'tav_f', S: 'tav_s', B: 'porch3', h: 38, w: 28, n: 9 },
    blank: { F: 'flat3_f', S: 'brk42_s', B: 'porch3', h: 42, w: 24, n: 9 }, // a windowless end wall, once somebody has painted it
    gar:   { F: 'gar_f', S: 'gar_s', B: 'gar_f', h: 12, w: 20, n: 3 }, gar2: { F: 'gar2_f', S: 'gar2_s', B: 'gar2_f', h: 12, w: 20, n: 3 },
    loft:  { F: 'loft_f', S: 'loft_s', B: 'loft_f', h: 48, w: 56, n: 18, tile: 20 }, drumco: { F: 'drum_f', S: 'loft_s', B: 'drum_f', h: 48, w: 56, n: 24, tile: 20 }, organ: { F: 'lofr_f', S: 'lofr_s', B: 'lofr_f', h: 52, w: 56, n: 21, tile: 20 },
    bow:   { F: 'bow_f', S: 'bow_s', B: 'bow_f', h: 22, w: 52, n: 14, tile: 24 }, condo: { F: 'condo_f', S: 'condo_s', B: 'condo_f', h: 50, w: 58, n: 18, tile: 30 }, glass: { F: 'glass_f', S: 'glass_s', B: 'glass_f', h: 44, w: 50, n: 15, tile: 26 }, dorm: { F: 'dorm_f', S: 'dorm_s', B: 'dorm_f', h: 40, w: 40, n: 18, tile: 24 },
    // the Y by the west trailhead: a brick wing at each end with the glass hall in its front, the pool in a box between them, and the barrel roof running back from the glass. FH, BH: fronts that rise above their walls
    ymw: { F: 'ymw_f', S: 'ym_s', B: 'ym_s', h: 48, w: 77, n: 6, FH: 68.4 }, yme: { F: 'ym_s', S: 'ym_s', B: 'yme_f', h: 48, w: 77, n: 6, BH: 68.4 }, ymp: { F: 'ymp_f', S: 'ymp_s', B: 'ymp_f', h: 38.4, w: 74, n: 9 }, ymv: { S: 'ymv_s', h: 62.4, w: 21, n: 6, part: 1 },
  };
  const FRONTS = ['grey', 'flat3', 'cott', 'grey2', 'flat2', 'flat3b', 'mod', 'cott'], BACKS = ['porch2', 'porch3', 'porchc', 'porch3', 'porch2', 'porchm'];
  const HB = { porch2: 33, porch3: 42, porchc: 27, porchm: 38 };

  /** Build the run in either direction. Everything is laid out eastbound, then mirrored for westbound. */
  function build(dir) {
    if (ROUTES[dir].make) return ROUTES[dir].make(TOOLS); // a route from another time, kept in a file of its own
    const c = { dir, N, SL, PAD, curve: new Float32Array(N + 1), y: new Float32Array(N + 1), E: new Float32Array(N + 1), via: new Uint8Array(N + 1), low: new Uint8Array(N + 1), shade: new Uint8Array(N + 1), stage: new Uint8Array(N + 1), sunk: new Uint8Array(N + 1), heading: new Float32Array(N + 1), bld: [], row: [], obj: [], wal: [], decal: [], streets: [], gates: [], cover: [] };
    for (let i = 0; i <= N; i++) { c.bld.push([]); c.row.push([]); c.obj.push([]); c.wal.push([]); }
    const seasonAt = s => { const a = WEST - (s - PAD); const st = STAGES[dir].find(t => a <= Math.max(t.from, t.to) && a >= Math.min(t.from, t.to)); return st ? st.season : a > 3300 ? STAGES[dir][dir === 'E' ? 0 : 4].season : STAGES[dir][dir === 'E' ? 4 : 0].season; };
    const nightAt = s => { const a = WEST - (s - PAD); return dir === 'E' && a < 2000; };

    // --- shape of the path
    for (const [a, b, k] of CURVES) { const s0 = at(a), s1 = at(b), L = s1 - s0, e = Math.min(16, L * .34); for (let s = s0; s < s1; s++) { const t = s - s0; c.curve[s] += k * .0205 * ease(Math.min(1, t / e, (L - t) / e)); } }
    for (let i = 0; i < HILLS.length - 1; i++) { const s0 = at(HILLS[i][0]), s1 = at(HILLS[i + 1][0]); for (let s = Math.max(0, s0); s <= Math.min(N, s1); s++) c.y[s] = lift(HILLS[i][1]) + (lift(HILLS[i + 1][1]) - lift(HILLS[i][1])) * ease((s - s0) / (s1 - s0)); }
    for (let s = 0; s <= N; s++) { c.E[s] = 21; if (s < at(3620)) c.E[s] = 25; if (s > at(1655)) c.E[s] = 26; }
    for (let s = at(LAWN.a) - 1; s <= at(LAWN.b); s++) c.curve[s] += -(lawnX(WEST - (s + 2 - PAD)) - 2 * lawnX(WEST - (s + 1 - PAD)) + lawnX(WEST - (s - PAD))); // so that the other path really is straight
    const lean = () => { for (let s = at(SPUR.a) - 2; s <= at(SPUR.b); s++) c.curve[s] += -(spurN(WEST - (s + 2 - PAD)) - 2 * spurN(WEST - (s + 1 - PAD)) + spurN(WEST - (s - PAD))); };
    const put = (s, o) => { s = Math.round(s); if (s >= 0 && s < N) c.obj[s].push(o); };
    const wall = (s0, s1, side, tex, x, h, y = 0, o = {}) => { for (let s = Math.max(0, Math.round(s0)); s < Math.min(N, s1); s++) c.wal[s].push({ side, tex, x, h, y, s0: Math.round(s0), ...o }); };

    // --- cross streets: viaducts with open sides
    const rw = {};
    c.grade = new Uint8Array(N + 1);
    for (const [n, a, w0] of STREETS) {
      const w = n === 'DAMEN' ? PLAZA.a - PLAZA.b : w0, m = at(a), s0 = m - (w >> 1), s1 = s0 + w; rw[a] = w; c.streets.push({ name: n, addr: a, seg: m, s0, s1, show: n === 'MILWAUKEE' ? '1800 N' : (a % 100 === 50 ? a - 18 : a) + ' W', grade: n === 'ASHLAND' });
      if (n === 'ASHLAND') { for (let s = s0; s < s1; s++) { c.grade[s] = 1; c.low[s] = 1; } continue; }
      for (let s = s0; s < s1; s++) { c.via[s] = 1; c.low[s] = s === s0 || s === s1 - 1 ? 5 : 1; c.E[s] = n === 'HUMBOLDT BLVD' ? 19 : 15.5; }
      if (n === 'HUMBOLDT BLVD') for (let s = s0 + 6; s < s1 - 6; s++) if (s < m - 5 || s > m + 4) c.low[s] = 3;
      const big = n === 'WESTERN' || n === 'MILWAUKEE';
      if (n === 'DAMEN') for (let s = s0 + 1; s < s1 - 1; s++) if (s < m - 7 || s > m + 6) c.low[s] = 5;
      if (n !== 'MILWAUKEE') for (const sd of n === 'DAMEN' ? [-1] : [-1, 1]) wall(s0 - 1, s1 + 1, sd, big ? 'girder' : 'rail', n === 'HUMBOLDT BLVD' ? 19 : 15.5, big ? 5.2 : 4.4, 0, { p: 8 });
    }
    // edges of the embankment between the viaducts
    const R = rng(606); let prev = at(3800);
    const pick = a => a[R() * a.length | 0];
    for (const t of [...c.streets, { s0: N, s1: N }]) { for (const sd of [-1, 1]) { const z = WEST - (prev - PAD); const tall = R() < .22; let tex = tall ? 'louver' : R() < .3 ? 'ivy' : 'railp', h = tall ? 7.6 : 4.2; if (z < 2880 && z > 2810) { tex = 'conc'; h = 9; } wall(prev + 1, t.s0 - 1, sd, tex, 0, h, 0, { edge: 1, p: tex === 'conc' ? 16 : 8 }); } prev = t.s1; }
    for (let s = at(2880); s < at(2812); s++) c.sunk[s] = 1;

    // --- blocks of buildings
    const add = (s, side, kit, o = {}) => { const k = KIT[kit], n = o.n || k.n, a = Math.round(s); c.bld[a].push({ side, x: o.x || 29 + R() * 5, a, b: a + n, ...k, ...o }); };
    const row = (s, side, faces, x0) => { c.row[Math.round(s)].push({ side, x0, faces }); };
    const fronts = n => { const f = []; for (let i = 0; i < n; i++) { const k = KIT[pick(FRONTS)]; f.push({ t: k.F, w: k.w, h: k.h }); } return f; };
    const backs = n => { const f = []; for (let i = 0; i < n; i++) { const t = pick(BACKS); f.push({ t, w: 23, h: HB[t] }); } return f; };
    const PLAN = { // special blocks by west-end address: [north, south]
      3750: ['ymca', 'dorm'], 3700: ['organ', 'homes'], 3650: ['homes', 'loft'], 3600: ['mural', 'bow'], 3550: ['homes', 'homes'], 3500: ['loft', 'mural'], 3400: ['bow', 'organ'], 3300: ['homes', 'homes'], 3250: ['condo', 'homes'], 3200: ['homes', 'loft'], 3100: ['play', 'homes'], 3050: ['park', 'greys'], 3000: ['greys', 'greys'], 2950: ['dorm', 'greys'], 2900: ['homes', 'homes'], 2850: ['homes', 'homes'],
      2800: ['tavern', 'homes'], 2750: ['homes', 'soda'], 2700: ['condo', 'homes'], 2650: ['homes', 'condo'], 2600: ['homes', 'homes'], 2550: ['loft', 'homes'], 2500: ['homes', 'pickle'], 2450: ['homes', 'bow'], 2400: ['bow', 'homes'], 2350: ['condo', 'loft'], 2300: ['condo', 'condo'], 2212: ['tavern', 'park'], 2100: ['homes', 'drum'], 2000: ['field', 'glass'], 1950: ['dorm', 'homes'], 1900: ['greys', 'glass'], 1850: ['homes', 'greys'], 1800: ['church', 'homes'], 1750: ['homes', 'greys'], 1700: ['glass', 'homes'], 1650: ['park', 'park'],
    };
    const st = [{ addr: 3750, s0: at(3770), s1: at(3745) }, ...c.streets];
    for (let i = 0; i < st.length - 1; i++) {
      const s0 = st[i].s1, s1 = st[i + 1].s0, L = s1 - s0, plan = PLAN[st[i].addr] || ['homes', 'homes'];
      for (let s = s0; s < s1; s++) c.low[s] = 0;
      [-1, 1].forEach((sd, j) => {
        const p = plan[j], big = L > 60;
        const homes = kits => {
          const A = pick(kits), B = pick(kits); add(s0 + 1, sd, A); row(s0 + 1, sd, fronts(7), 54 + R() * 3); const na = KIT[A].n;
          const g = R() < .5 ? 'gar' : 'gar2'; add(s0 + na + 5, sd, g, { x: 30 }); const al = s0 + na + 8.6 | 0; for (let s = al; s < al + 3; s++) if (s < s1) c.low[s] = 2;
          add(al + 3, sd, g, { x: 30 }); put(al + 1, { n: 'pole', f: 0, x: sd * 33, y: 1, wire: sd }); const nb = KIT[B].n; add(s1 - nb - 1, sd, B, { flipEnds: 1 }); row(s1 - nb - 1, sd, backs(7), 54 + R() * 3); wall(s0 + na + 1, s0 + na + 5, sd, 'fence', 31, 6, 0, { street: 1, p: 8 });
          if (big) { const m = (al + 8 + s1 - nb - 6) >> 1; add(m - 9, sd, pick(['loft', 'condo', 'bow']), { n: 16 }); }
        };
        const solid = (k, extra) => { const K = KIT[k]; let s = s0 + 2; while (s + K.n <= s1 - 1) { add(s, sd, k, extra); s += K.n + 2 + (R() * 3 | 0); } if (s1 - s > 11) { add(s1 - 10, sd, pick(['flat3', 'mod', 'flat2']), { flipEnds: 1 }); } row(s0 + 2, sd, fronts(5), 90); row(s1 - 11, sd, backs(6), 62); };
        const lawn = (n, tall) => { for (let s = s0; s < s1; s++) c.low[s] = 3; for (let q = 0; q < n; q++) put(s0 + 3 + R() * (L - 6), { n: 'T:oak', x: sd * (32 + R() * 46), y: 1, k: tall ? 1.35 + R() * .35 : 1.1 + R() * .3 }); row(s1 - 1, sd, fronts(6), 64); };
        if (p === 'homes') homes(['grey', 'flat3', 'cott', 'flat2', 'flat3b', 'mod', 'cott', 'grey2']);
        else if (p === 'greys') homes(['grey', 'grey2', 'grey', 'grey2', 'flat3b']);
        else if (p === 'soda') { homes(['flat3', 'flat2']); c.bld[s0 + 1].forEach(b => { if (b.side === sd) Object.assign(b, KIT.soda); }); }
        else if (p === 'pickle') { homes(['flat3', 'flat2']); c.bld[s0 + 1].forEach(b => { if (b.side === sd) Object.assign(b, KIT.pickle); }); }
        else if (p === 'tavern') { homes(['flat3', 'grey']); c.bld[s0 + 1].forEach(b => { if (b.side === sd) Object.assign(b, KIT.tav); }); }
        else if (p === 'drum') { add(s1 - 26, sd, 'drumco', { x: 30 }); add(s0 + 1, sd, 'flat3'); row(s0 + 2, sd, fronts(4), 92); row(s1 - 10, sd, backs(6), 58); }
        else if (p === 'park') { lawn(12, 1); }
        else if (p === 'ymca') { // 1834 N Lawndale: across its own parking lot, a little closer to the trail than it really is
          lawn(12, 1); const mine = o => o.y && o.x * sd > 0; for (let s = s0; s < s1; s++) { c.low[s] = 4; c.obj[s] = c.obj[s].filter(o => !mine(o)); c.row[s] = c.row[s].filter(r => r.side !== sd); }
          for (const [a, k, x] of YMCA.parts) add(at(a), sd, k, { x });
          [['sedan', 3743, 40], ['suv', 3743, 66], ['van', 3741, 90], ['sedan', 3738, 44], ['taxi', 3738, 70], ['suv', 3735, 38], ['sedan', 3735, 92], ['pickup', 3732, 62], ['sedan', 3732, 88], ['suv', 3730, 104]].forEach(([n, a, x], i) => put(at(a), { n, f: 0, x: sd * x, y: 1, flip: i & 1 }));
        }
        else if (p === 'play') { lawn(7, 0); put(s0 + 24, { n: 'play', f: 0, x: sd * 48, y: 1 }); put(s0 + 58, { n: 'play', f: 0, x: sd * 46, y: 1, flip: 1 }); }
        else if (p === 'field') { lawn(9, 1); for (const q of [5, 17, 29]) put(s0 + q, { n: 'field', f: 0, x: sd * (40 + (q % 4) * 14), y: 1 }); } // Churchill Field, on the far side of Damen
        else if (p === 'church') { homes(['grey2', 'flat3b']); }
        else if (p === 'mural') { homes(['flat2', 'cott']); }
        else solid(p);
      });
    }
    // parkway trees down every cross street, and the full double row on the boulevard
    for (const t of c.streets) { const blvd = t.name === 'HUMBOLDT BLVD', m = t.seg; for (const sd of [-1, 1]) for (let x = 46; x < 190; x += 24 + R() * 9) { if (R() < .62) put(t.s1 - 1, { n: 'T:oak', x: sd * (x + 12), y: 1, k: 1.15 + R() * .3 }); if (R() < .5) put(t.s0 + 1, { n: 'T:oak', x: sd * (x + 20), y: 1, k: 1.1 + R() * .3 }); if (blvd) for (const q of [-9, -7, 7, 9]) if (R() < .8) put(m + q, { n: 'T:oak', x: sd * (x - 8 + R() * 6), y: 1, k: 1.5 + R() * .4 }); } }
    // the graffiti garden between Central Park and Kimball
    [[3588, -1, 2], [3572, 1, 0], [3490, 1, 3], [3476, -1, 5], [3462, 1, 1], [3446, -1, 4], [3430, 1, 2]].forEach(([a, sd, k]) => { const n = k === 2 ? 7 : 6; wall(at(a), at(a) + n, sd, 'mural' + k, c.E[at(a)] - .6, 11, 0, { p: k === 2 ? 44 : 36, solid: 1, b: 1 }); });

    // --- planting, zone by zone, from the trail's own tree guide
    const zone = (a, b, step, list) => { for (let s = at(a); s < at(b); s += step * (.7 + R() * .6)) for (const sd of [-1, 1]) { const q = Math.round(s + R() * 2); if (q < 0 || q >= N || c.via[q] || R() < .12) continue; const [n, x0, x1, k0, k1] = pick(list), E = c.E[q]; put(q, { n, x: sd * Math.min(E - 1.2, x0 + R() * (x1 - x0)), k: k0 + R() * (k1 - k0) }); } };
    const G = [['T:low', 13.4, 17, .9, 1.25], ['T:low', 13.4, 19, .9, 1.2], ['T:bush', 15.5, 19.5, .8, 1.1]];
    zone(3745, 3625, 3.2, [['T:ever', 17, 23, .9, 1.1], ['T:serv', 15, 21, .9, 1.1], ...G]);
    zone(3625, 3552, 3.4, [['T:serv', 15, 20, .9, 1.15], ['T:oak', 17, 19.6, .55, .7], ...G]);
    zone(3548, 3505, 1.25, [['T:aspen', 14, 20, .85, 1.15], ['T:aspen', 14, 20, .9, 1.2], ['T:low', 13.4, 16, .9, 1.2]]);
    zone(3500, 3305, 3.0, [['T:serv', 15, 20, .9, 1.1], ['T:rose', 15, 19, .9, 1.2], ['T:oak', 18, 19.6, .6, .8], ...G]);
    zone(3300, 3060, 3.0, [['T:oak', 17.4, 19.6, .62, .85], ['T:serv', 15, 20, .9, 1.1], ['T:smoke', 15, 19, .9, 1.1], ...G, ...G]);
    zone(3045, 2905, 3.2, [['T:smoke', 15, 19, .9, 1.1], ['T:serv', 15, 19, .9, 1.1], ['T:lilac', 15, 19, .9, 1.2], ...G]);
    zone(2900, 2805, 4.0, [['T:serv', 15, 19, .8, 1.0], ...G, ...G]);
    zone(2795, 2605, 3.0, [['T:ginkgo', 17, 19.6, .6, .8], ['T:oak', 17.4, 19.6, .6, .8], ['T:serv', 15, 19, .9, 1.1], ...G]);
    zone(2600, 2415, 1.9, [['T:sumac', 13.8, 19.5, .85, 1.15], ['T:sumac', 13.8, 19.5, .9, 1.2], ['T:low', 13.4, 16, .9, 1.2]]);
    zone(2390, 2230, 3.6, [['T:aspen', 16, 19.6, .7, .9], ['T:serv', 15, 19, .9, 1.1], ...G]);
    zone(2200, 2110, 2.8, [['T:ginkgo', 17, 19.6, .6, .85], ['T:lilac', 15, 19, .9, 1.2], ...G]);
    zone(2092, 1990, 3.4, [['T:ever', 16.5, 19.6, .7, .95], ['T:serv', 15, 19, .9, 1.1], ...G]);
    zone(1985, 1805, 3.0, [['T:oak', 17, 19.6, .58, .8], ['T:serv', 15, 19, .9, 1.1], ['T:smoke', 15, 19, .9, 1.1], ...G]);
    zone(1795, 1705, 2.0, [['T:pine', 16, 19.8, .72, 1.0], ['T:ever', 16, 19.8, .8, 1], ['T:low', 13.4, 16, .9, 1.2]]);
    zone(1700, 1655, 2.8, [['T:rose', 15, 19, 1, 1.3], ['T:oak', 17.4, 19.6, .6, .85], ...G]);
    zone(1650, 1500, 2.6, [['T:ever', 16, 24, .9, 1.15], ['T:oak', 19, 25, .7, .95], ['T:serv', 15, 22, .9, 1.1], ...G]);
    for (const t of c.streets) if (t.name !== 'MILWAUKEE') for (const sd of [-1, 1]) { put(t.s0 + 1 + (sd > 0 ? 1 : 0), { n: 'planter', f: 0, x: sd * 13.68, k: .82 }); if (t.s1 - t.s0 > 11) put(t.s1 - 2, { n: 'planter', f: 0, x: sd * 13.68, k: .82 }); }
    // where the trail comes down to the street, the street stops for it: posts, and somebody has parked
    for (const t of c.streets) if (!t.grade && c.y[t.seg] < 6) for (const sd of [-1, 1]) { for (const q of [1, 3, 5, 7]) put(t.s0 + q, { n: 'bollard', f: 0, x: sd * 16.6 }); put(t.s0 + 2, { n: sd > 0 ? 'suv' : 'sedan', f: 0, x: sd * 33, y: 1, flip: sd < 0 }); put(t.s1 - 3, { n: sd > 0 ? 'taxi' : 'van', f: 0, x: sd * 52, y: 1, flip: sd > 0 }); }
    // tall evergreens mark every way in
    for (const a of [3742, 3540, 3310, 3090, 2982, 2788, 2384, 2188, 1986, 1790, 1660, 1618]) for (const sd of [-1, 1]) for (const q of [0, 3]) if (!c.via[at(a) + q]) put(at(a) + q, { n: 'T:arbor', x: sd * 17.6, k: 1.05 });

    // --- lamps, benches and the trail's own signs
    for (let s = at(3738), i = 0; s < at(1610); s += 11, i++) { const a = WEST - (s - PAD); if (c.via[s] || (a < 3022 && a > 2978) || (a < 2240 && a > 2196)) continue; const sd = (i / 9 | 0) & 1 ? -1 : 1; put(s, { n: 'lamp', f: 0, x: sd * 13.6, lamp: 1 }); }
    [[3728, 1, 0], [3545, -1, 0], [3290, 1, 1], [3085, -1, 1], [2790, 1, 2], [2385, -1, 3], [2185, 1, 3], [1980, -1, 4], [1792, -1, 4], [1640, 1, 5]].forEach(([a, sd, f]) => put(at(a), { n: 'finger', f: a === 2385 ? 6 : a === 2185 ? 7 : f, x: sd * 14.6 }));
    [[3735, -1], [3305, 1], [2795, -1], [2392, 1], [1990, -1], [1645, -1]].forEach(([a, sd]) => put(at(a), { n: 'map', f: 0, x: sd * 15.6 }));
    for (let s = at(3725), i = 0; s < at(1630); s += 47 + R() * 30, i++) if (!c.via[Math.round(s)]) { const sd = R() < .5 ? -1 : 1; put(s, { n: 'bench', f: 0, x: sd * 15.2 }); if (i % 2) put(s + 1, { n: 'trash', f: 0, x: sd * 18.6 }); if (i % 3 === 0) put(s + 2, { n: 'fount', f: 0, x: sd * 14 }); if (i % 4 === 1) put(s - 1, { n: 'rack', f: 0, x: sd * 18 }); }
    for (const [a, q] of [[3746, -8], [1609, 0]]) for (const x of [-5.6, 5.6]) put(at(a) + q, { n: 'bollard', f: 0, x });

    // --- landmarks
    for (let q = 1; q < 44; q++) { c.low[q] = 3; if (q % 3 === 0) for (const sd of [-1, 1]) { put(q, { n: 'T:oak', x: sd * (34 + R() * 40), y: 1, k: 1.2 + R() * .4 }); put(q + 1, { n: 'T:serv', x: sd * (18 + R() * 5), k: 1 }); put(q, { n: 'T:low', x: sd * (14 + R() * 6), k: 1.1 }); } if (q % 9 === 4) for (const sd of [-1, 1]) put(q, { n: 'T:arbor', x: sd * 22, k: 1.1 }); }
    for (const sd of [-1, 1]) { row(3, sd, fronts(7), 78); row(22, sd, backs(6), 86); }
    put(at(3792), { n: 'obs', f: 0, x: 0, k: 1.7 }); // the observatory mound closes the west end
    put(at(3664), { n: 'stack', f: 0, x: -58, y: 1 }); put(at(3690), { n: 'tank', f: 0, x: -44, y: 48 }); put(at(3632), { n: 'tank', f: 0, x: 46, y: 47 });
    put(at(3484), { n: 'tank', f: 0, x: -46, y: 47, p: 1 }); put(at(3380), { n: 'stack', f: 0, x: 62, y: 1 }); put(at(3362), { n: 'tank', f: 0, x: 44, y: 51 }); put(at(3178), { n: 'tank', f: 0, x: 46, y: 47 }); put(at(3170), { n: 'stack', f: 0, x: 66, y: 1, p: 1 }); put(at(2536), { n: 'tank', f: 0, x: -46, y: 47, p: 1 }); put(at(1976), { n: 'tank', f: 0, x: 48, y: 47, p: 1 });
    for (let s = at(3018); s <= at(2980); s += 7) put(s, { n: 'hoop', f: 0, x: 0, over: 1, lamp: 2 });
    for (const q of [-17, 15]) for (const sd of [-1, 1]) put(at(3000) + q, { n: 'bench', f: 0, x: sd * 15.4 });
    for (const [a, w] of [[3018, -1], [2984, 1], [3012, 1], [2990, -1], [3118, 1], [3060, -1]]) put(at(a), { n: 'flagp', f: 0, x: w * 18, anim: 7 });
    for (const [a, w] of [[3739, 1], [3298, -1], [2798, 1], [2412, -1], [2004, 1], [1804, -1], [1652, 1], [1612, -1], [1612, 1]]) put(at(a), { n: 'flagc', f: 0, x: w * 14.4, anim: 7 });
    for (let s = at(2596); s < at(2424); s += 6) if (!c.via[s] && !c.via[s + 1]) { put(s, { n: 'T:canopy', f: s & 1, x: 0, over: 1, k: 1 }); for (let q = -3; q < 4; q++) c.shade[s + q] = 3; }
    c.over = { s0: at(2254), s1: at(2245) }; // the Blue Line crosses above, just west of the arch. Its block is set by hand, in ell.js, after everything else
    c.arch = { s0: at(2224), s1: at(2202) };
    put(at(1772), { n: 'church', f: 0, x: -112, y: 1 }); put(at(1744), { n: 'church', f: 0, x: -400, y: 1, hide: 1 });
    c.boards = dir === 'E' ? [[2693, -1, 4], [2643, 1, 5], [2343, 1, 2], [2158, -1, 0], [1893, 1, 3], [1693, -1, 1]] : [[3131, 1, 0], [2693, -1, 4], [2643, 1, 5], [2325, -1, 2], [1874, 1, 3], [1674, -1, 1]]; c.boards.forEach(([a, sd, f]) => put(at(a), { n: 'board', f, x: sd * 50, y: 48 })); // each finds its roof in tidy(), below
    put(at(1548) + 34, { n: 'xway', f: 0, x: 0, y: 1, big: 1 });
    put(at(2024), { n: 'boom', f: 0, x: 15, k: 1 }); put(at(3735), { n: 'scope', f: 0, x: -19 }); put(at(3729), { n: 'scope', f: 0, x: -21, flip: 1 });

    // --- gates
    const add0 = (a, f, x = 0) => { put(at(a), { n: 'gantry', f: f === 6 ? 1 : 0, x, over: 1, gate: f }); };
    add0(3300, 1); add0(2800, 2); add0(2400, 3); add0(2000, 4); add0(3740, dir === 'E' ? 0 : 6); add0(1622, dir === 'E' ? 6 : 5);

    // holiday lights between the arch and Damen, a season only the winter direction sees
    if (dir === 'E') for (let s = at(2170); s < at(2108); s += 7) put(s, { n: 'hoopx', f: 0, x: 0, over: 1, lamp: 3 });
    if (dir === 'W') for (let s = at(2980); s < at(2908); s += 7) if (!c.via[s]) put(s, { n: 'hoopx', f: 0, x: 0, over: 1, lamp: 3 });

    wide(c, at, put, wall, dir);

    for (let s = 0; s <= N; s++) { const a = WEST - (s - PAD); let k = STAGES[dir].findIndex(t => a <= Math.max(t.from, t.to) && a > Math.min(t.from, t.to)); if (k < 0) k = (a > 3700) === (dir === 'E') ? 0 : 4; c.stage[s] = k; }
    // resolve planting recipes against the season growing on that stretch
    const SP = {
      spring: { oak: ['oak'], serv: ['serv_b'], aspen: ['aspen'], ginkgo: ['ginkgo'], sumac: ['sumac'], bush: ['forsy', 'bush'], rose: ['rose', 'lilac'], lilac: ['lilac'], smoke: ['smoke', 'smoke'], low: ['daff', 'grass', 'daff'], ever: ['spruce', 'arbor'], arbor: ['arbor'], pine: ['pine'], canopy: ['canopy'], acan: ['acan'] },
      summer: { oak: ['oak'], serv: ['serv'], aspen: ['aspen'], ginkgo: ['ginkgo'], sumac: ['sumac'], bush: ['bush', 'rose'], rose: ['rose'], lilac: ['bush'], smoke: ['smoke'], low: ['cone', 'susan', 'sage', 'grass'], ever: ['spruce', 'arbor'], arbor: ['arbor'], pine: ['pine'], canopy: ['canopy'], acan: ['acan'] },
      fall: { oak: ['oak'], serv: ['serv'], aspen: ['aspen'], ginkgo: ['ginkgo'], sumac: ['sumac'], bush: ['bush'], rose: ['bush'], lilac: ['bush'], smoke: ['bush'], low: ['grass', 'grass', 'susan'], ever: ['spruce', 'arbor'], arbor: ['arbor'], pine: ['pine'], canopy: ['canopy'], acan: ['acan'] },
      winter: { oak: ['oak_w'], serv: ['serv_w'], aspen: ['aspen_w'], ginkgo: ['oak_w'], sumac: ['sumac_w'], bush: ['bush_w', 'bush_w'], rose: ['bush_w'], lilac: ['sumac_w'], smoke: ['sumac_w'], low: ['bush_w'], ever: ['spruce_w', 'arbor_w'], arbor: ['arbor_w'], pine: ['pine_w'], canopy: ['canopy_w'], acan: ['acan'] },
    };
    for (let s = 0; s < N; s++) for (const o of c.obj[s]) if (o.n.startsWith('T:')) { o.n = pick(SP[seasonAt(s)][o.n.slice(2)]); const L = Gfx.S[o.n].length; o.f = R() * L | 0; if (!o.over) o.flip = R() < .5; if (o.n === 'daff' || o.n === 'cone') o.k *= 1.15; o.tree = 1; }

    for (let s = at(3742); s < at(3704); s++) c.obj[s] = c.obj[s].filter(o => !(o.tree && !o.y && o.x < -12 && Gfx.S[o.n][0][0].h / Gfx.S[o.n][0][0].ppf * (o.k || 1) > 5.5)); // nothing tall stands between the path and the Y
    paint(c, st, wall, put, rng(1613)); // last, so that nothing planted stands in front of a mural
    for (let s = at(3745); s < at(3703); s++) for (const w of c.wal[s]) if (w.side < 0 && w.edge && !w.a) { w.tex = 'rail'; w.h = 4.2; w.p = 8; w.art = undefined; } // you can see through the fence to the Y
    El.lay(c, at, put, wall, rng(2250));
    if (dir === 'W') { for (let s = at(3610); s < at(3300); s++) if (s < at(LAWN.a) - 1 || s > at(LAWN.b)) c.curve[s] *= 1.9; lean(); mirror(c); } else lean(); // the last mile home has more bend in it than the real one
    El.site(c);
    // things that read left to right are placed after mirroring so they never flip
    let h = 0; for (let s = 0; s <= N; s++) { h += c.curve[s]; c.heading[s] = h; }
    c.headline = dir === 'E' ? 'ASHLAND!' : 'RIDGEWAY!'; c.start = dir === 'E' ? at(3740) : N - at(1622); c.finish = dir === 'E' ? at(1622) : N - at(3740);
    c.gates = STAGES[dir].map((t, i) => ({ i, seg: i === 4 ? c.finish : dir === 'E' ? at(t.to) : N - at(t.to), stage: t }));
    c.stages = STAGES[dir]; c.addr = s => Math.round(dir === 'E' ? WEST - (s - PAD) : EAST - TAIL + s); c.segOf = a => dir === 'E' ? at(a) : N - at(a);
    const sign = (s0, n, x) => { let s = s0; for (let k = 0, hit = 0; k < 40 && !hit; k++) for (const q of [s0 + k, s0 - k]) { let ok = 1; for (let i = q - 14; i < q + 2; i++) if (c.via[i]) ok = 0; for (let i = q - 9; i <= q; i++) for (const o of c.obj[i] || []) if ((o.n === 'lamp' || o.tree && !/^(daff|grass|cone|susan|sage)/.test(o.n)) && o.x * x > 0 && Math.abs(o.x) < Math.abs(x) + 1) ok = 0; if (ok && !hit) { hit = 1; s = q; } } c.obj[s].push({ n, x }); }; // never just past a bridge or a lamp post, which would cut the words in half
    if (dir === 'W') { sign(c.start + 22, 'relocate', 15.4); sign(c.segOf(3262), 'returned', 15.4); } sign(c.segOf(dir === 'E' ? 3196 : 2100), 'noscoot', -15); sign(c.segOf(dir === 'E' ? 2352 : 3140), 'wet', 14.6); sign(c.segOf(dir === 'E' ? 3436 : 1766), 'berry', dir === 'E' ? -15.4 : 15.4);
    sign(c.segOf(dir === 'E' ? PLAZA.a + 3 : PLAZA.b - 3), 'aplaza', 15.8 * c.wd); if (c.art) for (let s = 0; s < c.N; s++) for (const o of c.obj[s]) if (o.solid) c.art = { s, x: o.x, o }; // the mirror made copies
    trailhead(c, dir); tidy(c); berries(c);
    nameStreets(c); berries(c, 1);
    for (let s = 0; s < N; s++) c.obj[s].sort((p, q) => (p.over ? 1 : 0) - (q.over ? 1 : 0) || Math.abs(q.x) - Math.abs(p.x));
    c.gradeZ = -1e9;
    c.night = s => { const a = c.addr(s); return dir === 'E' && a < 2000; };
    return c;
  }
  // ---- street art ------------------------------------------------------------------------------------------------------
  // By block, named for its west end: which side (-1 north, 1 south), what covers the end wall you see running east, the one you see running west, and what hangs on the long wall between.
  const ART = [ // block (by its western street), side, end wall facing somebody eastbound, end wall facing somebody westbound, long wall
    [3700, -1, 'f_roots', 't_totem', 'f_ribbon'], [3700, 1, 0, 't_night'], [3650, -1, 't_crown'], [3650, 1, 'f_b773', 't_hummer', 'f_faces'], [3550, 1, 't_hummer'], [3550, -1, 0, 't_rooster'], [3500, -1, 'f_lake', 'f_papel', 'f_b773'], [3400, 1, 'f_quilt', 't_pava', 'f_monarch'],
    [3300, -1, 't_night'], [3300, 1, 0, 't_sax', 'f_papel'], [3250, 1, 0, 't_crown'], [3250, -1, 0, 0, 'f_lake'], [3200, 1, 'f_palante', 'f_palante', 'f_quilt'], [3200, -1, 0, 't_heron'], [3100, 1, 't_pava', 't_hummer'], [3050, 1, 't_totem'], [3000, -1, 0, 't_crown'], 
    [2900, -1, 't_sax'], [2900, 1, 0, 't_hummer'], [2850, 1, 't_heron'], [2850, -1, 0, 't_totem'], [2800, 1, 0, 't_sax'], [2750, -1, 't_totem'], [2700, -1, 'f_faces', 0, 'f_papel'], [2650, -1, 't_rooster'], [2650, 1, 0, 't_rooster', 'f_roots'], [2600, -1, 0, 't_night'], [2600, 1, 't_hummer'],
    [2550, -1, 'f_monarch', 't_crown', 'f_lake'], [2550, 1, 0, 't_pava'], [2500, -1, 't_crown', 't_heron'], [2400, 1, 0, 't_rooster'], [2350, 1, 'f_ribbon', 't_night', 'f_quilt'], [2350, -1, 0, 0, 'f_faces'], [2300, 1, 0, 0, 'f_monarch'], [2212, -1, 't_totem', 't_heron', 'f_signs'], [2100, 1, 't_sax', 'f_lake', 'f_b773'],
    [1950, 1, 't_night', 't_sax', 'f_roots'], [1850, -1, 't_hummer', 't_totem', 'f_ribbon'], [1800, 1, 't_rooster', 't_night', 'f_lake'], [1750, -1, 0, 't_hummer'], [1700, 1, 't_totem', 't_totem', 'f_quilt'],
  ];
  function paint(c, st, wall, put, R) {
    const at = a => WEST - a + PAD, all = []; for (const l of c.bld) for (const b of l) all.push(b);
    // Nothing tall may stand between a runner and a wall somebody painted. The city trims for less.
    const top = p => { const q = Gfx.S[p.n.replace('T:', '')], z = q && q[0][0]; return z ? z.h / z.ppf * (p.k || 1) - (p.y ? 16 : 0) : 0; }, clear = (a, z, side) => { for (let s = Math.max(0, Math.round(a)); s <= Math.min(c.N, z); s++) c.obj[s] = c.obj[s].filter(p => !(p.tree && p.x * side > 12 && p.x * side < 62 && top(p) > 7)); };
    const hang = (b, name, off) => wall(b.a + off, b.a + off + 7, b.side, name, b.x - .2, 31, 0, { a: 1, street: 1, lift: b.h - 32.2, p: 7 * SL });
    for (const [a, side, E, W, F] of ART) {
      const i = st.findIndex(t => t.addr === a); if (i < 0) continue; const s0 = st[i].s1, s1 = st[i + 1].s0, on = all.filter(b => b.side === side && b.a >= s0 && b.b <= s1 && b.h > 30).sort((p, q) => p.a - q.a), first = on[0], last = on[on.length - 1]; if (!first) continue;
      const end = (b, n, k) => { if (!n || !b) return; if (n[0] === 't') { Object.assign(b, KIT.blank); if (b.b - b.a < 9) { if (k === 'art') b.b = b.a + 9; else b.a = b.b - 9; } } if (n[0] === 't') b[k] = [n, .7, 22.6, .6, 40]; else b[k] = [n, (b.w - Math.min(46, b.w - 4)) / 2, Math.min(46, b.w - 4), b.h - 34, 32]; };
      end(first, E, 'art'); end(last, W, 'artB'); if (E) clear(first.a - 17, first.a + 2, side); if (W) clear(last.b - 2, last.b + 17, side); if (F) { const b = on.reduce((p, q) => q.b - q.a > p.b - p.a ? q : p), o = (b.b - b.a - 7) >> 1; if (b.b - b.a >= 8 && b.h > 37) { hang(b, F, o); clear(b.a + o - 9, b.a + o + 16, side); } }
    }
    // the stretch that runs below street level is the longest gallery in the neighborhood: words on one side, pictures on the other
    const row8 = (s0, e, sd, L, h = 8.4) => L.forEach((n, i) => { const s = s0 + i * 8; if (n && s + 7 < e) wall(s, s + 7, sd, 'g_' + n, 0, h, 0, { a: 1, edge: 1, p: 7 * SL }); });
    row8(at(2878), at(2813), -1, ['tape', 'lines', 'people', 'half', 'tri', 'garden', 'going', 'bikes']); row8(at(2878), at(2813), 1, ['garden', 'bikes', 'kids', 'rails', 'night2', 'geese', 'tape', 'people']);
    // where the trail comes down to the ground, the embankment itself is the wall
    for (const [a, z, L, M] of [[3736, 3702, ['rails', 'geese', 0, 'tri'], ['bikes', 'people', 'night2', 'tape']], [1652, 1626, ['geese', 'tri', 'rails'], ['garden', 'night2', 'bikes']]]) { row8(at(a), at(z) + 8, -1, L); row8(at(a), at(z) + 8, 1, M); }
    // low walls somebody could reach, tall screens somebody could not resist, painted cabinets, and streets that are murals themselves
    const seen = new Set(); let k = 0, t9 = 0, u9 = 0, p9 = 0; for (let s = 0; s < c.N; s++) for (const w of c.wal[s]) if (w.edge && !w.a && !seen.has(w.s0 + '/' + w.side)) { seen.add(w.s0 + '/' + w.side); let e = s; while (e < c.N && c.wal[e].some(q => q.edge && q.s0 === w.s0 && q.side === w.side && q.tex === w.tex)) e++; const n = e - s; if (n < 10) continue; if (w.tex === 'louver') for (let q = s + 3 + (R() * 5 | 0); q < e - 5; q += 10 + (R() * 13 | 0)) wall(q, q + 3, w.side, (t9 = (t9 + 5) % 13) === 12 ? 'buff2' : 'tag' + t9, 0, 6.3, 0, { a: 1, edge: 1, lift: .9, p: 3 * SL }); else if (w.tex === 'railp' && R() < .42) { const p = 'para' + (k++ % 5); for (let q = s; q < e; q++) for (const u of c.wal[q]) if (u.edge && u.s0 === w.s0 && u.side === w.side && u.tex === 'railp') { u.art = p; u.pa = 24; } } }
    // what the city painted over, in whatever gray was in the truck that day
    all.filter(b => b.b - b.a >= 9 && b.h > 30 && /^brk/.test(b.S) && !b.art && !b.artB).forEach((b, i) => { if (i % 5 === 2 && !c.wal[b.a + 4].some(w => w.lift && w.side === b.side)) wall(b.a + 2, b.a + 5, b.side, 'buff' + (u9++ % 2), b.x - .2, 7.4, 0, { a: 1, street: 1, lift: 23.6, p: 3 * SL }); });
    const TONED = { DRAKE: 1, ALBANY: 1, RICHMOND: 1, FAIRFIELD: 1, ROCKWELL: 1, CLAREMONT: 1, WINCHESTER: 1, HERMITAGE: 1 }, GATED = { SPAULDING: 1, CALIFORNIA: 1, WESTERN: 1, DAMEN: 1, MILWAUKEE: 1 }; c.streets.forEach((t, i) => { if (TONED[t.name]) t.paint = 1; if (t.grade) return; const X = c.E[t.s0] + 1.7;
      if (t.name !== 'MILWAUKEE' && t.name !== 'HUMBOLDT BLVD' && i % 3 !== 2) { const sd = i & 1 ? 1 : -1; put(t.s0 - 3, { n: 'ubox', f: u9++ % 6, x: sd * 15.6 }); }
      if (!GATED[t.name]) for (const sd of [-1, 1]) for (const s of [t.s0 - 1, t.s1 + 1]) { p9 = (p9 + 3) % 10; if (![-2, -1, 0, 1, 2].some(d => (c.obj[s + d] || []).some(o => (o.n === 'bench' || o.n === 'finger') && o.x * sd > 0))) put(s, { n: 'epost', f: p9, x: sd * X }); } });
  }
  /** The long line of serviceberries, 453 of them, one end of the trail to the other. It was planted as an instrument: the lake keeps the east end cool in spring, so the blossom opens
      out west first and takes about five days to get to Ashland, and people have been writing down the dates. top: count again, and make up for any that had to give way to a street sign. */
  const LINE = 453;
  function berries(c, top) {
    const R = rng(top ? 2114 : 2014), S = Gfx.S, lo = c.start - 1, hi = c.finish + 1, side = o => o.x < 0 ? -1 : 1, bad = [new Uint8Array(c.N + 2), new Uint8Array(c.N + 2)], no = (sd, a, b) => { const B = bad[sd > 0 ? 1 : 0]; for (let s = Math.max(0, a | 0); s <= Math.min(c.N, b); s++) B[s] = 1; }, tall = o => { const q = S[o.n][0][0]; return q.h / q.ppf * (o.k || 1); };
    if (!top) { c.sb = []; for (let s = 0; s < c.N; s++) c.obj[s] = c.obj[s].filter(o => o.y || o.over || !/^serv/.test(o.n)); }
    const northY = c.dir === 'E' ? -1 : 1, y0 = Math.min(c.segOf(3744), c.segOf(3702)), y1 = Math.max(c.segOf(3744), c.segOf(3702)); no(northY, y0, y1); // the Y stays in view
    for (let s = 0; s < c.N; s++) {
      if (c.via[s]) { no(-1, s - 1, s + 1); no(1, s - 1, s + 1); }
      for (const sd of [-1, 1]) if ((sd < 0 ? c.xl : c.xr)[s] < 20) no(sd, s, s + 1);
      if (c.ww[s] === 1) no(c.wd, s - 2, s + 2); else if (c.ww[s]) { const p = Math.abs(c.xp[s]), h = (c.ww[s] === 3 ? SPUR : LAWN).half; if (p + h > 11.8 && p - h - 2.4 < 17) no(c.wd, s, s); }
      for (const w of c.wal[s]) if (w.b) no(w.side, s - 5, s); else if (w.a && !w.lift || w.art) no(w.side, s - 2, s - 1); else if (w.a && w.street) no(w.side, s - 8, s - 3);
      for (const b of c.bld[s]) if (b.art) no(b.side, b.a - 13, b.a - 1);
      for (const o of c.obj[s]) if (!o.y && !o.over) { const x = Math.abs(o.x); if (Signs.has(o.n) || o.n === 'map') no(side(o), s - 16, s); else if (!o.tree && x > 12 && x < 21) no(side(o), s - 1, s + 1); else if (o.sb) no(side(o), s - 2, s + 2); }
    }
    const free = []; for (let s = lo; s <= hi; s++) if (!bad[0][s] || !bad[1][s]) free.push(s); const want = LINE - c.sb.length; let last = 1;
    const plant = (s, sd) => { const a = c.addr(s), sea = c.stages[c.stage[s]].season, open = (a - EAST) / (WEST - EAST) + (R() - .5) * .22, n = sea === 'winter' ? 'serv_w' : sea === 'fall' ? 'serv' : sea === 'summer' ? 'serv_j' : open > .80 ? 'serv_b' : open > .33 ? 'serv_c' : 'serv_d', o = { n, x: sd * (15.6 + R() * 1.8), k: .60 + R() * .20, f: R() * S[n].length | 0, flip: R() < .5, tree: 1, sb: 1 };
      for (const q of [s - 1, s, s + 1]) c.obj[q] = c.obj[q].filter(p => !(p.tree && !p.sb && !p.y && !p.over && side(p) === sd && Math.abs(p.x - o.x) < 4.5 && tall(p) > (q === s ? 3 : 6.5)));
      c.obj[s].push(o); c.sb.push({ s, x: o.x, o }); for (let q = s - 2; q <= s + 2; q++) bad[sd > 0 ? 1 : 0][q] = 1; bad[sd > 0 ? 0 : 1][s] = 1; last = sd; };
    if (top) { // whatever the sign crew took out goes back in wherever the line is thinnest
      c.sb = c.sb.filter(t => c.obj[t.s].includes(t.o)); const cand = free.filter(s => !c.obj[s].some(o => o.sb)); const shy = new Set(); let miss = LINE - c.sb.length, guard = 0; while (miss > 0 && guard++ < 4000) { const at = c.sb.map(t => t.s).sort((p, q) => p - q); let best = -1, gap = -1; for (const s of cand) { if (bad[0][s] && bad[1][s] || shy.has(s)) continue; let i = at.findIndex(q => q > s); if (i < 0) i = at.length; const g = Math.min(s - (at[i - 1] ?? -99), (at[i] ?? 9999) - s); if (g > gap) { gap = g; best = s; } } if (best < 0) break; const sd = bad[0][best] ? 1 : bad[1][best] ? -1 : -last; plant(best, sd); const t = c.sb[c.sb.length - 1]; if (c.signs.some(([q, d]) => q > best && q - best < 25 && hides(c, q, d).has(t.o))) { c.sb.pop(); c.obj[best] = c.obj[best].filter(o => o !== t.o); shy.add(best); } else miss--; }
    } else for (let i = 0, step = free.length / want; i < want; i++) { const k = Math.min(free.length - 1, (i + .5) * step | 0); for (let q = 0; q < 30; q++) { const s = free[k + (q & 1 ? -1 : 1) * (q + 1 >> 1)]; if (s === undefined || bad[0][s] && bad[1][s]) continue; plant(s, bad[0][s] ? 1 : bad[1][s] ? -1 : -last); break; } }
    c.sb.sort((p, q) => c.addr(q.s) - c.addr(p.s)); c.sb.forEach((t, i) => { t.i = i + 1; }); // counted from the west, the way they bloom
  }
  /** What stands between a runner and the words on the sign at q, from 130 feet out to 30. */
  function hides(c, q, side) {
    const F = 178, EYE = 10.8;
    const hit = new Set(); for (let i = Math.max(0, q - 8); i < Math.min(c.N, q + 16); i++) for (const p of c.obj[i]) if ((p.n === 'finger' || p.n === 'map' || Signs.NOTE[p.n]) && p.x * side > 0) hit.mate = 4; // two signs on one side of the path get in each other's way
    for (const d of [30, 42, 56, 74, 96, 124]) { const b = q - Math.round(d / SL); if (b < 0) continue; let ox = 0, dx = 0; const at = [0]; for (let s = b; s < q; s++) { dx += c.curve[s]; ox += dx; at.push(ox); }
          const z = (q - b) * SL, s = F / z, e = Signs.near(s, z), w = 12.5 * e, x1 = (ox + side * 14.3) * s, l = side > 0 ? x1 - w : x1, r = l + w, y1 = EYE * s - 11.5 * Math.max(e, s), y0 = y1 - 3.6 * e;
          for (let i = b + 2; i < q; i++) for (const p of c.obj[i]) { if (p.n === 'board') { const u = F / ((i - b) * SL), X = (at[i - b] + p.x) * u, h = (p.w || 66) / 2; if (Math.min(r, X + h * u) - Math.max(l, X - h * u) > w * .06) hit.wide = 50; continue; } if (p.over || !p.tree && !p.lamp || p.y) continue; const sp = Gfx.S[p.n][0][0], u = F / ((i - b) * SL), k = u * (p.k || 1) / sp.ppf, X = (at[i - b] + p.x) * u, fl = p.n === 'lamp' ? p.x < 0 : p.flip, a = X - (fl ? sp.w - 1 - sp.ax : sp.ax) * k, Y = (EYE - c.y[i] + c.y[q]) * u, ov = Math.min(r, a + sp.w * k) - Math.max(l, a), oh = Math.min(y1, Y) - Math.max(y0, Y - sp.h * k); if (ov > w * .06 && oh > 0) hit.add(p); } }
        return hit;
  }
  /** One green sign per street, at the far side of its bridge, on whichever side has the clearer view. Anything still in the way is trimmed, the way the city does it. */
  function nameStreets(c) {
    const GATED = { SPAULDING: 1, CALIFORNIA: 1, WESTERN: 1, DAMEN: 1 };
    c.signs = []; for (const t of c.streets) {
      if (GATED[t.name] || t.gated) continue; const q = Math.min(c.N - 1, t.grade ? t.s0 - 2 : t.s1 + 1), o = { n: 'street', a: t.label || (t.name === 'HUMBOLDT BLVD' ? t.name : 'N ' + t.name), b: t.show, x: 14.8 }; if (q < 8) continue;
      const R = hides(c, q, 1), L = hides(c, q, -1), cost = h => h.size + (h.wide || 0) + (h.mate || 0), side = cost(R) <= cost(L) ? 1 : -1, hit = side > 0 ? R : L; o.x *= side; c.obj[q].push(o); c.signs.push([q, side]); if (hit.size) for (let i = Math.max(0, q - 24); i < q; i++) { const l = c.obj[i]; for (let k = l.length - 1; k >= 0; k--) if (hit.has(l[k])) { if (l[k].lamp) l[k].x = -l[k].x; else l.splice(k, 1); } } }
    c.late = []; for (let q = 1; q < c.N; q++) for (const o of c.obj[q]) { if (o.n === 'street' && !o.past) { let k = 0, g = 0; for (let i = q - 1; i > Math.max(1, q - 33) && !g; i--) { if (c.obj[i].some(p => p.n === 'gantry')) g = i; else if (c.obj[i].some(p => p.lamp || p.over && /^(hoop|hoopx|canopy|acan)$/.test(p.n))) k = q - i; } if (g) o.past = g; if (k) { o.late = k; c.late.push([q, o]); } }
      else if (o.n === 'finger' || Signs.NOTE[o.n]) for (let i = Math.max(1, q - 15); i <= q + 1; i++) { for (const p of c.obj[i]) if (p.n === 'lamp' && p.x * o.x > 0) p.x = -p.x; if (i < q) c.obj[i] = c.obj[i].filter(p => !(p.tree && !p.y && !p.over && !p.sb && p.x * o.x > 0 && Math.abs(p.x) < 21 && Gfx.S[p.n][0][0].h / Gfx.S[p.n][0][0].ppf * (p.k || 1) > 5)); } }
  }
  /** Nothing out there stands half in and half out of anything else. Works on a finished course, whichever file laid it out and whichever way it runs. */
  function tidy(c) {
    const S = Gfx.S, all = [], ft = (o, sd) => { const sp = S[o.n][(o.f || 0) % S[o.n].length][0], k = (o.k || 1) / sp.ppf, l = sp.ax * k, r = (sp.w - sp.ax) * k; return (sd > 0) !== !!o.flip ? [l, r] : [r, l]; }; for (const l of c.bld) for (const b of l) all.push(b);
    const of = side => all.filter(b => b.side === side && !b.gone), sideOf = o => o.x < 0 ? -1 : 1, flat = b => b.w >= 46 && b.h >= 30 && b.h < 70 && !b.gable && b.F !== 'b_bow_f' && !/^bow/.test(b.S) && b.b - b.a > 9;
    // two buildings on one lot: the garage goes, or the longer one is cut to fit
    for (const sd of [-1, 1]) { const L = of(sd).sort((p, q) => p.a - q.a); for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const p = L[i], q = L[j]; if (p.gone || q.gone || p.part || q.part || Math.min(p.b, q.b) <= Math.max(p.a, q.a) || Math.min(p.x + p.w, q.x + q.w) - Math.max(p.x, q.x) < .5) continue; if (p.h < 14 || q.h < 14) (p.h < q.h ? p : q).gone = 1; else p.b = q.a; } }
    for (let s = 0; s <= c.N; s++) if (c.bld[s].some(b => b.gone)) c.bld[s] = c.bld[s].filter(b => !b.gone);
    // the backs of the next street over do not come up through a roof on this one
    for (let s = 0; s <= c.N; s++) for (const r of c.row[s]) { let x = r.x0; for (const f of r.faces) { if (of(r.side).some(b => s > b.a && s < b.b && Math.min(x + f.w, b.x + b.w) - Math.max(x, b.x) > 1)) f.t = ''; x += f.w + 2.4; } }
    // boards and tanks stand on a flat roof, at the edge where you can see their feet; trees do not grow indoors
    const up = []; for (let s = 0; s < c.N; s++) c.obj[s] = c.obj[s].filter(o => { if (o.hide || o.over || o.big || !o.y || !S[o.n] && o.n !== 'board') return true; const sd = sideOf(o), x = Math.abs(o.x); if (o.n === 'board' || o.n === 'tank') { up.push([s, o, sd]); return false; } return !(o.tree && of(sd).some(b => s >= b.a - 1 && s <= b.b && x > b.x - 1 && x < b.x + b.w + 1)); });
    const used = new Set(); if (c.boards) c.boards = []; for (const [s, o, sd] of up.sort((p, q) => (q[1].n === 'board') - (p[1].n === 'board'))) {
      const near = of(sd).filter(b => o.n === 'board' ? flat(b) && !used.has(b) : (flat(b) || /^bow/.test(b.S)) && b.b - b.a > 9).sort((p, q) => Math.abs((p.a + p.b) / 2 - s) - Math.abs((q.a + q.b) / 2 - s))[0]; if (!near || Math.min(Math.abs(near.a - s), Math.abs(near.b - s)) > 46) continue; const b = near;
      if (o.n === 'board') { used.add(b); o.w = Math.min(60, b.w - 2); o.leg = 5; o.y = b.h; o.x = sd * (b.x + b.w / 2); c.obj[b.a].push(o); c.boards.push([c.addr ? c.addr(b.a) : b.a, sd, o.f]); }
      else { const q = Math.max(b.a + 5, Math.min(b.b - 5, s)); o.y = b.h; o.x = sd * (b.x + Math.min(b.w - 9, used.has(b) ? b.w - 9 : 15)); c.obj[q].push(o); }
    }
    // on the deck: whatever has its feet on both sides of a railing moves over, or along, or goes
    const E = (sd, q) => { const A = sd < 0 ? c.xl || c.E : c.xr || c.E; let m = A[Math.min(c.N, q)]; for (const w of c.wal[Math.max(0, q)] || []) if (w.side === sd && !w.street && !w.a) m = Math.min(m, w.edge ? m : w.x); return m; }, edge = (sd, s) => Math.min(E(sd, s), s ? E(sd, s - 1) : 99), IN = 12.1;
    for (let s = 0; s < c.N; s++) for (const o of c.obj[s].slice()) {
      if (o.y || o.over || o.hide || o.solid || o.big || o.flat || o.set || Signs.has(o.n) || !S[o.n] || Math.abs(o.x) < IN || /^(lamp|flag|pole|tpole|wire|hoop|epost|canopy|gantry)/.test(o.n)) continue;
      const sd = sideOf(o), x = Math.abs(o.x), [l, r] = o.tree ? [.6, .6] : ft(o, sd), e = edge(sd, s); if (x + r <= e + .1 || x - l >= e - .1) continue;
      const cut = () => { const L = c.obj[s]; L.splice(L.indexOf(o), 1); }; if (e - .2 - r - l >= IN) { o.x = sd * (e - .2 - r); continue; } if (o.tree) { cut(); continue; }
      let to = -1; for (let k = 1; k < 16 && to < 0; k++) for (const q of [s - k, s + k]) if (q > 1 && q < c.N - 1 && edge(sd, q) - .2 - r - l >= IN && !c.via[q] && ![q - 1, q, q + 1].some(z => c.obj[z].some(p => !p.y && !p.over && !p.tree && sideOf(p) === sd && Math.abs(Math.abs(p.x) - x) < 5))) { to = q; break; }
      cut(); if (to >= 0) { o.x = sd * Math.min(x, edge(sd, to) - .2 - r); c.obj[to].push(o); c.obj[to] = c.obj[to].filter(p => !(p.tree && !p.y && !p.over && sideOf(p) === sd && Math.abs(Math.abs(p.x) - Math.abs(o.x)) < l + 1)); }
    }
  }
  /** The plaza at Damen and the lawn past Kimball: how far the ground goes, what stands on it, and everything that has to step back to make room. */
  function wide(c, at, put, wall, dir) {
    c.xl = c.E.slice(); c.xr = c.E.slice(); c.xp = new Float32Array(c.N + 1); c.ww = new Uint8Array(c.N + 1); c.wd = 1; // left and right edge, middle of the second path, kind of ground, which side
    const south = (s0, s1, f) => { for (let s = s0; s <= s1; s++) c.obj[s] = c.obj[s].filter(o => o.over || o.y || o.x < 12 || f(o, s)); };
    /** Open the ground south of the trail for a second path, and move everything that stood there out by as much. */
    const room = (from, to, kind, X, margin, back) => {
      const s0 = c.streets.find(t => t.name === from).s1, s1 = c.streets.find(t => t.name === to).s0; for (let s = s0 - 8; s <= s1 + 8; s++) c.xp[s] = X(WEST - (s - PAD)); for (let s = s0; s < s1; s++) { c.ww[s] = kind; c.xr[s] = Math.max(21, c.xp[s] + margin); }
      const out = (a, b) => { let m = 0; for (let s = a; s <= b; s++) m = Math.max(m, c.xr[Math.min(s1, Math.max(s0, s))] - 21); return m; };
      for (let s = s0; s < s1; s++) { for (const b of c.bld[s]) if (b.side > 0) b.x += out(b.a, b.b); for (const r of c.row[s]) if (r.side > 0) r.x0 += back; for (const o of c.obj[s]) if (o.y && o.x > 24) o.x += out(s, s); for (const w of c.wal[s]) if (w.side > 0) { if (w.street) w.x += out(w.s0 - 4, w.s0 + 6); else if (w.edge) { w.tex = 'rail'; w.h = 4.4; w.p = 8; w.art = undefined; } } }
      return [s0, s1];
    };
    { // --- Damen
      const s0 = at(PLAZA.a), s1 = at(PLAZA.b); for (let s = s0; s < s1; s++) { c.ww[s] = 1; c.xr[s] = PLAZA.x0 + (PLAZA.x1 - PLAZA.x0) * (s - s0) / (s1 - s0); }
      south(s0 - 2, s1 + 2, () => 0); wall(s0, s1, 1, 'rail', 0, 4.4, 0, { edge: 1, p: 8 }); c.xwall = [{ s: s0, x0: 21.6, x1: PLAZA.x0, tex: 'hedge', h: 5 }, { s: s1, x0: 15.6, x1: PLAZA.x1 + .6, tex: 'hedge', h: 5 }]; // clipped hedges close it at both ends
      c.art = { s: at(PLAZA.art), x: PLAZA.ax, o: { n: 'sc0', turn: 1, x: PLAZA.ax, sided: 1, solid: 1, hw: 6, sh: 5.4 } }; put(c.art.s, c.art.o);
      for (const [a, n, x, o] of [[2010, 'flood', 50.6, { glow: [0, 24.4, 12] }], [1988, 'flood', 28.6, { glow: [0, 24.4, 12] }], [2008.6, 'slab', 46], [2004, 'slab', 42.6], [1987.4, 'planter', 18], [1987.4, 'planter', 24.4], [dir === 'E' ? 2001.4 : 1996.6, 'plaque', 17, { sided: 1 }], [2012.6, 'trash', 30], [1987.6, 'T:rose', 33.0, { k: .9 }], [2012.4, 'T:ginkgo', 54, { k: .7 }]]) put(at(a), { n, f: 0, x, ...o });
    }
    { // --- Kimball to Spaulding
      const [s0, s1] = room('KIMBALL', 'SPAULDING', 2, lawnX, 10.8, 40);
      south(s0, s1 - 1, (o, s) => { const gap = c.xp[s] - LAWN.half; if (o.n === 'lamp' && gap < 15.4) o.x = -o.x; /* not in the middle of where the paths part */ return o.n === 'lamp' || (o.n === 'finger' || o.n === 'map') && c.xp[s] + LAWN.half < o.x - 1.4; });
      const X = a => lawnX(a); for (const [a, n, x, k] of [[3386, 'ginkgo', 19.6, .56], [3376, 'ginkgo', 19.5, .6], [3370, 'oak', 16.4, .55], [3364, 'ginkgo', 27, .64], [3357, 'oak', 30.5, .72], [3352, 'oak', 17.4, .5], [3347, 'ginkgo', 34.6, .72], [3341, 'oak', 20.6, .66], [3334, 'ginkgo', 31, .66], [3329, 'ginkgo', 18.4, .6], [3324, 'oak', 16.6, .5]]) put(at(a), { n: 'T:' + n, x, k }); // young trees, well apart
      for (const [a, n, dx, o] of [[3372, 'bench', 7.9], [3338, 'bench', 7.9], [3336.6, 'trash', 7.6], [3355, 'fount', -7.4], [3380, 'rack', 7]]) put(at(a), { n, f: 0, x: X(a) + dx, ...o }); put(at(3345), { n: 'birdh', f: 0, x: 26.4 });
      [[3367, 21.4, 0], [3349, 25, 1], [3332, 24.4, 2]].forEach(([a, x, f]) => put(at(a), { n: 'blkt', f, x, sided: 1, flat: 1 }));
    }
    { // --- Drake to St. Louis
      const [s0, s1] = room('DRAKE', 'ST LOUIS', 3, spurX, SPUR.half + 7.2, 16), Q = rng(3527), X = s => c.xp[s], H = SPUR.half; south(s0, s1 - 1, (o, s) => { if (o.n === 'lamp' && X(s) - H < 15.8) o.x = -o.x; return o.n === 'lamp'; });
      for (let s = s0 + 1; s < s1 - 1; s++) { // white trunks on both sides of it, close, but never close enough to run into
        const a = X(s) - H - 1.8, b = X(s) + H + 1.8, e = c.xr[s] - .8, one = (x0, x1, n) => { for (let i = 0; i < n; i++) if (x1 - x0 > .2) put(s, { n: 'T:aspen', x: x0 + Q() * (x1 - x0), k: .82 + Q() * .36 }); else return; };
        one(14.2, a, a > 17 ? 1 + (Q() < .45) : Q() < .6 ? 1 : 0); one(b, e, Q() < .8 ? 1 : 0); if (Q() < .5) put(s, { n: 'T:low', x: a > 16 && Q() < .6 ? 13.4 + Q() * (a - 13.4) : Math.min(e, b + Q() * (e - b)), k: .9 + Q() * .35 });
        if ((s - s0) % 5 === 2) { if (X(s) - H > 18.4 || X(s) + H < 14) put(s, { n: 'T:acan', x: 0, over: 1, k: 1 }); /* no trunks where the paths part */ if (X(s) - H > 15) put(s + 2, { n: 'T:acan', x: X(s + 2), over: 1, k: .64 }); }
        c.shade[s] = 3;
      }
      for (const a of [3537, 3523]) put(at(a), { n: 'bench', f: 0, x: X(at(a)) + H + 3.6 });
    }
    c.pan = new Float32Array(c.N + 1); for (const [a, b, k] of [[at(SPUR.a) - 2, at(SPUR.b) - 8, 1.5], [at(PLAZA.a) - 10, at(PLAZA.b) - 6, 4], [at(LAWN.a) - 4, at(LAWN.b) - 16, 2.4]]) for (let s = a - 14; s < b + 14; s++) c.pan[s] = k * ease(Math.max(0, Math.min(1, (s - a + 14) / 14, (b + 14 - s) / 14)));
  }
  function mirror(c) {
    const N1 = c.N, rev = (A, off = 0) => { const B = A.slice(); for (let s = 0; s <= N1 - off; s++) A[s] = B[N1 - off - s]; };
    rev(c.curve, 1); for (let s = 0; s <= N1; s++) c.curve[s] = -c.curve[s]; rev(c.y); rev(c.E, 1); { const a = c.xl; c.xl = c.xr; c.xr = a; rev(c.xl, 1); rev(c.xr, 1); rev(c.ww, 1); rev(c.xp); c.xwall = c.xwall.map(w => ({ ...w, s: N1 - w.s, x0: -w.x1, x1: -w.x0 })); rev(c.pan); for (let s = 0; s <= N1; s++) { c.xp[s] = -c.xp[s]; c.pan[s] = -c.pan[s]; } c.wd = -1; } rev(c.via, 1); rev(c.low, 1); rev(c.shade, 1); rev(c.stage, 1); rev(c.sunk, 1);
    const E = () => Array.from({ length: N1 + 1 }, () => []), bl = E(), ro = E(), ob = E(), wa = E();
    for (let s = 0; s <= N1; s++) {
      for (const b of c.bld[s]) { const a = N1 - b.b, e = N1 - b.a; bl[a].push({ ...b, side: -b.side, a, b: e, F: b.B, B: b.F, FH: b.BH, BH: b.FH, art: b.artB, artB: b.art, rev: 1 }); }
      // the rows behind keep their faces, but we now see the other end of each lot
      for (const r of c.row[s]) { const t = Math.max(0, N1 - s - 10); ro[t].push({ ...r, side: -r.side }); }
      for (const o of c.obj[s]) ob[Math.max(0, N1 - s)].push({ ...o, x: -o.x, flip: o.tree || o.sided ? !o.flip : o.flip });
      for (const w of c.wal[s]) if (s < N1) { wa[N1 - 1 - s].push({ ...w, side: -w.side }); }
    }
    for (let s = 0; s <= N1; s++) for (const w of wa[s]) w.s0 = 0;
    if (true) { for (let s = 0; s <= N1; s++) for (const w of wa[s]) if (w.b || w.a) { let q = s; while (q > 0 && wa[q - 1].some(z => z.tex === w.tex && z.side === w.side && !!z.street === !!w.street)) q--; w.s0 = q; } }
    c.bld = bl; c.row = ro; c.obj = ob; c.wal = wa; c.grade = c.grade.slice(); { const g = c.grade.slice(); for (let s = 0; s < N1; s++) c.grade[s] = g[N1 - 1 - s]; }
    const o = c.over; c.over = { s0: N1 - o.s1, s1: N1 - o.s0 }; const a = c.arch; c.arch = { s0: N1 - a.s1, s1: N1 - a.s0 };
    c.streets = c.streets.map(t => ({ ...t, seg: N1 - t.seg, s0: N1 - t.s1, s1: N1 - t.s0 })).reverse();
  }
  /** The ways through. Each is laid out by build(id). */
  const MARKS = [['RIDGEWAY', 3740], ['SPAULDING', 3300], ['CALIFORNIA', 2800], ['WESTERN', 2400], ['DAMEN', 2000], ['ASHLAND', 1622]];
  const ROUTES = { E: { dir: 'E', name: 'East', line: 'Ridgeway to Ashland, toward the skyline', a: 3740, b: 1622, marks: MARKS }, W: { dir: 'W', name: 'West', line: 'Ashland to Ridgeway, into the wind', a: 3740, b: 1622, marks: MARKS } }; // a: west end, b: east end
  /** Past the last line the straight part stops: from there the ground, the walls and the people belong to the trailhead itself, in ends.js. */
  function trailhead(c, dir) {
    c.cut = c.finish + 10; c.streets = c.streets.filter(t => t.name !== 'ASHLAND'); c.grade.fill(0); // Ashland itself is behind the wall of planters
    for (let s = 0; s < c.N; s++) { c.obj[s] = c.obj[s].filter(o => o.n !== 'obs' && o.n !== 'xway' && !(o.n === 'bollard' && Math.abs(o.x) < 6) && !(o.n === 'flagc' && Math.abs(c.addr(s) - 1612) < 2) && s < c.cut); if (s >= c.cut) { c.bld[s] = []; c.row[s] = []; c.wal[s] = []; } else c.bld[s] = c.bld[s].filter(b => b.b <= c.cut + 2); }
    for (const x of [-14.4, 14.4]) c.obj[c.finish + 5].push({ n: 'flagc', f: 0, x, anim: 7 }); c.obj[c.finish + 7].push({ n: 'street', a: dir === 'E' ? 'N ASHLAND' : 'N RIDGEWAY', b: dir === 'E' ? '1600 W' : '3750 W', x: 14.8, past: c.finish });
  }
  /** What the plaza is showing. legs: how far out they stand, for the one you can run under. */
  const SHOWS = [{ n: 'sc0', t: 'DIBS', hw: 5.7, legs: 5.7, sh: 6.4 }, { n: 'sc1', t: 'TREAD', hw: 6.2, sh: 7 }, { n: 'sc2', t: 'HOT (MILD AVAILABLE)', hw: 5.4, sh: 5.8, glow: [0, 7.5, 9, .5] }, { n: 'sc3', t: 'PECKING ORDER', hw: 3.5, sh: 3.8 }];
  const hangShow = (c, k) => { if (!c.art) return null; const q = SHOWS[k % SHOWS.length]; Object.assign(c.art.o, { glow: null, legs: 0 }, q); c.art.t = q.t; c.art.k = k % SHOWS.length; return q; };
  const TOOLS = { SL, PAD, TAIL, WEST, EAST, STREETS, rng, ease, lift, KIT, FRONTS, BACKS, HB, nameStreets, trailhead, tidy };
  return { SL, N, PAD, build, PLAZA, LAWN, SPUR, spurX, YMCA, LINE, SHOWS, hangShow, lawnX, STAGES, WEST, EAST, STREETS, ROUTES, KIT, CURVES, HILLS, ART };
})();
