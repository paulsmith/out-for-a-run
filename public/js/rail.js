'use strict';
// The same ground when it belonged to the railroad. Five eras in one run, from the first train in 1873 to the ribbon in 2015,
// each one lit the way its own photographs came out. The dates and events are real; the traffic has been improved for the game.
const Rail = (() => {
  const { S, ix, clamp, lerp, NF } = Gfx, SL = Course.SL, K = World.kit, KIND = Actors.KIND, PAT = Actors.PAT, rnd = Math.random;

  Object.assign(World.LIGHTS, {
    y1873: { sky: ['#8c7656', '#a08866', '#b89e78', '#cdb48c', '#e0c9a0', '#eedbb8'], amb: [1.08, .94, .74], add: [18, 9, 0], haze: [226, 204, 164], thick: .78, night: 0, sat: 0, far: .62, cloud: ['#efe0c0', '#dcc69c', '#bfa67e'], cover: 5, kind: 'streak' },
    y1913: { sky: ['#6e94b0', '#8caabc', '#aac2c4', '#c8d2c4', '#e2dcbc', '#f2e2b4'], amb: [1.06, 1.0, .86], add: [16, 12, 6], haze: [230, 218, 186], thick: .74, night: 0, sat: .50, far: .56, cloud: ['#f8f0d8', '#e4dcc4', '#bcb8ac'], cover: 8, kind: 'cumulus' },
    y1941: { sky: ['#101c54', '#243c84', '#54549c', '#b46484', '#f0885c', '#ffc46c'], amb: [1.12, .90, .80], add: [6, 0, 6], haze: [236, 148, 104], thick: .74, night: .56, sat: 1.32, far: .50, cloud: ['#ffb478', '#e0686c', '#6c3c70'], cover: 7, kind: 'streak', sun: [.76, .14, 13, '#fff0a8', '#ff8c3c'], glow: [90, 40, 10] },
    y1977: { sky: ['#8a92a6', '#9c9eae', '#b0aab2', '#c4b6b2', '#d6c2b0', '#e0ceb4'], amb: [1.02, .93, .90], add: [28, 20, 28], haze: [212, 196, 186], thick: .86, night: .10, sat: .58, far: .64, cloud: ['#d8ccc4', '#bcb0b0', '#9c94a0'], cover: 12, kind: 'cumulus' },
    y2001: { sky: ['#3472b8', '#4c88c6', '#6ea2d4', '#98c0de', '#c4dce2', '#ecf0dc'], amb: [1.04, 1.03, .95], add: [6, 8, 4], haze: [214, 226, 218], thick: .64, night: 0, sat: 1.02, far: .42, cloud: ['#ffffff', '#ecf0f0', '#b8c4cc'], cover: 9, kind: 'cumulus' },
  });
  const STAGES = [
    { from: 3750, to: 3300, season: 'summer', light: 'y1873', title: '1873', gate: 1, name: '1913', still: 1 }, { from: 3300, to: 2800, season: 'spring', light: 'y1913', title: '1913', gate: 2, name: '1941', still: 1 }, { from: 2800, to: 2400, season: 'fall', light: 'y1941', title: '1941', gate: 3, name: '1977' },
    { from: 2400, to: 2000, season: 'winter', light: 'y1977', title: '1977', gate: 4, name: '2001' }, { from: 2000, to: 1600, season: 'summer', light: 'y2001', title: '2001', gate: 6, name: '2015', still: 1 },
  ];
  Course.STAGES.R = STAGES;
  const YEARS = [[3740, 1873], [3300, 1913], [2800, 1941], [2400, 1977], [2000, 2001], [1858, 2013], [1742, 2015], [1622, 2015.5]], NY = YEARS.length - 1;
  /** What year it is at this address, and where on the line a given year falls. */
  const yearAt = a => { if (a >= 3740) return 1873; for (let i = 0; i < NY; i++) if (a > YEARS[i + 1][0]) return Math.min(YEARS[i + 1][1] - .01, YEARS[i][1] + (YEARS[i][0] - a) / (YEARS[i][0] - YEARS[i + 1][0]) * (YEARS[i + 1][1] - YEARS[i][1])) | 0; return 2015; };
  const addrOf = y => { for (let i = 0; i < NY; i++) if (y <= YEARS[i + 1][1]) return Math.round(YEARS[i][0] - (y - YEARS[i][1]) / (YEARS[i + 1][1] - YEARS[i][1]) * (YEARS[i][0] - YEARS[i + 1][0])); return 1622; };

  // ---- the line, longer bends than the trail has now, because a locomotive cannot turn like a runner ------------------------
  const CURVES = [
    [3690, 3610, 2.2], [3590, 3500, -2.8], [3480, 3400, 3.0], [3385, 3330, -2.4], [3280, 3190, -3.8], [3170, 3080, 4.6], [3064, 2985, -4.2], [2962, 2880, 4.8], [2862, 2815, -2.4],
    [2780, 2700, 4.8], [2690, 2612, -5.4], [2594, 2522, 3.0], [2506, 2430, -4.8], [2380, 2292, 3.8], [2272, 2190, -4.4], [2170, 2082, 4.6], [2062, 2010, -3.2], [1985, 1930, 5.6], [1922, 1870, -6.0], [1860, 1806, 5.8], [1796, 1746, -5.4], [1736, 1692, 4.4], [1684, 1650, -2.6],
  ];
  const HILLS = [
    [3800, 3], [3740, 3], [3700, 4], [3672, 7], [3640, 3], [3600, 3.4], [3566, 8], [3530, 3], [3490, 4], [3456, 7.4], [3420, 3], [3380, 3], [3345, 3.4], [3318, 4], [3246, 22], [3210, 18], [3170, 27], [3130, 15], [3090, 24], [3050, 17], [3000, 30], [2950, 15], [2910, 24], [2870, 13], [2836, 20], [2800, 24],
    [2760, 13], [2722, 25], [2684, 12], [2644, 27], [2600, 16], [2560, 26], [2524, 12], [2484, 23], [2446, 13], [2400, 26], [2362, 15], [2322, 22], [2282, 12], [2242, 21], [2200, 13], [2160, 24], [2120, 12], [2080, 20], [2040, 13], [2000, 26],
    [1964, 13], [1932, 23], [1900, 12], [1872, 24], [1840, 14], [1806, 26], [1774, 13], [1742, 24], [1712, 16], [1682, 11], [1650, 22], [1638, 13], [1622, 15], [1400, 15],
  ];
  const TWO = 3606, kindAt = a => a > 3300 ? 0 : a > 2400 ? 1 : a > 2000 ? 2 : a > 1858 ? 3 : a > 1742 ? 4 : 5; // street, double track, one lonely track, weeds, mud, path

  function make(t) {
    const { PAD, TAIL, WEST, EAST, STREETS, rng, ease, lift, KIT, FRONTS, BACKS, HB } = t, N = WEST - EAST + PAD + TAIL, at = a => WEST - a + PAD, R = rng(1873), pick = a => a[R() * a.length | 0], F = () => new Float32Array(N + 1), U = () => new Uint8Array(N + 1);
    const c = { dir: 'E', route: 'R', old: 1, N, SL, PAD, curve: F(), y: F(), E: F(), via: U(), low: U(), shade: U(), stage: U(), sunk: U(), grade: U(), kind: U(), edge: F(), wire: U(), cross: U(), hump: U(), heading: F(), bld: [], row: [], obj: [], wal: [], decal: [], streets: [], gates: [], cover: [], boards: [] };
    for (let i = 0; i <= N; i++) { c.bld.push([]); c.row.push([]); c.obj.push([]); c.wal.push([]); } const adr = s => WEST - (s - PAD);
    for (const [a, b, k] of CURVES) { const s0 = at(a), s1 = at(b), L = s1 - s0, e = Math.min(26, L * .4); for (let s = s0; s < s1; s++) c.curve[s] += k * .0205 * ease(Math.min(1, (s - s0) / e, (s1 - s) / e)); }
    for (let i = 0; i < HILLS.length - 1; i++) { const s0 = at(HILLS[i][0]), s1 = at(HILLS[i + 1][0]); for (let s = Math.max(0, s0); s <= Math.min(N, s1); s++) c.y[s] = lift(HILLS[i][1]) + (lift(HILLS[i + 1][1]) - lift(HILLS[i][1])) * ease((s - s0) / (s1 - s0)); }
    for (let s = 0; s <= N; s++) { const a = adr(s), k = c.kind[s] = kindAt(a); c.E[s] = k === 0 ? 27 : 21; c.edge[s] = k === 0 ? 17 : 12; c.wire[s] = a < 3738 && a > 2330 ? 1 : 0; c.stage[s] = a > 3300 ? 0 : a > 2800 ? 1 : a > 2400 ? 2 : a > 2000 ? 3 : 4; }
    const put = (s, o) => { s = Math.round(s); if (s >= 0 && s < N) { c.obj[s].push(o); return o; } }, wall = (s0, s1, side, tex, x, h, y = 0, o = {}) => { for (let s = Math.max(0, Math.round(s0)); s < Math.min(N, s1); s++) c.wal[s].push({ side, tex, x, h, y, s0: Math.round(s0), ...o }); };
    const add = (s, side, kit, o = {}) => { const k = KIT[kit], a = Math.round(s), n = o.n || k.n; if (a < 0 || a + n >= N) return; c.bld[a].push({ side, x: o.x || 30 + R() * 6, a, b: a + n, ...k, ...o }); }, row = (s, side, faces, x0) => c.row[clamp(Math.round(s), 0, N)].push({ side, x0, faces });

    // --- cross streets: dirt crossings until the line was raised, viaducts ever since
    for (const [n, a, w0] of STREETS) {
      const m = at(a), up = a <= 3300, w = up ? w0 : Math.min(w0, 9), s0 = m - (w >> 1), s1 = s0 + w; c.streets.push({ name: n, addr: a, seg: m, s0, s1, show: n === 'MILWAUKEE' ? '1800 N' : (a % 100 === 50 ? a - 18 : a) + ' W', grade: n === 'ASHLAND' });
      if (n === 'ASHLAND') continue;
      if (!up) { for (let s = s0; s < s1; s++) { c.cross[s] = 1; c.low[s] = 8; } put(s0 - 3, { n: 'xbuck', x: 20.5 }); if (a % 100 === 0) put(s1 + 2, { n: 'gasl', x: -20 }); put(s0 - 2, { n: 'gasl', x: -20.6 }); continue; }
      const era = a > 2800 ? 1 : a > 2400 ? 2 : 3; for (let s = s0; s < s1; s++) { c.via[s] = 1; c.low[s] = s === s0 || s === s1 - 1 ? 5 : era === 1 ? 8 : 1; c.E[s] = 15.5; } const big = n === 'WESTERN' || n === 'MILWAUKEE' || n === 'HUMBOLDT BLVD'; for (const sd of [-1, 1]) wall(s0 - 1, s1 + 1, sd, a < 1742 ? 'rail' : 'girder', 15.5, a < 1742 ? 4.4 : big ? 5.4 : 3.8, 0, { p: 8 });
    }
    // --- the edges of the way
    let prev = at(3800); for (const q of [...c.streets, { s0: N, s1: N, addr: 1500 }]) { const s0 = prev + 1, s1 = q.s0 - 1, a = adr(s0); if (s1 > s0) for (const sd of [-1, 1]) {
      if (a > 3300) { if (R() < .8) wall(s0 + 1, s1 - 1, sd, 'picket', 27.4, 3.6, 0, { p: 8 }); }
      else if (a > 3185) wall(s0, s1, sd, 'form', 0, 6.4, 0, { edge: 1, p: 8 }); else if (a > 1742) wall(s0, s1, sd, 'curb', 0, 2.6, 0, { edge: 1, p: 8 }); else wall(s0, s1, sd, 'railp', 0, 4.2, 0, { edge: 1, p: 8 }); } prev = q.s1; }

    // --- who lives alongside
    const fronts = (n, L) => Array.from({ length: n }, () => { const k = KIT[pick(L)]; return { t: k.F, w: k.w, h: k.h }; }), backs = n => Array.from({ length: n }, () => { const t2 = pick(BACKS); return { t: t2, w: 23, h: HB[t2] }; }), COT = ['cott', 'cott', 'cott', 'flat2'], TEENS = ['grey', 'cott', 'grey2', 'flat2', 'cott', 'flat3'], ALL = FRONTS;
    const st = [{ addr: 3750, s0: at(3770), s1: at(3745) }, ...c.streets];
    for (let i = 0; i < st.length - 1; i++) { const s0 = st[i].s1, s1 = st[i + 1].s0, a = st[i].addr, era = a > 3300 ? 0 : a > 2800 ? 1 : a > 2400 ? 2 : a > 2000 ? 3 : 4; for (const sd of [-1, 1]) {
      const wild = era === 0 && R() < .34; for (let s = s0; s < s1; s++) if (!c.via[s] && !c.grade[s]) c.low[s] = era === 0 ? 3 : 0;
      if (wild) { put(s0 + 6 + R() * 8, { n: 'hay', x: sd * (32 + R() * 8), y: 1, k: 1.5 }); put(s0 + 9 + R() * 14, { n: 'hay', x: sd * (40 + R() * 16), y: 1, k: 1.7 }); if (R() < .6) put(s0 + 12 + R() * 16, { n: 'wmill', x: sd * (46 + R() * 24), y: 1, k: 1.1 }); for (let q = 0; q < 5; q++) put(s0 + 2 + R() * (s1 - s0 - 4), { n: 'oak', f: R() * 3 | 0, tree: 1, x: sd * (44 + R() * 60), y: 1, k: .9 + R() * .5 }); if (R() < .7) row(s1 - 2, sd, fronts(4, COT), 80); continue; }
      if (era === 0) { for (let s = s0 + 2; s < s1 - 9; s += 10 + (R() * 7 | 0)) if (R() < .8) add(s, sd, pick(['cott', 'cott', 'cott', 'flat2']), { x: 33 + R() * 5 }); else put(s + 3, { n: 'oak', f: 0, tree: 1, x: sd * (36 + R() * 9), y: 1, k: .9 + R() * .4 }); row(s0 + 2, sd, fronts(6, COT), 64); continue; }
      const L = era === 1 ? TEENS : ALL, works = R() < (era === 2 ? .6 : era === 1 ? .34 : era === 3 ? .4 : .2);
      if (works) { let s = s0 + 2; while (s + 18 <= s1 - 1) { add(s, sd, pick(era < 3 ? ['loft', 'organ', 'bow', 'loft'] : era === 3 ? ['loft', 'bow', 'organ'] : ['glass', 'condo', 'loft']), {}); s += 20 + (R() * 4 | 0); } if (era < 4 && R() < .8) { const q = put(s0 + 8 + R() * 20, { n: 'stack', f: 0, x: sd * (58 + R() * 10), y: 1 }); if (q && era < 3) q.smoke = 1; } if (R() < .7) put(s0 + 16, { n: 'tank', f: 0, x: sd * 46, y: 47 }); row(s0 + 2, sd, fronts(5, L), 92); }
      else { const A = pick(L), B = pick(L); add(s0 + 1, sd, A); add(s1 - KIT[B].n - 1, sd, B, { flipEnds: 1 }); if (s1 - s0 > 44) add((s0 + s1 >> 1) - 5, sd, pick(L)); row(s0 + 1, sd, fronts(6, L), 56); row(s1 - 10, sd, backs(6), 58); put((s0 + s1 >> 1) + 5, { n: 'pole', f: 0, x: sd * 34, y: 1, wire: sd }); }
      for (let q = 0; q < 3; q++) put(s0 + 3 + R() * (s1 - s0 - 6), { n: era === 3 ? 'oak_w' : 'oak', f: R() * 3 | 0, tree: 1, x: sd * (38 + R() * 40), y: 1, k: 1 + R() * .4 });
    } }
    // --- along the track itself
    for (let s = at(3736); s < at(2332); s += 22) put(s, { n: 'tpole', x: c.kind[s] === 0 ? -23.5 : -18.4 });
    [[3292, 1], [3262, -1], [3226, 1], [3194, -1]].forEach(([a, sd]) => put(at(a), { n: 'sshov', x: sd * 24, y: 1, k: 1, flip: sd > 0 })); [[3282, -1], [3240, 1], [3208, -1]].forEach(([a, sd]) => { put(at(a), { n: 'keg', x: sd * 15.6 }); put(at(a) + 1, { n: 'ties', x: sd * 16.8 }); });
    for (let s = at(3150), i = 0; s < at(2420); s += 34 + R() * 26, i++) if (!c.via[s | 0]) put(s, { n: ['ties', 'keg', 'gasl', 'keg'][i % 4], x: (i & 1 ? 1 : -1) * 16.4 });
    for (let s = at(2392), i = 0; s < at(2004); s += 17 + R() * 13, i++) if (!c.via[s | 0]) { const sd = R() < .5 ? -1 : 1, n = ['tires', 'serv_w', 'sofa', 'notres', 'sumac_w', 'tires', 'serv_w'][i % 7]; put(s, { n, f: 0, x: sd * (14.6 + R() * 4), k: 1, tree: /_w/.test(n) ? 1 : 0 }); }
    for (let s = at(1996); s < at(1862); s += 1.5 + R() * 1.4) for (const sd of [-1, 1]) if (!c.via[s | 0]) { const n = pick(['sumac', 'susan', 'cone', 'sage', 'grass', 'bush', 'susan', 'aspen', 'grass']); put(s, { n, f: R() * S[n].length | 0, tree: 1, flip: R() < .5, x: sd * (12.8 + R() * 7), k: .85 + R() * .45 }); } [[1980, 1, 'notres'], [1956, -1, 'sofa'], [1918, 1, 'tires'], [1890, -1, 'notres']].forEach(([a, sd, n]) => put(at(a), { n, x: sd * 14.4 }));
    for (const a of [1974, 1940, 1908 + 14, 1884]) { const s = at(a); c.hump[s] = 1; c.y[s] += 1.3; c.y[s + 1] += 1.3; put(s, { n: 'ramp', x: 0 }); }
    [[1852, 1], [1820, -1], [1788, 1], [1760, -1]].forEach(([a, sd]) => put(at(a), { n: 'excav', x: sd * 17, flip: sd > 0, k: .9 })); for (let s = at(1856); s < at(1744); s += 7) for (const sd of [-1, 1]) if (!c.via[s]) put(s + (sd > 0 ? 3 : 0), { n: 'tcone', f: 0, x: sd * 13.4 }); for (const sd of [-1, 1]) wall(at(1838), at(1812), sd, 'form', 12.6, 1.4, 0, { p: 8 });
    for (let s = at(1738), i = 0; s < at(1618); s += 2.6 + R() * 1.6, i++) for (const sd of [-1, 1]) if (!c.via[s | 0] && !c.grade[s | 0]) { const n = pick(['serv', 'cone', 'susan', 'sage', 'spruce', 'grass', 'cone', 'rose']); put(s, { n, f: R() * S[n].length | 0, tree: 1, flip: R() < .5, x: sd * (13.8 + R() * 6), k: .8 + R() * .3 }); } for (let s = at(1734), i = 0; s < at(1640); s += 13, i++) if (!c.via[s]) put(s, { n: 'lamp', f: 0, x: (i & 1 ? 1 : -1) * 13.6, lamp: 1 });
    [3300, 2800, 2400, 2000].forEach((a, i) => put(at(a), { n: 'sigbr', f: i, x: 0, over: 1, k: i ? 1 : 1.24 })); put(at(1622), { n: 'ribbon', x: 0, over: 1 }); put(at(1622) + 1, { n: 'ribbo2', x: 0, tape: 1 });
    El.lay(c, at, put, wall, rng(2250)); El.site(c); c.arch = { s0: -9, s1: -9 };
    for (let q = 1; q < 44; q++) { c.low[q] = 3; if (q % 4 === 0) for (const sd of [-1, 1]) put(q, { n: 'oak', f: 0, tree: 1, x: sd * (36 + R() * 40), y: 1, k: 1 + R() * .4 }); }

    let h = 0; for (let s = 0; s <= N; s++) { h += c.curve[s]; c.heading[s] = h; }
    c.start = at(3740); c.finish = at(1622); c.stages = STAGES; c.gates = STAGES.map((q, i) => ({ i, seg: i === 4 ? c.finish : at(q.to), stage: q })); c.addr = s => Math.round(adr(s)); c.segOf = at; c.night = () => false; c.gradeZ = -1e9; t.trailhead(c, 'E'); t.tidy(c); // it opened with the loop and the wall of planters already there
    for (let s = 0; s < N; s++) c.obj[s].sort((p, q) => (p.over ? 1 : 0) - (q.over ? 1 : 0) || Math.abs(q.x) - Math.abs(p.x));
    c.sky = 'skyr'; c.nears = ['nearr', 'nearr']; c.floor = floor; c.mid = mid; c.foot = foot; c.tick = tick; c.dress = dress; c.extras = extras; c.film = film; c.hud = G => ['YEAR', String(G.state === 'finish' ? 2015 : yearAt(c.addr(G.P.z / SL)))]; c.base = .30; c.dense = s => { const k = C5(c, s); return k === 4 ? adr(s) > 1858 ? 1.75 : adr(s) > 1742 ? 1.6 : 1.3 : [1.25, 1.35, 1.5, 1.45][k]; }; c.sign = sign; c.dread = dread; c.camx = camx; c.snap = snap; c.show = show; c.begin = begin; c.rules = RULES; c.cars = cars;
    c.headline = "IT'S A TRAIL!"; c.hello = 'aboard'; c.bye = 'at_2015'; c.leader = 1; c.song = G => 'old' + G.stage; c.menuAt = s => { const k = kindAt(adr(s)); return k > 3 ? 'y2013' : STAGES[c.stage[clamp(s, 0, N)]].light; }; return c;
  }
  const cars = st => st.addr > 3300 ? null : st.addr > 2800 ? ['tin', 'tin', 'wag_s', 'strc'] : st.addr > 2400 ? ['auto', 'auto2', 'auto3', 'strc'] : st.addr > 2000 ? ['sev', 'auto3', 'sev', 'bus'] : ['sedan', 'suv', 'van', 'pickup', 'taxi'];
  const RULES = { start: 64, ext: [41, 33, 37, 33], walls: [[3512, 'cows', 'MILKING TIME', 'SHOUT TO PART THEM'], [3030, 'hands', 'SECTION GANG AT WORK', 'SHOUT TO GET THROUGH'], [2466, 'ties', 'NEW TIES ACROSS THE LINE', 'HOP OVER THEM'], [2150, 'junk', 'SOMEBODY DUMPED THESE', 'HOP OVER THEM'], [1900, 'rakes', 'CLEANUP DAY', 'SHOUT TO GET THROUGH']] };

  // ---- one row of ground --------------------------------------------------------------------------------------------------
  let B = null; const col = () => B || (B = { tie: ix('BARK', 1), tieh: ix('BARK', 2), tied: ix('BARK', 0), wood: ix('WOOD', 1), woodh: ix('WOOD', 2), rail: ix('GALV', 4), rail2: ix('GALV', 3), dark: ix('GRAY', 1), rust: ix('ORNG', 1), rust2: ix('BARK', 2), snow: ix('SNOW', 3), snow2: ix('SNOW', 1), ink: ix('INK', 0), con: ix('CONC', 3), gal: ix('GALV', 1), bar: ix('GALV', 2), form: ix('WOOD', 3) });
  /** Ties two feet and a bit apart, and two rails. Far off, where a row of pixels covers several ties, they blend into one tone instead of shimmering. */
  function track(y, v, x, s, dv, look) {
    const c = col(), sp = K.span, w = 4.25 * s, p = v / 2.35 % 1, old = look === 0; if (look !== 3) { if (dv < .9) { if (p < .34 + dv * .12) sp(y, x - w, x + w, look === 2 ? (p < .13 ? c.snow2 : c.tie) : old ? (p < .1 ? c.woodh : c.wood) : p < .10 ? c.tieh : c.tie); } else if (dv < 2.6 ? y & 1 : true) sp(y, x - w, x + w, old ? c.woodh : look === 2 ? c.snow2 : c.tieh); } else if (dv < .9 && p < .30 && Math.sin(v * .37) > -.2) sp(y, x - w, x + w, c.tie);
    const g = 2.36 * s, r = Math.max(look === 0 ? .20 : .27, .75 / s) * s / 2, hi = look > 1 ? c.rust : c.rail, lo = look > 1 ? c.rust2 : c.dark; for (const q of [-g, g]) { if (s > 2.2) sp(y, x + q - r - .10 * s, x + q + r + .16 * s, lo); sp(y, x + q - r, x + q + r, hi); }
  }
  function floor(y, sg, v, cx, s, E, dv) {
    const C = K.C, k = C.kind[sg]; if (k === 5 || C.grade[sg]) return false; const TX = K.TX, mat = K.mat, sp = K.span, W = K.W, cE = E * s, via = C.via[sg], c = col(); let under = 0; for (const t of trains) if (v > t.lo - 1 && v < t.hi + 1) under |= t.x < -1 ? 1 : t.x > 1 ? 2 : 4;
    if (k === 0) {
      const X = C.cross[sg]; mat(y, 0, W, TX.dirt); const wob = Math.sin(v * .021) * .7; for (const q of [-16.6, -11, 11, 16.6]) mat(y, cx + (q + wob - .55) * s, cx + (q + wob + .55) * s, TX.rut);
      if (X) { for (const q of [-3, 3]) mat(y, 0, W, v % 13 < .1 ? TX.rut : TX.dirt); const pw = sg >= C.segOf(TWO) ? 11.4 : 4.6; mat(y, cx - pw * s, cx + pw * s, TX.plank); } else { mat(y, 0, cx - 22 * s, TX.summer); mat(y, cx + 22 * s, W, TX.summer); for (const d of [-1, 1]) { const a = cx + d * 22 * s, b = cx + d * 26.4 * s; mat(y, Math.min(a, b), Math.max(a, b), TX.plank); sp(y, a - .16 * s, a + .16 * s, c.wood); } }
      if (sg >= C.segOf(TWO)) { if (under & 1) sp(y, cx - 11.3 * s, cx - 1.9 * s, c.ink); if (under & 2) sp(y, cx + 1.9 * s, cx + 11.3 * s, c.ink); track(y, v, cx - 6.6 * s, s, dv, X ? 4 : 0); track(y, v, cx + 6.6 * s, s, dv, X ? 4 : 0); } else { if (under) sp(y, cx - 4.7 * s, cx + 4.7 * s, c.ink); track(y, v, cx, s, dv, X ? 4 : 0); } return true;
    }
    if (k === 1) {
      mat(y, cx - cE, cx + cE, TX.cind); mat(y, cx - 1.7 * s, cx + 1.7 * s, TX.path); if (!via) { const T = C.stage[sg] === 1 && sg < C.segOf(3180) ? TX.dirt : TX.weed; mat(y, cx - cE, cx - 13.6 * s, T); mat(y, cx + 13.6 * s, cx + cE, T); }
      if (under & 1) sp(y, cx - 11.3 * s, cx - 1.9 * s, c.ink); if (under & 2) sp(y, cx + 1.9 * s, cx + 11.3 * s, c.ink); track(y, v, cx - 6.6 * s, s, dv, 1); track(y, v, cx + 6.6 * s, s, dv, 1);
    } else if (k === 2) {
      mat(y, cx - cE, cx + cE, TX.winter); mat(y, cx + 1.9 * s, cx + 11.2 * s, TX.cind); mat(y, cx - 1.3 * s, cx + 1.3 * s, TX.path); if (dv < .9 && v / 2.35 % 1 < .22 && Math.sin(v * .61) > -.5) sp(y, cx - 10.6 * s, cx - 2.6 * s, c.snow2); if (under & 2) sp(y, cx + 1.9 * s, cx + 11.3 * s, c.ink); track(y, v, cx + 6.6 * s, s, dv, 2);
    } else if (k === 3) {
      mat(y, cx - cE, cx + cE, TX.weed); track(y, v, cx + 6.6 * s, s, dv, 3); const q = Math.sin(v * .012) * 2.4 - 1.5; mat(y, cx + (q - 1.9) * s, cx + (q + 1.9) * s, TX.dirt); mat(y, cx + (q - 1.1) * s, cx + (q + 1.1) * s, TX.rut);
    } else {
      mat(y, cx - cE, cx + cE, TX.dirt); const wet = sg > C.segOf(1796); if (wet) mat(y, cx - 9 * s, cx + 9 * s, TX.conc); else if (dv < 1.4 && v % 2.2 < .24 + dv * .2) sp(y, cx - 9 * s, cx + 9 * s, c.bar); if (!wet) for (const q of [-6, -3, 0, 3, 6]) sp(y, cx + (q - .09) * s, cx + (q + .09) * s, c.bar); for (const q of [-12, -9, 9, 12]) sp(y, cx + (q - .16) * s, cx + (q + .16) * s, c.form); if (wet && v % 8 < .2) sp(y, cx - 9 * s, cx + 9 * s, ix('CONC', 1));
    }
    if (cE < W) { const q = via ? c.gal : c.con; sp(y, cx - cE - .8 * s, cx - cE, q); sp(y, cx + cE, cx + cE + .8 * s, q); } return true;
  }

  // ---- trains ---------------------------------------------------------------------------------------------------------------
  // Cars are boxes: a drawn side, a drawn end, and a plain roof for when the line dips and you look down on one.
  const HW = 4.6, GAP = 2.4, CAR = {
    l73: { s: 'rr_l73', e: 'rr_f73', L: 34, h: 11, front: [['rr_f73', 4.7, 9.1], ['rr_g73', 22.6, 11]], sm: [5.2, 14.4], loco: 1 }, l15: { s: 'rr_l15', e: 'rr_f15', L: 58, h: 12, front: [['rr_f15', 3.7, 10.9], ['rr_g15', 29.8, 12]], sm: [7.4, 14.4], loco: 1 }, dsl: { s: 'rr_dsl', e: 'rr_fd', L: 54, h: 12.6, front: [['rr_fd', 1.7, 8.1, 'ORNG', 3], ['rr_gd', 7.4, 12.6]], sm: [22, 14], loco: 2 }, coach: { s: 'rr_coach', e: 'rr_ecoa', L: 44, h: 12.6 }, box0: { s: 'rr_box0', e: 'rr_ebox', L: 40, h: 13 }, box1: { s: 'rr_box1', e: 'rr_ebo3', L: 40, h: 13 }, box2: { s: 'rr_box2', e: 'rr_ebo2', L: 40, h: 13 },
    girl: { s: 'rr_girl', e: 'rr_ebox', L: 40, h: 13 }, box3: { s: 'rr_box3', e: 'rr_ebo3', L: 40, h: 13 }, box4: { s: 'rr_box4', e: 'rr_ebox', L: 40, h: 13 }, reef: { s: 'rr_reef', e: 'rr_ebo2', L: 38, h: 13 }, hop: { s: 'rr_hop', e: 'rr_eheap', L: 36, h: 10.6 }, hop2: { s: 'rr_hop2', e: 'rr_ehop', L: 36, h: 10.6 }, cab: { s: 'rr_cab', e: 'rr_ecab', L: 30, h: 11.4 }, cab2: { s: 'rr_cab2', e: 'rr_eca2', L: 30, h: 11.4 },
  };
  const trains = [], puffs = []; let puffT = 0, last = {}, queue = []; // queue: trains waiting for their track to clear
  /** how: 'behind' overtakes you, 'ahead' is slower than you, 'meet' comes the other way. x: which track. */
  function run(P, how, x, list, v, o = {}) {
    const t = { how, x, dir: how === 'meet' ? -1 : 1, v, v0: v, cars: list.split(' ').map(n => ({ n, ...CAR[n] })), t: 0, ...o }; let q = 0; for (const c of t.cars) { c.o = q; q += c.L + GAP; } t.len = q - GAP; t.z = how === 'meet' ? P.z + 1080 : how === 'ahead' ? P.z + (o.gap || 540) + t.len : P.z - (o.gap || 250); span(t); trains.push(t); return t;
  }
  const span = t => { t.lo = t.dir > 0 ? t.z - t.len : t.z; t.hi = t.dir > 0 ? t.z : t.z + t.len; };
  function mid(n) { if (K.C.wire[K.base + n]) wires(n); for (const t of trains) one(n, t); }
  function one(n, t) {
    const { pz, cam } = K, za = Math.max(pz[n], K.NEAR), zb = pz[n + 1], z1 = cam.z + zb; if (zb <= za || t.lo > z1 || t.hi < cam.z) return; const sg = K.base + n, H = K.H, right = t.x - HW > cam.x, left = t.x + HW < cam.x, sA = K.ps[n], sB = K.ps[n + 1], lA = (K.px[n] - cam.cx) / sA, lB = (K.px[n + 1] - cam.cx) / sB, vA = (K.py[n] - cam.hy) / sA, vB = (K.py[n + 1] - cam.hy) / sB, k = 1 / (zb - pz[n]), X = z => cam.cx + (lA + (lB - lA) * (z - pz[n]) * k) * cam.f / z, Y = z => cam.hy + (vA + (vB - vA) * (z - pz[n]) * k) * cam.f / z;
    // a train goes by at arm's length, far inside the distance where everything else stops being drawn: follow its side all the way out of the picture
    const nz = pz[n] <= K.NEAR + .02 ? clamp(Math.abs(lA + t.x + (right ? -HW : HW)) * cam.f / (K.W * .5 + 12), .3, za) : za, z0 = cam.z + nz; if (t.hi < z0) return; const lo = Math.min(NF - 1, K.fogAt(za)) * 256;
    for (let q = 0; q < t.cars.length; q++) {
      const c = t.cars[t.dir > 0 ? q : t.cars.length - 1 - q], ca = t.dir > 0 ? t.z - c.o - c.L : t.z + c.o, cb = ca + c.L; if (cb < z0 || ca > z1) continue; const nose = t.dir < 0 && c.o === 0, side = (za, zb, ch, rf, rk) => { const a = Math.max(za, z0) - cam.z, b = Math.min(zb, z1) - cam.z; if (b <= a + .01) return;
        const sa = cam.f / a, sb = cam.f / b, ya = Y(a), yb = Y(b), ea = X(a), eb = X(b), ta = ya - ch * sa, tb = yb - ch * sb;
        if (ch && ta > tb) { const l = K.litOf(sg, 0)[lo + ix(rf || (c.loco ? 'GRAY' : 'ROOF'), rf ? rk : c.loco ? 1 : 2)], r0 = Math.max(0, Math.ceil(tb)), r1 = Math.min(H, Math.ceil(ta)); for (let y = r0; y < r1; y++) { const u = (y + .5 - tb) / (ta - tb), x0 = Math.round(lerp(eb + (t.x - HW) * sb, ea + (t.x - HW) * sa, u)), x1 = Math.round(lerp(eb + (t.x + HW) * sb, ea + (t.x + HW) * sa, u)); if (x1 > 0 && x0 < K.W) K.fb.fill(l, y * K.W + Math.max(0, x0), y * K.W + Math.min(K.W, x1)); } }
        if (right || left) { const O = t.x + (right ? -HW : HW), good = right === t.dir > 0, nm = !good && S[c.s + 'm'] ? c.s + 'm' : c.s, tex = Gfx.pick(S[nm][0], sa), full = tex.h / tex.ppf, w = tex.w, U = z => { const d = (t.dir > 0 ? cb - z - cam.z : z + cam.z - ca) / c.L * w; return good ? d : w - d; }; Gfx.wall(tex, ea + O * sa, ya - full * sa, ya, a, U(a), eb + O * sb, yb - full * sb, yb, b, U(b), K.litOf(sg, right ? 1 : 0), lo, false); }
      };
      // an engine is met nose first: the pilot pokes out ahead, then the boiler or the hood, and the cab stands well behind that
      const F = nose && c.front || [[!c.loco ? c.e : c.n === 'l15' ? 'rr_eheap' : 'rr_ehop', 0, c.h]]; let top = cb; for (let i = F.length - 1; i >= 0; i--) { const [name, at, ch, rf, rk] = F[i], cf = ca + at; side(cf, top, ch, rf, rk); top = cf;
      if (cf >= z0 && cf < z1) { const z = cf - cam.z, s = cam.f / z, sp = Gfx.pick(S[name][0], s), x = X(z) + t.x * s, y = Y(z); Gfx.blit(sp, x, y, s / sp.ppf, K.litOf(sg, right ? 0 : 1), lo, false, H); if (nose && c.loco && !i) { const k = .35 + 1.1 * K.L.night, hy = y - (c.n === 'l73' ? 10.6 : c.n === 'l15' ? 9.3 : 7.1) * s; Gfx.glow(x, hy, clamp(3.4 * s + 5, 6, 60), [235, 205, 140], Math.min(1, k)); if (s < 2) Gfx.rect(x - 1, hy - 1, 2, 2, 0xffd8f8ff); } }
      } if (top > ca) side(ca, top, c.loco === 2 ? 4.3 : 0); // a diesel has a platform out front, a steam engine only its cowcatcher
    }
  }
  const WX = [-3.4, -1.9, 1.9, 3.4], WH = [23.9, 23.9, 21.7, 21.7];
  function wires(n) { // four lines from pole to pole, each with its own sag
    if (n > 74 || K.pz[n] < 4) return; const { px, py, ps } = K, C = K.C, sg = K.base + n, w0 = C.segOf(3736), q = sg - w0; if (q < 0) return; const u0 = q % 22 / 22, u1 = u0 + 1 / 22, X = C.kind[sg] === 0 ? -23.5 : -18.4, c = K.litOf(sg, 1)[K.fogAt(K.pz[n]) * 256 + ix('GRAY', 1)], sag = u => 4 * u * (1 - u) * 2.6, W = K.W, H = K.H;
    for (let i = 0; i < 4; i++) { const x0 = px[n] + (X + WX[i]) * ps[n], x1 = px[n + 1] + (X + WX[i]) * ps[n + 1], y0 = py[n] - (WH[i] - sag(u0)) * ps[n], y1 = py[n + 1] - (WH[i] - sag(u1)) * ps[n + 1]; if (x0 < -40 && x1 < -40 || x0 > W + 40 && x1 > W + 40) continue; const m = Math.min(300, Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) + 1 | 0); for (let j = 0; j < m; j++) { const x = x0 + (x1 - x0) * j / m | 0, y = y0 + (y1 - y0) * j / m | 0; if (x >= 0 && x < W && y >= 0 && y < H) K.fb[y * W + x] = c; } }
  }
  // smoke hangs where the engine was
  const puff = { draw(x, y, s, lo, a) { const g = clamp(a.a / a.d, 0, 1), k = a.r * (1 + 2.2 * g), sp = Gfx.pick(S.puff[a.f], s * k); if (s * k < .5) return; Gfx.blitDither(sp, x, y - a.h * s, s * k / sp.ppf, K.litOf(clamp(a.z / SL | 0, 0, K.C.N - 1), a.dk ? 1 : 0), lo, a.f & 1, K.H, .12 + g * .88); } };
  const extras = () => puffs;
  function steam(dt) {
    for (let i = puffs.length - 1; i >= 0; i--) { const p = puffs[i]; p.a += dt; p.h += p.vh * dt; p.vh *= 1 - dt * .9; p.x += p.vx * dt; if (p.a > p.d) puffs.splice(i, 1); } puffT -= dt; if (puffT > 0 || !K.cam) return; puffT = .085;
    for (const t of trains) { const c = t.cars[0]; if (!c.sm || puffs.length > 70) continue; const z = t.z - t.dir * c.sm[0]; if (z < K.cam.z - 30 || z > K.cam.z + 800) continue; puffs.push({ z, x: t.x + rnd() - .5, h: c.sm[1], vh: 9 + rnd() * 4, vx: 1.6 + rnd() * 2, a: 0, d: c.loco === 2 ? .7 : 1.7 + rnd() * .6, r: c.loco === 2 ? .5 : .85, f: rnd() * 4 | 0, dk: rnd() < (t.cars[0].n === 'l73' ? .3 : .55) ? 1 : 0, draw: puff.draw }); }
    puffs.sort((p, q) => q.z - p.z);
  }

  // ---- living with them -------------------------------------------------------------------------------------------------------
  let alert = null, beside = 0, sang = 0, eraNow = 0;
  function begin() { trains.length = puffs.length = 0; queue = []; alert = null; beside = 0; eraNow = -1; last = {}; }
  const on = (x, t, w = .78) => Math.abs(x - t.x) < HW + w - .22;
  /** Where a body can stand while this train goes by. */
  function spot(x, t) { const L = Math.abs(t.x) < 1 ? [-6.6, 6.6] : t.x > 0 ? [.4, 12] : [-12, -.4]; return Math.abs(x - L[0]) < Math.abs(x - L[1]) ? L[0] : L[1]; }
  function tick(G, dt, T) {
    const P = G.P, C = G.C, era = C.stage[clamp(P.z / SL | 0, 0, C.N)]; if (era !== eraNow) { if (eraNow >= 0) { World.lightning(); T.snd('flash', .8); trains.length = puffs.length = 0; queue = []; for (const a of Actors.list) if (a.K.old && a.z > P.z + 60 && C.stage[clamp(a.z / SL | 0, 0, C.N)] !== era) a.gone = true; if (Snd.era) Snd.era(era); G.light = 1; World.setLight(era, 1); if (era === 4 && !G.demo) { const t = run(P, 'ahead', 6.6, 'cab2 box4 box3 box4 dsl', 74, { gap: 26, bye: 1 }); t.v = 70; } } eraNow = era; }
    let near = null, nd = 1e9, side = 0; for (let i = trains.length - 1; i >= 0; i--) {
      const t = trains[i]; t.t += dt; if (t.how === 'behind') t.v = P.z < t.lo - 20 ? Math.max(108, P.v + 30) : P.z < t.hi ? Math.max(t.v0 * .6, P.v + (t.pass || 27)) : Math.max(t.v0, P.v + 30); if (t.bye) t.v = Math.min(150, t.v + 9 * dt); t.z += t.dir * t.v * dt; span(t); if (t.lo > P.z + 1250 || t.hi < P.z - 330 || t.dir < 0 && t.hi < P.z - 40 || t.how === 'ahead' && t.hi < P.z - 40) { trains.splice(i, 1); continue; }
      const d = P.z < t.lo ? t.lo - P.z : P.z > t.hi ? P.z - t.hi : 0; if (d < nd) { nd = d; near = t; }
      { const cl = t.dir < 0 ? t.v + P.v : P.z > t.hi ? t.v - P.v : P.v - t.v; if (d > 0 && cl > 0 && d / cl < 1.5 && on(P.x, t, .3)) t.hot = G.T; else if (d === 0 && t.hot && !t.paid && G.T - t.hot < 1.2 && !on(P.x, t, .3) && P.mode === 'run') { t.paid = 1; T.chain(606, 'CUT IT CLOSE', 2); T.snd('whoosh', .7); } } // stepping off at the last second is worth something
      if (t.tell && d > 0) { const cl = t.dir < 0 ? t.v + P.v : P.z > t.hi ? t.v - P.v : P.v - t.v; if (cl > 0 && d / cl < (t.at || 4.6)) { const dz = t.cars[0].loco === 2; T.snd(dz ? 'horn2' : 'whistle', t.dir < 0 ? .5 : .8, t.cars[0].n === 'l73' ? 1.05 : .84); if (t.tell[0]) tell(t.tell[0], t.tell[1], 3); t.tell = 0; } }
      if (P.mode === 'roll' && P.tox === undefined && on(P.x, t) && (t.dir > 0 ? t.hi < P.z && t.hi > P.z - 420 : t.lo > P.z && t.lo < P.z + 620)) P.tox = spot(P.x, t); // whoever is already down rolls clear of the next one
      if (P.mode === 'run' || P.mode === 'trip') {
        if (d === 0) { if (on(P.x, t)) { const sd = P.x >= t.x ? 1 : -1, x = t.x + sd * (HW + .60); if (Math.abs(P.x - x) > 2.6 && P.inv <= 0) T.clear(spot(P.x, t)); else { P.x = x; if (P.vx * sd < 0) P.vx = 0; P.scuff = .12; if (G.T - (G.scuffT || 0) > .25) { G.scuffT = G.T; T.snd('scuff', .6); for (let q = 0; q < 4; q++) T.spark(P.x - sd * .8, 1 + rnd() * 3, 'gold'); } } } else side |= Math.abs(t.x) < 1 ? 0 : t.x < 0 ? 1 : 2; }
        else if (on(P.x, t) && !(G.test && G.test.safe)) { const front = t.dir > 0 ? P.z > t.hi : P.z < t.lo, gap = d, cl = front ? t.dir > 0 ? t.v - P.v : t.v + P.v : t.dir > 0 && P.z < t.lo ? P.v - t.v : 0; if (cl > 0 && gap < (front && t.dir > 0 ? 24 + cl * .22 : cl * .30 + 4)) { const sd = P.x >= t.x ? 1 : -1, ov = HW + .56 - Math.abs(P.x - t.x), tt = gap / cl; if (ov < 1 || P.vx * sd * tt > ov) { if (tt < .12) { P.x = t.x + sd * (HW + .60); if (P.vx * sd < 0) P.vx = 0; P.scuff = .12; } } else T.clear(spot(P.x, t)); } }
      } // whoever is nearly off the rail, or will be in time, only has a sleeve brushed
      // everybody else has the sense to step off the line
      const reach = 260; for (const a of Actors.list) { if (a.K.item || a.gone) continue; const f = t.dir > 0 ? a.z - t.hi : t.lo - a.z, in_ = f < 0 && a.z > t.lo - 4 && a.z < t.hi + 4; if (!in_ && (f < 0 || f > reach)) continue; if (Math.abs(a.x - t.x) < HW + a.K.hw + .4) { if (a.K.still || a.K.rail) { if (f < 24) a.gone = true; continue; } const o = Math.abs(t.x) < 1 ? (a.x < 0 ? -9 : 9) : t.x > 0 ? 14.4 : -14.4; if (a.wall && a.home === undefined) a.home = a.x; a.away = G.T; a.tx = o; a.lim = 15; a.x += clamp(o - a.x, -11 * dt, 11 * dt); if (!a.yip && f < 150 && f > 0 && rnd() < dt) { a.yip = 1; a.talk(['TRAIN!', 'LOOK OUT!', 'HERE SHE COMES'][rnd() * 3 | 0], 1.2); } } }
    }
    for (let i = queue.length - 1; i >= 0; i--) if (queue[i].f() || P.z > queue[i].z) queue.splice(i, 1);
    if (side === 3 && P.mode === 'run') P.x -= P.x * Math.min(1, dt * 2.4); // the wind off two trains holds you in between them
    if (C.hump[clamp(P.z / SL | 0, 0, C.N)] && Math.abs(P.x) < 5) { const h = P.z / SL | 0; if (last.hump !== h) { last.hump = h; if (P.h <= 0 && P.v > 36 && P.mode === 'run' && !G.high) { P.vh = 14; P.air = 0; T.snd('hop', .7, .9); T.chain(150, 'DIRT JUMP'); } } }
    for (const t of trains) if (t.girl) { const c = t.cars[1], a = t.z - c.o - c.L, b = a + c.L; if (!t.look && P.z > a - 190) { t.look = 1; tell('LOOK RIGHT, FIRST BOXCAR', 'BOUND FOR THE BIG TIME', 2.6); } if (P.z > a - 14 && P.z < b + 6 && !t.sung) { t.sung = 1; T.cred('singer'); } }
    if (side === 3 && Math.abs(P.x) < 1.7) { beside += dt; if (beside > .5 && !last.needle) { last.needle = 1; T.chain(1200, 'THREAD THE NEEDLE', 3); T.cred('needle'); T.reel('needle', 16); } } else { beside = 0; if (!side) last.needle = 0; }
    for (const a of Actors.list) if (a.home !== undefined && !a.heard && !a.split && G.T - a.away > .25) { a.tx = a.home; a.x += clamp(a.home - a.x, -8 * dt, 8 * dt); } // once it has gone by, everybody goes back to what they were doing
    const lv = near && nd < 420 ? (1 - nd / 420) ** 1.5 * .62 : 0, pn = near ? clamp((near.x - P.x) / 14, -.8, .8) : 0; if (!G.demo) { const dz = near && near.cars.some(c => c.loco === 2); Snd.near('chug', dz ? 0 : lv, pn); Snd.near('rumble', dz ? lv : 0, pn); }
    { let w = 0; for (const t of trains) if (t.how === 'behind' && P.z > t.hi) w = t; G.warn = w ? 1 : 0; G.warnX = w ? w.x : 0; }
    if (alert && (alert.t += dt) > alert.d) alert = null; steam(dt);
    for (const o of C.obj[clamp(P.z / SL | 0, 0, C.N)]) if (o.tape && !o.hide && P.z >= C.finish * SL) { o.hide = 1; for (let i = 0; i < 26; i++) T.spark(P.x + rnd() * 22 - 11, 3 + rnd() * 3, 'conf', { vx: rnd() * 16 - 8, vy: 6 + rnd() * 8, d: 1.8, c: rnd() * 4 | 0 }); }
    for (const a of Actors.list) if (a.K.cow && a.sayT > 0 && !a.mooed) { a.mooed = 1; T.snd('moo', .55, .92 + rnd() * .18); }
    for (const a of Actors.list) if (SAY[a.kind] && a.sayT <= 0 && !a.spoke && a.z - P.z > 20 && a.z - P.z < 150 && rnd() < dt * .12) { a.spoke = 1; const L = SAY[a.kind]; if (L) a.talk(L[rnd() * L.length | 0], 1.8); }
  }
  const SAY = { gd: ['TAP HER OVER!', 'MIND THE HAMMER', 'WATER BOY!'], ld: ['GRACIOUS!', 'IN THOSE CLOTHES?'], hk: ['RACE YOU!', 'WHEE!'], nb: ['EXTRA! EXTRA!', 'READ ALL ABOUT IT!'], bw: ['COMING THROUGH', 'HEAVY LOAD'], rv: ['SHIFT STARTS AT FOUR', 'NICE SHOES'], bx: ['THIS IS THE JAM', '\u266a'], vl: ['GRAB A RAKE!', 'SOMEDAY, A PARK'], skid: ['BEEP BEEP BEEP'], cr: ['HARD HAT AREA', 'MIND THE CEMENT'] };
  /** The orange sign, before each train. */
  const sign = () => alert; const tell = (a, b, d = 2.8) => { alert = { a, b, t: 0, d, ok: 0 }; };
  const C5 = (c, s) => c.stage[clamp(s, 0, c.N)];
  /** How bad an idea it would be to stand at x, for the computer runner. */
  function dread(x, P) { let c = 0; for (const t of trains) { const d = P.z < t.lo ? t.lo - P.z : P.z > t.hi ? P.z - t.hi : 0, cl = d === 0 ? 1 : t.dir < 0 ? (P.z < t.lo ? t.v + P.v : 0) : P.z > t.hi ? t.v - P.v : P.v - t.v; if (cl <= 0 || d / cl > 3.2) continue; if (Math.abs(x - t.x) < HW + 1.1) c += 40 / (.4 + d / cl); } return c; }
  /** The lens stays out of the way of a train: outside it, or between the two. */
  function camx(P, x) { let lo = -99, hi = 99; if (K.cam) for (const t of trains) { const d = Math.max(t.lo - K.cam.z, K.cam.z - t.hi, 0), w = clamp((110 - d) / 70, 0, 1); if (!w) continue; const s = P.x >= t.x ? 1 : -1, e = t.x + s * (HW + 2.5); if (s > 0) lo = Math.max(lo, e < x ? e : lerp(x, e, w)); else hi = Math.min(hi, e > x ? e : lerp(x, e, w)); } return lo > hi ? (lo + hi) / 2 : clamp(x, lo, hi); }
  function foot(x, sg) { const k = K.C.kind[sg], a = Math.abs(x); if (k === 0) return (sg < K.C.segOf(TWO) ? a < 4.4 : a > 2.4 && a < 10.8) ? { s: 'deck', dv: -3 } : { s: 'bed', dv: 0 }; if (k === 1) return a < 1.8 ? { s: 'rubr', dv: 5, rub: 1 } : a < 11.4 ? { s: 'deck', dv: 0 } : { s: 'bed', dv: 0 }; if (k === 2) return a < 1.5 ? { s: 'rubr', dv: 4, rub: 1 } : x > 1.5 ? { s: 'deck', dv: 0 } : { s: 'snow', dv: -2 }; if (k === 3) return { s: 'bed', dv: 0 }; if (k === 4) return { s: a < 9 ? 'deck' : 'bed', dv: 0 }; return null; }

  // ---- the company -----------------------------------------------------------------------------------------------------------------
  Object.assign(KIND, {
    gd: { s: 'gd', fps: 6, v: 4, hw: 1.05, soft: 1, hear: .9, old: 1 }, ld: { s: 'ld', fps: 7, v: 4.2, hw: 1.2, soft: 1, hear: .9, old: 1 }, hk: { s: 'hk', fps: 12, v: 11, hw: .8, soft: 1, hear: .6, wob: [1.6, 2.1], old: 1 }, nb: { s: 'nb', fps: 5, v: 1.6, hw: .8, soft: 1, hear: .8, old: 1 }, bw: { s: 'bw', fps: 7, v: 4, hw: 1.2, hear: .7, len: 1.6, old: 1 }, rv: { s: 'rv', fps: 9, v: 5.6, hw: 1, soft: 1, hear: .92, old: 1 },
    bx: { s: 'bx', fps: 7, v: 4.4, hw: 1.3, soft: 1, hear: .1, buds: 1 }, vl: { s: 'vl', fps: 7, v: 3.6, hw: 1.1, soft: 1, hear: .92 }, cr: { s: 'cr', fps: 7, v: 3.8, hw: 1.05, soft: 1, hear: .9 }, hc: { s: 'hc', fps: 9, v: 30, hw: 2.7, hear: 0, len: 2.6, old: 1, rail: 1 }, cow: { s: 'cow', fps: 3, v: 1.4, hw: 1.5, hear: .9, len: 2.4, pal: 'cow', cow: 1 }, hen: { s: 'hen', fps: 8, v: 2.4, hw: .6, low: 1.5, soft: 1, hear: .6, bird: 1, pal: 'critter' },
    skid: { s: 'skid', side: 1, fps: 6, v: 0, hw: 5.2, cross: 9.5, far: 34, len: 2.4 }, wag: { s: 'wag', side: 1, fps: 7, v: 0, hw: 7.2, cross: 8.5, far: 60, len: 2.2, old: 1 }, tiep: { s: 'ties', fps: 0, v: 0, hw: 3.6, low: 2.2, still: 1, soft: 1 }, kegs: { s: 'keg', fps: 0, v: 0, hw: 1.0, low: 2.4, still: 1, soft: 1 }, tyre: { s: 'tires', fps: 0, v: 0, hw: 2.0, low: 2.2, still: 1, soft: 1 }, couch: { s: 'sofa', fps: 0, v: 0, hw: 3.4, low: 2.9, still: 1 },
  });
  const rr = Actors.rr, pk = Actors.pick, A = Actors.add, lane = () => rr(-9.5, 9.5), out = () => pk([-1, 1]) * rr(6.5, 14);
  Object.assign(PAT, {
    oOne: z => A(pk(['gd', 'ld', 'bw']), out(), z), oOn: z => A(pk(['gd', 'ld', 'nb']), out(), z, -1), oTwo: z => { const x = out(); A('ld', x, z); A('gd', x + (x > 0 ? 2.6 : -2.6), z + rr(-1, 1)); }, hoop: z => { const x = out(); A('hk', x, z); if (Actors.rnd() < .6) A('hk', x - 3, z + 18); }, hens: z => { const c = rr(-9, 9); for (let i = 0; i < 4; i++) A('hen', c + rr(-3.4, 3.4), z + i * 4, pk([-1, 1])); }, bossy: z => A('cow', out(), z, pk([1, -1])), barrow: z => A('bw', out(), z), gang2: z => { const x = pk([-6.6, 6.6]); A('gd', x - 1.5, z); A('gd', x + 1.6, z + 3, -1); },
    midK: z => { const n = 1 + (Actors.rnd() * 2 | 0); for (let i = 0; i < n; i++) A('kegs', rr(-1, 1), z + i * 46); }, midG: z => { A('gd', rr(-1.2, 1.2), z, -1); if (Actors.rnd() < .5) A('rv', rr(-1.2, 1.2), z + 30, 1); }, bmx: z => { A('kid', rr(-5, 5), z); A('kid', rr(-5, 5), z + 24, -1); }, news: z => A('nb', pk([-1, 1]) * rr(8, 11), z, -1), kegP: z => { const x = pk([-9, -3, 3, 9]); for (let i = 0; i < 3; i++) A('kegs', x + (i - 1) * 2.3, z + (i & 1) * 3); }, tieP: z => A('tiep', pk([-6.6, 6.6, 0]), z), hand: z => A('hc', K.C && K.C.kind[clamp(z / SL | 0, 0, K.C.N)] === 0 ? 0 : 6.6, z), handOn: z => A('hc', K.C && K.C.kind[clamp(z / SL | 0, 0, K.C.N)] === 0 ? 0 : -6.6, z, -1), shift: z => { for (let i = 0; i < 4; i++) A('rv', rr(3, 11) * (i & 1 ? -1 : 1), z + i * 8, i & 1 ? -1 : 1); }, shiftOn: z => { const x = rr(-10, -4); A('rv', x, z, -1); A('gd', x + 2.6, z + 2, -1); },
    tyreP: z => { const x = pk([-8, -2, 4]); A('tyre', x, z); A('tyre', x + 4.4, z + 3); }, couchP: z => A('couch', pk([-7, 0, 7]), z), boom: z => { A('bx', rr(-4, 8), z); if (Actors.rnd() < .5) A(pk(['wm', 'ww']), rr(-9, -5), z + 6); }, vol: z => { const x = rr(-8, 8); A('vl', x, z); A('vl', x + 2.8, z + 5, -1); }, crew: z => { const x = rr(-7, 7); A('cr', x, z); A('cr', x + 3, z + 4, pk([1, -1])); }, coneR: z => { const s = pk([-1, 1]); for (let i = 0; i < 4; i++) A('cone', s * (2 + i * 2.2), z + i * 5); },
  });
  Object.assign(Actors.MENU, {
    y1873: [['oOne', 4], ['oOn', 3], ['oTwo', 3], ['hoop', 3], ['hens', 3], ['bossy', 2.4], ['barrow', 2], ['hand', 1.2]], y1913: [['gang2', 4], ['oOne', 3], ['oOn', 3], ['hoop', 2], ['news', 2.4], ['kegP', 2.4], ['barrow', 2], ['tieP', 2], ['hand', 1.6], ['oTwo', 2]], y1941: [['shift', 3.4], ['shiftOn', 3.4], ['midK', 4], ['midG', 3.4], ['gang2', 2], ['news', 1.6], ['kegP', 2], ['tieP', 1.6], ['handOn', 1.4], ['hoop', 1.2]],
    y1977: [['tyreP', 4], ['couchP', 3], ['boom', 3.4], ['solo', 2], ['walkOn', 2], ['dogMid', 2], ['dibs', 3], ['geese', 2], ['jogOn', 1.5]], y2001: [['vol', 3], ['jog', 3], ['jogOn', 3], ['walkOn', 2], ['dogR', 3], ['dogL', 2], ['sqrl', 3], ['pair', 2], ['bmx', 4], ['kids', 1.4]], y2013: [['crew', 6], ['coneR', 4], ['barrow', 2], ['jog', 2], ['jogOn', 2], ['vol', 1.4], ['cones', 2]],
  });
  const line = (kinds, z, o = {}) => { const id = 'r' + (z | 0); kinds.forEach(([k, x, d], i) => A(k, x, z + (d || 0), 1, { wall: id, hear: 1, ...o })); };
  Object.assign(Actors.WALL, {
    cows: z => line([['cow', -15], ['cow', -10.6, 3], ['cow', -6.2], ['cow', -1.8, 4], ['cow', 2.6], ['cow', 7, 3], ['cow', 11.4], ['cow', 15.6, 2]], z, { word: 'MOO' }), hands: z => line([['gd', -10.6], ['gd', -7.6, 2], ['gd', -4.4], ['gd', -1.3, 2], ['gd', 1.8], ['gd', 4.8, 2], ['gd', 7.8], ['gd', 10.8, 2]], z, { v: 0, spot: .8, word: 'STEP BACK, BOYS!' }), ties: z => line([['tiep', -8.4], ['tiep', 0, 1], ['tiep', 8.4]], z),
    junk: z => line([['tyre', -10], ['couch', -4.2, 1], ['tyre', 1.6], ['couch', 7, 1], ['tyre', 11.4]], z), rakes: z => line([['vl', -10.4], ['vl', -7, 2], ['vl', -3.6], ['vl', -.2, 2], ['vl', 3.2], ['vl', 6.6, 2], ['vl', 10]], z, { v: 0, spot: .7, word: 'GO ON THROUGH!' }),
  });

  // ---- what happened, and when ---------------------------------------------------------------------------------------------------------
  function dress(G, T) {
    const C = G.C, P = G.P, y = addrOf, note = (yr, a, b, off = 0) => T.note(y(yr) - off, a, b), at = a => C.segOf(a) * SL, go = (a, fn) => T.ev(a, () => { if (P.mode !== 'finish' && !(G.test && G.test.trains === 0)) fn(); }), W = (v, d = 1) => T.snd('whistle', v, d);
    if (!G.cont) T.ev(3738, () => tell('IT IS 1873', 'NO CROSSING GUARDS YET', 2.4));
    note(1874.6, '1872: TRACKS GET THE STREET', 'THE CHICAGO & PACIFIC, RIGHT DOWN THE MIDDLE'); note(1880, '1879: SOLD', 'THE MILWAUKEE ROAD TAKES IT OVER'); note(1886, '1885: A SECOND TRACK', 'TWICE THE TRAINS, SAME STREET'); note(1894, '1893: THE COUNCIL VOTES', 'RAISE THE TRACKS. SOMEDAY'); note(1905, 'STILL AT STREET LEVEL', 'TWENTY YEARS LATER');
    note(1914, 'UP IT GOES', 'THE TRAINS KEEP RUNNING THE WHOLE TIME'); note(1916, 'JUNE 27, 1915', 'THE DEADLINE. MORE OR LESS MET'); note(1926, 'PIANOS, DRUMS, BICYCLES', 'ALL OF IT LEFT TOWN ON THIS LINE'); note(1944.5, 'SHIFT CHANGE', 'THE FACTORIES NEVER SLEEP'); note(1951, 'BICYCLES BY THE BOXCAR', 'THEIR WAREHOUSE IS RIGHT DOWN THERE'); note(1967, 'JANUARY 1967', 'TWENTY-THREE INCHES OF SNOW IN 29 HOURS');
    note(1979, 'JANUARY 1979', 'MORE SNOW. IT COSTS A MAYOR HIS JOB'); note(1984, 'THEY ARE CALLING IT HOUSE', 'IT STARTED A FEW STOPS FROM HERE'); note(1986.5, '1986: SOLD AGAIN', 'THE SOO LINE HAS IT NOW'); note(1996, 'ONE TRAIN A DAY, MAYBE', 'THE WEEDS ARE WINNING'); note(2005.5, '2003: FRIENDS OF THE TRAIL', 'NEIGHBORS WITH RAKES AND A PLAN'); note(2010, 'EVERYBODY JOGS HERE ANYWAY', 'NOBODY IS SUPPOSED TO'); note(2013.3, 'AUGUST 27, 2013', 'THEY BREAK GROUND');
    // the flag grew up on this line: two stars in 1917, a third in 1933, the fourth in 1939
    [[1917, -6.6, 'FORT DEARBORN'], [1918.4, 6.6, 'THE GREAT FIRE'], [1933, 0, 'THE WHITE CITY'], [1939, -6.6, 'CENTURY OF PROGRESS']].forEach(([yr, x]) => T.add('star', x, at(y(yr)), 1, { lift: .4 })); [[3650, 'water', 9], [3380, 'water', -9], [3160, 'water', 0], [2960, 'pizza', 6.6], [2700, 'water', 0], [2520, 'giard', -6.6], [2300, 'water', -6], [2120, 'pizza', 5], [1950, 'water', 0], [1800, 'paleta', 4]].forEach(([a, k, x]) => T.add(k, x, at(a), 1, { lift: .4 }));
    // the timetable: each train is sent out early and announces itself a few seconds before it reaches you
    const B = 'behind', M = 'meet', A = 'ahead', busy = (how, x) => trains.some(t => Math.abs(t.x - x) < 5 && (how === M ? t.dir > 0 ? t.hi > P.z - 60 : t.hi > P.z + 960 : how === B ? t.hi > P.z - (t.dir < 0 ? 60 : 280) : t.hi > P.z - 60)),
      send = (a, how, x, list, v, tell, o) => go(a, () => { const f = () => !busy(how, x) && run(P, how, x, list, v, { tell, ...o }); if (!f()) queue.push({ f, z: P.z + 1000 }); }); // one train to a track, the way the dispatcher would have it
    send(3694, B, 0, 'l73 coach coach box0', 104, ['TRAIN BEHIND YOU', 'GET OFF THE TRACK'], { at: 5.4 }); send(3514, M, -6.6, 'l73 box0 box0 hop cab', 40, ['TRAIN AHEAD, LEFT TRACK', 'KEEP RIGHT, OR THE MIDDLE']); send(3418, B, 6.6, 'l73 coach coach coach', 108, ['TRAIN BEHIND, RIGHT TRACK', 'MIDDLE, OR FAR LEFT']); send(3404, M, -6.6, 'l73 box0 hop hop cab', 36, 1);
    send(3224, B, 6.6, 'l15 box1 hop box0 box1 cab', 100, ['TRAIN BEHIND, RIGHT TRACK', 'MIDDLE, OR FAR LEFT']); send(3182, M, -6.6, 'l15 hop hop box1 hop cab', 44, ['TRAIN AHEAD, LEFT TRACK', 'KEEP RIGHT, OR THE MIDDLE'], { at: 5 }); send(3014, M, -6.6, 'l15 box1 hop box0 cab', 58, 1);
    // July 30, 1939: somebody thirteen years old is on her way to being famous. You catch up with her train from the back, and hers is the first car behind the engine
    send(2990, A, 6.6, 'l15 girl box1 hop cab', 27, 0, { girl: 1 }); send(2974, M, -6.6, 'l15 box1 reef hop cab', 36, ['TRAINS ON BOTH TRACKS', 'THREAD THE MIDDLE']);
    send(2784, B, 6.6, 'l15 box2 reef box2 box1 hop cab', 104, ['TRAIN BEHIND, RIGHT TRACK', 'MIDDLE, OR FAR LEFT']); send(2772, M, -6.6, 'l15 box1 hop hop box1 cab', 48, 1); send(2690, A, 6.6, 'l15 box2 box1 reef box2 hop cab', 24, 0); send(2682, M, -6.6, 'l15 box2 box1 hop cab', 36, ['TRAINS ON BOTH TRACKS', 'THREAD THE MIDDLE']); send(2512, M, -6.6, 'l15 hop hop hop cab', 50, ['TRAIN AHEAD, LEFT TRACK', 'KEEP RIGHT, OR THE MIDDLE']);
    send(2348, A, 6.6, 'dsl box4 box3 hop2 cab2', 22, ['THE DAILY FREIGHT', 'ALL FOUR CARS OF IT']); G.due = C.el.z > P.z + 90 ? C.el.z : 0; send(2118, B, 6.6, 'dsl hop2 box3 box4 cab2', 100, ['TRAIN BEHIND YOU', 'THE SIGNALS DO NOT WORK']);
    T.ev(1858, () => { if (!G.demo) Snd.climax(); }); T.ev(3728, () => T.cred('old')); note(1939.2, 'JULY 30, 1939', 'A GIRL RODE IN ON A FREIGHT TO BE A SINGER', 9); T.ev(1997, () => { T.say('2001: THE LAST ONE', 'NOTHING IS COMING BEHIND IT', 3, 'note'); T.snd('horn2', .5, .94); });
    // wagons at the dirt crossings, always from somebody's right, and a loader or two when the crews come
    if (!(G.test && G.test.crowd === 0)) [[1846, 1], [1812, -1], [1778, 1], [1762, -1]].forEach(([a, d]) => T.add('skid', -d * 30, at(a), d)); for (const a of [1974, 1940, 1922, 1884]) for (let i = 0; i < 4; i++) T.add('token', 0, at(a) + 12 + i * 9, 1, { lift: 2.2 + 1.2 * Math.sin((i + 1) / 5 * 3.14) });
    for (const s of C.streets) if (s.addr > 3310 && s.addr < 3710 && s.addr !== 3600 && s.addr % 100 !== 50) { const d = s.addr % 200 ? 1 : -1; T.add('wag', -d * 34, s.seg * SL, d); }
    for (const [a, x, n] of [[3560, 19, 4], [3440, -19, 5], [2890, 14.5, 4], [2740, -14.5, 5], [2420, 14.5, 4]]) for (let i = 0; i < n; i++) T.add(['ld', 'gd', 'hk', 'gd', 'ld'][i % 5], x + (i & 1) * 1.6 * Math.sign(x), at(a) + i * 7, -1, { v: 0, spot: .5, lim: 24 });
    for (let i = 0; i < 18; i++) T.add('fan', (i & 1 ? 1 : -1) * (14.3 + (i % 3) * 1.2), C.finish * SL - 60 + i * 10, 1, { v: i % 5 }); for (const [z0, x0, dx] of [[3620, 8, -2], [3400, -8, 2], [3140, 0, 0], [2900, 0, 0], [2690, 0, 0], [2560, 9, -2], [2350, 0, 0], [2180, -6, 2], [1960, -6, 2], [1840, 6, -2], [1720, 0, 1]]) for (let i = 0; i < 7; i++) T.add('token', x0 + dx * i * .9, at(z0) + i * 13, 1, { lift: .2 });
    // wet cement keeps a footprint for as long as the city stands
    for (const [a, x] of [[1786, -3], [1772, 4.4], [1758, 0]]) T.blob(at(a), x, 16, 3.6, ix('CONC', 1), ix('CONC', 0), 'cement'); T.ev(1794, () => tell('WET CEMENT', 'STEP AROUND IT. OR DO NOT', 2.6));
    T.dec(C.start * SL, 1.2, 4.6, (yy, v, cx, s, sp) => sp(yy, cx - 4.6 * s, cx + 4.6 * s, ix('CREAM', 3)));
  }

  // ---- the film it was shot on -------------------------------------------------------------------------------------------------------------
  let maskW = 0, maskH = 0, masks = {}; const seed = n => { let q = n | 0; return () => { q = q + 0x6D2B79F5 | 0; let t = Math.imul(q ^ q >>> 15, 1 | q); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  /** Which pixels each kind of print darkens, worked out once per screen size. */
  function mask(k, W, H) {
    if (W !== maskW || H !== maskH) { maskW = W; maskH = H; masks = {}; } if (masks[k]) return masks[k]; const r = seed(9 + k), a = [], b = [], ph = [0, 1, 2, 3].map(() => r() * 6.28), T = k === 0 ? [.74, 1.02, 1.24] : k === 1 ? [1.02, 1.22, 9] : [1.22, 9, 9];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const u = (x + .5) / W * 2 - 1, v = (y + .5) / H * 2 - 1, n = Math.sin(x * .05 + ph[0]) * .02 + Math.sin(y * .037 + ph[1]) * .03 + (((x ^ y) & 1) ? .035 : 0) + r() * .03, d = Math.pow(Math.abs(u), 2.6) * .78 + Math.pow(Math.abs(v), 3) * .70 + n; if (d > T[1]) b.push(y * W + x); else if (d > T[0]) a.push(y * W + x); }
    return masks[k] = [Int32Array.from(a), Int32Array.from(b)];
  }
  function film(G) {
    const e = G.stage, W = Gfx.W, H = Gfx.H, fb = Gfx.fb, t = G.T; if (e > 3) return; if (e < 3 || e === 3) { const [a, b] = mask(e, W, H); for (let i = 0, n = a.length; i < n; i++) { const q = a[i], c = fb[q]; fb[q] = (((c >>> 1) & 0x7f7f7f) + ((c >>> 2) & 0x3f3f3f) | 0xff000000) >>> 0; } for (let i = 0, n = b.length; i < n; i++) { const q = b[i]; fb[q] = ((fb[q] >>> 1) & 0x7f7f7f | 0xff000000) >>> 0; } }
    if (e < 2) { const f = t * 12 | 0, r = seed(f * 31 + e); if (r() < (e ? .25 : .6)) { const x = r() * W | 0, y0 = r() * H * .5 | 0, l = H * (.3 + r() * .7) | 0; for (let y = y0; y < Math.min(H, y0 + l); y++) if ((y * 7 + f) % 11) Gfx.add(y * W + x, 34, 30, 22); } for (let i = 0; i < (e ? 3 : 7); i++) { const x = r() * W | 0, y = r() * H | 0, c = r() < .5 ? 0xff2a3a4a : 0xffd8ecf8; Gfx.px(x, y, c); if (r() < .4) Gfx.px(x + 1, y + (r() * 2 | 0), c); } if (!G.calm && e === 0 && r() < .12) for (let i = 0; i < W * H; i += 1) if ((i * 7 + f) % 3 === 0) Gfx.add(i, 6, 5, 3); }
    if (e === 3) { const w = Math.round(Math.min(W * .16, 60)); for (let y = 0; y < H; y++) { const k = .5 + .5 * Math.sin(y * .011 + 1.4), n = w * k | 0; for (let x = 0; x < n; x++) if (((x * 3 + y) & 3) < 4 - (x / n * 4 | 0)) Gfx.add(y * W + W - 1 - x, 46, 20, 4); } }
  }
  // ---- remembering it for the replay ----------------------------------------------------------------------------------------------------------
  const snap = () => trains.map(t => [t, t.z]), show = L => { const was = trains.slice(); trains.length = 0; if (L) for (const [t, z] of L) { const o = { ...t, z }; span(o); trains.push(o); } const keep = puffs.splice(0); return () => { trains.length = 0; trains.push(...was); puffs.push(...keep); }; };

  Object.assign(Course.ROUTES, { R: { dir: 'E', name: 'The old line', line: '1873 to 2015, when this was a railroad', a: 3740, b: 1622, make, pack: 'rail', extra: 1, card: ['THE OLD LINE', 'RUN FROM THE FIRST TRAIN IN 1873 TO THE RIBBON IN 2015. MIND THE FREIGHT.', '1873', 'ONE TUNE, FIVE BANDS, 142 YEARS'], spot: a => String(yearAt(a)), won: ['142 YEARS!', 'FROM THE FIRST TRAIN TO THE RIBBON'], head: 'ALL OF THIS HAPPENED', tale: 'TRACKS DOWN A CITY STREET IN 1873. UP ON THE EMBANKMENT BY 1915. THE LAST FREIGHT IN 2001. THEN NEIGHBORS ASKED FOR A PARK, AND ON JUNE 6, 2015 THEY GOT ONE.', marks: [0, 1, 2, 3, 4, 7].map(i => [String(YEARS[i][1] | 0), YEARS[i][0]]) } });
  return { STAGES, SAY, yearAt, addrOf, trains, puffs, run, CAR, kindAt, CURVES, HILLS, RULES, get alert() { return alert; } };
})();
