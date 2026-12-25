'use strict';
// The introductions. Leave the title alone for a while and it goes through the company one at a time: who is out there, what to hop, what to grab, what it
// helps to know, who is running and where to. Every card has a small window with the game's own artwork moving in it, a name, a line, and a tag that says what
// to do about it. Points are read from the table the game pays by.
const Cast = (() => {
  const { S, ix, clamp, lerp, rect, px, text, width, hex, pack, mix3 } = Gfx, { C, RGB } = UI, { wrap } = Words, save = Game.save, PAY = Game.PAY, fmt = Game.fmt;
  const LEAD = .3, STEP = 1.4, HOLD = 3.2; // seconds before the first card, from one card to the next, and after the last

  // ---- a little piece of trail in a window --------------------------------------------------------------------------------------------------------------
  // Whatever goes in a window is drawn as though the window were the whole screen, so the frame cuts off what does not fit. w, h: its size. t: seconds since
  // the card came up. F: the row people have their feet on, which is just out of sight when the window is short. PP: how many pixels tall a foot is there.
  let w = 0, h = 0, t = 0, F = 0, PP = 6.8, hy = 0, slide = 0, calm = false;
  const DAYS = { spring: ['crisp', 'spring'], summer: ['noon', 'summer'], fall: ['gold', 'fall'], winter: ['polar', 'winter'], storm: ['storm', 'spring'], night: ['night', 'summer'], dawn: ['dawn', 'spring'], dusk: ['sunset', 'fall'] };
  const luts = new Map(), skies = new Map(), BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  /** The game's own colors on a day like that. who: whose clothes to put on, 'far' for things in the distance. */
  function lut(day, who = '', no = 0) {
    const k = day + who + no; let p = luts.get(k); if (p) return p; const [l, s] = DAYS[day], own = who === 'run' ? World.RUNNERS[no >> 2].kits[no & 3] : who && who !== 'far' ? World.over[who].length ? World.over[who][no] : World.over[who] : null;
    p = Gfx.palette(Gfx.newPal(), World.LIGHTS[l], Object.assign([], World.seasOver[s], own), own ? 1.05 : 1, who === 'far' ? 1 : 0); luts.set(k, p); return p;
  }
  /** Six colors from top to bottom, dithered the way the big sky is. */
  function sky(day, to) {
    const k = day + to; let R = skies.get(k); if (!R) { const L = World.LIGHTS[DAYS[day][0]].sky; R = new Uint32Array(to * 4); for (let y = 0; y < to; y++) { const f = y / to * 4.999, i = f | 0; for (let x = 0; x < 4; x++) R[y * 4 + x] = pack(mix3(hex(L[i]), hex(L[i + 1]), Math.min(1, Math.floor((f - i) * 4 + (BAY[(y & 3) * 4 + x] + .5) / 16) / 4))); } skies.set(k, R); }
    const fb = Gfx.fb; for (let y = 0; y < to && y < h; y++) for (let x = 0; x < w; x++) fb[y * w + x] = R[y * 4 + (x & 3)];
  }
  /** A round treetop: dark underneath, light on the side the sun is on. */
  const crown = (x, y, r, c) => { for (let j = -Math.ceil(r); j <= r; j++) { if (j * j > r * r) continue; const n = Math.round(Math.sqrt(r * r - j * j)); for (let i = -n; i <= n; i++) { const l = -i * .5 - j; px(x + i, y + j, c[l > r * .55 || l > r * .15 && i + j & 1 ? 2 : l < -r * .25 ? 0 : 1]); } } };
  /** Sky, roofs, treetops and the path, with v feet of it gone by. seed: which block this is. o: { at: feet the path sits to the left, ce, re: half width of the concrete and of the rubber }. */
  function trail(day, v, seed, o = {}) {
    hy = Math.round(h * .45); sky(day, hy + 2); const p = lut(day), snow = DAYS[day][1] === 'winter', g = (n, k) => p[ix(n, k)], { at = 0, ce = 2.9, re = 4.1 } = o;
    { const sp = S.skynear[0][0]; Gfx.blit({ ...sp, o: sp.o + (seed * 211 + 40) % (sp.w - w), w, ax: 0, ay: 0 }, 0, hy - Math.min(17, h * .3), 1, lut(day, 'far'), 256 * 7, false, hy + 2); }
    const T = snow ? 'EVRG' : seed & 1 ? 'LEAFB' : 'LEAFA', c = [g(T, 1), g(T, 2), snow ? g('SNOW', 3) : g(T, 4)]; for (let i = -1; i * 7 < w + 8; i++) { const q = (i + 3) * 7 + seed * 13, x = i * 7 + q % 4, r = 2.4 + 3.4 * Math.abs(x - w / 2) / (w / 2) + q % 3 * .7; crown(Math.round(x), Math.round(hy + 1.5 - r * .55), r, c); }
    const K = 9 * (F - hy), fb = Gfx.fb; for (let y = hy; y < h; y++) {
      const d = y - hy + .5, s = d / (F - hy) * PP, z = K / d + v, b = Math.floor(z / 5) & 1, dash = ((z / 12) % 1 + 1) % 1 < .5, cx = w / 2 - at * s, edge = re * s + Math.max(.6, .16 * s), grass = snow ? g('SNOW', 2 + b) : g('GRASS', 2 + b), curb = snow ? g('SNOW', 1) : g('GRASS', 0), blue = g('RUBR', 1 + b), conc = g('CONC', 3 + b), paint = g('YPNT', 1);
      for (let x = 0; x < w; x++) { const q = Math.abs(x + .5 - cx); fb[y * w + x] = dash && q < Math.max(.5, .16 * s) ? paint : q < ce * s ? conc : q < re * s ? blue : q < edge ? curb : grass; }
    }
  }
  const nearest = (sp, p) => sp.reduce((a, q) => Math.abs(q.ppf - p) < Math.abs(a.ppf - p) ? q : a), fits = (sp, m) => sp.find(q => q.h <= m && q.w <= w - 4) || sp[sp.length - 1];
  /** Somebody or something with its feet at x, y, drawn at the size nearest to p pixels to the foot. Returns the drawing used. */
  function put(n, f, x, y, pal, p, flip) { const fr = S[n], sp = nearest(fr[(f | 0) % fr.length], p); x = Math.round(x + slide); if (y < h + 2) Gfx.shadow(x, y - 1, sp.w * .44, Math.max(1.3, sp.w * .10)); Gfx.blit(sp, x, Math.round(y), 1, pal, 0, flip, h); return sp; }
  /** One after another, each for a while, the next one coming in from the right. fn(which, how many so far). */
  function parade(L, stay, fn) { const n = Math.floor(t / stay), e = clamp((t % stay - stay + .26) / .26, 0, 1), k = e * e * (3 - 2 * e); if (e > 0 && !calm) { slide = -k * w; fn(L[n % L.length], n); slide = (1 - k) * w; fn(L[(n + 1) % L.length], n + 1); slide = 0; } else fn(L[n % L.length], n); }
  /** Anybody of this kind, coming this way, in clothes that suit them. */
  function person(kind, i, day, x = w / 2, view = '_f') { const K = Actors.KIND[kind], L = Actors.wear(K), own = K.pal === 'share'; return put(K.s + view, t * K.fps + i * 3, x, F, lut(day, own ? 'share' : 'cast', own ? i % 6 : L[(i * 7 + 3) % L.length]), PP); }
  function say(s, x, y) { const n = width('sk', s) + 6, up = Math.ceil(Gfx.rise('sk')), H = 9 + 2 * up; x = clamp(Math.round(x - n / 2), 1, w - n - 1); rect(x + 1, y, n - 2, H, C.ink); rect(x, y + 1, n, H - 2, C.ink); rect(x + 1, y + 1, n - 2, H - 2, C.white); text('sk', s, x + n / 2 + .5, y + 2 + up, .5); }
  const TUNE = ['..XX.', '..X.X', '..X..', '..X..', 'XXX..', 'XXX..', '.X...']; function note(x, y, c) { for (const [d, k] of [[1, C.ink], [0, c]]) TUNE.forEach((r, j) => { for (let i = 0; i < 5; i++) if (r[i] === 'X') px(x + i + d, y + j + d, k); }); }
  const flakes = n => { for (let i = 0; i < n; i++) { const v = 9 + i % 4 * 5, x = ((i * 37 + Math.sin(t * .9 + i) * 4) % w + w) % w, y = (i * 23 + (calm ? 0 : t * v)) % h; rect(x, y, i % 4 ? 1 : 2, i % 4 ? 1 : 2, C.white); } };
  const rain = n => { const c = RGB('#a8bcc8'); for (let i = 0; i < n; i++) { const y = (i * 31 + (calm ? 0 : t * (120 + i % 5 * 16))) % (h + 8) - 6, x = ((i * 19 - y * .22) % w + w) % w; for (let k = 0; k < 5; k++) px(x - k * .22, y + k, c); } };

  // ---- a poster behind something worth having -----------------------------------------------------------------------------------------------------------
  let ang = null; const angles = () => { if (!ang || ang.w !== w || ang.h !== h) { ang = new Uint8Array(w * h); ang.w = w; ang.h = h; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) ang[y * w + x] = (Math.atan2(y + .5 - h / 2, x + .5 - w / 2) / 6.28319 + .5) * 239.9; } return ang; };
  /** Twelve rays, turning slowly, with a lighter disc in the middle. */
  function rays(a, b, c) { const A = angles(), fb = Gfx.fb, r = calm ? 0 : t * 12 | 0, R = Math.min(w, h) * .40; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const d = Math.hypot(x + .5 - w / 2, y + .5 - h / 2); fb[y * w + x] = d < R - 3 || d < R && x + y & 1 ? c : ((A[y * w + x] + r) % 240 / 20 & 1) ? a : b; } }
  /** Two colors of cloth, woven so that every other stripe shows through. */
  function gingham(a, b, c, n = 7) { const fb = Gfx.fb, r = calm ? 0 : t * 5 | 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = (x + r) / n & 1, v = (y + r) / n & 1; fb[y * w + x] = u && v ? a : u || v ? b : c; } }
  /** White, with the two light blue stripes. */
  function flag() { const a = Math.round(h * .17), b = Math.round(h * .17); rect(0, 0, w, h, C.white); rect(0, a, w, b, RGB('#7cc4ec')); rect(0, h - a - b, w, b, RGB('#7cc4ec')); }
  /** Something to pick up, held up to the light: outlined, bobbing, with a glint here and there. */
  function prize(n, fps, back, plain) {
    back(); const sp = n === 'token' ? Gfx.coin(clamp(h - 18 | 1, 15, 27), calm ? 0 : t * 10 & 7) : fits(S[n][(t * fps | 0) % S[n].length], h - 9), x = Math.round((w - sp.w) / 2) + sp.ax, y = Math.round((h - sp.h) / 2 + (calm ? 0 : Math.sin(t * 3.2) * 1.7)) + sp.ay;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) Gfx.blitSolid(sp, x + a, y + b, 1, C.white, false, h); Gfx.blit(sp, x, y, 1, Gfx.flat, 0, false, h); if (plain || calm) return;
    for (let i = 0; i < 3; i++) { const q = t * .7 + i / 3, u = q % 1, n0 = (q | 0) * 17 + i * 31, X = 5 + n0 * 7 % (w - 10), Y = 5 + n0 * 5 % (h - 10), m = u < .42 ? Math.round(3 * Math.sin(u / .42 * 3.14)) : -1; for (let k = -m; k <= m; k++) { px(X + k, Y, C.white); px(X, Y + k, C.white); } }
  }

  // ---- what goes on in each window ------------------------------------------------------------------------------------------------------------------------
  const crowd = (day, L, stay, v, seed) => () => { trail(day, v * t, seed); parade(L, stay, (k, i) => person(k, i, day)); };
  const own = () => save.opt.runner === 2 ? 0 : save.opt.runner, dress = day => lut(day, 'run', own() * 4 + save.opt.kit), me = () => World.RUNNERS[own()].id;
  const SHOW = {
    walkers: crowd('spring', ['wa', 'ww', 'wt', 'wl', 'wh', 'wv', 'wo', 'wg'], 1.5, -4.8, 1), prams: crowd('summer', ['pram', 'dad', 'twin'], 1.7, -5, 4),
    phones() { trail('fall', -4.6 * t, 2); const K = Actors.KIND.wm, sp = nearest(S.wm_f[(t * K.fps | 0) % 8], 13); Gfx.blit(sp, Math.round(w / 2), 4 + sp.ay, 1, lut('fall', 'cast', 9), 0, false, h); for (let i = 0; i < 2; i++) { const q = calm ? .5 : (t * .5 + i / 2) % 1; if (q < .9) note(Math.round(w / 2 + (i ? 15 : -21) + Math.sin(q * 7 + i) * 1.5), Math.round(lerp(20, 2, q)), i ? C.yel : C.white); } },
    dogs() { trail('dawn', -4.6 * t, 3); parade([['dg', 6], ['df', 2], ['dd', 9]], 1.7, ([n, c], i) => { const p = lut('dawn', 'cast', c), y = Math.min(F, h - 4), sp = fits(S[n + '_f'][0], h - 8), X = w / 2 + slide - 4, y0 = y - sp.h * (n === 'dg' ? .50 : .42); for (let k = 0; k <= 36; k++) { const a = k / 36, q = X + 3 + a * (w / 2 + 6), r = lerp(y0, -3, a) + Math.sin(a * 3.14) * 5; px(q, r, p[ix('ACC', 2)]); px(q, r + 1, p[ix('ACC', 1)]); } put(n + '_f', t * 11, w / 2 - 4, y, p, sp.ppf); if (t > .5 && t < 1.5 && !i) say('WOOF!', w / 2 - 6, 2); }); },
    bikes() { // from a speck to a passing blur, with a moment in between to look them over
      trail('summer', 9 * t, 5); const go = 2.3, n = t / go | 0, u = calm ? 1 : t % go, a = clamp(u / .9, 0, 1), b = clamp((u - 1.75) / .5, 0, 1), z = lerp(lerp(46, 9, 1 - (1 - a) * (1 - a)), 3, b * b), s = 9 * PP / z, k = ['road', 'share', 'kid'][n % 3], K = Actors.KIND[k], sp = Gfx.pick(S[K.s + '_f'][(t * K.fps | 0) % S[K.s + '_f'].length], s), x = w / 2 + (n & 1 ? 1 : -1) * .5 * s, y = hy + s / PP * (F - hy); if (b >= 1) return;
      Gfx.shadow(x, y, sp.w * .4 * s / sp.ppf, .24 * s); Gfx.blit(sp, x, y, s / sp.ppf, lut('summer', k === 'share' ? 'share' : 'cast', k === 'share' ? 1 : [13, 0, 5][n % 3]), 0, false, h);
    },
    skaters() { trail('dusk', -13 * t, 6); person('blade', 2, 'dusk', w / 2 + (calm ? 0 : Math.sin(t * 2.4) * w * .2)); },
    geese() { trail('spring', 0, 7); const p = lut('spring', 'cast', 0), q = s => hy + s / PP * (F - hy); put('goose_f', t * 4 + 1, w * .80, q(3.5), p, 3.5); put('goose_f', t * 5 + 2, w * .20, q(4.9), p, 4.9); put('goose_f', t * 5, w * .52, Math.min(F, h - 4), p, h >= 46 ? 9.4 : 6.8); if (t % 3.2 > .5 && t % 3.2 < 1.5) say('HONK!', w * .52, 3); },
    chairs() { trail('winter', 0, 8); parade([0, 1, 2], 1.8, f => put('dibs', f, w / 2, Math.min(F, h - 5), lut('winter'), h >= 44 ? 9 : 6.2)); flakes(16); },
    cones() { trail('summer', 0, 9, { at: 1.1 }); const p = lut('summer'); for (const [s, x] of [[3.2, 3.1], [4.6, 1.5], [9, -.15]]) put('tcone', 0, w / 2 + x * s, Math.min(h - 4, hy + s / PP * (F - hy)), p, s); },
    limbs() { trail('storm', 0, 10); rain(16); parade([0, 1, 2], 2.6, f => { const y = Math.min(F, h - 6), sp = nearest(S.limb[f], h >= 46 ? 9 : 6.2), x = Math.round(w / 2 + slide); Gfx.shadow(x, y - 1, sp.w * .46, 3); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) Gfx.blitSolid(sp, x + a, y + b, 1, C.ink, false, h); Gfx.blit(sp, x, y, 1, lut('spring'), 0, false, h); }); rain(9); const q = t % 3.1; if (!calm && q > 1 && q < 1.12) for (let i = 0; i < w * h; i++) Gfx.add(i, 90, 96, 104); },
    darters() { trail('fall', 0, 11); const go = 1.3, n = t / go | 0, u = calm ? .5 : t % go / 1.15, k = n % 3 === 2 ? 'bun_s' : 'sqrl_s', L = n & 1; if (u < 1) put(k, t * 14, lerp(-18, w + 18, L ? 1 - u : u), Math.min(F, h - 6) - (n % 2) * 4, lut('fall', 'critter'), 9.4, !!L); },
    robots() { trail('summer', 0, 12); put('robot', t * 2.4, w / 2, Math.min(F, h - 2), lut('summer'), h >= 46 ? 9 : 6.2); },
    ice() { // sitting down was not the plan
      trail('winter', 0, 13); const p = lut('winter'), y0 = Math.min(F, h - 7), R = w * .37; for (let j = -5; j <= 5; j++) { const n = Math.round(Math.sqrt(1 - j * j / 30) * R); for (let x = -n; x <= n; x++) px(w / 2 + x, y0 + j, p[Math.abs(x) > n - 2 || j < -4 || j > 4 ? ix('SNOW', 2) : (x * .6 + j + 40) % 15 < 2.2 ? ix('SNOW', 4) : ix('WATR', 3)]); }
      const go = 2.6, u = calm ? .5 : t % go / go, k = lerp(-22, w + 22, u), fr = S[me() + '_sit'], n = nearest(fr[(t * 5 | 0) % fr.length], 10.6); Gfx.blit(n, Math.round(k), y0 + 3, 1, dress('winter'), 0, false, h); flakes(12);
    },
    tokens: () => prize('token', 0, () => rays(RGB('#1c3c84'), RGB('#28509c'), RGB('#3c6cc0'))), stars: () => prize('star', 7, flag, 1), water: () => prize('water', 5, () => rays(RGB('#0c5a78'), RGB('#147898'), RGB('#30a8c4'))),
    pizza: () => prize('pizza', 4, () => gingham(RGB('#c8283c'), RGB('#ec8c90'), RGB('#fff4ec')), 1), paleta: () => prize('pal', 5, () => rays(RGB('#e8901c'), RGB('#f8b838'), RGB('#ffe07c'))), giard: () => prize('giard', 5, () => rays(RGB('#1c5c34'), RGB('#2c7c40'), RGB('#6cb83c'))),
    slice() { prize('slice', 4, () => gingham(RGB('#2a2430'), RGB('#6a5a24'), RGB('#e0a81c'), 6), 1); const r = Math.min(w, h) * .43, cx = w / 2, cy = h / 2; if (!calm && t % 1.2 > .8) return; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const X = x + .5 - cx, Y = y + .5 - cy, d = Math.hypot(X, Y), on = q => d < r + q && d > r - 4 - q || d < r && Math.abs(X - Y) < 2.6 + q * 1.4; if (on(0)) px(x, y, C.red); else if (on(1)) px(x, y, C.ink); } },
    rubber() { // feet only
      trail('spring', 21 * t, 14, { at: 3.4, ce: 1.2, re: 5.6 }); const f = t * 13 | 0, sp = nearest(S[me() + '_runC'][f % 8], 14.4); Gfx.shadow(w / 2, h - 4, 11, 2.4); Gfx.blit(sp, Math.round(w / 2), h - 4, 1, dress('spring'), 0, false, h); if (calm) return; for (let i = 0; i < 9; i++) { const q = (t * 3.2 + i / 9) % 1, sd = i & 1 ? 1 : -1; rect(w / 2 + sd * (6 + q * (8 + i)), h - 6 - Math.sin(q * 3.14) * (5 + i), 2, 2, i % 3 ? RGB('#8cc2e8') : C.white); }
    },
    drafting() { // the air parts for whoever is in front, and there is a quiet place right behind them
      trail('fall', 17 * t, 15); const s = h >= 46 ? 4.9 : 3.5, y = Math.round(hy + s / PP * (F - hy)) - 2; for (const sd of [-1, 1]) for (let i = 0; i < 5; i++) { const q = calm ? i / 5 : (t * 1.7 + i / 5 + (sd > 0 ? .1 : 0)) % 1, x = w / 2 + sd * (8 + q * w * .34), Y = lerp(y - s * 5, h + 6, q); for (let k = 0; k < 7; k++) px(x + sd * k * .34, Y + k, C.white); }
      put('jf_r', t * 13, w / 2, y, lut('fall', 'cast', 5), s); const q = calm ? 0 : t * 1.5 % 1, n = Math.max(1, Math.round((h - y) / 7)); for (let j = 0; j < n; j++) { const Y = y + 3 + (j + 1 - q) * 7, r = 5; for (let i = -r; i <= r; i++) for (let k = 0; k < 4; k++) if (Y + Math.abs(i) * .6 + k > y + 2) px(w / 2 + i, Y + Math.abs(i) * .6 + k, k === 0 || k === 3 ? C.ink : C.lime); }
    },
    close() { // between two people, again and again, and the number goes up every time
      trail('summer', 11 * t, 16); const go = .95, n = t / go | 0, u = calm ? .3 : t % go / go, k = 2 + n % 8, s = lerp(12, 3.4, 1 - (1 - u) * (1 - u)), y = hy + s / PP * (F - hy), back = u > .5, run = () => { const sp = Gfx.pick(S[me() + '_runC'][(t * 13 | 0) % 8], s); Gfx.blit(sp, w / 2, y, s / sp.ppf, dress('summer'), 0, false, h); };
      if (back) run(); person('wo', 1, 'summer', w * .09, '_r'); person('wl', 4, 'summer', w * .91, '_r'); if (!back) run(); text(k > 4 ? 'pop3' : 'pop', 'x' + k, w / 2 + 1, 2 - Math.round(Math.max(0, .2 - u) * 12), .5);
    },
    high() { const c = High.NEON, b = calm ? 0 : t * 160 / 60, i = Math.floor(b), f = b % 1; rays(c[i % 6], c[(i + 2) % 6], C.white); const fr = S[me() + '_front'], sp = fr[(t * 13 | 0) % fr.length][0]; Gfx.blit(sp, Math.round(w / 2), 5 - Math.round(4 * f * (1 - f) * 4) + sp.ay, 1, World.star(i), 0, false, h); },
    signs() { // the whole width of the path, and a board that says what to do about it
      const n = t / 1.7 | 0, b = n & 1; trail(b ? 'fall' : 'summer', 0, 17 + b); const y = Math.min(F, h - 3); for (let i = 0; i < 5; i++) { const x = w * (.06 + .22 * i); if (b) put(['st', 'sp', 'sd', 'st', 'sp'][i] + '_r', t * 3 + i * 3, x, y - (i & 1) * 2, lut('fall', 'cast', [4, 9, 12, 2, 13][i]), h >= 46 ? 3.5 : 2.5); else put('goose_f', t * 5 + i, x, y - (i & 1) * 2, lut('summer', 'cast', 0), h >= 46 ? 4.9 : 3.5); }
      const a = b ? 'HEY!' : 'HOP', W = Math.min(w - 6, 40), X = Math.round((w - W) / 2), H = 19 + (Words.tight ? 4 : 0); rect(X - 1, 2, W + 2, H + 2, C.ink); rect(X, 3, W, H, C.org); rect(X, 3, W, 1, RGB('#ffcc78')); for (let i = 0; i < 3; i++) { const cx = X + W / 2 + (i - 1) * 9; rect(cx - 1, 5, 2, 4, C.ink); rect(cx - 1, 10, 2, 1, C.ink); } rect(X, 12, W, H - 9, (t * 5 | 0) & 1 ? C.yel : C.white); { const f = Gfx.fit(['tk', 'sk'], a, W - 2), cap = f === 'tk' ? 10 : 5; text(f, a, w / 2 + .5, 12 + (H - 9 - cap) / 2 + .5, .5); }
    },
    gates() { // through the gate and into the next season
      const go = 2.6, n = t / go | 0, u = calm ? 1.2 : t % go, day = ['spring', 'summer', 'fall', 'winter'][n % 4], a = clamp(u / .8, 0, 1), b = clamp((u - 1.9) / .6, 0, 1), k = 9 / lerp(lerp(60, 9, 1 - (1 - a) * (1 - a)), 2.4, b * b); trail(day, 15 * t, 18 + n % 4);
      const W = (w - 6) * k, y = hy + (F - hy) * k, y1 = y - (F - 3) * k, x = w / 2 - W / 2, th = Math.max(1, 2 * k), bh = Math.max(2, 15 * k), p = lut('summer'), G = i => p[ix('GALV', i)]; if (b < 1) {
        for (const X of [x, x + W - th]) { rect(X - 1, y1, th + 2, y - y1 + 1, C.ink); rect(X, y1, th, y - y1, G(3)); } rect(x - 1, y1 - 1, W + 2, th + 2, C.ink); rect(x, y1, W, th, G(3)); rect(x + 2 * k, y1 + th + k, W - 4 * k, bh, C.ink); rect(x + 2 * k, y1 + th + k, W - 4 * k, Math.max(1, k), RGB('#2850b4'));
        const add = '+' + Game.EXT[save.opt.dir][n % 4]; if (k > .97 && k < 1.12) text('leds', add, w / 2 + .5, y1 + th + k + bh / 2 - 4, .5); else rect(w / 2 - 8 * k, y1 + th + k + bh * .4, 16 * k, Math.max(1, bh * .35), RGB('#ffa020')); }
    },
  };
  /** One of the four, running straight at you, as much of them as fits. */
  const star = (r, day, seed) => () => { trail(day, -22 * t, seed); const R = World.RUNNERS[r], fr = S[R.id + '_front'], sp = fr[(t * (R.bike ? 9 : 13) | 0) % fr.length][0], x = Math.round(w / 2), y = 5 + sp.ay; if (r === 2 && !save.wheels) { sky('night', h); for (const [a, b] of [[1, 0], [-1, 0], [0, -1]]) Gfx.blitSolid(sp, x + a, y + b, 1, RGB('#5c6cb8'), false, h); Gfx.blitSolid(sp, x, y, 1, RGB('#1c2350'), false, h); UI.padlock(x, Math.round(h * .62)); return; } Gfx.blit(sp, x, y, 1, lut(day, 'run', r * 4 + (save.opt.runner === r ? save.opt.kit : 0)), 0, false, h); };
  /** Straight ahead at the far end of each route, or as much of it as anybody is allowed to know. */
  const VIEW = {
    E() { trail('dawn', 24 * t, 20); const y = hy; sky('dawn', y + 2); const sp = S.sky[0][0], k = clamp((y + 3) / 98, .28, .46), n = Math.ceil(w / k); Gfx.blitSoft({ ...sp, o: sp.o + 622 - Math.round(n * .56), w: n, ax: 0, ay: sp.h }, 0, y + 3, k, lut('dawn', 'far'), 256 * 5, y + 1); const c = lut('dawn'); for (let i = -1; i * 6 < w + 8; i++) crown(i * 6 + (i & 1), y + 1, 2 + Math.abs(i * 6 - w / 2) / w * 5, [c[ix('LEAFA', 1)], c[ix('LEAFA', 2)], c[ix('LEAFA', 4)]]); away('dawn'); },
    W() { trail('dusk', 24 * t, 21); const y = hy; sky('dusk', y + 2); const r = Math.min(w, h) * .27; for (let j = -Math.ceil(r); j <= 2; j++) { const n = Math.round(Math.sqrt(Math.max(0, r * r - j * j))); if (j > -r * .5 && (j + 40) % 4 === 0) continue; rect(w / 2 - n, y - 2 + j, n * 2, 1, RGB(j < -r * .55 ? '#fff4b0' : j < -r * .2 ? '#ffd070' : '#ff9840')); } const c = lut('dusk'); for (let i = -1; i * 7 < w + 8; i++) if (Math.abs(i * 7 - w / 2) > 7) crown(i * 7, y + 1, 1.5 + Math.abs(i * 7 - w / 2) / w * 9, [c[ix('LEAFA', 0)], c[ix('LEAFA', 0)], c[ix('LEAFA', 1)]]); away('dusk'); },
    L() { // the end of the path is wet
      const y = Math.round(h * .42), c = lut('dawn'), W = i => c[ix('WATR', i)]; hy = y; sky('dawn', y + 1); for (let j = y; j < h; j++) { const d = j - y, z = 90 / (d + 1); for (let x = 0; x < w; x++) { const q = Math.sin(x * .55 / (1 + d * .05) + z * 1.7 + (calm ? 0 : t * 1.6) + (j * 7 % 5)); px(x, j, W(q > .86 ? 4 : q > .2 ? 2 : 1)); } } { const r = Math.min(w, h) * .13; crown(Math.round(w * .3), y - Math.round(r * .5), r, [RGB('#ffc060'), RGB('#ffe08c'), RGB('#fff6c8')]); rect(0, y, w, 1, W(0)); for (let x = 0; x < w; x++) for (let j = 0; j < 2; j++) px(x, y + 1 + j, W(2)); for (let j = 0; j < h * .3; j++) if (j % 3 !== 1) { const n = 2 + Math.round(2 * Math.sin(j * 1.3 + (calm ? 0 : t * 3)) + j * .12); rect(w * .3 - n, y + 2 + j, n * 2, 1, RGB('#ffd88c')); } }
      const boat = (x, Y, k, a) => { Y = Math.round(Y + (calm ? 0 : Math.sin(t * 1.9 + x))); for (let j = 0; j < 11 * k; j++) { const n = j * .52; rect(x - n, Y - 11 * k + j, n, 1, C.white); if (j > 2 * k) rect(x + 1, Y - 11 * k + j, n * .62, 1, a); } rect(x - 6 * k, Y, 12 * k, Math.max(1, k * 1.4), RGB('#7c2c24')); rect(x - 5 * k, Y + k * 1.4, 10 * k, 1, C.ink); }; boat(w * .78, y + h * .10, 1, C.red); boat(w * .57, y + h * .04, .55, C.sky);
      const F0 = h - 1, fb = Gfx.fb, top = y + h * .24; for (let j = Math.round(top); j < h; j++) { const s = (j - y) / (F0 - y), n = s * w * .34, z = 40 / s; for (let x = Math.ceil(w / 2 - n * 1.28); x < w / 2 + n * 1.28; x++) { const q = Math.abs(x + .5 - w / 2); if (x >= 0 && x < w) fb[j * w + x] = c[q < n ? ix('CONC', 3 + (Math.floor(z / 9) & 1)) : ix('RUBR', 2)]; } } rect(w / 2 - (top - y) / (F0 - y) * w * .34 * 1.28, top - 1, (top - y) / (F0 - y) * w * .34 * 2.56, 1, C.white);
      if (Game.lake()) { away('dawn'); return; } for (let i = 0; i < w * h; i++) fb[i] = ((fb[i] >>> 1 & 0x7f7f7f) + 0x201008 | 0xff000000) >>> 0; UI.padlock(Math.round(w / 2), Math.round(h * .52));
    },
    R() { rect(0, 0, w, h, UI.PAPD); for (let i = 0; i < 14; i++) { const f = calm ? 0 : t * 11 | 0; px((i * 7919 + f * 4421) % w, (i * 6271 + f * 3571) % h, i % 3 ? UI.PAP : UI.SEP); } const r = Math.round(Math.min(w, h) * .45), k = save.routes.R; UI.dial(Math.round(w / 2), Math.round(h / 2), r, calm ? .3 : t * .5 % 1); const a = k ? '1873' : '?', f = k ? 'films' : 'film', n = k ? 15 : 12, m = k ? 7 : 14; rect(w / 2 - n, h / 2 - m, 2 * n + 1, 2 * m, UI.PAP); text(f, a, Math.round(w / 2) + 1, Math.round(h / 2) - (k ? 5 : 12), .5, 1); },
  };
  /** The runner of the moment, seen from behind, on the way there. */
  function away(day) { const id = World.RUNNERS[save.opt.runner].id, fr = S[id + '_runC'], sp = nearest(fr[(t * 13 | 0) % fr.length], 14.4), k = (h - 8) * .52 / 85; Gfx.shadow(w / 2, h - 5, sp.w * k * .42, 2); Gfx.blitSoft(sp, Math.round(w / 2), h - 5, k, lut(day, 'run', save.opt.runner * 4 + save.opt.kit), 0, h); }

  // ---- what the cards say ---------------------------------------------------------------------------------------------------------------------------------
  const HEY = ['HEY!', RGB('#c84c1c')], HOP = ['HOP', RGB('#2c78b4')], ROUND = ['GO AROUND', RGB('#4c5278')], worth = s => [s, C.yel, 1], city = s => [s, RGB('#1c6a6e')];
  /** [title, line under it, cards], and a card is [what is in the window, name, line, tag, something extra under the line]. */
  const BILL = () => [
    ['WATCH OUT FOR', 'SHOUT, HOP, OR GO THE LONG WAY AROUND', [
      ['walkers', 'WALKERS', 'SHOUT EARLY AND MOST OF THEM MAKE ROOM.', HEY], ['phones', 'HEADPHONES', "THEY CAN'T HEAR YOU, AND THEY'RE NOT LOOKING.", ROUND],
      ['prams', 'STROLLERS', 'WIDE LOADS. RUN INTO ONE AND YOU GO DOWN.', HEY], ['dogs', 'DOGS', 'HOP THE DOG. THE LEASH IS THE REAL TRAP.', HOP],
      ['bikes', 'CYCLISTS', 'QUICK, AND OFTEN COMING STRAIGHT AT YOU.', ROUND], ['skaters', 'SKATERS', 'THEY SWERVE ALL OVER UNTIL THEY HEAR YOU.', HEY]]],
    ['HOP OVER THESE', 'SHOUTING WILL NOT HELP', [
      ['geese', 'GEESE', 'THEY WERE HERE FIRST, AND THEY WILL SAY SO.'], ['chairs', 'DIBS CHAIRS', "SOMEBODY SHOVELED THAT SPOT. DON'T MOVE THE CHAIR."],
      ['cones', 'CONES', 'THE BLUE RUBBER IS ALWAYS BEING FIXED SOMEWHERE.'], ['limbs', 'BRANCHES', 'LEFT BY THE LAST STORM. WIDER THAN THEY LOOK.'],
      ['darters', 'SQUIRRELS', 'THEY NEVER LOOK BOTH WAYS. NEITHER DO THE RABBITS.'], ['robots', 'ROBOTS', "SOMEBODY'S LUNCH, WAITING FOR A GAP."],
      ['ice', 'ICE', 'NO GRIP AT ALL. HOP IT, OR LINE UP EARLY.']]],
    ['GRAB THESE', 'RUN RIGHT THROUGH THEM', [
      ['tokens', 'TOKENS', 'THE L QUIT TAKING THEM IN 1999. YOUR RING STILL DOES.', worth('+' + PAY.token)], ['water', 'WATER', 'TAKE A SIP. THE CLOCK CAN WAIT.', worth('+3 SEC')],
      ['stars', 'STARS', 'FOUR ON EVERY RUN, LIKE THE FLAG. ALL FOUR ADD TIME.', worth('+' + fmt(PAY.star))], ['pizza', 'TAVERN CUT', 'THIN PIZZA, CUT IN SQUARES. DIBS ON THE CORNERS.', worth('+' + fmt(PAY.pizza))],
      ['paleta', 'PALETAS', 'LISTEN FOR THE BELLS. THEY FILL A BIG PIECE OF THE RING.', worth('+' + fmt(PAY.paleta))], ['giard', 'HOT GIARDINIERA', "A RUNNER'S HIGH ON THE SPOT. IT GOES ON EVERYTHING.", ['HIGH!', RGB('#d83c8c')]],
      ['slice', 'TRIANGLE SLICE', 'FROM OUT OF TOWN. LEAVE IT WHERE IT IS.', ['-606', RGB('#c01c30')]]]],
    ['GOOD TO KNOW', 'FREE ADVICE FROM A REGULAR', [
      ['rubber', 'BLUE RUBBER', 'FAST FOR FOUR SECONDS AT A TIME. BIKES SINK IN.'], ['drafting', 'DRAFTING', 'TUCK IN BEHIND SOMEBODY QUICK AND LET THEM DO THE WORK.'],
      ['close', 'CLOSE CALLS', 'THE CLOSER YOU PASS, THE LONGER THE CHAIN. UP TO X9.'], ['high', "RUNNER'S HIGH", 'FILL THE RING AND SET IT OFF. PEOPLE BOUNCE RIGHT OFF YOU.'],
      ['signs', 'ORANGE SIGNS', 'NO WAY AROUND. SHOUT OR HOP, WHICHEVER IT SAYS.'], ['gates', 'CHECKPOINTS', 'A NEW SEASON AND MORE TIME, IF YOU GET THERE.']]],
    ["WHO'S RUNNING", 'NAMED FOR STREETS THE TRAIL CROSSES', [
      [star(0, 'dawn', 22), 'PAULINA', 'RUNS IN ANY WEATHER, AND WILL TELL YOU ABOUT IT.', city('1700 W')], [star(1, 'fall', 23), 'FRANCISCO', 'TRAINING FOR OCTOBER SINCE LAST OCTOBER.', city('2900 W')],
      [star(3, 'summer', 24), 'HONORE', 'SAYS GOOD MORNING TO EVERYBODY. EVERYBODY.', city('1832 W')],
      save.wheels ? [star(2, 'night', 25), 'OAKLEY', 'ON A DIVVY, AND LATE. FASTER, BUT TURNS WIDER.', city('2300 W')] : [star(2, 'night', 25), '? ? ?', 'SOMEBODY FASTER. FINISH A RUN TO FIND OUT WHO.']]],
    ['WHERE TO RUN', Game.lake() && save.routes.R ? 'PICK ONE. PICK ALL OF THEM.' : 'SOME OF THESE YOU HAVE TO EARN', [
      [VIEW.E, 'RUN EAST', 'RIDGEWAY TO ASHLAND, TOWARD THE SKYLINE. START HERE.'], [VIEW.W, 'RUN WEST', 'ASHLAND TO RIDGEWAY, INTO THE WIND AND THE SUNSET.', ['HARDER', RGB('#c84c1c')]],
      Game.lake() ? [VIEW.L, 'TO THE LAKE', 'OVER THE RIVER, PAST THE ZOO AND OFF THE END OF THE PIER.', city('SOON')] : [VIEW.L, 'TO THE LAKE', 'OVER THE RIVER TO THE BEACH. FINISH EAST AND WEST TO OPEN IT.', null, ticks],
      save.routes.R ? [VIEW.R, 'THE OLD LINE', '1873 TO 2015, BACK WHEN ALL OF THIS WAS A RAILROAD.', city('1873')] : [VIEW.R, '? ? ?', 'SOMETHING RAN HERE LONG BEFORE THE TRAIL. ASK A LOCAL.']]],
  ];
  /** Two boxes to check: been east, been west. */
  function ticks(x, y) { for (const [d, n] of [['E', 'EAST'], ['W', 'WEST']]) { const on = save.done[d]; rect(x, y, 9, 9, on ? C.lime : C.gray); rect(x + 1, y + 1, 7, 7, C.deep); if (on) for (let i = 0; i < 7; i++) { const a = x + 1 + i, b = y + (i < 2 ? 3 + i : 7 - i); rect(a, b, 1, 2, C.lime); } x += 12 + text(on ? 'sp' : 'sg', n, x + 12, y + 2) + 7; } }

  // ---- laying them out ------------------------------------------------------------------------------------------------------------------------------------
  let made = null, key = '';
  /** Every sheet there is for a screen this size: long lists are split wherever the glass runs out. cy: the row the words TAP TO RUN are on, mid: where they are centered. */
  function sheets(W, H, port, cy, mid) {
    const k = [W, H, port, Words.lang, save.wheels > 0, save.done.E, save.done.W, !!save.routes.R].join(); if (k === key) return made; key = k; const top = port ? (H > 440 ? 40 : 35) : 25, low = Words.tight ? 40 : 36, end = cy - (port ? 12 : 8), left = port || Math.abs(mid - W / 2) < 2 ? end : H - 32; // sideways, the left half can run on down beside the words
    const a = Math.floor((left - top) / low), b = port ? 0 : Math.floor((end - top) / low), cap = Math.max(1, a + b); made = [];
    BILL().forEach(([title, sub, list], group) => { const parts = Math.ceil(list.length / cap); for (let i = 0, at = 0; i < parts; i++) { const n = Math.ceil((list.length - at) / (parts - i)), cards = list.slice(at, at + n); at += n; const L = port ? n : Math.max(Math.ceil(n / 2), n - b), R = n - L, rh = Math.min(n > 4 ? 60 : port ? 84 : 66, Math.floor((left - top) / L), R ? Math.floor((end - top) / R) : 99); made.push({ title, sub, cards, group, L, rh, top, end, no: made.length, len: LEAD + n * STEP + HOLD }); } });
    return made;
  }
  const cut = new Map();
  /** Break a line where a reader would: after a sentence if there is one, after a comma if that comes out about even, and otherwise wherever the parts are the same length. Never a word by itself. */
  function even(st, s, room) {
    const k = Words.lang + st + room + s; let L = cut.get(k); if (L) return L; L = wrap(st, s, room); const T = Words.tr(s), W = q => width(st, Words.put(q)); if (L.length === 2) {
      let best = null; for (const m of T.matchAll(/[.!?,\u3002\uff01\uff1f\uff0c]\s*/g)) { const at = m.index + m[0].length, a = T.slice(0, m.index + 1), b = T.slice(at); if (!b || /\d$/.test(T.slice(0, m.index)) && /^\d/.test(b)) continue; const x = W(a), y = W(b), q = Math.min(x, y) / Math.max(x, y), full = !/[,\uff0c]/.test(m[0]); if (x > room || y > room || q < (full ? .34 : .5)) continue; const v = q + (full ? .5 : 0); if (!best || v > best.v) best = { v, L: [a, b] }; }
      if (best) L = best.L; else for (let r = room - 4; r > room * .5; r -= 4) { const q = wrap(st, s, r); if (q.length > 2 || q.some(l => W(l) > room)) break; L = q; }
    } else if (L.length > 2) for (let r = room - 4; r > room * .5; r -= 4) { const q = wrap(st, s, r); if (q.length > L.length || q.some(l => W(l) > room)) break; L = q; }
    if (cut.size > 300) cut.clear(); cut.set(k, L); return L;
  }
  let glass = null;
  const tags = (cards, tw, cw) => ['tp', 'sp'].find(f => cards.every(c => !c[3] || width('tyy', c[1]) + width(f, c[3][0]) + 14 <= cw - tw - 13)) || 'sp';
  function card([what, name, line, tag, extra], x, y, cw, ch, age, ft, quick) {
    const e = calm ? 1 : clamp(age / .24, 0, 1), X = Math.round(x + Math.pow(1 - e, 3) * cw * .6), hot = age < STEP && !quick, edge = hot ? C.yel : RGB('#3c4680'), tw = clamp(ch - 2, 38, 62), th = ch - 2; rect(X + 1, y + 2, cw, ch, C.ink); UI.box(X, y, cw, ch, C.navy, edge);
    if (!glass || glass.length < tw * th) glass = new Uint32Array(tw * th); const still = calm; show(what, tw, th, age, still, glass); calm = still; Gfx.paste(glass, tw, th, X + 1, y + 1); rect(X + 1 + tw, y + 1, 1, th, edge);
    const tx1 = X + tw + 8, right = X + cw - 5; let room = right - tx1; const tall = Words.tight, up = Math.ceil(Gfx.rise('sp')); const gw = tag ? width(ft, tag[0]) + (ft === 'tp' ? 8 : 7) : 0;
    const f = Gfx.fit(['tyy', 'syy'], name, room - (gw ? gw + 4 : 0)), lead = tall ? 12 : 8 + Words.acc, st = wrap('sp', line, room).length * lead + 15 + (extra ? 13 : 0) > ch - 3 ? 'm' : 'sp', L = even(st, line, room), drop = tall ? clamp(ch - 5 - lead * L.length - (extra ? 14 : 0), 15, 18) : 15 + Words.acc, hgt = drop + (L.length - 1) * lead + 5 + (extra ? 14 : 0), y0 = Math.round(y + (ch - hgt) / 2);
    text(f, name, tx1, y0 + (f === 'syy' ? 3 : 0)); if (tag) { const cap = ft === 'tp' ? 10 : 5, u = Math.ceil(Gfx.rise(ft)), gh = cap + 4 + 2 * u, y1 = y0 + 5 - Math.round(gh / 2) + (tall ? 1 : 0); rect(right - gw + 1, y1, gw - 2, gh, tag[1]); rect(right - gw, y1 + 1, gw, gh - 2, tag[1]); text(tag[2] ? ft === 'tp' ? 'tk' : 'sk' : ft, tag[0], right - gw / 2 + .5, y1 + 2 + u, .5); }
    L.forEach((l, i) => text(st, l, tx1, y0 + drop + i * lead, 0, 1)); if (extra) extra(tx1, y0 + hgt - 9);
  }
  /** Draw one sheet, T seconds into it. at: which one this is, out of how many. quick: somebody turned to it by hand, so no waiting for the cards. */
  function draw(q, T, W, H, port, still, at, quick) {
    calm = still; const { top, L, rh, cards, len } = q, m = port ? 7 : 8, gap = port && H > 440 ? 4 : 3, cw = port ? W - 2 * m : Math.floor((W - 3 * m) / 2), out = still ? 0 : clamp((T - len + .2) / .2, 0, 1), dx = -Math.round(out * out * (W + 10));
    if (port) { const f = Gfx.fit(['h', 'ty', 'sy'], q.title, W - 12); text(f, q.title, W / 2, top - 32 + (f === 'h' ? 0 : 3), .5); text(Gfx.fit(['s', 'm'], q.sub, W - 8), q.sub, W / 2 + 1, top - 12, .5); } else { text('h', q.title, m, 5); const x = m + width('h', q.title) + 10; text(Gfx.fit(['s', 'm'], q.sub, W - x - m - made.length * 6), q.sub, x, 11); }
    made.forEach((_, i) => { const x = Math.round(port ? W / 2 - made.length * 3 + i * 6 + 1 : W - m - (made.length - i) * 6 + 2), y = port ? q.end + 3 : 12; rect(x - 1, y - 1, 5, 5, C.ink); rect(x, y, 3, 3, i === at ? C.yel : C.gray); }); // which page this is
    const room = (q.end - top - rh * L) * (port ? .5 : 0) | 0, ft = tags(cards, clamp(rh - gap - 2, 38, 62), cw); cards.forEach((c, i) => { const age = quick ? T - i * .05 : T - LEAD - i * STEP; if (age < 0) return; const right = !port && i >= L, x = right ? 2 * m + cw : m, y = top + Math.max(0, room) + (right ? i - L : i) * rh; card(c, x + dx, y, cw, rh - gap, age, ft, quick); });
  }
  /** What is in one window, w by h, t seconds after it opened, drawn into buf. */
  function show(what, W, H, time, still, buf) { w = W; h = H; t = time; calm = !!still; PP = h >= 38 ? 6.8 : 4.9; F = Math.max(h - 4, PP > 6 ? 46 : 34); Gfx.aim(W, H, buf); try { (typeof what === 'function' ? what : SHOW[what])(); } finally { slide = 0; Gfx.aim(); } }
  return { STEP, LEAD, SHOW, VIEW, BILL, star, sheets, draw, show };
})();
