'use strict';
// Draws the trail. Everything goes back to front, one segment at a time: street level,
// buildings, the deck, then whatever stands on the deck, so hills and railings hide what they should.
const World = (() => {
  const { S, ix, hex, lerp, clamp, mix3, NF } = Gfx, D = 122, NEAR = 3.2;
  let C = null, W = 0, H = 0, fb = null;
  const pz = new Float32Array(D + 3), px = new Float32Array(D + 3), py = new Float32Array(D + 3), pg = new Float32Array(D + 3), ps = new Float32Array(D + 3), po = new Float32Array(D + 3);

  // ---- light and season ------------------------------------------------------------
  const LIGHTS = {
    dawn:   { sky: ['#3a4a8c', '#6a5aa4', '#b46aa0', '#f08a7c', '#ffb870', '#ffe09a'], amb: [1.0, .88, .86], add: [16, 6, 14], haze: [250, 186, 150], thick: .74, night: .30, sat: 1.05, far: .52, cloud: ['#ffd8b0', '#f4a08c', '#b0709c'], cover: 5, kind: 'streak', sun: [.18, .20, 11, '#fff2b8', '#ffb060'], glow: [90, 50, 20] },
    noon:   { sky: ['#1458c8', '#1e74dc', '#3492ea', '#5cb0f4', '#94d0fa', '#d0ecfc'], amb: [1.04, 1.03, .98], add: [0, 0, 0], haze: [186, 222, 244], thick: .66, night: 0, sat: 1.14, far: .40, cloud: ['#ffffff', '#e4f0fa', '#a8c8e4'], cover: 9, kind: 'cumulus' },
    gold:   { sky: ['#3a6cb4', '#5a8cc4', '#8caccc', '#d0bc9c', '#f4c070', '#ffdc8c'], amb: [1.10, .97, .78], add: [10, 4, 0], haze: [246, 206, 140], thick: .68, night: .06, sat: 1.14, far: .48, cloud: ['#fff4d4', '#f8cc90', '#c89474'], cover: 6, kind: 'cumulus', sun: [.80, .28, 12, '#fffbe0', '#ffd070'], glow: [70, 50, 10] },
    frost:  { sky: ['#16204c', '#24346c', '#3a4c8c', '#6468a4', '#a484b0', '#e4a8a8'], amb: [.80, .85, 1.02], add: [6, 6, 14], haze: [140, 142, 186], thick: .80, night: .78, sat: .92, far: .56, cloud: ['#8c8cb8', '#5c6498', '#3a4478'], cover: 7, kind: 'streak', stars: .4 },
    night:  { sky: ['#070a20', '#0c1230', '#161c46', '#2a2860', '#4a3474', '#7c4a78'], amb: [.98, .92, .98], add: [2, 2, 10], haze: [26, 24, 62], thick: 1, night: 1, sat: 1.05, far: .34, cloud: ['#3a3468', '#262650', '#181a3c'], cover: 4, kind: 'streak', stars: 1, lamps: 1, moon: [.24, .26, 9] },
    storm:  { sky: ['#1c2a30', '#28383c', '#384c4a', '#506458', '#74806a', '#98a07c'], amb: [.76, .84, .80], add: [0, 4, 4], haze: [128, 142, 122], thick: .92, night: .42, sat: .86, far: .62, cloud: ['#56666a', '#3a4a50', '#26343a'], cover: 16, kind: 'cumulus', rain: 1 },
    crisp:  { sky: ['#1c60c0', '#2c7cd0', '#4a98dc', '#78b6e6', '#aed4ee', '#e4ecec'], amb: [1.04, 1.0, .94], add: [2, 0, 0], haze: [206, 222, 226], thick: .62, night: 0, sat: 1.12, far: .40, cloud: ['#ffffff', '#ecf0f4', '#b4c4d4'], cover: 8, kind: 'cumulus' },
    polar:  { sky: ['#5c8cbc', '#78a6cc', '#98bcd8', '#b8d0e2', '#d6e2ea', '#f2f4f2'], amb: [.98, 1.03, 1.12], add: [4, 8, 14], haze: [222, 232, 242], thick: .92, night: .10, sat: .84, far: .62, cloud: ['#ffffff', '#e6eef4', '#c0d0e0'], cover: 10, kind: 'streak', sun: [.70, .30, 10, '#ffffff', '#f4f0d8'] },
    sunset: { sky: ['#1e1c50', '#4a2a70', '#8c3478', '#d44a64', '#f88448', '#ffc85c'], amb: [1.05, .84, .76], add: [12, 2, 8], haze: [244, 134, 90], thick: .76, night: .46, sat: 1.12, far: .58, cloud: ['#ffc080', '#e8606c', '#7c3474'], cover: 8, kind: 'streak', sun: [.5, .20, 34, '#fff4b0', '#ff9840'], glow: [110, 50, 10] },
  };
  const SEASON = {
    spring: { LEAFA: ['#1c4a2a', '#327436', '#549c3c', '#80c048', '#b2de62', '#e0f29c'], LEAFB: ['#3a5c24', '#62882e', '#92b440', '#bcd85a', '#dcf08a', '#f6fcbc'], GRASS: ['#24441f', '#3c6e2a', '#5c9836', '#86be48', '#b8dc62', '#e6f496'], MULCH: ['#2e1f1c', '#4a3228', '#684a38', '#84644a', '#a88862'] },
    summer: {},
    fall: { LEAFA: ['#3e0c16', '#701420', '#aa2424', '#de4a24', '#f8802e', '#ffbe54'], LEAFB: ['#5c3408', '#96620c', '#cc9014', '#f0b824', '#fede50', '#fff6a4'], GRASS: ['#4a3a1c', '#74602a', '#a0863c', '#c8ac54', '#e4cc78', '#f6e8a8'], MULCH: ['#34201c', '#543228', '#784a34', '#9a6440', '#c08850'] },
    winter: { GRASS: ['#5a5648', '#7c7864', '#a09c88', '#c4c2b4', '#e0e0d8', '#f6f6f2'], CONC: ['#565c6a', '#6c7382', '#808794', '#929aa6', '#a2aab4', '#bcc4cc'], RUBR: ['#24425e', '#345c80', '#4a769a', '#6494b4', '#94bad2', '#d0e4ee'] },
  };
  // Everybody on the trail wears one of these. Skin runs through six tones, l o m b d e from fair to deep, in about the proportions of the city itself:
  // roughly a third Black, a third Latino, a third white, and one in fourteen Asian.
  const COSTUMES = [ // skin, hair, shirt, shorts, shoes, accents, fur
    ['l', 'br', 'red', 'navy', 'org', 'teal', 'gray'], ['m', 'bk', 'blue', 'white', 'lime', 'yel', 'black'], ['d', 'bk', 'yel', 'black', 'pink', 'org', 'red'], ['l', 'bl', 'teal', 'black', 'white', 'pink', 'blue'], ['o', 'bk', 'pink', 'gray', 'blue', 'white', 'lime'], ['e', 'bk', 'lime', 'navy', 'red', 'purp', 'white'],
    ['l', 'rd', 'navy', 'tan', 'white', 'red', 'org'], ['b', 'gy', 'org', 'tan', 'black', 'tan', 'gray'], ['o', 'bk', 'black', 'black', 'red', 'black', 'red'], ['d', 'bk', 'white', 'red', 'blue', 'blue', 'yel'], ['m', 'bk', 'purp', 'black', 'teal', 'lime', 'pink'], ['l', 'gy', 'gray', 'navy', 'gray', 'navy', 'tan'],
    ['b', 'bk', 'teal', 'tan', 'white', 'yel', 'org'], ['e', 'bk', 'org', 'navy', 'white', 'teal', 'blue'], ['m', 'br', 'green', 'tan', 'org', 'cream', 'navy'], ['d', 'dk', 'purp', 'gray', 'lime', 'pink', 'teal'], ['o', 'bk', 'white', 'navy', 'red', 'blue', 'white'], ['b', 'bk', 'red', 'black', 'white', 'lime', 'gray'],
    ['l', 'br', 'blue', 'tan', 'teal', 'org', 'black'], ['e', 'gy', 'navy', 'gray', 'white', 'red', 'cream'], ['m', 'gy', 'cream', 'navy', 'black', 'purp', 'red'], ['d', 'bk', 'pink', 'black', 'yel', 'white', 'purp'],
    ['l', 'dk', 'org', 'gray', 'white', 'blue', 'pink'], ['l', 'bl', 'white', 'navy', 'pink', 'lime', 'teal'], ['l', 'br', 'green', 'black', 'gray', 'org', 'yel'], ['l', 'gy', 'purp', 'navy', 'white', 'cream', 'blue'],
  ];
  const SW = {
    l: ['#7a3a31', '#c0745a', '#e9a684', '#ffd3b3'], o: ['#6a3424', '#ae6c48', '#d99c6c', '#f8ca9a'], m: ['#5a2c1c', '#96583a', '#c4825a', '#e8b084'], b: ['#43201a', '#744330', '#a4694c', '#cf966e'], d: ['#2e1714', '#57301f', '#834d31', '#b07450'], e: ['#1f1010', '#3e221a', '#623c2a', '#8e5d42'],
    br: ['#2a1622', '#57303a', '#8a5148', '#c08a5e'], bk: ['#14101c', '#262030', '#403648', '#6a5c70'], bl: ['#7a4c1c', '#b88434', '#e8bc58', '#fff0a0'], rd: ['#5a1a14', '#9a3a1c', '#d46430', '#f8a060'], dk: ['#1e1018', '#402030', '#7c3a38', '#c87848'], gy: ['#54545e', '#84848e', '#b4b4ba', '#e4e4e4'],
    red: ['#6d1030', '#b81d3a', '#ea3b48', '#ff8078'], blue: ['#16286c', '#2850b4', '#4488ec', '#94c4ff'], yel: ['#8a5408', '#d49414', '#fccc30', '#fff290'], teal: ['#0c4450', '#14787c', '#2cb8ac', '#98f0d4'], pink: ['#7c1458', '#c82c88', '#fc5cac', '#ffb4dc'], lime: ['#2c5a10', '#5c9a1c', '#9cd830', '#dcfc88'],
    navy: ['#14173a', '#232b5e', '#35448c', '#5670bd'], org: ['#7a2c0c', '#c85814', '#fc8c28', '#ffcc78'], black: ['#14121c', '#26242e', '#3e3c48', '#646270'], white: ['#8a8c9c', '#b8bcc8', '#dee0e6', '#ffffff'], purp: ['#34205c', '#5c3a94', '#9064c8', '#ccaaf4'], gray: ['#3a3f4c', '#666c7c', '#98a0b0', '#d0d6e0'], tan: ['#64462c', '#987048', '#c8a070', '#ecd0a4'],
    brick: ['#3e1410', '#74281c', '#a44430', '#cc7454'], denim: ['#1a2440', '#2e4468', '#4a6a94', '#86a4c4'], straw: ['#6a5020', '#a8843c', '#d8b864', '#f4e09c'], khaki: ['#4a4026', '#7c6c42', '#aa9866', '#d6c898'], choc: ['#2a1810', '#4e3020', '#785038', '#a67c58'], sage: ['#2c3a2a', '#4e6248', '#7a8e6c', '#acbc98'], rose: ['#5c2434', '#96485c', '#c87c88', '#ecb4b4'], // work clothes and Sunday best, before zippers
    coyote: ['#4c4038', '#84725c', '#b8a484', '#e4d6b8'], cream: ['#8a6c4c', '#c4a074', '#ecd0a0', '#fff0d0'], frblk: ['#16141e', '#2c2a36', '#4a4858', '#787688'], green: ['#123c24', '#246c34', '#48a844', '#a0e070'], share: ['#1c5a7c', '#2c90b8', '#58c4e8', '#b4ecff'],
  };
  const suit = (sk, ha, sh, sr, so, ac, a2, fu) => Gfx.over({ SKIN: SW[sk], HAIR: SW[ha], SHIRT: SW[sh], SHORTS: SW[sr], SHOE: SW[so], ACC: SW[ac], ACC2: SW[a2], FUR: SW[fu || 'org'] });
  const DOGFUR = ['org', 'cream', 'frblk', 'tan', 'gray', 'white'];
  const cosOver = COSTUMES.map((c, i) => suit(...c, DOGFUR[i % 6]));
  const OLD = [ // the same people, a century or so earlier
    ['l', 'br', 'white', 'choc', 'black', 'choc', 'black'], ['m', 'bk', 'straw', 'denim', 'black', 'khaki', 'choc'], ['d', 'bk', 'white', 'black', 'choc', 'black', 'brick'], ['o', 'bk', 'denim', 'choc', 'black', 'black', 'gray'], ['l', 'rd', 'cream', 'gray', 'black', 'gray', 'choc'], ['e', 'bk', 'khaki', 'denim', 'black', 'choc', 'denim'],
    ['b', 'bk', 'white', 'denim', 'black', 'straw', 'black'], ['l', 'bl', 'rose', 'cream', 'choc', 'white', 'rose'], ['m', 'gy', 'gray', 'black', 'black', 'black', 'choc'], ['d', 'bk', 'cream', 'choc', 'black', 'denim', 'sage'], ['l', 'br', 'sage', 'black', 'black', 'straw', 'cream'], ['o', 'bk', 'brick', 'khaki', 'black', 'khaki', 'black'], ['m', 'bk', 'white', 'rose', 'black', 'rose', 'white'], ['e', 'gy', 'white', 'gray', 'black', 'white', 'denim'],
  ], oldOver = OLD.map(c => suit(...c, 'choc'));
  const SPECIAL = { cow: suit('l', 'br', 'red', 'navy', 'org', 'teal', 'gray', 'frblk'), coyote: suit('l', 'br', 'red', 'navy', 'org', 'red', 'coyote'), trex: suit('l', 'br', 'red', 'navy', 'org', 'teal', 'gray', 'green'), critter: suit('l', 'br', 'red', 'navy', 'org', 'teal', 'gray', 'tan'), palet: suit('m', 'bk', 'white', 'navy', 'black', 'org', 'gray') };
  const shareOver = [['m', 'bk', 'org', 'navy', 'white', 'white'], ['d', 'bk', 'white', 'black', 'red', 'yel'], ['l', 'br', 'teal', 'tan', 'black', 'red'], ['b', 'bk', 'pink', 'gray', 'white', 'black'], ['o', 'bk', 'lime', 'navy', 'org', 'purp'], ['e', 'bk', 'yel', 'black', 'blue', 'white']].map(c => suit(...c, 'share')), sharePal = shareOver.map(() => Gfx.newPal()); // whoever borrowed one today
  const RUNNERS = [ // Paulina (1700 W), Francisco (2900 W), Oakley (2300 W) and Honore (1832 W), named for streets the trail crosses
    { id: 'pau', name: 'PAULINA', addr: '1700 W', kits: [suit('m', 'bk', 'red', 'navy', 'yel', 'yel', 'gray'), suit('l', 'rd', 'teal', 'black', 'pink', 'white', 'gray'), suit('d', 'bk', 'yel', 'purp', 'white', 'pink', 'gray')] },
    { id: 'fra', name: 'FRANCISCO', addr: '2900 W', kits: [suit('m', 'bk', 'blue', 'white', 'red', 'red', 'gray'), suit('d', 'bk', 'org', 'black', 'lime', 'white', 'gray'), suit('l', 'bl', 'lime', 'navy', 'org', 'navy', 'gray')] },
    { id: 'oak', name: 'OAKLEY', addr: '2300 W', bike: 1, kits: [suit('m', 'bk', 'white', 'tan', 'br', 'yel', 'share'), suit('d', 'bk', 'pink', 'navy', 'black', 'lime', 'share'), suit('l', 'rd', 'navy', 'gray', 'br', 'org', 'share')] }, // on a borrowed light-blue bike, late for something
    { id: 'hon', name: 'HONORE', addr: '1832 W', kits: [suit('d', 'bk', 'yel', 'navy', 'red', 'red', 'gray'), suit('e', 'bk', 'pink', 'black', 'white', 'yel', 'gray'), suit('b', 'dk', 'teal', 'purp', 'org', 'org', 'gray')] },
  ];
  let kit = RUNNERS[0].kits[0];

  // ---- palettes -----------------------------------------------------------------------
  const stagePal = [], cosPal = cosOver.map(() => Gfx.newPal()), oldPal = oldOver.map(() => Gfx.newPal()), spPal = {}, runPal = Gfx.newPal(), skyPal = Gfx.newPal(), nearPal = Gfx.newPal();
  for (const k in SPECIAL) spPal[k] = Gfx.newPal();
  const seasOver = {}; for (const k in SEASON) seasOver[k] = Gfx.over(SEASON[k]);
  /** Once a year the river goes green, and so does the rubber. */
  function dyeRubber() { const g = Gfx.over({ RUBR: ['#0c4a24', '#14703a', '#1f9048', '#3cb45c', '#74d484', '#c0f4c0'] }); for (const k in SEASON) Object.assign(seasOver[k], g); }
  let L = null, dark = 0, skyRows = null, clouds = [], stars = [], cloudPal = null, flash = 0;
  const blendL = (a, b, t) => ({ sky: a.sky.map((c, i) => mix3(hex(c), hex(b.sky[i]), t)), amb: mix3(a.amb, b.amb, t), add: mix3(a.add, b.add, t), haze: mix3(a.haze, b.haze, t), thick: lerp(a.thick, b.thick, t), night: lerp(a.night, b.night, t), sat: lerp(a.sat, b.sat, t), far: lerp(a.far, b.far, t), cloud: a.cloud.map((c, i) => mix3(hex(c), hex(b.cloud[i]), t)), a, b, t });
  let palKey = '';
  /** Light the scene for stage k, blended t of the way from the stage before it. */
  function setLight(k, t, force) {
    const st = C.stages, cur = LIGHTS[st[k].light], prev = LIGHTS[st[Math.max(0, k - 1)].light], key = k + ':' + Math.round(t * 24); if (key === palKey && !force) return; palKey = key;
    L = blendL(prev, cur, t); dark = clamp((L.night - .5) * 2, 0, 1) * (cur.lamps || prev.lamps ? 1 : 0); if (!cur.lamps) dark *= 1 - t; if (cur.lamps && !prev.lamps) dark = t;
    for (const i of [k - 1, k, k + 1]) if (st[i]) { const o = seasOver[st[i].season]; const P = stagePal[i] || (stagePal[i] = { lit: Gfx.newPal(), sh: Gfx.newPal(), dp: Gfx.newPal() }); Gfx.palette(P.lit, L, o, 1); Gfx.palette(P.sh, L, o, .74); Gfx.palette(P.dp, L, o, .84); }
    cosPal.forEach((p, i) => Gfx.palette(p, L, cosOver[i], 1.02, .8)); if (C.old) oldPal.forEach((p, i) => Gfx.palette(p, L, oldOver[i], 1.02, .8)); for (const n in SPECIAL) Gfx.palette(spPal[n], L, SPECIAL[n], 1.02, .8); sharePal.forEach((p, i) => Gfx.palette(p, L, shareOver[i], 1.02, .8)); Gfx.palette(runPal, L, kit, 1.05, .5);
    Gfx.palette(skyPal, { ...L, thick: L.far }, seasOver[st[k].season], .94); Gfx.palette(nearPal, { ...L, thick: L.far * .62 }, seasOver[st[k].season], .86);
    cloudPal = L.cloud.map(Gfx.pack); buildSky();
  }
  function setKit(r, v) { kit = RUNNERS[r].kits[v]; palKey = ''; starKey = '-'; }
  // Somebody on a High wears every color there is, one after another: shirt, shorts, shoes and trim. Always lit as if from in front.
  const STAR = [['pink', 'yel', 'lime'], ['org', 'teal', 'pink'], ['yel', 'purp', 'org'], ['lime', 'pink', 'yel'], ['teal', 'org', 'purp'], ['purp', 'lime', 'teal']], starPal = STAR.map(() => Gfx.newPal()); let starKey = '-';
  function star(i) { const k = palKey + kit.id; if (starKey !== k) { starKey = k; const q = { ...L, amb: L.amb.map(v => Math.max(1.06, v)), sat: 1.2, night: 0 }; STAR.forEach(([a, b, c], n) => Gfx.palette(starPal[n], q, Object.assign([], kit, Gfx.over({ SHIRT: SW[a], SHORTS: SW[b], SHOE: SW[c], ACC: SW[c] })), 1.1, .15)); } return starPal[i % 6]; }

  // ---- sky ---------------------------------------------------------------------------------
  const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  let skyH = 0;
  function buildSky() { // four-colour repeating pattern per row gives an ordered dither for free
    const n = skyH = Math.max(40, Math.round(H * .62)); skyRows = new Uint32Array(n * 4);
    for (let y = 0; y < n; y++) { const f = clamp(1 - (n - 1 - y) / (Math.max(150, H * .42)), 0, .9999) * 5, k = f | 0, t = f - k; for (let x = 0; x < 4; x++) { const th = (BAY[(y & 3) * 4 + x] + .5) / 16, q = Math.floor(t * 4 + th) / 4; skyRows[y * 4 + x] = Gfx.pack(mix3(L.sky[k], L.sky[Math.min(5, k + 1)], Math.min(1, q))); } }
  }
  function makeCloud(r, w, h, streak) { // puffs with a lit top and a flat, shaded base
    const a = new Uint8Array(w * h), n = streak ? 5 : 4 + r() * 5 | 0, P = [];
    for (let i = 0; i < n; i++) { const t = (i + .5) / n; P.push(streak ? [w * (.12 + .76 * r()), h * (.3 + .5 * r()), w * (.10 + .20 * r()), h * (.10 + .14 * r())] : [w * (.14 + .72 * t), h * (.72 - .36 * Math.sin(t * 3.1) * (.6 + .6 * r())), h * (.24 + .22 * r()), h * (.24 + .18 * r())]); }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let m = -1; for (const [cx, cy, rx, ry] of P) { const dx = (x - cx) / rx, dy = (y - cy) / ry, q = 1 - dx * dx - dy * dy; if (q > 0) m = Math.max(m, -dy * .8 - dx * .35 + (((x ^ y) & 1) ? .10 : 0)); } if (m > -1 && y < h * .94) a[y * w + x] = m > .34 ? 1 : m > -.22 ? 2 : 3; }
    return { w, h, a };
  }
  function initSky(seed) {
    let s = seed; const r = () => { s = Math.imul(s ^ s >>> 15, 1 | s); s ^= s + Math.imul(s ^ s >>> 7, 61 | s); return ((s ^ s >>> 14) >>> 0) / 4294967296; };
    clouds = { cumulus: [], streak: [] }; for (let i = 0; i < 16; i++) { const f = r(), h = 12 + f * 26 | 0; clouds.cumulus.push({ c: makeCloud(r, h * (2.2 + r()) | 0, h), x: r() * 1100, y: .06 + .74 * (1 - f) * (.4 + .6 * r()), v: .4 + f }); clouds.streak.push({ c: makeCloud(r, 60 + r() * 110 | 0, 6 + r() * 10 | 0, 1), x: r() * 1100, y: .10 + r() * .72, v: .3 + r() * .5 }); }
    stars = []; for (let i = 0; i < 70; i++) stars.push([r() * 1024 | 0, r() * r() * .8, r()]);
  }
  function drawCloud(q, x, y, half) { const { w, h, a } = q.c; x = Math.round(x); y = Math.round(y); for (let j = 0; j < h; j++) { const yy = y + j; if (yy < 0 || yy >= H) continue; for (let i = 0; i < w; i++) { const k = a[j * w + i]; if (!k) continue; const xx = x + i; if (xx < 0 || xx >= W) continue; if (half && ((xx + yy) & 1)) continue; fb[yy * W + xx] = cloudPal[k - 1]; } } }
  function strip(sp, shift, y, lut, low = 0) { // horizontally wrapping background layer, hazier towards its foot
    const w = sp.w, y0 = Math.round(y - sp.h); let u0 = Math.round(w / 2 - W / 2 + shift) % w; if (u0 < 0) u0 += w;
    for (let j = 0; j < sp.h; j++) { const yy = y0 + j; if (yy < 0 || yy >= H) continue; const o = sp.o + j * sp.pw, g = clamp(1 - (sp.h - j) / 74, 0, 1) * low, lo = (g | 0) * 256, l2 = Math.min(NF - 1, (g | 0) + 1) * 256, fr = g - (g | 0) > .5 ? 1 : 0; let u = u0, d = yy * W; for (let x = 0; x < W; x++, d++) { const c = sp.src[o + u]; if (c) fb[d] = lut[(fr && ((x + yy) & 1) ? l2 : lo) + c]; if (++u === w) u = 0; } }
  }
  const city = (sp, shift, y, lut, low) => High.now.k && !High.now.calm ? High.dance(fb, W, H, sp, shift, y, lut, low, NF) : strip(sp, shift, y, lut, low); // on a High it dances
  const fire = []; // fireworks over the skyline
  function background(cam, time) {
    const hy = Math.round(cam.hy), n = skyH, off = cam.off | 0; const top = hy - n; // off: layers a bench has switched off. 1 sky, 2 stars, sun and moon, 4 clouds, 8 skyline, 16 near rooftops
    if (off & 1) fb.fill(0xff3a2f2b, 0, Math.max(0, Math.min(H, hy + 3)) * W); else for (let y = 0; y < Math.min(H, hy + 3); y++) { const r = clamp(y - top, 0, n - 1) * 4, a = skyRows[r], b = skyRows[r + 1], c = skyRows[r + 2], e = skyRows[r + 3]; for (let i = y * W, k = i + W; i < k; i += 4) { fb[i] = a; fb[i + 1] = b; fb[i + 2] = c; fb[i + 3] = e; } }
    if (High.now.k && !(off & 1)) High.rays(fb, W, H, hy, cam.cx);
    const sh = cam.sky, th = cam.turn || 0, A = L.a, B = L.b, t = L.t, st = (A.stars || 0) * (1 - t) + (B.stars || 0) * t; // th: how far round the camera has swung, when it is free to
    if (st > .05 && !(off & 2)) for (const [x, y, v] of stars) { if (v > st) continue; const xx = ((x - sh * .5 - th) % 1024 + 1024) % 1024, yy = y * hy | 0; if (xx < W && yy >= 0 && yy < H && (v * 31 + time * 1.3) % 5 > .3) fb[yy * W + (xx | 0)] = v < .12 ? 0xffffffff : 0xffc8b4a8; }
    const tw = ((th + 512) % 1024 + 1024) % 1024 - 512, one = (Q, a) => { if (a < .02) return;
      if (Q.sun) { const [sx, sy, r, c1, c2] = Q.sun, x = W * sx - sh * .55 - tw + (cam.sunX || 0), y = hy - Math.max(60, cam.hz || hy * .8) * sy + (cam.sunY || 0); if (Q.glow) Gfx.glow(x, y, r * 5.5, Q.glow, a); disc(x, y, r, Gfx.pack(hex(c2))); disc(x, y, r - 2, Gfx.pack(hex(c1))); }
      if (Q.moon) { const [sx, sy, r] = Q.moon, x = W * sx - sh * .55 - tw, y = hy * sy; Gfx.glow(x, y, r * 4, [50, 60, 110], a); disc(x, y, r, 0xffc0dcf0); disc(x - 1, y - 1, r - 2, 0xffe4f8ff); disc(x + 2, y + 2, 2, 0xffc0dcf0); disc(x - 3, y - 2, 1.6, 0xffc0dcf0); }
    };
    if (!(off & 2)) { one(A, t < .5 ? 1 - 2 * t : 0); one(B, t >= .5 ? 2 * t - 1 : 0); }
    const cl = (Q, a) => { const list = clouds[Q.kind]; for (let i = 0; i < Q.cover && i < 16; i++) { const q = list[i], w = 1100 + q.c.w; let x = ((q.x - sh * (.35 + .3 * q.v) - th - time * q.v * 1.2) % w + w) % w - q.c.w; if (W > 700) x *= W / 700; drawCloud(q, x, hy * q.y * .92, a < 1); } };
    if (off & 4) void 0; else if (A.kind === B.kind && t > 0) cl(B, 1); else { if (t < .5) cl(A, t > .25 ? .5 : 1); else cl(B, t < .75 ? .5 : 1); }
    if (flock >= 0) drawFlock(hy);
    const Q = C.sky || 'sky'; if (C.behind && !(off & 8)) C.behind(hy, sh, time); if (off & 8) void 0; else if (C.far) { for (const [n, f, off, sink] of C.far(cam.stage, L.t)) if (sink < 1 && S[n]) city(S[n][Math.min(S[n].length - 1, f)][0], sh + off, hy + 3 + sink * 120, skyPal, 9); } else { if (cam.sink < 1) city(S[Q][Math.min(S[Q].length - 1, cam.sk | 0)][0], sh + th, hy + 3 + (cam.sink || 0) * 120, skyPal, 9); if (cam.sink2 < 1) city(S[Q][Math.min(S[Q].length - 1, cam.sk | 0)][0], sh + th + 512, hy + 3 + cam.sink2 * 120, skyPal, 9); } if (C.beyond && !(off & 8)) C.beyond(hy, sh, time); if (!(off & 16) && (!C.bare || !C.bare[cam.stage])) strip(S[C.near || 'skynear'][0][0], sh * 1.9 + 300 + th, hy + 5, nearPal); for (const f of fire) drawFirework(f, hy, sh);
    const g = Gfx.pack([L.haze[0] * .8 + 10, L.haze[1] * .8 + 10, L.haze[2] * .8 + 10]); if (hy + 3 < H) for (let y = Math.max(0, hy + 3); y < Math.min(H, hy + 14); y++) fb.fill(nearPal[256 * 9 + (C.sea && C.sea[cam.stage] ? ix('WATR', 2) : ix('LEAFA', 1))], y * W, y * W + W); void g;
    if (flash > 0) { for (let i = 0, e = Math.min(H, hy + 2) * W; i < e; i++) Gfx.add(i, flash * 62 | 0, flash * 68 | 0, flash * 74 | 0); }
  }
  function disc(x, y, r, c) { for (let j = Math.max(0, Math.ceil(y - r)); j <= Math.min(H - 1, y + r); j++) { const w = Math.sqrt(Math.max(0, r * r - (j - y) * (j - y))), a = Math.max(0, Math.round(x - w)), b = Math.min(W, Math.round(x + w)); if (a < b) fb.fill(c, j * W + a, j * W + b); } }
  // a skein of geese across the evening sun, for anyone who runs all the way west
  let flock = -1; const WING = [['#.....#', '.#...#.', '..###..'], ['.......', '##...##', '..###..'], ['.......', '.#####.', '#..#..#'], ['.......', '##...##', '..###..']];
  function drawFlock(hy) { const q = flock * 34 - 30, c = 0xff3c1c34; for (let i = 0; i < 13; i++) { const r = (i + 1) >> 1, side = i & 1 ? 1 : -1, x = q - r * 11 + Math.sin(flock * 1.3 + i) * 1.5, y = hy * .74 - flock * 5 + side * r * 4.6 + Math.sin(flock * 2 + i * 1.7) * 1.2, w = WING[(flock * 7 + i * .8 | 0) & 3]; for (let j = 0; j < 3; j++) for (let k = 0; k < 7; k++) if (w[j][k] === '#') Gfx.px(x + k - 3, y + j, c); } if (q > W + 90) flock = -1; }
  const FC = ['#ff4a6a', '#ffd84a', '#5ae0ff', '#ffffff', '#ff8ad0', '#8aff9a'].map(hex);
  function launch(x, y, c) { fire.push({ x, y, t: 0, c: c ?? Math.random() * 6 | 0, n: 42 + Math.random() * 30 | 0, r: 44 + Math.random() * 34, s: Math.random() * 7 }); if (fire.length > 9) fire.shift(); }
  function drawFirework(f, hy, sh) {
    const X = W / 2 + f.x * W * .5 - sh * .3, Y = hy * f.y; if (f.t < .45) { const q = f.t / .45, y = lerp(hy - 10, Y, 1 - (1 - q) * (1 - q)); Gfx.rect(X, y, 1, 3, 0xffa0e0ff); return; }
    const t = f.t - .45, a = Math.max(0, 1 - t / 1.8); if (a <= 0) return; const c = FC[f.c], c2 = FC[(f.c + 2) % 6]; if (t < .18) Gfx.glow(X, Y, f.r * 1.7, c, .9);
    const R = q => f.r * 1.15 * (1 - Math.exp(-q * 3.2)); for (let i = 0; i < f.n; i++) { const an = i * 6.2832 / f.n * 3 + f.s, k3 = i % 3, kr = k3 === 0 ? 1 : k3 === 1 ? .74 : .46, col = k3 === 1 ? c2 : c, ca = Math.cos(an), sa = Math.sin(an) * .94; for (let j = 0; j < 7; j++) { const q = t - j * .035; if (q < 0) break; const r = R(q) * kr, x = X + ca * r, y = Y + sa * r + q * q * 10, k = a * (1 - j * .13) * (j ? 1 : .8 + .3 * Math.sin(i * 7 + t * 34)); if (k <= .04) break; Gfx.px(x, y, Gfx.pack(j === 0 && a > .35 ? [col[0] * .5 + 128, col[1] * .5 + 128, col[2] * .5 + 128] : [col[0] * k + 26 * (1 - k), col[1] * k + 22 * (1 - k), col[2] * k + 58 * (1 - k)])); if (j < 2 && a > .55) Gfx.px(x + 1, y, Gfx.pack([col[0] * k, col[1] * k, col[2] * k])); } }
  }

  // ---- ground textures: 128 x 128 tiles, 8 texels per foot, with halved versions for distance ----
  const TX = {};
  function initTex() {
    let s = 1909; const r = () => { s = Math.imul(s ^ s >>> 15, 1 | s); s ^= s + Math.imul(s ^ s >>> 7, 61 | s); return ((s ^ s >>> 14) >>> 0) / 4294967296; };
    const tile = f => { const a = new Uint8Array(16384); f(a, (x, y, c) => { a[(y & 127) * 128 + (x & 127)] = c; }); const m = [a]; for (let k = 1; k < 5; k++) { const p = m[k - 1], w = 128 >> k, b = new Uint8Array(w * w); for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { const q = [p[2 * y * 2 * w + 2 * x], p[2 * y * 2 * w + 2 * x + 1], p[(2 * y + 1) * 2 * w + 2 * x], p[(2 * y + 1) * 2 * w + 2 * x + 1]].sort((i, j) => i - j); b[y * w + x] = q[(x + y) & 1 ? 1 : 2]; } m.push(b); } return m; };
    // grain runs along the path, long enough that the eye can follow it from one frame to the next
    const speck = (a, b, n, lo, hi, len = 5) => { n = n * 2 / len | 0; for (let i = 0; i < n; i++) { const x = r() * 128 | 0, y = r() * 128 | 0, l = 2 + r() * len | 0, w = r() < .35 ? 2 : 1, c = r() < lo ? -1 : r() < hi ? 1 : 0; for (let k = 0; k < l; k++) for (let q = 0; q < w; q++) { const j = ((y + k) & 127) * 128 + ((x + q) & 127); a[j] = clamp(a[j] + c, b[0], b[1]); } } };
    const CO = ix('CONC', 0), RU = ix('RUBR', 0), GR = ix('GRASS', 0), MU = ix('MULCH', 0), SN = ix('SNOW', 0);
    TX.conc = tile((a, p) => { for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) a[y * 128 + x] = CO + 4; speck(a, [CO + 3, CO + 5], 1100, .6, .6, 9); speck(a, [CO + 2, CO + 5], 90, .8, .2, 6); void p; });
    TX.deck = tile((a, p) => { for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) a[y * 128 + x] = CO + 3; speck(a, [CO + 1, CO + 4], 2600, .55, .6); void p; });
    TX.rubr = tile((a, p) => { for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) a[y * 128 + x] = RU + (y & 32 ? 3 : 2); speck(a, [RU + 1, RU + 5], 4200, .48, .62); void p; });
    const bed = (base, tuft, litter) => tile((a, p) => {
      for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) a[y * 128 + x] = base + (y & 32 ? 2 : 1); speck(a, [base, base + 4], 3200, .5, .5);
      for (let i = 0; i < tuft; i++) { const x = r() * 128 | 0, y = r() * 128 | 0, w = 4 + r() * 9 | 0, k = r() * 2 | 0; for (let j = 0; j < w * 5; j++) { const q = x + (r() - .5) * w * 2 | 0, u = y + (r() - .5) * w | 0; p(q, u, GR + 1 + k + (r() * 2 | 0) + (u < y ? 1 : 0)); } }
      for (let i = 0; i < litter.n; i++) { const c = litter.c[r() * litter.c.length | 0], x = r() * 128 | 0, y = r() * 128 | 0; p(x, y, c); p(x + 1, y, c); if (r() < .5) p(x, y + 1, c - 1); }
    });
    TX.spring = bed(MU, 74, { n: 110, c: [ix('BLOOM', 2), ix('BLOOM', 3), ix('FLWA', 2)] }); TX.summer = bed(MU, 104, { n: 60, c: [ix('GRASS', 5), ix('FLWA', 2)] }); TX.fall = bed(MU, 50, { n: 420, c: [ix('REDP', 2), ix('ORNG', 2), ix('YELO', 2), ix('ORNG', 1), ix('REDP', 1)] });
    TX.winter = tile((a, p) => { for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) a[y * 128 + x] = SN + 4; for (let y = 0; y < 128; y += 2) for (let i = 0, n = y & 32 ? 3 : 9; i < n; i++) { const x = r() * 128 | 0, l = 5 + r() * 9 | 0; for (let j = 0; j < l; j++) { p(x + j, y, SN + 3); p(x + j, y + 1, SN + 3); } } speck(a, [SN + 2, SN + 4], 900, .6, .7); for (let i = 0; i < 22; i++) { const x = r() * 128 | 0, y = r() * 128 | 0; for (let j = 0; j < 7; j++) { p(x + j, y, SN + 1); p(x + j, y + 1, SN + 2); } } }); // its light and dark bands are close to each other: much further apart, and a run through snow blinks
    TX.plaza = tile(a => { for (let i = 0; i < 16384; i++) a[i] = CO + 5; speck(a, [CO + 4, CO + 5], 900, .7, .6, 5); speck(a, [CO + 3, CO + 5], 70, .8, .2, 4); });
    TX.turf = tile((a, p) => { for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) a[y * 128 + x] = GR + (y & 64 ? 3 : 2); speck(a, [GR + 1, GR + 4], 3000, .5, .5); for (let i = 0; i < 40; i++) { const x = r() * 128 | 0, y = r() * 128 | 0, c = ix('YELO', 2); p(x, y, c); p(x + 1, y, c); } });
    TX.grit = tile((a, p) => { const B = ix('BBUF', 0); for (let i = 0; i < 16384; i++) a[i] = B + 3; for (let i = 0; i < 4200; i++) { const x = r() * 128 | 0, y = r() * 128 | 0, q = r(); p(x, y, q < .46 ? B + 2 : B + 4); if (q < .2) p(x, y + 1, B + 2); } for (let i = 0; i < 190; i++) { const x = r() * 128 | 0, y = r() * 128 | 0; p(x, y, B + 1); p(x + 1, y, B + 1); } });
    TX.lawn = tile(a => { for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) a[y * 128 + x] = GR + 2; speck(a, [GR, GR + 4], 3600, .5, .5); });
    TX.yard = tile(a => { for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) a[y * 128 + x] = GR + 1; speck(a, [GR, GR + 3], 2600, .4, .6); for (let i = 0; i < 26; i++) { const x = r() * 128 | 0, y = r() * 128 | 0; for (let j = 0; j < 90; j++) a[((y + r() * 14 | 0) & 127) * 128 + ((x + r() * 22 | 0) & 127)] = MU + 2 + (r() * 2 | 0); } });
    const AS = ix('ASPH', 0); TX.asph = tile((a, p) => { for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) a[y * 128 + x] = AS + 2; speck(a, [AS + 1, AS + 4], 3200, .5, .5); for (let i = 0; i < 5; i++) { let x = r() * 128, y = r() * 128; for (let j = 0; j < 60; j++) { p(x | 0, y | 0, AS); x += 1; y += (r() - .5) * 1.6; } } });
    TX.from = a => tile(b => b.set(a)); // a finished drawing, given the same smaller versions as the rest
    // blobby mask for dappled shade
    const dp = new Float32Array(16384); for (let i = 0; i < 560; i++) { const x = r() * 128, y = r() * 128, q = 2.5 + r() * 5.5; for (let v = -q | 0; v <= q; v++) for (let u = -q | 0; u <= q; u++) if (u * u + v * v < q * q) dp[(y + v & 127) * 128 + (x + u & 127)] += 1 - (u * u + v * v) / (q * q); } TX.dap = new Uint8Array(16384); for (let i = 0; i < 16384; i++) TX.dap[i] = clamp(dp[i] * 90, 0, 255);
    // ground from other times: a dirt street, railroad ballast, planks, weeds that have won, sand, and open water
    const plain = (base, k, n, lo, hi, a0, a1, len) => tile(a => { for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) a[y * 128 + x] = base + k; speck(a, [base + a0, base + a1], n, lo, hi, len); }), BA = ix('BARK', 0), WO = ix('WOOD', 0), GY = ix('GRYW', 0), BU = ix('BBUF', 0), BN = ix('BBRN', 0), WA = ix('WATR', 0);
    TX.dirt = plain(BN, 3, 3600, .5, .5, 2, 4, 7); TX.rut = plain(BN, 2, 3000, .5, .5, 1, 3, 9); TX.yard1 = plain(BU, 2, 3200, .5, .5, 1, 3, 4);
    TX.cind = tile((a, p) => { for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) a[y * 128 + x] = GY + 1; for (let i = 0; i < 5200; i++) { const x = r() * 128 | 0, y = r() * 128 | 0, c = r() < .16 ? BA + 2 : r() < .3 ? BN + 2 : GY + (r() * 3 | 0); p(x, y, c); if (r() < .5) p(x + 1, y, c); if (r() < .35) p(x, y + 1, Math.max(GY, c - 1)); } });
    TX.path = tile((a, p) => { for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) a[y * 128 + x] = GY; for (let i = 0; i < 3400; i++) { const x = r() * 128 | 0, y = r() * 128 | 0; p(x, y, r() < .5 ? GY + 1 : BA + 1); } });
    TX.weed = tile((a, p) => { for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) a[y * 128 + x] = GY + 1; for (let i = 0; i < 2600; i++) { const x = r() * 128 | 0, y = r() * 128 | 0; p(x, y, r() < .3 ? BN + 2 : GY + (r() * 3 | 0)); } for (let i = 0; i < 150; i++) { const x = r() * 128 | 0, y = r() * 128 | 0, w = 3 + r() * 8 | 0; for (let j = 0; j < w * 6; j++) p(x + (r() - .5) * w * 2 | 0, y + (r() - .5) * w * 1.4 | 0, GR + 1 + (r() * 4 | 0)); } const fl = [ix('YELO', 2), ix('FLWB', 2), ix('GRAY', 7), ix('PINK', 3)]; for (let i = 0; i < 240; i++) { const x = r() * 128 | 0, y = r() * 128 | 0, c = fl[r() * 4 | 0]; p(x, y, c); if (r() < .4) p(x + 1, y, c); } });
    TX.plank = tile(a => { for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) a[y * 128 + x] = y % 10 === 9 ? WO : WO + 2 + ((y / 10 | 0) * 7 % 5 === 0 ? -1 : 0); speck(a, [WO + 1, WO + 3], 1200, .5, .5, 3); });
    TX.sand = plain(BU, 4, 2800, .55, .5, 3, 5, 4); TX.water = tile((a, p) => { for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) a[y * 128 + x] = WA + 1; for (let i = 0; i < 230; i++) { const x = r() * 128 | 0, y = r() * 128 | 0, l = 5 + r() * 16 | 0, c = r() < .24 ? WA + 3 : r() < .6 ? WA + 2 : WA; for (let j = 0; j < l; j++) { p(x + j, y, c); if (j > 1 && j < l - 2) p(x + j, y + 1, c); } } });
  }

  // ---- one row of deck ------------------------------------------------------------------------
  const brk = new Float32Array(20); let nbrk = 0; const lvl = new Int32Array(21);
  let rCx = 0, rInv = 0, rMip = 0, rV = 0, rLut = null, rFog = 0, rShade = 0, rMask = 0, rSoft = 0;
  function mat(y, a, b, tex) { // textured span, split by lamp-light rings at night
    let x0 = Math.max(0, Math.round(a)), x1 = Math.min(W, Math.round(b)); if (x0 >= x1) return;
    if (!nbrk) { run(y, x0, x1, tex, rFog); return; }
    for (let i = 0; i <= nbrk && x0 < x1; i++) { const e = i === nbrk ? x1 : Math.min(x1, Math.round(brk[i])); if (e > x0) { run(y, x0, e, tex, Math.min(NF - 1, rFog + lvl[i])); x0 = e; } }
  }
  const VS = .34, DAP = 6.4; // tiles are stretched along the direction of travel. DAP: how fine the light through the leaves is. In big patches, a run under trees is a strobe
  function run(y, x0, x1, tex, fog) {
    const k = rMip, t = tex[k], m = (128 >> k) - 1, sh = 7 - k, pp = 8 / (1 << k), du = rInv * pp * 65536 | 0, row = ((rV * pp * VS | 0) & m) << sh; let u = ((x0 + .5 - rCx) * rInv * pp + 4096) * 65536 % 4294967296 | 0, d = y * W + x0; const lo = fog * 256, lut = rLut; const e = y * W + x1;
    if (rShade && k < 3) { // the mask is interpolated, so the edges of the leaf shadows curve instead of stepping
      const wl = rSoft, wd = 16 - wl, dm = TX.dap, vy = rV * DAP, v0 = Math.floor(vy), fy = (vy - v0) * 256 | 0, r0 = (v0 & 127) << 7, r1 = (v0 + 1 & 127) << 7, dq = rInv * DAP * 65536 | 0, th = rShade; let q = ((x0 + .5 - rCx) * rInv * DAP + 4096) * 65536 | 0, o = y & 1 ? x0 : x0 + 1;
      for (; d < e; d++, u += du, q += dq, o++) { const c = t[row + (u >> 16 & m)], i = q >> 16 & 127, j = i + 1 & 127, fx = q >> 8 & 255, a = dm[r0 + i] * (256 - fx) + dm[r0 + j] * fx, b = dm[r1 + i] * (256 - fx) + dm[r1 + j] * fx; if ((a * (256 - fy) + b * fy >> 16) + (o & 1 ? 5 : 0) <= th) fb[d] = lut[lo + c]; else { const A = rMask[lo + c]; if (!wl) { fb[d] = A; continue; } const B = lut[lo + c]; fb[d] = (0xff000000 | ((A & 0xff00ff) * wd + (B & 0xff00ff) * wl >>> 4) & 0xff00ff | (((A >>> 8 & 255) * wd + (B >>> 8 & 255) * wl) >>> 4) << 8) >>> 0; } }
    }
    else for (; d < e; d++, u += du) fb[d] = lut[lo + t[row + (u >> 16 & m)]];
  }
  function flatSpan(y, a, b, c, dk) { let x0 = Math.max(0, Math.round(a)), x1 = Math.min(W, Math.round(b)); if (x1 <= x0) { if (b > a && b > 0 && a < W && b - a > .35) { x0 = clamp(Math.floor(a), 0, W - 1); x1 = x0 + 1; } else return; } if (!nbrk) { fb.fill(rLut[Math.min(NF - 1, rFog + (dk || 0)) * 256 + c], y * W + x0, y * W + x1); return; } for (let i = 0; i <= nbrk && x0 < x1; i++) { const e = i === nbrk ? x1 : Math.min(x1, Math.round(brk[i])); if (e > x0) { fb.fill(rLut[Math.min(NF - 1, rFog + lvl[i]) * 256 + c], y * W + x0, y * W + e); x0 = e; } } }
  const fogAt = z => clamp(z / (D * Course.SL) * 1.12 * (NF - 1) | 0, 0, NF - 1);

  let cam = null, base = 0, decals = [];
  function lampRings(v, cx, s, zrow) { // concentric pools under each lamp
    nbrk = 0; if (dark <= 0) return; const lz = C.lampZ, i = C.lampIx[clamp(v / Course.SL | 0, 0, C.N)]; let best = 1e9, lx = 0; for (let j = i - 1; j <= i + 1; j++) if (j >= 0 && j < lz.length) { const d = Math.abs(v - lz[j].z); if (d < best) { best = d; lx = lz[j].x; } }
const dz = best * .92, X = cx + lx * s, q0 = 6 * dark, y3 = (rY * 7 + rY * rY * 3) & 7; let n = 0, m = 0; lvl[0] = Math.round(q0); // six rings, their edges broken up by scanline
    for (let k = 0; k < 6; k++) { const r = RR[k] + (y3 - 3.5) * .34, w = r > dz ? Math.sqrt(r * r - dz * dz) * s : -1; if (w <= 0) break; rw[m++] = w; }
    for (let k = 0; k < m; k++) { brk[n++] = X - rw[k]; lvl[n] = Math.round((5 - k) * dark); } for (let k = m - 1; k >= 0; k--) { brk[n++] = X + rw[k]; lvl[n] = Math.round((6 - k) * dark); } nbrk = n; if (!n) { nbrk = 1; brk[0] = -1; lvl[1] = lvl[0]; } void zrow;
  }
  const RR = [33, 28, 23, 18.5, 14, 9], rw = new Float32Array(6); let rY = 0;
  function deck(n) {
    const yn = py[n], yf = py[n + 1]; if (yn <= yf) return; const y0 = Math.max(0, Math.ceil(yf - .5)), y1 = Math.min(H, Math.ceil(yn - .5)); if (y0 >= y1) return;
    const sg = base + n, ia = 1 / pz[n], ib = 1 / pz[n + 1], E0 = C.E[sg], E1 = C.E[sg + 1], L0 = C.xl[sg], L1 = C.xl[sg + 1], R0 = C.xr[sg], R1 = C.xr[sg + 1], wk = C.ww ? C.ww[sg] : 0, via = C.via[sg], P = stagePal[C.stage[sg]] || stagePal[cam.stage], sea = C.stages[C.stage[sg]].season, bed = TX[sea], str = via ? C.streetAt[sg] : null, dbl = str && (str.name === 'WESTERN' || str.name === 'DAMEN'), sd = C.shade[sg], f = cam.f, hum = str && str.name === 'HUMBOLDT BLVD';
    rLut = P.lit; rMask = P.dp; const YP = ix('YPNT', 1), WP = ix('WPNT', 1);
    const grade = C.grade && C.grade[sg];
    for (let y = y0; y < y1; y++) {
      const t = (y + .5 - yf) / (yn - yf), iz = ib + (ia - ib) * t, z = 1 / iz, s = f * iz, cx = px[n + 1] + (px[n] - px[n + 1]) * t, v = cam.z + z, E = E0 + (E1 - E0) * clamp((v / Course.SL) - sg, 0, 1);
      rCx = cx; rInv = 1 / s; rV = v; rFog = fogAt(z); rMip = s > 6.4 ? 0 : s > 3.2 ? 1 : s > 1.6 ? 2 : s > .8 ? 3 : 4; rShade = 0; rY = y; lampRings(v, cx, s, z);
      if (grade) { mat(y, 0, W, TX.asph); const d = Math.abs(v - C.gradeZ); if (d < .9 && d > .25) flatSpan(y, 0, W, YP); else if (d > 21 && d < 21.7) flatSpan(y, 0, W, WP); if (Math.abs(d - 26) < 3) for (let i = -5; i < 5; i++) flatSpan(y, cx + i * 2.4 * s, cx + (i * 2.4 + 1.3) * s, WP); continue; }
      if (sd === 3) { rMask = P.dp; rShade = 96 + 159 * (1 - C.shadeK[sg]); if (rShade > 250) rShade = 0; rSoft = clamp((s - 2.6) * 3, 0, 9) | 0; /* close to the lens the spots are large and gone in a blink, so there they are softer */ } else if (sd === 4) { if ((v * .42 % 1) < .62) { rLut = P.sh; } else rLut = P.lit; } else rLut = sd === 5 ? P.sh : P.lit;
      let bare = 0; if (C.floor) { const z2 = 1 / (ib + (ia - ib) * Math.min(1.5, (y + 1.5 - yf) / (yn - yf))); const own = C.floor(y, sg, v, cx, s, E, Math.max(.02, z - z2), z); if (own === 0) bare = 1; /* the ground is done, the path is not */ else if (own !== false) { for (const d of decals) if (v >= d.z0 && v < d.z1) paint(y, d, v, cx, s, WP); continue; } }
      const c9 = 9 * s, c12 = 12 * s, ks = clamp(v / Course.SL - sg, 0, 1), cL = (L0 + (L1 - L0) * ks) * s, cR = (R0 + (R1 - R0) * ks) * s, side = via ? hum ? TX.conc : TX.deck : bed;
      if (!bare) { if (!wk || C.wd > 0) mat(y, cx - cL, cx - c12, side); if (!wk || C.wd < 0) mat(y, cx + c12, cx + cR, side); if (wk) wideRow(y, wk, C.wd, (C.wd > 0 ? cR : cL) / s, C.xp[sg] + (C.xp[sg + 1] - C.xp[sg]) * ks, v, cx, s, sea, Math.max(.02, z - 1 / (ib + (ia - ib) * Math.min(1.5, (y + 1.5 - yf) / (yn - yf))))); }
      const mid = via && dbl ? TX.deck : TX.conc;
      mat(y, cx - c9, cx + c9, mid); mat(y, cx - c12, cx - c9, TX.rubr); mat(y, cx + c9, cx + c12, TX.rubr);
      { const z2 = 1 / (ib + (ia - ib) * Math.min(1.5, (y + 1.5 - yf) / (yn - yf))), dv = Math.max(.02, z - z2), jm = v % 8; if (dv < 1.7 && jm < Math.max(.10, dv)) flatSpan(y, cx - c9, cx + c9, ix('CONC', dv < .3 ? 1 : dv < .7 ? 2 : 3)); }
      if (s > 1.1) { flatSpan(y, cx - c12 - .28 * s, cx - c12, ix('CONC', 2)); flatSpan(y, cx + c12, cx + c12 + .28 * s, ix('CONC', 2)); }
      if (dbl) { flatSpan(y, cx - .62 * s, cx - .22 * s, YP); flatSpan(y, cx + .22 * s, cx + .62 * s, YP); }
      else if (v % 15 < 4.6) flatSpan(y, cx - .30 * s, cx + .30 * s, YP);
      { const cc = via ? ix('GALV', 1) : ix('CONC', 3); if (cL < W) flatSpan(y, cx - cL - .8 * s, cx - cL, cc); if (cR < W) flatSpan(y, cx + cR, cx + cR + .8 * s, cc); }
      for (const d of decals) if (v >= d.z0 && v < d.z1) paint(y, d, v, cx, s, WP);
      if (High.now.k) { High.rubber(fb, W, y, cx, s, z); High.wave(fb, W, y, cx - cL, cx + cR, z - cam.f / cam.ppf, s); }
    }
    nbrk = 0;
  }
  /** Ground past the curb where there is a lot of it. kind 1: a bare plaza, sawn into squares. 2: a lawn, with another path along its far side. 3: a grove, with a footpath through it. */
  function wideRow(y, kind, sd, X, pc, v, cx, s, sea, dv) {
    const CO = ix('CONC', 0), m = (p, q, t) => sd > 0 ? mat(y, cx + p * s, cx + q * s, t) : mat(y, cx - q * s, cx - p * s, t), l = (p, q, c) => sd > 0 ? flatSpan(y, cx + p * s, cx + q * s, c) : flatSpan(y, cx - q * s, cx - p * s, c), cut = dv < .3 ? 1 : dv < .7 ? 2 : 3, nb = nbrk, f0 = rFog; pc *= sd;
    if (kind === 1) { nbrk = 0; if (dark > 0) rFog = Math.min(NF - 1, rFog + Math.round(1.4 * dark)); m(12, X, TX.plaza); if (s > 2.6) for (let q = 22; q < X - 1; q += 10) l(q - .07, q + .07, CO + 2); if (dv < 1.7 && v % 10 < Math.max(.14, dv)) l(12.3, X, CO + cut + 1); l(X - 2.4, X, CO + 2); if (sea === 'winter') m(X - 4.6 - Math.sin(v * .31) * 1.1 - Math.sin(v * .83) * .6, X, TX.winter); }
    else if (kind === 3) { m(12, X, TX[sea]); const h = Course.SPUR.half, a = Math.max(12, pc - h), b = pc + h; if (b > 12) { m(a, b, TX.grit); if (s > 1.3) { l(b, b + .24, ix('GALV', 1)); if (a > 12) l(a - .24, a, ix('GALV', 1)); } } }
    else { m(12, X, TX.turf); const a = Math.max(12, pc - 5.2), b = pc + 5.2; if (b > 12) { m(b, b + 1.5, TX[sea]); if (a > 13) m(a - 1.1, a, TX[sea]); m(a, b, TX.conc); if (dv < 1.7 && v % 6 < Math.max(.10, dv)) l(a, b, CO + cut); if (s > 1.4) { l(b, b + .25, CO + 2); if (a > 12) l(a - .25, a, CO + 2); } } }
    nbrk = nb; rFog = f0;
  }
  function paint(y, d, v, cx, s, WP) { // flat artwork lying on the path
    if (d.fn) { d.fn(y, v, cx, s, flatSpan); return; }
    const sp = d.sp, t = (d.z1 - v) / (d.z1 - d.z0), row = sp.o + clamp(t * sp.h | 0, 0, sp.h - 1) * sp.pw, xa = cx + d.x0 * s, xb = cx + d.x1 * s, x0 = Math.max(0, Math.round(xa)), x1 = Math.min(W, Math.round(xb)); if (x1 <= x0) return; const du = sp.w / (xb - xa), lo = rFog * 256; void WP;
    for (let x = x0; x < x1; x++) { const c = sp.src[row + clamp((x + .5 - xa) * du | 0, 0, sp.w - 1)]; if (c) fb[y * W + x] = rLut[lo + (d.c || c)]; }
  }
  const LOWT = ['yard', 'asph', 'deck', 'lawn', 'asph', 'conc', 'water', 'sand', 'dirt', 'yard1', 'cind'];
  function street(n) { // the city floor, a full storey and more below the deck
    const yn = pg[n], yf = pg[n + 1]; if (yn <= yf) return; const y0 = Math.max(0, Math.ceil(yf - .5)), y1 = Math.min(H, Math.ceil(yn - .5)); if (y0 >= y1) return;
    const sg = base + n, P = stagePal[C.stage[sg]] || stagePal[cam.stage], k = C.low[sg], win = C.stages[C.stage[sg]].season === 'winter', ia = 1 / pz[n], ib = 1 / pz[n + 1], st = k === 1 ? C.streetAt[sg] : null, tex = st && st.paint && TX.road || TX[win && (k === 0 || k === 3) ? 'winter' : LOWT[k]], dk = dark > 0 ? Math.round(4 * dark) : 0;
    rLut = P.sh; rShade = 0; nbrk = 0;
    for (let y = y0; y < y1; y++) {
      const t = (y + .5 - yf) / (yn - yf), z = 1 / (ib + (ia - ib) * t), v = cam.z + z, s = cam.f / z; rFog = Math.min(NF - 1, fogAt(z) + dk); let cc = 0;
      if (st) { const d = Math.abs(v - (st.s0 + st.s1) * .5 * Course.SL); if (d < .9 && d > .25) cc = ix('YPNT', 1); else if (d > 21 && d < 21.6 && st.s1 - st.s0 > 12) cc = ix('WPNT', 1); }
      if (cc) { fb.fill(rLut[rFog * 256 + cc], y * W, y * W + W); continue; }
      rCx = px[n + 1] + (px[n] - px[n + 1]) * t; rInv = 1 / s; rV = v; rMip = s > 6.4 ? 0 : s > 3.2 ? 1 : s > 1.6 ? 2 : s > .8 ? 3 : 4; run(y, 0, W, tex, rFog); if (k === 6 && C.glint) C.glint(y, z, cam);
    }
  }
  function litOf(sg, sh) { const P = stagePal[C.stage[sg]] || stagePal[cam.stage]; return sh ? P.sh : P.lit; }
  function building(n, b) {
    const sg = base + n, sd = b.side, zn = Math.max(pz[n], NEAR), zf = pz[n + 1], sn = cam.f / zn, sf = ps[n + 1], X = b.x, tn = b.a * Course.SL, len = (b.b - b.a) * Course.SL, tex = Gfx.pick(S['b_' + b.S][0], sn * 1.15), dk = dark > 0 ? Math.round(3 * dark) : 0;
    const on = px[n] + (zn - pz[n]) * (px[n + 1] - px[n]) / (zf - pz[n] || 1), lo = Math.min(NF - 1, fogAt(zn) + dk) * 256, sun = sd < 0 ? 0 : 1;
    const xn = edgeX(n, zn) + sd * X * sn, xf = px[n + 1] + sd * X * sf; void on;
    const gy = b.on ? z => lerpDeck(n, z) : z => cam.hy + (cam.y) * cam.f / z, ty = b.on ? z => lerpDeck(n, z) - b.h * cam.f / z : z => cam.hy + (cam.y - b.h) * cam.f / z; // on: it stands on the same ground as the path, because the path is a street
    // flat roof, when the trail rises above it
    if (cam.y > b.h && !b.gable && !b.on) { const ya = ty(zf), yb = ty(zn), xo = b.w, r0 = Math.max(0, Math.ceil(ya)), r1 = Math.min(H, Math.ceil(yb)), rx = Gfx.pick(S[b.h < 23 && b.S === 'bow_s' ? 'b_roof2' : 'b_roof'][0], sn), lut = litOf(sg, 0); for (let y = r0; y < r1; y++) { const t = (y + .5 - ya) / (yb - ya), z = 1 / (1 / zf + (1 / zn - 1 / zf) * t), s = cam.f / z, xi = lerp(xf, xn, t), xe = xi + sd * xo * s, a = Math.max(0, Math.round(Math.min(xi, xe))), e = Math.min(W, Math.round(Math.max(xi, xe))), vv = ((cam.z + z) * rx.ppf | 0) % rx.h, row = rx.o + (vv < 0 ? vv + rx.h : vv) * rx.pw, du = rx.ppf / s; for (let x = a; x < e; x++) fb[y * W + x] = lut[lo + rx.src[row + ((Math.abs(x + .5 - xi) * du | 0) % rx.w)]]; } }
    const w = b.tile ? b.tile : len, uA = (cam.z + zn - tn) / w, uB = (cam.z + zf - tn) / w, TW = tex.w, mir = sd > 0;
    Gfx.wall(tex, xn, ty(zn), gy(zn), zn, mir ? (b.tile ? -uA : 1 - uA) * TW : uA * TW, xf, ty(zf), gy(zf), zf, mir ? (b.tile ? -uB : 1 - uB) * TW : uB * TW, litOf(sg, sun), lo, !!b.tile);
    if (sg === b.a && pz[n] > NEAR && !b.part) { const s = ps[n], x = px[n] + sd * X * s, A = b.art && S['a_' + b.art[0]], F = Gfx.pick(S[A && b.art[0][0] === 't' ? 'a_blank' : 'b_' + (b.flipEnds ? b.B : b.F)][0], s * 1.15), y1 = gy(pz[n]); Gfx.blitRect(F, sd < 0 ? x - b.w * s : x, b.FH ? y1 - b.FH * s : ty(pz[n]), sd < 0 ? x : x + b.w * s, y1, litOf(sg, sun ^ 1), lo, false);
      if (A) { const [, o, w, y, h] = b.art, xa = sd < 0 ? x - (o + w) * s : x + o * s; Gfx.blitRect(Gfx.pick(A[0], s * 1.15), xa, y1 - (y + h) * s, xa + w * s, y1 - y * s, litOf(sg, sun ^ 1), lo, false); } }
  }
  const edgeX = (n, z) => pz[n] >= z ? px[n] : px[n] + (px[n + 1] - px[n]) * ((1 / z - 1 / Math.max(.01, pz[n])) / (1 / pz[n + 1] - 1 / Math.max(.01, pz[n]))) ;
  function faces(n, r) { if (pz[n] < 24) return; const s = ps[n], z = pz[n], sg = base + n, lo = Math.min(NF - 1, fogAt(z) + 1 + (dark > 0 ? Math.round(3 * dark) : 0)) * 256, lut = litOf(sg, r.side < 0 ? 1 : 0); let x = px[n] + r.side * r.x0 * s; const gy = cam.hy + cam.y * s; for (const f of r.faces) { const w = f.w * s, a = r.side < 0 ? x - w : x; if (r.side < 0 ? x < 0 : x > W) break; if (f.t) Gfx.blitRect(Gfx.pick(S['b_' + f.t][0], s * 1.1), a, gy - f.h * s, a + w, gy, lut, lo, false); x += r.side * (w + 2.4 * s); } }
  // A painted wall, or a freight train, is bright shapes on dark ones, over and over. Going by at arm's length it would flicker like a strobe, so the closer it is, the more its brightest paint loses its glare.
  const dull = new Map(); let dullL = null; const LIN = Float32Array.from({ length: 256 }, (_, i) => Math.pow(i / 255, 2.2)), BACK = Uint8Array.from({ length: 1025 }, (_, i) => Math.min(255, Math.pow(i / 1024, 1 / 2.2) * 255 + .5));
  /** The same colors for something z feet from the lens, or null where there is nothing to change. Only for what no haze lies in front of. */
  function soften(lut, z) {
    const q = Math.min(36, (25 - z) * 2 | 0); if (q <= 0) return null; if (dullL !== L) { dullL = L; dull.clear(); } let T = dull.get(lut); if (!T) dull.set(lut, T = []); if (T[q]) return T[q]; const to = T[q] = new Uint32Array(256), cap = .64 - .013 * q;
    for (let i = 0; i < 256; i++) { const c = lut[i], r = LIN[c & 255], g = LIN[c >>> 8 & 255], b = LIN[c >>> 16 & 255], Y = .2126 * r + .7152 * g + .0722 * b, k = Y > cap ? 1024 * (cap + (Y - cap) * .2) / Y : 0; to[i] = k ? (c & 0xff000000 | BACK[b * k | 0] << 16 | BACK[g * k | 0] << 8 | BACK[r * k | 0]) >>> 0 : c; } return to;
  }
  function sideWall(n, w) { // railings, girders, retaining walls, murals
    const own = w.art && S['a_' + w.art], src = own || S[(w.a ? 'a_' : w.b ? 'b_' : 'w_') + w.tex]; if (!src) return; const zn = Math.max(pz[n], NEAR), zf = pz[n + 1]; if (zf <= zn) return; const sg = base + n, sn = cam.f / zn, sf = ps[n + 1], tex = Gfx.pick(src[0], sn), sd = w.side, XE = sd < 0 ? C.xl : C.xr, e0 = w.edge ? XE[sg] : w.x, e1 = w.edge ? XE[sg + 1] : w.x, on = w.a && C.via[sg], Xa = on && e0 > e1 + 2 ? e1 : e0, Xb = on && e1 > e0 + 2 ? e0 : e1; // a mural on a bridge stops where the bridge does, and does not turn the corner
    const up = w.lift || 0, ya = (w.street ? cam.hy + cam.y * sn : lerpDeck(n, zn)) - up * sn, yb = (w.street ? cam.hy + cam.y * sf : py[n + 1]) - up * sf; const xn = edgeX(n, zn) + sd * Xa * sn, xf = px[n + 1] + sd * Xb * sf;
    const p = own ? w.pa : w.p, o = (w.s0 || 0) * Course.SL, uA = (cam.z + zn - o) / p, uB = (cam.z + zf - o) / p, TW = tex.w, m = sd > 0, lo = Math.min(NF - 1, fogAt(zn) + (dark > 0 ? Math.round(2 * dark) : 0)) * 256;
    Gfx.wall(tex, xn, ya - w.h * sn, ya, zn, (m ? -uA : uA) * TW, xf, yb - w.h * sf, yb, zf, (m ? -uB : uB) * TW, litOf(sg, sd > 0 && !w.b), lo, true, (own || w.a) && !lo && zn < 25 ? soften : null);
  }
  /** A wall that runs across, not along: hedges at the ends of the plaza. */
  function crossWall(n, w) { const z = pz[n]; if (z < NEAR + 1) return; const sg = base + n, s = ps[n], F = S['w_' + w.tex + (C.stages[C.stage[Math.max(0, sg - 1)]].season === 'winter' ? 'w' : '')]; if (!F) return; const T = Gfx.pick(F[0], s), k = Math.max(1, Math.round((w.x1 - w.x0) / 16)), d = (w.x1 - w.x0) / k, lo = Math.min(NF - 1, fogAt(z) + (dark > 0 ? Math.round(2 * dark) : 0)) * 256; for (let i = 0; i < k; i++) Gfx.blitRect(T, px[n] + (w.x0 + i * d) * s, py[n] - w.h * s, px[n] + (w.x0 + (i + 1) * d) * s, py[n], litOf(sg, 0), lo, false); }
  /** Where the embankment stops for a street: a few feet of its end wall show past the bridge on either side. */
  function abut(n) { const z = pz[n]; if (z < 16) return; const sg = base + n, s = ps[n], A = S.a_abut, x = px[n], y0 = py[n], y1 = pg[n], E = C.E[sg], lo = Math.min(NF - 1, fogAt(z) + (dark > 0 ? 3 : 0)) * 256, T = A && !C.old ? Gfx.pick(A[(sg * 7 >> 2) % A.length], s) : Gfx.pick(S.w_conc[0], s); for (const sd of [-1, 1]) { if ((sd < 0 ? C.xl : C.xr)[sg - 1] > E) continue; /* the bridge is the wider of the two */ const a = x + sd * 14.6 * s, b = x + sd * E * s; Gfx.blitRect(T, Math.min(a, b), y0, Math.max(a, b), y1, litOf(sg, sd > 0), lo, false); } }
  const lerpDeck = (n, z) => { const a = Math.max(.01, pz[n]); if (a >= z) return py[n]; const y0 = C.y[base + n], y1 = C.y[base + n + 1], t = (z - pz[n]) / (pz[n + 1] - pz[n]); return cam.hy + (cam.y - (y0 + (y1 - y0) * t)) * cam.f / z; };

  // ---- overhead steel -----------------------------------------------------------------------
  function ceiling(n) { // underside of the L, ties and daylight
    const h = 17.2, z0 = Math.max(pz[n], 2), z1 = pz[n + 1]; if (z1 < 2.5) return; const d0 = C.y[base + n] + h, d1 = C.y[base + n + 1] + h, ya = cam.hy + (cam.y - d0) * cam.f / z0, yb = cam.hy + (cam.y - d1) * cam.f / z1; const lut = litOf(base + n, 1), lo = fogAt(z0) * 256;
    for (let y = Math.max(0, Math.ceil(ya)); y < Math.min(H, Math.ceil(yb)); y++) { const t = (y + .5 - yb) / (ya - yb), z = 1 / (1 / z1 + (1 / z0 - 1 / z1) * t), v = cam.z + z, q = v * .55 % 1; if (q > .78 && z < 90) { for (let x = 0; x < W; x++) if (((x * z / cam.f * .4 | 0) & 3) < 3) fb[y * W + x] = lut[lo + ix('LGLD', 0)]; } else fb.fill(lut[lo + (q < .2 ? ix('LGLD', 1) : ix('INK', 0))], y * W, y * W + W); }
  }
  /** The underside of anything broad that crosses above: a highway, a railroad, a bridge deck. */
  function slab(n, q) {
    const z0 = Math.max(pz[n], 2), z1 = pz[n + 1]; if (z1 < 2.5) return; const ya = cam.hy + (cam.y - C.y[base + n] - q.h) * cam.f / z0, yb = cam.hy + (cam.y - C.y[base + n + 1] - q.h) * cam.f / z1, lut = litOf(base + n, 1), lo = Math.min(NF - 1, fogAt(z0) + 2) * 256, a = q.c || ['CONC', 1], c0 = lut[lo + ix(a[0], a[1])], c1 = lut[lo + ix(a[0], Math.max(0, a[1] - 1))], ink = lut[lo + ix('INK', 0)];
    for (let y = Math.max(0, Math.ceil(ya)); y < Math.min(H, Math.ceil(yb)); y++) { const t = (y + .5 - yb) / (ya - yb), z = 1 / (1 / z1 + (1 / z0 - 1 / z1) * t), v = (cam.z + z - q.s0 * Course.SL) % (q.beam || 11), k = v < 1.4 ? ink : v < 3 ? c1 : c0; fb.fill(k, y * W, y * W + W); }
  }
  const archH = v => { const a = C.arch.s0 * Course.SL, b = C.arch.s1 * Course.SL, t = (v - a) / (b - a); return t < 0 || t > 1 ? -1 : 33 * (1 - (2 * t - 1) * (2 * t - 1)); };
  function arch(n) { // Milwaukee Avenue: paired ribs, hangers, and bracing overhead
    const sg = base + n; if (sg < C.arch.s0 || sg >= C.arch.s1 || pz[n + 1] < 3) return; const z0 = Math.max(pz[n], 3), z1 = pz[n + 1], v0 = cam.z + z0, v1 = cam.z + z1, h0 = Math.max(0, archH(v0)), h1 = Math.max(0, archH(v1)), s0 = cam.f / z0, s1 = cam.f / z1, lo = Math.min(NF - 1, fogAt(z0) + (dark > 0 ? 2 : 0)) * 256, P = litOf(sg, 0), c = k => P[lo + ix('MARN', k)], d0 = lerpDeck(n, z0), d1 = py[n + 1], X = 17, x0 = edgeX(n, z0), x1 = px[n + 1], k = sg - C.arch.s0;
    for (const sd of [-1, 1]) { const ax = x0 + sd * X * s0, bx = x1 + sd * X * s1; if (k % 2 === 1 && h1 > 4) Gfx.beam(bx, d1 - h1 * s1, .22 * s1, bx, d1 - 2 * s1, .22 * s1, P[lo + ix('GALV', 4)], P[lo + ix('GALV', 3)], P[lo + ix('GALV', 2)]);
      Gfx.beam(bx, d1 - 1.6 * s1, 2.6 * s1, ax, d0 - 1.6 * s0, 2.6 * s0, c(4), c(3), c(2)); Gfx.beam(bx, d1 - h1 * s1, 2.3 * s1, ax, d0 - h0 * s0, 2.3 * s0, c(5), c(3), c(1)); }
    if (h1 > 17 && k % 4 === 0) { const y = d1 - h1 * s1; Gfx.beam(x1 - X * s1, y, 1.5 * s1, x1 + X * s1, y, 1.5 * s1, c(5), c(3), c(1)); Gfx.beam(x1 - X * s1, y + 4.6 * s1, .8 * s1, x1 + X * s1, y + 4.6 * s1, .8 * s1, c(4), c(2), c(1)); for (let i = 0; i < 6; i++) { const a = -X + i * X / 3, b = a + X / 3; Gfx.beam(x1 + a * s1, y + (i & 1 ? 4.6 : 0) * s1, .6 * s1, x1 + b * s1, y + (i & 1 ? 0 : 4.6) * s1, .6 * s1, c(4), c(2), c(1)); } }
  }

  // ---- things ----------------------------------------------------------------------------------
  /** How far out from the middle of the path a sign may reach, in pixels, before the corner of a nearer building or a tall screen would cut its words in half. */
  function room(n, sd) { let m = 1e4; for (let k = n - 1; k > 0 && pz[k] > 6; k--) { const sg = base + k, y = C.y[sg] + 3, d = sd * (px[k + 1] - px[n]), s = ps[k + 1]; for (const b of C.blds[sg]) if (b.side === sd && !b.on && b.h > y) m = Math.min(m, d + b.x * s); for (const w of C.wal[sg]) if (w.side === sd && !w.a && !w.street && w.h > 5.5) m = Math.min(m, d + (w.edge ? (sd < 0 ? C.xl : C.xr)[sg + 1] : w.x) * s); } return m; }
  function worded(n, o, z, s, sg, time, floor) { // signs are bright enough to read at night, and step aside if they would hide the runner
    const x = px[n] + o.x * ps[n], y = o.y === undefined || o.y === 0 ? py[n] : cam.hy + (cam.y - o.y) * ps[n], lo = Math.min(NF - 1, fogAt(z) + (dark > 0 && o.n === 'board' ? Math.round(3 * dark) : 0)) * 256; let gone = 0;
    if (o.n !== 'street' && o.n !== 'board') { const zr = cam.f / cam.ppf, cover = Math.min(x + 5 * s - (cam.px - 30), cam.px + 30 - x + 5 * s); if (cover > 0 && z < zr + 9) gone = clamp((zr + 9 - z) / 8, 0, 1) * clamp(cover / 22, 0, 1); } if (o.past) { const d = o.past * Course.SL - cam.z; gone = Math.max(gone, d > 0 ? clamp((150 - d) / 45, 0, 1) : clamp(1 + d / 16, 0, 1)); } /* a name that hangs behind a gantry waits until the gantry is overhead */ if (gone < .97) { if (Signs.NOTE[o.n] || o.n === 'finger') o.room = room(n, o.x < 0 ? -1 : 1); Signs.draw(o, x, y, s, z, litOf(sg, 0), lo, gone, time, px[n], floor); }
  }
  function thing(n, o, time, floor) {
    const z = pz[n]; if (z < NEAR + (o.over ? .4 : 0) || o.hide) return; const sg = base + n; let s = ps[n] * (o.k || 1); if (Signs.has(o.n)) { worded(n, o, z, s, sg, time, floor); return; } if (o.tree && s < 1.5 && (o.n === 'daff' || o.n === 'grass' || o.n === 'cone' || o.n === 'susan' || o.n === 'sage')) return;
    const fr = o.p && S[o.n + 'p'] || S[o.n]; if (!fr) return; const f = o.anim ? (time * o.anim + sg | 0) % fr.length : o.turn ? clamp(Math.round(Math.atan2((px[n] + o.x * ps[n] - cam.cx) / ps[n] * (o.flip ? -1 : 1), z) * 57.3 / 8) + 5, 0, fr.length - 1) : (o.f || 0) % fr.length, sp = Gfx.pick(fr[f], s), x = px[n] + o.x * ps[n]; let y = o.y === undefined || o.y === 0 ? py[n] : o.y === 1 ? cam.hy + cam.y * ps[n] : cam.hy + (cam.y - o.y) * ps[n];
    const flip = o.n === 'lamp' ? o.x < 0 : !!o.flip && !o.anim, lo = Math.min(NF - 1, fogAt(z) + (dark > 0 && !o.lamp ? Math.round((o.y ? 4 : o.over ? 1 : 2) * dark) : 0)) * 256;
    if (High.now.k && !o.over && !o.lamp && !o.y && !o.solid && z > 14) y -= High.hop(sg + (o.x > 0 ? 1 : 0)) * 1.3 * ps[n];
    if (o.ltrain) lTrain(n, s, x, y, lo, sg);
    const roof = o.n === 'canopy' || o.n === 'acan'; let gone = roof ? clamp((NEAR + 9 - z) / 8, 0, 1) : (o.tree || o.n === 'lamp') && z < 9 ? clamp((9 - z) / 4, 0, 1) : o.car ? Game.port ? clamp((24 - z) / 11, 0, 1) : clamp((19 - z) / 8, 0, .72) : 0; /* a row of parked cars going by at arm's length would blink, so they melt away before they get there */ if (!o.over || roof && Math.abs(cam.x - (o.x || 0)) > 9) { const zr = cam.f / cam.ppf, l = x - (flip ? sp.w - 1 - sp.ax : sp.ax) * s / sp.ppf, r = l + sp.w * s / sp.ppf, cover = Math.min(r - (cam.px - 30), cam.px + 30 - l), nr = o.solid ? 1 : 9; if (cover > 0 && z < zr + nr) gone = Math.max(gone, clamp((zr + nr - z) / (o.solid ? 3 : 8), 0, 1) * clamp(cover / 22, 0, 1)); } if (gone >= .97) return; // scenery that would stand between you and your runner melts away
    if (z < 60 && o.y === undefined && !o.over && o.tree) Gfx.shadow(x, y, 2.2 * s, .5 * s); if (o.sh && z < 260) Gfx.shadow(x, y - .3 * s, o.sh * s, Math.max(1, o.sh * .16 * s));
    { const sc = s / sp.ppf; if (o.n === 'ltun' && z < 13.5) Gfx.blitHalf(sp, x, y, sc, litOf(sg, 0), flip, H); /* and so would hoop after hoop of bright bulbs */ else if (gone > .03) Gfx.blitDither(sp, x, y, sc, litOf(sg, 0), lo, flip, H, gone); else if ((o.n === 'aspen' || o.n === 'acan') && z < 330 && !Game.calm) Gfx.quake(sp, x, y, sc, litOf(sg, 0), lo, flip, H, time); else Gfx.blit(sp, x, y, sc, litOf(sg, 0), lo, flip, H); } if (o.gate !== undefined) Signs.gate(o.gate, x, y, s, litOf(sg, 0), lo);
    if (o.glow && L.night > .4) { const [gx, gy, r, a] = o.glow, k = clamp((L.night - .4) * 1.7, 0, 1); Gfx.glow(x + gx * s, y - gy * s, Math.min(r * s, 120), [235, 205, 150], k * (a || .9)); }
    if (o.lamp && L.night > .4) { const k = clamp((L.night - .4) * 1.7, 0, 1), hx = o.n === 'lamp' ? x + (flip ? 1 : -1) * 8.6 * s : x, hy = y - (o.n === 'lamp' ? 15.6 : 16.9) * s, r = 6.4 * s; if (r > 1.2) Gfx.glow(hx, hy, Math.min(r, 90), [235, 205, 150], k * (z < 14 ? .5 : 1)); if (s < 1.6) Gfx.rect(hx - 1, hy, 2, 1, 0xffd8f8ff); }
  }
  let train = -9999, trainOn = false; // Blue Line position, feet
  function lTrain(n, s, x, y, lo, sg) { if (!trainOn) return; const yy = y - 23.6 * s, lut = litOf(sg, 0); for (let i = 0; i < 8; i++) { const sp = Gfx.pick((C.train && S[C.train] ? S[C.train] : i % 5 === 0 && S.trainp && !C.old ? S.trainp : S.train)[0], s), sc = s / sp.ppf, X = x + (train + i * 49) * s; if (X > W || X + 48 * s < 0) continue; Gfx.blit(sp, X, yy, sc, lut, lo, false, H); } }
  // cross traffic under the viaducts
  const cars = []; const KIND = ['sedan', 'suv', 'van', 'pickup', 'taxi', 'sedan', 'suv'];
  function traffic(dt) {
    for (let i = cars.length - 1; i >= 0; i--) { const c = cars[i]; c.x += c.v * dt; if (Math.abs(c.x) > 210 || c.seg < base - 3) cars.splice(i, 1); }
    for (const st of C.streets) { if (st.s1 < base || st.s0 > base + D - 8) continue; if (st.next === undefined) { st.next = 0; for (let i = 0; i < 3; i++) spawnCar(st, (Math.random() * 2 - 1) * 170); } st.next -= dt; if (st.next <= 0) { spawnCar(st); st.next = (st.s1 - st.s0 > 12 ? 1.1 : 2.6) * (.5 + Math.random()); } }
  }
  /** Only what fits under the bridge drives under it. A street the trail comes down to has no through traffic at all. */
  const fits = (n, st) => { const s = S[n] && S[n][0][0]; return s && s.h / s.ppf < st.room - 1; };
  function spawnCar(st, x) { if (!st.grade && st.room < 7) return; if (C.cars) { const L = C.cars(st); if (!L) return; const n = L[Math.random() * L.length | 0]; if (!st.grade && !fits(n, st)) return; const near = Math.random() < .5, w = st.s1 - st.s0, v = 16 + Math.random() * 12; cars.push({ seg: Math.round(st.s0 + w * (near ? .34 : .62)), x: x ?? (near ? -200 : 200), v: near ? v : -v, n }); return; } const near = Math.random() < .5, big = st.s1 - st.s0 > 12, w = st.s1 - st.s0; const bus = near && big && (st.grade || fits('bus', st)) && Math.random() < .34; const v = 26 + Math.random() * 14; cars.push({ seg: Math.round(st.s0 + w * (near ? .34 : .62) + (big && Math.random() < .5 ? (near ? -2 : 2) : 0)), x: x ?? (near ? -200 : 200), v: near ? v : -v, n: bus ? S.busw && Math.random() < .65 ? 'busw' : 'bus' : KIND[Math.random() * 7 | 0], ghost: bus && Math.random() < .30 }); }
  let ghostSeen = null;

  // ---- weather --------------------------------------------------------------------------------------
  const motes = []; let moteKind = '';
  function weather(kind, dt, v, time) {
    if (kind !== moteKind) { moteKind = kind; motes.length = 0; const n = { petals: 60, leaves: 90, snow: 300, blizzard: 620, rain: 460, fireflies: 30, heat: 0 }[kind] || 0; for (let i = 0; i < n; i++) motes.push({ x: (Math.random() * 2 - 1) * 26, y: Math.random() * 24 - 6, z: 4 + Math.random() * 56, s: Math.random() * 6.28, k: Math.random() }); }
    if (!motes.length) return; const G = { petals: [2.2, 1.5], leaves: [4.2, 6], snow: [5.5, 2], blizzard: [8, 12], rain: [44, 5], fireflies: [0, .6] }[kind];
    if (kind === 'blizzard') for (let b = 0; b < 5; b++) { const yy = cam.hy + 14 + ((b * 47 + time * 61) % (H - cam.hy)), X = ((b * 163 + time * (210 + b * 40)) % (W + 160)) - 120, l = 60 + b * 14; for (let i = 0; i < l; i++) { const xx = X + i | 0, y2 = yy + Math.sin(i * .09 + b) * 2.5 | 0; if (xx >= 0 && xx < W && y2 >= 0 && y2 < H && ((i + b) & 1)) Gfx.add(y2 * W + xx, 46, 50, 54); } }
    for (const m of motes) {
      m.z -= (v * (kind === 'fireflies' ? 1 : .9) + 1) * dt; m.y -= G[0] * dt * (.6 + .8 * m.k); m.x += (Math.sin(time * 2.2 + m.s) * G[1] * .5 + (kind === 'leaves' || kind === 'blizzard' || kind === 'rain' ? G[1] : 0)) * dt;
      if (m.z < 2.4 || m.y < -12 || m.x > 34) { m.z = m.z < 2.4 ? 42 + Math.random() * 18 : 4 + Math.random() * 56; m.y = kind === 'fireflies' ? Math.random() * 10 - 11 : m.y < -12 ? 14 + Math.random() * 6 : Math.random() * 26 - 10; m.x = (Math.random() * 2 - 1) * 28; m.k = Math.random(); }
      const s = cam.f / m.z, x = cam.cx + m.x * s, y = cam.hy - m.y * s; if (x < 0 || x >= W || y < 0 || y >= H) continue;
      if (kind === 'snow' || kind === 'blizzard') { const c = m.z < 14 ? 0xffffffff : m.z < 30 ? 0xfff4ece0 : 0xffd8c8b8; Gfx.px(x, y, c); if (m.z < 16) { Gfx.px(x + 1, y, c); Gfx.px(x, y + 1, c); if (m.z < 8) Gfx.px(x + 1, y + 1, c); if (kind === 'blizzard') for (let i = 2; i < 26 / m.z + 3; i++) Gfx.px(x - i, y - (i >> 1), c); } }
      else if (kind === 'rain') { const l = clamp(26 / m.z * 5, 2, 15) | 0; for (let i = 0; i < l; i++) { const xx = x + i * .12 | 0, yy = y + i | 0; if (xx < W && yy < H) Gfx.add(yy * W + xx, 44, 54, 58); } }
      else if (kind === 'fireflies') { const b = Math.sin(time * 2 + m.s * 3); if (b > .1) { Gfx.glow(x, y, clamp(s * .5, 2, 7), [120, 170, 30], b); Gfx.px(x, y, 0xff8cffe8); } }
      else { const C1 = kind === 'petals' ? [0xfff0d8ff, 0xffffffff, 0xffd8a8f4] : [0xff2c66ec, 0xff30b8f8, 0xff2a2ab8, 0xff50dcff], c = C1[(m.k * C1.length) | 0], fl = Math.sin(time * 7 + m.s) > 0; Gfx.px(x, y, c); if (m.z < 26) { if (fl) Gfx.px(x + 1, y, c); else Gfx.px(x, y + 1, c); if (m.z < 12) { Gfx.px(x + 1, y + 1, c); Gfx.px(x + (fl ? 2 : 0), y + (fl ? 0 : 2), c); } } }
    }
  }

  // ---- frame ---------------------------------------------------------------------------------------
  function setCourse(c) {
    C = c; if (!c.xl) c.xl = c.xr = c.E; c.streetAt = new Array(c.N + 1).fill(null); for (const t of c.streets) for (let s = t.s0; s < t.s1; s++) c.streetAt[s] = t;
    c.blds = Array.from({ length: c.N + 1 }, () => []); for (let s = 0; s <= c.N; s++) for (const b of c.bld[s]) for (let q = b.a; q < b.b && q <= c.N; q++) c.blds[q].push(b); for (const l of c.blds) l.sort((a, b) => b.x - a.x);
    c.shadeK = new Float32Array(c.N + 1); for (let s = 0; s <= c.N; s++) if (c.shade[s] === 3) { let a = 0, b = 0; while (a < 5 && c.shade[s - a - 1] === 3) a++; while (b < 5 && c.shade[s + b + 1] === 3) b++; c.shadeK[s] = Math.min(a, b) / 5; }
    c.lampZ = []; for (let s = 0; s < c.N; s++) for (const o of c.obj[s]) if (o.lamp) c.lampZ.push({ z: s * c.SL, x: o.n === 'lamp' ? Math.sign(o.x) * 5 : 0 }); c.lampIx = new Int32Array(c.N + 1); let j = 0; for (let s = 0; s <= c.N; s++) { while (j < c.lampZ.length - 1 && Math.abs(c.lampZ[j + 1].z - s * c.SL) <= Math.abs(c.lampZ[j].z - s * c.SL)) j++; c.lampIx[s] = j; }
    cars.length = 0; fire.length = 0; stagePal.length = 0; palKey = ''; trainOn = false; El.reset(); for (const t of c.streets) { t.next = undefined; t.room = 99; for (let s = Math.max(0, t.s0 - 1); s <= Math.min(c.N, t.s1); s++) t.room = Math.min(t.room, c.y[s]); }
  }
  /**
   * Draw one frame. cam: { z, x, y (absolute eye height), f, cx, hy, sky, sk, stage }.
   * actors: sorted far to near, each { z, draw(sx, sy, scale, lo, yMax) } in world feet.
   */
  function frame(cm, actors, time, extra) {
    cam = cm; W = Gfx.W; H = Gfx.H; fb = Gfx.fb; if (!skyRows || skyH !== Math.max(40, Math.round(H * .62))) buildSky();
    decals = extra && extra.decals || []; background(cam, time);
    const SL = Course.SL; base = Math.floor(cam.z / SL); const fr = cam.z / SL - base; let ox = 0, dx = -C.curve[clamp(base, 0, C.N)] * fr;
    for (let n = 0; n <= D + 1; n++) { const sg = Math.min(C.N, base + n), z = n * SL - fr * SL; pz[n] = z; po[n] = ox; const zz = Math.max(z, .5), s = cam.f / zz; ps[n] = s; px[n] = cam.cx + (ox - cam.x) * s; py[n] = cam.hy + (cam.y - C.y[sg]) * s; pg[n] = cam.hy + cam.y * s; ox += dx; dx += C.curve[sg]; }
    // clip the segment under the camera to the near plane
    { const z = NEAR, t = (z - pz[0]) / (pz[1] - pz[0]); if (pz[0] < z && pz[1] > z) { const y = C.y[base] + (C.y[base + 1] - C.y[base]) * t; pz[0] = z; ps[0] = cam.f / z; px[0] = cam.cx + (po[1] * t - cam.x) * ps[0]; py[0] = cam.hy + (cam.y - y) * ps[0]; pg[0] = cam.hy + cam.y * ps[0]; } else if (pz[1] <= z) { const t2 = (z - pz[1]) / (pz[2] - pz[1]), y = C.y[base + 1] + (C.y[base + 2] - C.y[base + 1]) * t2; pz[1] = z; ps[1] = cam.f / z; px[1] = cam.cx + (po[1] + (po[2] - po[1]) * t2 - cam.x) * ps[1]; py[1] = cam.hy + (cam.y - y) * ps[1]; pg[1] = cam.hy + cam.y * ps[1]; pz[0] = z - .01; px[0] = px[1]; py[0] = py[1]; ps[0] = ps[1]; pg[0] = pg[1]; } } // a segment entirely behind the lens collapses onto its far end
    if (C.el) El.begin(kit$, trainOn ? train : null);
    const end = C.cut || C.N; if (C.cut && base + D > end) { const n = end - base; if (n > 0) Ends.behind(cam, C, pz[n], po[n]); } // past the last of the straight part the ground is a real place, not a strip of road
    // Which slab somebody is on is settled in whole numbers. Prizes lie exactly on the line between two, and there a comparison in feet comes out differently from one frame to the next.
    const nA = actors.length, on = i => Math.floor(actors[i].z / SL + 1e-6) - base; let ai = 0; while (ai < nA && on(ai) > D) ai++; // beyond the horizon
    let owed = -1; const stand = n => { // whatever stands on one slab of ground: drawn once the slab in front is down, or that one would cover its toes and half its shadow
      const sg = base + n;
      let here = false; for (let i = ai; i < nA && on(i) >= n; i++) { const a = actors[i]; if (a.K && !a.K.item && (a.x > 12.2 || a.x < -12.2)) { here = true; break; } } for (const o of C.obj[sg]) if ((o.y === undefined || o.y === 0) && !o.over && !(o.late && n > 3) && !(here && o.tree)) thing(n, o, time);
      while (ai < nA && on(ai) >= n) { actor(actors[ai], n); ai++; }
      if (here) for (const o of C.obj[sg]) if (o.tree && !o.y && !o.over) thing(n, o, time); // the planting is at the near edge of the slab, so anybody standing in the bed is behind it
      for (const o of C.obj[sg]) if (o.over) thing(n, o, time);
      if (C.late) for (const [q, o] of C.late) { const m = q - base; if (m > 3 && m <= D && Math.max(3, m - o.late) === n && q < end) { let y = H; for (let i = n + 1; i <= m; i++) if (py[i] < y) y = py[i]; thing(m, o, time, Math.ceil(y)); } } // names that hang beyond an arch of lights, a tunnel of leaves or a lamp are written over it, not under
    };
    for (let n = D; n >= 0; n--) {
      const sg = base + n; if (sg >= end || pz[n + 1] <= pz[n]) { continue; }
      street(n);
      for (const r of C.row[sg]) faces(n, r);
      for (const b of C.blds[sg]) if (!b.on) building(n, b);
      if (C.low[sg] === 1 && pz[n] > 16 && !C.grade[sg]) for (const c of cars) if (c.seg === sg) { const s = ps[n], sp = Gfx.pick(S[c.n][0], s), x = px[n] + c.x * s, y = pg[n], lo = Math.min(NF - 1, fogAt(pz[n]) + (dark > 0 ? 3 : 0)) * 256; if (c.ghost) { Gfx.blitHalf(sp, x, y, s / sp.ppf, litOf(sg, 0).subarray(lo), c.v < 0, H); if (pz[n] < 330 && x > 0 && x < W) ghostSeen = c; } else Gfx.blit(sp, x, y, s / sp.ppf, litOf(sg, 0), lo, c.v < 0, H); }
      // buildings and signs at street level sit behind the deck
      for (const o of C.obj[sg]) if (o.y !== undefined && o.y !== 0 && !o.big) thing(n, o, time); else if (o.big) thing(n, o, time);
      deck(n); if (C.el) El.shade(n);
      if (owed >= 0) { stand(owed); owed = -1; }
      if (sg && C.via[sg - 1] && !C.via[sg] && !C.grade[sg]) abut(n);
      for (const b of C.blds[sg]) if (b.on) building(n, b);
      for (const w of C.wal[sg]) sideWall(n, w); if (C.xwall) for (const w of C.xwall) if (w.s === sg) crossWall(n, w);
      if (C.grade && C.grade[sg]) for (const c of cars) if (c.seg === sg) { const s = ps[n], sp = Gfx.pick(S[c.n][0], s); if (pz[n] > NEAR) Gfx.blit(sp, px[n] + c.x * s, py[n], s / sp.ppf, litOf(sg, 0), Math.min(NF - 1, fogAt(pz[n]) + (dark > 0 ? 2 : 0)) * 256, c.v < 0, H); }
      if (C.mid) C.mid(n);
      if (C.el) El.slice(n); else if (sg >= C.over.s0 && sg < C.over.s1) ceiling(n); if (C.roofs) for (const q of C.roofs) if (sg >= q.s0 && sg < q.s1) slab(n, q);
      if (sg >= C.arch.s0 && sg < C.arch.s1) arch(n);
      if (py[n + 1] < py[n]) owed = n; else stand(n); // ground that tips away from you keeps its feet behind the crest
    }
    if (owed >= 0) stand(owed); while (ai < nA) { actor(actors[ai], 0); ai++; } if (C.el) El.after(time);
    if (flash > .05) for (let i = 0, e = W * H, q = flash * 56 | 0; i < e; i++) Gfx.add(i, q, q + 4, q + 8); // lightning lights everything, the sky twice
  }
  function actor(a, n) { const z = a.z - cam.z; if (z < NEAR) return; const t = clamp((z - pz[n]) / (pz[n + 1] - pz[n] || 1), 0, 1), s = cam.f / z, ox = po[n] + (po[n + 1] - po[n]) * t, sx = cam.cx + (ox + a.x - cam.x) * s, dy = C.y[base + n] + (C.y[Math.min(C.N, base + n + 1)] - C.y[base + n]) * clamp((a.z / Course.SL) - (base + n), 0, 1), sy = cam.hy + (cam.y - dy) * s; const q = High.now.k && a.K && !a.K.item && !a.h ? High.hop(a.pal + (a.x > 0 ? 1 : 0)) * (a.K.low ? .7 : 1.5) : 0; if (q) a.h += q; a.draw(sx, sy, s, Math.min(NF - 1, fogAt(z) + darkAt(a.z)) * 256, a); if (q) a.h -= q; }
  function darkAt(z) { if (dark <= 0) return 0; const lz = C.lampZ, i = C.lampIx[clamp(z / Course.SL | 0, 0, C.N)]; const d = lz.length ? Math.abs(z - lz[i].z) : 99; return Math.round(dark * (d < 11 ? 0 : d < 19 ? 1 : d < 28 ? 2 : 3)); }
  const deckY = z => { const f = clamp(z / Course.SL, 0, C.N - 1), i = f | 0; return C.y[i] + (C.y[i + 1] - C.y[i]) * (f - i); };
  /** Screen position of a world point on the deck. */
  function project(z, x, h = 0) { const f = (z - cam.z) / Course.SL + (cam.z / Course.SL - base), n = clamp(Math.floor(f), 0, D), t = f - n, s = cam.f / Math.max(1, z - cam.z), ox = po[n] + (po[n + 1] - po[n]) * t; return { x: cam.cx + (ox + x - cam.x) * s, y: cam.hy + (cam.y - deckY(z) - h) * s, s }; }
  function step(dt) { if (flock >= 0) flock += dt; for (let i = fire.length - 1; i >= 0; i--) { fire[i].t += dt; if (fire[i].t > 2.4) fire.splice(i, 1); } flash = Math.max(0, flash - dt * 3.4); if (trainOn) { train += (C.el ? 1 : 62) * dt; if (train > (C.el ? El.LAST : 330)) trainOn = false; } traffic(dt); }
  /** The street art has arrived: from the next frame on it is simply there. */
  function painted() { const r = S.a_road && S.a_road[0][0]; if (!r || TX.road) return; const a = new Uint8Array(16384); for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) a[y * 128 + x] = r.src[r.o + y * r.pw + x]; TX.road = TX.from(a); }
  /** For the routes that are not the trail as it is today: the same tools this file draws with. */
  const kit$ = { pz, px, py, pg, ps, po, TX, NEAR, D, S, mat, span: flatSpan, edgeX, lerpDeck, litOf, soften, fogAt, disc, get lo() { return rFog * 256; }, get lut() { return rLut; }, set lut(v) { rLut = v; }, get cam() { return cam; }, get base() { return base; }, get C() { return C; }, get W() { return W; }, get H() { return H; }, get fb() { return fb; }, get dark() { return dark; }, get L() { return L; }, strip, get skyPal() { return skyPal; }, get nearPal() { return nearPal; }, pal: k => stagePal[k] };
  return { star, warm() { star(0); const Q = S[C.sky || 'sky']; High.warm(W, H, Q && Q[Math.min(Q.length - 1, C.stages.length > 4 && cam ? cam.sk | 0 : 0)][0]); }, over: { cast: cosOver, old: oldOver, share: shareOver, ...SPECIAL }, D, kit: kit$, background(cm, time) { cam = cm; W = Gfx.W; H = Gfx.H; fb = Gfx.fb; if (!skyRows || skyH !== Math.max(40, Math.round(H * .62))) buildSky(); background(cm, time); }, SEASON, seasOver, painted, dyeRubber, frame, setCourse, setLight, setKit, initSky, initTex, weather, step, launch, cars, geese() { flock = 0; }, deckY, project, darkAt, RUNNERS, cosPal, sharePal, spPal, runPal, LIGHTS, COSTUMES, OLD, oldPal, oldOver, stagePal, fogAt,
    startTrain() { train = C.el ? 0 : -420; trainOn = true; }, setTrain(x) { trainOn = x !== null; if (trainOn) train = x; }, get trainOn() { return trainOn; }, get train() { return train; }, lightning() { flash = 1; }, takeGhost() { const g = ghostSeen; ghostSeen = null; return g; }, get L() { return L; }, get course() { return C; }, get dark() { return dark; } };
})();
