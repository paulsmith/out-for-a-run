'use strict';
// Pixel lettering, panels, buttons, and everything that sits on top of the race.
const UI = (() => {
  const { S, ix, clamp, lerp, rect, px, dim, text, width, flat } = Gfx, rnd = Math.random;
  const RGB = h => Gfx.pack(Gfx.hex(h)), { f: tx, tr } = Words;
  // colours borrowed from the trail's own signs, the city flag, and the L
  const C = { ink: RGB('#14101c'), navy: RGB('#161c46'), deep: RGB('#0e1230'), teal: RGB('#14787c'), tealL: RGB('#2cb8ac'), tealD: RGB('#0c4450'), white: RGB('#ffffff'), pale: RGB('#d8e4f0'), gray: RGB('#7a86a0'), dgray: RGB('#3a3f5c'), yel: RGB('#ffd83c'), org: RGB('#fc8c28'), red: RGB('#e8283c'), sky: RGB('#62c8f4'), green: RGB('#0c7a4a'), greenD: RGB('#06482c'), lime: RGB('#9cd830'), pink: RGB('#fc5cac'), blue: RGB('#2c78b4') };
  const SEASC = { dawn: RGB('#ff9cc8'), noon: RGB('#5cc84c'), gold: RGB('#fc8c28'), frost: RGB('#9cd8f8'), night: RGB('#9064e8'), storm: RGB('#6ca0a0'), crisp: RGB('#fc8c28'), polar: RGB('#c8ecff'), sunset: RGB('#ff5c50'), y1873: RGB('#c4a878'), y1913: RGB('#8cb4c8'), y1941: RGB('#f0784c'), y1977: RGB('#a8a0b0'), y2001: RGB('#7cc848'), l1: RGB('#6c7cd0'), l2: RGB('#ffb060'), l3: RGB('#5cc84c'), l4: RGB('#9064e8'), l5: RGB('#ff9cb0') };
  const ICONLUT = flat;

  function init() {
    const st = Gfx.style;
    High.styles(); st('num', 'j25', ['#fffbd0', '#fff06c', '#ffd83c', '#ffb828', '#ff9420'], '#14101c', '#14101c'); st('numr', 'j25', ['#ffffff', '#ffc0b0', '#ff6c5c', '#f03040', '#c01838'], '#14101c', '#14101c');
    st('big', 'j25', ['#ffffff', '#fff6b0', '#ffd83c', '#ff9c30', '#fc5c50'], '#14101c', '#3a1448'); st('mid', 'j20', ['#ffffff', '#fff6b0', '#ffd83c', '#ff9c30'], '#14101c', '#14101c'); st('cool', 'j20', ['#ffffff', '#d0f4ff', '#7cd8fc', '#3c98ec'], '#14101c', '#14101c');
    st('h', 'j15', ['#ffffff', '#ffffff', '#ffe88c', '#ffd040'], '#14101c', '#14101c'); st('hw', 'j15', ['#ffffff', '#ffffff', '#d8e4f0'], '#14101c', '#14101c'); st('t', 'j10', ['#ffffff'], '#14101c', null); st('ty', 'j10', ['#ffe050'], '#14101c', null); st('tp', 'j10', ['#ffffff'], null, null); st('tk', 'j10', ['#14101c'], null, null); st('tt', 'j10', ['#8cf0e0'], null, null); st('tg', 'j10', ['#7a86a0'], null, null); st('tl', 'j10', ['#a8b4cc'], null, null); st('tyy', 'j10', ['#ffe050'], null, null); st('tr', 'j10', ['#ff6c5c'], '#14101c', null); st('trd', 'j10', ['#ff9c8c', '#ff5c4c'], '#14101c', null); st('tgn', 'j10', ['#e8ffb0', '#8ce040'], '#14101c', null); st('tp3', 'j10', ['#ffd0f0', '#ff6cc0'], '#14101c', null);
    st('pop', 'j15', ['#ffffff', '#fff6b0', '#ffd83c'], '#14101c', '#14101c'); st('pop3', 'j15', ['#ffffff', '#ffc0e8', '#ff5cb0'], '#14101c', '#14101c'); st('popg', 'j15', ['#ffffff', '#d8ff9c', '#6cd830'], '#14101c', '#14101c'); st('popr', 'j15', ['#ffffff', '#ffb0a0', '#f03c40'], '#14101c', '#14101c');
    st('s', 't5', ['#ffffff'], '#14101c', null); st('sy', 't5', ['#ffe050'], '#14101c', null); st('sp', 't5', ['#ffffff'], null, null); st('sk', 't5', ['#14101c'], null, null); st('sg', 't5', ['#9aa6c0'], null, null); st('st', 't5', ['#8cf0e0'], null, null); st('syy', 't5', ['#ffe050'], null, null); st('so', 't5', ['#ffa030'], null, null); st('sgn', 't5', ['#a8f060'], '#14101c', null); st('srd', 't5', ['#ff8070'], '#14101c', null);
    st('m', 'm5', ['#ffffff'], null, null); st('mk', 'm5', ['#14101c'], null, null); st('mg', 'm5', ['#9aa6c0'], null, null); st('mt', 'm5', ['#8cf0e0'], null, null); st('myy', 'm5', ['#ffe050'], null, null); st('film', 'j25', ['#2c1c10'], null, null); st('films', 'j10', ['#2c1c10'], null, null); st('filmt', 't5', ['#2c1c10'], null, null); st('plan', 'j25', ['#ffffff'], null, null); st('led', 'j15', ['#ffc040', '#ffa020', '#ff8c10'], null, null); st('leds', 'j10', ['#ffa020'], null, null); st('hik', 'j15', ['#14101c'], null, null);
  }

  // ---- shapes ------------------------------------------------------------------------------
  const icon = (n, x, y, f = 0, sc = 1) => Gfx.blit(S[n][f][0], Math.round(x), Math.round(y), sc, ICONLUT, 0, false, Gfx.H);
  function box(x, y, w, h, fill, edge, hi) { x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h); rect(x + 1, y, w - 2, h, edge); rect(x, y + 1, w, h - 2, edge); rect(x + 1, y + 1, w - 2, h - 2, fill); if (hi) rect(x + 2, y + 1, w - 4, 1, hi); }
  const shade = (x, y, w, h) => { dim(x, y, w, h); dim(x, y, w, h); };
  function round(cx, cy, r, c) { for (let y = Math.ceil(-r); y <= r; y++) { const w = Math.round(Math.sqrt(Math.max(0, r * r - y * y))); rect(cx - w, cy + y, 2 * w + 1, 1, c); } }
  function ring(cx, cy, r, w, c, t0 = 0, t1 = 1) { // clockwise from twelve o'clock
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const d = Math.sqrt(x * x + y * y); if (d > r + .3 || d < r - w + .3) continue; let a = Math.atan2(x, -y) / 6.28318; if (a < 0) a += 1; if (a >= t0 && a <= t1) px(cx + x, cy + y, c); } }

  // ---- immediate-mode buttons ------------------------------------------------------------------
  let regs = [], last = [], focus = null, In = null, T = 0;
  function begin(I, t) { In = I; T = t; last = regs; regs = []; if (I.nav && last.length) { const f = last.find(r => r.id === focus); if (!f) focus = (last.find(r => r.main) || last[0]).id; else { let b = null, bd = 1e9; const cx = f.x + f.w / 2, cy = f.y + f.h / 2; for (const r of last) { if (r === f) continue; const dx = r.x + r.w / 2 - cx, dy = r.y + r.h / 2 - cy, along = I.nav === 'l' ? -dx : I.nav === 'r' ? dx : I.nav === 'u' ? -dy : dy, side = I.nav === 'l' || I.nav === 'r' ? Math.abs(dy) : Math.abs(dx); if (along <= 2) continue; const d = along + side * 2.2; if (d < bd) { bd = d; b = r; } } if (b) { focus = b.id; Snd.play('blip', .35); } } } }
  function hit(id, x, y, w, h, o = {}) { // returns { on: activated this frame, hot: pressed or focused }
    regs.push({ id, x, y, w, h, main: o.main }); const inside = p => p && p.x >= x - 2 && p.x < x + w + 2 && p.y >= y - 2 && p.y < y + h + 2, t = In.tap, hd = In.held; const key = In.kind === 'key' && focus === id; let on = false;
    if (t && inside(t) && inside({ x: t.x0, y: t.y0 })) on = true; else if (In.enter && In.kind === 'key' && (focus === id || (o.main && !last.some(r => r.id === focus)))) on = true; if (on) { focus = id; Snd.play(o.snd || 'blip', .7); } return { on, hot: !!(hd && inside(hd) && inside({ x: hd.x0, y: hd.y0 })) || key, key };
  }
  function btn(id, label, x, y, w, h, o = {}) { // a chunky two-tone key that sinks when pressed
    const r = hit(id, x, y, w, h, o), c = o.c || [C.teal, C.tealL, C.tealD], dn = r.hot && !r.key ? 2 : 0; rect(x + 1, y + 3, w - 2, h, C.ink); box(x, y + dn, w, h, c[0], C.ink); rect(x + 2, y + 1 + dn, w - 4, 1, c[1]); rect(x + 2, y + h - 3 + dn, w - 4, 2, c[2]); if (r.key && (T * 3 | 0) & 1 || o.pulse && (T * 2.6 | 0) & 1) { rect(x, y + dn, w, 1, C.white); rect(x, y + h - 1 + dn, w, 1, C.white); rect(x, y + dn, 1, h, C.white); rect(x + w - 1, y + dn, 1, h, C.white); }
    const st = label ? Gfx.fit([o.st || 'hw', 'tp', 'sp'], label, w - 6) : 'tp', cap = Gfx_cap(st); if (label) text(st, label, x + w / 2 + (o.icon ? 7 : 0), y + dn + (h - cap) / 2 - .5, .5); if (o.icon) icon(o.icon, x + w / 2 - width(st, label) / 2 - 5, y + dn + h / 2 - 1); return r.on;
  }
  const CAP = { num: 25, numr: 25, big: 25, mid: 20, cool: 20, h: 15, hw: 15, pop: 15, pop3: 15, popg: 15, popr: 15, led: 15, hik: 15 }, Gfx_cap = s => CAP[s] || (s[0] === 't' || s === 'leds' ? 10 : 5);

  // ---- the trail as a line on a map: west is always left --------------------------------------------
  function trailMap(x, y, w, route, addr, o = {}) {
    const RT = Course.ROUTES[route], { a: A0, b: B0, marks: MARKS, dir } = RT, X = a => x + (A0 - clamp(a, B0, A0)) / (A0 - B0) * w, st = Course.STAGES[route], h = o.h || 3; rect(x - 2, y - 1, w + 4, h + 2, C.ink);
    st.forEach((s, i) => { const a = X(s.from), b = X(s.to), l = Math.min(a, b), r = Math.max(a, b); rect(l, y, r - l + 1, h, SEASC[s.light]); if (addr !== undefined) { const done = dir === 'E' ? X(addr) : X(addr), un0 = dir === 'E' ? Math.max(l, done) : l, un1 = dir === 'E' ? r : Math.min(r, done); if (un1 > un0) dim(un0, y, un1 - un0 + 1, h); } void i; });
    MARKS.forEach(([n, a], i) => { const q = Math.round(X(a)); rect(q - 1, y - 2, 3, h + 4, C.ink); rect(q, y - 1, 1, h + 2, C.white); if (o.names) text(o.names, n, i === 0 ? x - 1 : i === 5 ? x + w + 2 : q, y + h + 5 + (i & 1) * 7, i === 0 ? 0 : i === 5 ? 1 : .5); });
    if (addr !== undefined) { const q = Math.round(X(addr)); rect(q - 3, y - 4, 7, h + 8, C.ink); rect(q - 2, y - 3, 5, h + 6, o.mark || C.white); } return X;
  }
  const glint = (n, x, y) => Gfx.blitSolid(S[n][0][0], Math.round(x), Math.round(y), 1, C.white, false, Gfx.H); // a white silhouette, for key lines
  const flagStar = (x, y, on) => icon('ic_star', x, y, on ? 0 : 1);

  // ---- speech -----------------------------------------------------------------------------------------
  let used = [];
  const NOTE = ['..XX.', '..X.X', '..X..', '..X..', 'XXX..', 'XXX..', '.X...']; // headphones in: no answer, just the music
  function bubble(t, x, y, big) { const note = t === '\u266a', st = big ? 'tk' : 'sk', up = note ? 0 : Math.ceil(Gfx.rise(st)), cap = (note ? 7 : big ? 10 : 5) + 2 * up, w = (note ? 5 : width(st, t)) + (big ? 8 : 6), h = cap + (big ? 6 : 5); x = clamp(Math.round(x - w / 2), 2, Gfx.W - w - 2); y = Math.max(2, Math.round(y - h - 3)); for (let i = 0; i < used.length; i++) { const u = used[i]; if (x < u[0] + u[2] + 1 && x + w + 1 > u[0] && y < u[1] + u[3] + 2 && y + h + 2 > u[1]) { y = u[1] - h - 2; i = -1; if (y < 40) return; } } used.push([x, y, w, h]); const tx = clamp(Math.round(x + w / 2), x + 4, x + w - 5); box(x, y, w, h, C.white, C.ink); rect(tx - 1, y + h - 1, 3, 1, C.white); rect(tx, y + h, 1, 1, C.white); px(tx - 1, y + h, C.ink); px(tx + 1, y + h, C.ink); px(tx, y + h + 1, C.ink); if (note) NOTE.forEach((r, j) => { for (let i = 0; i < 5; i++) if (r[i] === 'X') px(x + (w - 5 >> 1) + i, y + 3 + j, C.ink); }); else text(st, t, x + w / 2 + .5, y + 3 + up, .5); }
  const padlock = (cx, cy) => { rect(cx - 5, cy - 7, 11, 8, C.ink); rect(cx - 4, cy - 6, 9, 7, C.pale); rect(cx - 2, cy - 4, 5, 5, C.ink); rect(cx - 7, cy - 1, 15, 11, C.ink); rect(cx - 6, cy, 13, 9, C.yel); rect(cx - 6, cy, 13, 1, C.white); rect(cx - 6, cy + 8, 13, 1, C.org); rect(cx - 1, cy + 3, 3, 2, C.ink); rect(cx, cy + 4, 1, 3, C.ink); };
  /** The same padlock, small enough to hang on the corner of a tab. */
  const latch = (cx, cy) => { rect(cx - 3, cy - 5, 7, 11, C.ink); rect(cx - 4, cy - 1, 9, 6, C.ink); rect(cx - 2, cy - 4, 5, 4, C.pale); rect(cx - 1, cy - 3, 3, 3, C.ink); rect(cx - 3, cy, 7, 4, C.yel); rect(cx - 3, cy + 3, 7, 1, C.org); rect(cx, cy + 1, 1, 2, C.ink); };
  const camera = (x, y, lit) => { x = Math.round(x); y = Math.round(y); rect(x - 5, y - 3, 8, 7, C.white); rect(x + 3, y - 1, 1, 3, C.white); rect(x + 4, y - 3, 2, 7, C.white); rect(x - 3, y - 1, 3, 3, lit ? C.red : C.dgray); };
  const cap1 = s => s;

  // ---- the old line counts in like the start of a reel ------------------------------------------------------
  const PAP = RGB('#ead6aa'), PAPD = RGB('#c8aa78'), SEP = RGB('#4c3420');
  /** A film leader: rings, cross hairs and a hand that sweeps round once for every number. */
  function dial(x, y, r, f) {
    x = Math.round(x); y = Math.round(y); for (let j = -r; j <= r; j++) { const w = Math.floor(Math.sqrt(r * r - j * j)); for (let i = -w; i <= w; i++) { let a = Math.atan2(i, -j) / 6.28318; if (a < 0) a += 1; const d = Math.sqrt(i * i + j * j), line = d > r - 1.6 || Math.abs(d - r * .82) < .8 || i === 0 || j === 0; px(x + i, y + j, line ? SEP : a < f ? PAPD : PAP); } }
    const a = f * 6.28318, dx = Math.sin(a), dy = -Math.cos(a); for (let i = 0; i < r; i++) px(x + dx * i | 0, y + dy * i | 0, SEP);
  }
  function leader(x, y, n, f) { round(Math.round(x), Math.round(y), 25, C.ink); dial(x, y, 24, f); rect(x - 9, y - 13, 19, 26, PAP); text('film', String(n), x + 1, y - 12, .5); }
  /** Pulling back at the start line: the color drains and the years run down. */
  function rewind(k, T, x, cy) {
    const fb = Gfx.fb, W = Gfx.W, H = Gfx.H, q = Math.round(Math.min(1, k * 1.5) * 256), p = 256 - q; for (let i = 0, n = W * H; i < n; i++) { const c = fb[i], r = c & 255, g = c >>> 8 & 255, b = c >>> 16 & 255, l = r * 77 + g * 150 + b * 29 >> 8; fb[i] = (0xff000000 | (b * p + (l * .74 | 0) * q >> 8) << 16 | (g * p + Math.min(255, l * .94 + 9 | 0) * q >> 8) << 8 | (r * p + Math.min(255, l * 1.06 + 18 | 0) * q >> 8)) >>> 0; }
    const now = new Date().getFullYear(), Y = Math.round(now - Math.pow(k, 1.5) * (now - 1873)), r = 30; round(Math.round(x), cy, r + 1, C.ink); dial(x, cy, r, T * 2.4 % 1); rect(x - 27, cy - 7, 55, 15, PAP); text('films', String(Y), x + 1, cy - 5, .5); text('t', 'KEEP PULLING', x + 1, cy + r + 8, .5);
  }

  // ---- signal at the start line ---------------------------------------------------------------------
  const HAND = ['..#.#....', '..#.#.#..', '#.#.#.#..', '#.#.#.#..', '#.#####..', '#######.#', '.#######.', '..#####..', '...###...'], WALK = ['...##....', '...##....', '..###....', '.####.#..', '#.###.#..', '..##.#...', '..#.#....', '.#...#...', '#....#...'];
  function signal(cx, y, n) { // the pedestrian light: a counting hand, then the walking man
    const w = 62, h = 40, x = Math.round(cx - w / 2); rect(x + 2, y + 3, w, h, C.ink); box(x, y, w, h, RGB('#26242e'), C.ink, RGB('#4a4858')); box(x + 4, y + 4, w - 8, h - 8, RGB('#0c0a14'), RGB('#0c0a14')); const G = n > 0 ? HAND : WALK, c = n > 0 ? C.org : C.white; for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) if (G[j][i] === '#') rect(x + 8 + i * 2.4, y + 9 + j * 2.4, 2, 2, c); if (n > 0) { const d = String(n); text('led', d, x + 43, y + 12, .5); } else text('leds', 'GO', x + 45, y + 15, .5);
  }

  // ---- in-race display ---------------------------------------------------------------------------------
  const mph = v => (v / 3.2 * .6818).toFixed(1), pace = v => { if (v < 6) return '--:--'; const sp = 5280 * 3.2 / v / 60, m = Math.min(59, sp | 0), s = Math.min(59, (sp - m) * 60 | 0); return m + ':' + (s < 10 ? '0' : '') + s; };
  // A runner's watch rounds to five seconds for a reason: a number is only worth reading if it holds still long enough to be read. So the speed is smoothed first,
  // looked at three times a second, and shown again only when it has really moved. Every digit keeps its own place, so nothing shuffles sideways either.
  const watch = { P: null, T: 0, v: 0, at: 0, n: -1, st: 0, since: 0 };
  function reading(G) { // what the corner says, and which color it says it in
    const P = G.P, w = watch, dt = G.T - w.T; if (w.P !== P || dt < 0 || dt > 1) Object.assign(w, { P, v: P.v, at: -9, n: -1, st: P.stride | 0, since: -9 }); else w.v += (P.v - w.v) * (1 - Math.exp(-dt / .3)); w.T = G.T;
    if (G.T - w.at >= .33) { w.at = G.T; if (P.bike) { const m = w.v / 3.2 * .6818; if (w.n < 0 || Math.abs(m - w.n) > .62) w.n = Math.round(m); } else if (w.v < (w.n < 0 ? 22 : 14)) w.n = -1; else { const p = Math.min(3595, 5280 * 3.2 / w.v), q = p > 900 ? 30 : p > 480 ? 10 : 5; if (w.n < 0 || Math.abs(p - w.n) > q * .8) w.n = Math.round(p / q) * q; } }
    const k = P.stride >= 4 ? 2 : P.stride >= 1 ? 1 : 0; if (k === w.st) w.since = G.T; else if (G.T - w.since > .4) { w.st = k; w.since = G.T; }
    return [w.n < 0 ? P.bike ? '0' : '--:--' : P.bike ? String(w.n) : (w.n / 60 | 0) + ':' + String(w.n % 60).padStart(2, '0'), ['t', 'tgn', 'ty'][w.st]];
  }
  /** Numbers set like a scoreboard: right aligned, each digit in a slot as wide as the widest. */
  function slots(st, t, x, y) { let w = slots[st]; if (!w) { w = 0; for (let i = 0; i < 10; i++) w = Math.max(w, width(st, i)); slots[st] = w; } for (let i = t.length - 1; i >= 0; i--) { const c = t[i], q = c === ':' ? width(st, c) : w; x -= q; text(st, c, x + q / 2 + .25, y, .5, 1); x -= Gfx.styles[st].sp; } }
  /** Which hand does the tapping. The other one steers, from anywhere. */
  const lefty = () => !!Game.save.opt.lefty;
  /** A small telephone with its two buttons on one side. */
  function handset(x, y, left, flat = 0) { const h = flat ? 16 : 20, t = y - h / 2, sk = flat ? 3 : 5; rect(x - 6, t, 12, h, C.ink); rect(x - 7, t + 1, 14, h - 2, C.ink); rect(x - 5, t + 2, 10, h - 4, RGB('#8fd0f4')); rect(x - 5, t + 2, 10, sk, RGB('#5aa8e0')); for (let i = 0; i < h - 4 - sk; i++) { const w = 1 + (i * 3 / (h - 4 - sk) | 0); rect(x - w, t + 2 + sk + i, w * 2, 1, RGB('#e6dcc4')); } const q = left ? x - 5 : x + 2, b = t + h - 9; rect(q, b, 3, 3, RGB('#e8501c')); rect(q, b + 3, 3, 3, RGB('#1c4c9c')); }
  function buttons(G, I, dt) { // returns hit zones for the input layer
    const W = Gfx.W, H = Gfx.H, port = G.port, z = [{ id: 'pause', x: W - 11, y: 12, r: 11 }]; void dt;
    icon('ic_pause', W - 11, 12); rect(W - 15, 7, 0, 0, 0);
    if (I.kind === 'touch') {
      const R = port ? 22 : 21, side = q => lefty() ? q : W - q, hx = side(port ? 30 : 34), hy = H - (port ? 32 : 34), ex = side(port ? 24 : 86), ey = port ? H - 88 : H - 28, er = port ? 19 : 19, full = G.meter >= 1, dn = id => I.btn && I.btn.has(id), bl = (G.T * 8 | 0) & 1;
      const b = (x, y, r, c0, c1, c2, d) => { round(x, y + 3, r, C.ink); round(x, y + (d ? 2 : 0), r, C.ink); round(x, y + (d ? 2 : 0), r - 1, c2); round(x, y - 1 + (d ? 2 : 0), r - 2, c0); void c1; };
      b(hx, hy, R, RGB('#2c78b4'), 0, RGB('#1c4c7c'), dn('hop')); icon('ic_hop', hx, hy - 5 + (dn('hop') ? 2 : 0)); text('s', 'HOP', hx + 1, hy + (Words.tight ? 9 : 7) + (dn('hop') ? 2 : 0), .5);
      b(ex, ey, er, full ? (bl ? C.yel : C.pink) : RGB('#c84c1c'), 0, full ? C.org : RGB('#7a2c0c'), dn('hey')); if (G.meter > .02 || G.high > 0) ring(ex, ey - 1 + (dn('hey') ? 2 : 0), er - 1, 3, full ? C.white : C.yel, 0, G.high > 0 ? G.high / High.LEN : G.meter); if (full) text('s', G.P.bike ? 'WIND!' : 'HIGH!', ex + 1, ey - 3, .5); else { icon(G.P.bike ? 'ic_bell' : 'ic_hey', ex, ey - 4 + (dn('hey') ? 2 : 0)); text('s', G.P.bike ? 'DING!' : 'HEY!', ex + 1, ey + (Words.tight ? 7 : 5) + (dn('hey') ? 2 : 0), .5); }
      z.push({ id: 'hop', x: hx, y: hy, r: R }, { id: 'hey', x: ex, y: ey, r: er });
      
      if (I.stick) { const q = I.stick, y = Math.min(H - 14, q.y); for (let i = -22; i <= 22; i += 4) px(q.x + i, y, 0x80ffffff | 0xff000000); ring(Math.round(q.x), Math.round(y), 3, 1, C.white); round(Math.round(q.x + q.q * 20), Math.round(y), 5, C.white); round(Math.round(q.x + q.q * 20), Math.round(y), 3, C.tealL); }
    } else { // keyboard: a slim meter instead
      const w = 78, x = W - w - 8, y = H - 16, full = G.meter >= 1; box(x, y, w, 8, C.deep, C.ink); rect(x + 1, y + 1, (w - 2) * (G.high > 0 ? G.high / High.LEN : G.meter), 6, G.high > 0 ? ((G.T * 12 | 0) & 1 ? C.pink : C.yel) : full ? ((G.T * 8 | 0) & 1 ? C.white : C.yel) : C.org); { const n = G.P.bike ? 'TAILWIND' : "RUNNER'S HIGH"; text('s', full ? tx('C: {0}!', n) : n, x + w, y - 8, 1); }
    }
    return z;
  }

  function hud(G, I) {
    const W = Gfx.W, H = Gfx.H, P = G.P, port = G.port, race = G.state === 'race' || G.state === 'ready', C0 = G.C; High.marquee(G.high);
    // speech first, so numbers stay on top; the runner's own words get the best spot
    used = []; if (P.talkT > 0 && P.talk) bubble(P.talk, G.sx, G.sy - P.h * G.ppf - (P.mode === 'run' ? 6.4 : 5.4) * G.ppf * .94, tr(P.talk).length < 14 && !/LEFT|DING/.test(P.talk));
    for (const a of Actors.list) if (a.sayT > 0 && a.say && a.sx > -60 && a.sx < W + 60) { const s = a.ss, top = a.sy - (a.K.low ? a.K.low + .6 : a.kind === 'lost' ? 5 : 6.3) * s; bubble(a.say, a.sx, Math.max(46, top), s > 5.5); }
    if (G.Ghost.on && G.Ghost.d && G.Ghost.s > 2 && race) text('s', 'YOUR BEST', G.Ghost.sx, G.Ghost.sy - 6, .5);
    if (race && P.mode === 'run') { if (P.scuff > 0) text('srd', 'CURB', G.sx, G.sy + 8, .5); else if (I.brake > .25) text('s', P.bike ? 'BRAKING' : 'EASING OFF', G.sx, G.sy + 8, .5); }
    // praise goes beside the runner, on whichever side has room, never over the road ahead
    { const R = G.sx <= W / 2 + 6, bx = G.sx + (R ? 24 : -24); let y = G.sy - (port ? 66 : 50); for (let i = G.pops.length - 1; i >= 0; i--) { const p = G.pops[i], a = p.a, x = bx + (R ? 1 : -1) * 10 * Math.max(0, 1 - a * 9); if (a < .7 || (a * 20 | 0) & 1) { const s2 = p.sub && (p.sub[0] === 'x' ? (p.st === 'tp3' ? 'pop3' : 'pop') : p.st), w = Math.max(width(p.st, p.t), p.sub ? width(s2, p.sub) : 0), al = R ? 0 : 1, X = R ? Math.min(x, W - w - 3) : Math.max(x, w + 3); text(p.st, p.t, X, y, al); if (p.sub) text(s2, p.sub, X, y + 12, al); } y -= i && G.pops[i - 1].sub ? 30 : 15; } }
    if (G.warn && race && (G.T * 7 | 0) & 1) { const x = clamp(G.cam.cx + ((G.warnX === undefined ? -4.4 : G.warnX) - G.camx) * G.ppf, port && I.kind === 'touch' && lefty() ? 78 : 26, W - (port && I.kind === 'touch' && !lefty() ? 78 : 26)), y = H - (port ? 26 : 16) - (G.toasts.length ? 28 : 0); box(x - 24, y - 7, 48, 14, C.red, C.ink); if (G.warnX === undefined) icon('ic_bike', x - 13, y); text(Gfx.fit(['sp', 'm'], G.warnX === undefined ? 'BEHIND' : 'TRAIN!', G.warnX === undefined ? 28 : 44), G.warnX === undefined ? 'BEHIND' : 'TRAIN!', x + (G.warnX === undefined ? 9 : 0), y - 2, .5); }

    const m = 5, low = G.clock < 10 && race; text('sy', 'SCORE', m + 1, 5); text('t', G.fmt(G.score), m, 13);
    const tall = Words.tight ? 3 : 0; text('sy', 'TIME', W / 2 + 1, 4 + tall * .4, .5); if (!(low && G.clock > 0 && G.clock % 1 < .18)) text(low ? 'numr' : 'num', Math.max(0, Math.ceil(G.clock - .001)), W / 2 + 1, 11 + tall, .5);
    const rx = W - 24, own = C0.hud ? C0.hud(G) : null; text('sy', own ? own[0] : P.bike ? 'MPH' : 'PACE', rx, 5, 1); if (own) text('ty', own[1], rx + 1, 13, 1); else { const [n, st] = reading(G); slots(st, n, rx + 1, 13); } icon('ic_pause', W - 11, 12);
    for (let i = 0; i < 4; i++) { const on = P.stride >= i + 1, x = rx - 5 - (3 - i) * 7, q = P.stride - i, c = on ? watch.st > 1 ? C.yel : C.lime : C.ink; for (let k = 0; k < 3; k++) { px(x + k, 25 + k, C.ink); px(x + k + 2, 25 + k, C.ink); px(x + k, 30 - k, C.ink); px(x + k + 2, 30 - k, C.ink); rect(x + k, 25 + k, 2, 1, on || q > 0 && k < q * 3 ? on ? c : C.gray : C.dgray); rect(x + k, 29 - k, 2, 1, on || q > 0 && k < q * 3 ? on ? c : C.gray : C.dgray); } }
    // the line itself
    const y = port ? 43 : 42, x0 = port ? 12 : Math.round(W * .27), lw = W - 2 * x0; trailMap(x0, y, lw, G.route || G.dir, C0.addr(P.z / Course.SL)); for (let i = 0; i < 4; i++) if (G.stars > i || race) flagStar((port ? W - 9 - (3 - i) * 11 : W - 28 - (3 - i) * 11), port ? 59 : 39, i < G.stars);
    if (G.combo > 1) { const cy = port ? 54 : 30, w = 44; text(G.combo > 4 ? 'pop3' : 'pop', 'x' + G.combo, m + 1, cy); text('s', 'CHAIN', m + 6 + width('pop', 'x' + G.combo), cy + 1); const bx = m + 6 + width('pop', 'x' + G.combo); rect(bx - 1, cy + 9, w - 14, 4, C.ink); rect(bx, cy + 10, (w - 16) * clamp(G.comboT / 5, 0, 1), 2, C.yel); }
    // street names are on the signs themselves, out on the bridges
    if (G.sign && race && !G.banner && !G.wallSign) { // what the billboard says, for anyone running too fast to read it
      const g = G.sign, w = Math.max(width('tk', g.a), width('sk', g.b)) + 14, q = clamp(Math.min(g.t * 6, (3 - g.t) * 6), 0, 1), h = Math.max(3, Math.round(24 * q)), sy = port ? 72 : 54, x = Math.round(W / 2 - w / 2); if (q > .9) { rect(x + 12, sy + 24, 2, 6, C.dgray); rect(x + w - 14, sy + 24, 2, 6, C.dgray); } box(x, sy + (24 - h) / 2, w, h, RGB('#fff0c8'), C.ink, C.white); if (q > .9) { text('tk', g.a, W / 2 + .5, sy + 4, .5); text('sk', g.b, W / 2 + .5, sy + 16, .5); }
    }
    // a wall sign outranks everything but the gate: what is coming, and what to do about it
    { const w = G.wallSign, b = G.banner; if (w && race && !(b && (b.st === 'cta' || b.st === 'high'))) { const y = port ? 72 : 56, fa = Gfx.fit(['tk', 'sk'], w.a, W - 12), fb = Gfx.fit(['tk', 'sk'], w.b, W - 12), ww = Math.min(W - 4, Math.max(width(fa, w.a), width(fb, w.b)) + 16), x = Math.round(W / 2 - ww / 2), hot = (G.T * 5 | 0) & 1; box(x, y, ww, 34, w.ok ? C.lime : C.org, C.ink, w.ok ? C.white : RGB('#ffcc78')); rect(x + 1, y + 17, ww - 2, 16, hot && !w.ok ? C.yel : C.white); text(fa, w.a, W / 2 + .5, y + (fa === 'tk' ? 5 : 7), .5); text(fb, w.b, W / 2 + .5, y + (fb === 'tk' ? 20 : 22), .5); } else if (b) banner(G); }
    for (const t of G.toasts) { const q = Math.min(1, t.a * 6, (3 - t.a) * 6), sub = t.reel ? 'SOMEBODY FILMED THAT' : t.clean ? tx('CLEAN STAGE +{0}', G.fmt(t.clean)) : t.n ? tx('LOCAL CRED {0}', '+6,060') : 'LOCAL CRED', fs = Gfx.fit(['tp', 'sp'], t.t, W - (port ? I.kind === 'touch' ? 82 : 118 : 210)), w = Math.max(width(fs, t.t), width('st', sub)) + 20, x = Math.round(I.kind === 'touch' && lefty() ? lerp(W + 4, W - w - 4, q) : lerp(-w - 4, 4, q)), Y = G.state === 'finish' ? (port ? 56 : H - 34) : port ? H - (I.kind === 'touch' ? 38 : 54) : H - 34; box(x, Y, w, 24, C.deep, t.reel ? C.red : C.sky); if (t.reel) camera(x + 8, Y + 12, (t.a * 5 | 0) & 1); else icon('ic_star', x + 8, Y + 12); text('st', sub, x + 15, Y + 4); text(fs, t.t, x + 15, Y + (fs === 'tp' ? 11 : 13)); break; }
  }
  function banner(G) {
    const b = G.banner, W = Gfx.W, port = G.port, y = port ? 74 : 58, q = clamp(Math.min(b.t * 7, (b.d - b.t) * 7), 0, 1);
    if (b.st === 'cta') { // the same amber sign as inside the train
      const w = Math.min(W - 16, 210), h = Math.round(25 * q), x = Math.round((W - w) / 2); if (h > 2) { box(x, y + (25 - h) / 2, w, h, RGB('#0c0a14'), RGB('#54545e')); } if (q > .9) { const n = Math.min(tr(b.a).length, b.t * 34 | 0), s = width('led', b.a) > w - 10 ? 'leds' : 'led'; text(s, tr(b.a).slice(0, n), W / 2 - width(s, b.a) / 2, y + (s === 'led' ? 5 : 8), 0, 1); }
      if (b.t > .55) { if ((b.t * 6 | 0) & 1 || b.t > 1.7) text(Gfx.fit(['mid', 'h', 'ty'], 'EXTENDED RUN!', W - 12), 'EXTENDED RUN!', W / 2, y + 31, .5); text('t', b.b, W / 2 + 1, y + (Words.tight ? 60 : 56), .5); if (b.t > 1.4 && b.gate < 4 && !G.extra) { const E = G.dir === 'E', near = E ? (b.gate < 2 ? ['LOGAN SQUARE', 'HUMBOLDT PARK'] : ['BUCKTOWN', 'WICKER PARK']) : b.gate < 1 ? ['WICKER PARK', 'BUCKTOWN'] : ['HUMBOLDT PARK', 'LOGAN SQUARE'], l = near[0], r = near[1], yy = y + 82 + (Words.tight ? 4 : 0), tw = width('sp', l) + width('sp', r) + 40; if (tw < W - 6) { const x0 = Math.round(W / 2 - tw / 2); box(x0, yy, tw, 10, C.teal, C.ink); for (let i = 0; i < 3; i++) { rect(x0 + 4 + i, yy + 4 - i, 1, 2 * i + 1, C.white); rect(x0 + tw - 5 - i, yy + 4 - i, 1, 2 * i + 1, C.white); } text('sp', l, x0 + 11, yy + 2); text('sp', r, x0 + tw - 11, yy + 2, 1); rect(W / 2 + (width('sp', l) - width('sp', r)) / 2, yy + 2, 1, 6, C.tealL); } } if (b.t > 1.1) { const g = b.gap; text('s', tx('SPLIT {0}', G.mss(b.split)) + (g === null || g === undefined ? '   ' + tx('NEXT: {0}', G.C.stages[b.gate + 1].name) : ''), g === null || g === undefined ? W / 2 + 1 : W / 2 - 4, y + 70 + (Words.tight ? 4 : 0), g === null || g === undefined ? .5 : 1); if (g !== null && g !== undefined) text(g <= 0 ? 'sgn' : 'srd', tx('{0} VS BEST', (g <= 0 ? '-' : '+') + Math.abs(g).toFixed(1)), W / 2 + 6, y + 70 + (Words.tight ? 4 : 0)); } } return;
    }
    if (b.st === 'note') { if (q > .2) { const fa = Gfx.fit(['tp', 'sp', 'm'], b.a, W - 12), fb = Gfx.fit(['sp', 'm'], b.b, W - 12), w = Math.min(W - 4, Math.max(width(fa, b.a), width(fb, b.b)) + 14), x = Math.round(W / 2 - w / 2); const tl = Words.tight ? 1 : 0; box(x, y - 2, w, 26 + 4 * tl, C.teal, C.ink, C.tealL); text(fa, b.a, W / 2 + .5, y + (fa === 'tp' ? 2 : 5) + tl, .5); text(fb, b.b, W / 2 + .5, y + 15 + 4 * tl, .5); } return; }
    if (b.st === 'high' && High.now.k) { High.title(b.a, Gfx.fit(['big', 'mid', 'h'], b.a, W - 16), W / 2, y + 10, Math.min(1, b.t * 3, (b.d - b.t) * 5)); return; }
    if (q > .2) { const st = Gfx.fit([b.st === 'high' ? 'big' : 'mid', 'mid', 'h', 't'], b.a, W - 8); text(st, b.a, W / 2, y + 8 - (1 - q) * 6, .5); if (b.b) text(Gfx.fit(['t', 's'], b.b, W - 8), b.b, W / 2 + 1, y + 34, .5); }
  }

  /** Playtest: the numbers behind the picture, along the left edge. */
  const plain = G => { const t = 'PLAYTEST, NOT SAVED', w = width('sk', t) + 8, W = Gfx.W, x = G.port ? Math.round(W / 2 - w / 2) : W - w - 8, y = G.port ? Gfx.H - 10 : Gfx.H - 11; rect(x, y, w, 9, C.yel); text('sk', t, x + w / 2 + .5, y + 2, .5); };
  function readout(G, fps, ms) {
    const P = G.P, C0 = G.C, st = C0.stages[G.stage], a = C0.addr(P.z / Course.SL), L = [fps.toFixed(0) + ' FPS  ' + ms.toFixed(1) + ' MS', (G.route || G.dir) + ' STAGE ' + (G.stage + 1) + ' ' + st.light, a + ' W  X ' + P.x.toFixed(1), (P.v).toFixed(0) + ' FT/S  +' + P.stride.toFixed(1), 'BEND ' + (P.cv * 100).toFixed(0) + '  HILL ' + (P.slope * 100).toFixed(0) + '%', Actors.list.length + ' AROUND, NEXT ' + Math.max(0, Math.round((Actors.Spawn.z - P.z) / 10) * 10) + ' FT', 'DECK ' + G.day + (G.test.hits ? '  HITS ' + G.test.hits : '')]; const far = lefty() && G.port; let y = Gfx.H - (G.port ? 46 : lefty() ? 74 : 40) - 9 * L.length; for (const l of L) { const w = width('sp', l) + 6, x = far ? Gfx.W - w - 3 : 3; dim(x, y - 2, w, 9); dim(x, y - 2, w, 9); text('sp', l.toUpperCase(), x + 3, y, 0, 1); y += 9; }
  }

  // ---- first-run coaching ----------------------------------------------------------------------------------
  function coach(G, I, step) { const W = Gfx.W, H = Gfx.H, port = G.port, touch = I.kind === 'touch', y = port ? 74 : 56; if (G.banner || G.wallSign) return; const L = { steer: touch ? ['DRAG ANYWHERE TO STEER', 'reach each gate before time runs out'] : ['ARROW KEYS TO STEER', 'reach each gate before time runs out'], hey: touch ? ['TAP ANYWHERE TO SHOUT', '"on your left!" and most people move'] : ['X TO SHOUT', '"on your left!" and most people move'], hop: touch ? ['FLICK UP OR TAP HOP', 'clears dogs, cones and leashes'] : ['SPACE OR UP TO HOP', 'clears dogs, cones and leashes'], stride: ['CLEAN RUNNING BUILDS SPEED', 'bump someone and you lose your stride'], curve: ['CURVES PUSH YOU WIDE', 'lean into the bend to hold your line'], blue: ['BLUE RUBBER IS FASTER', 'quick for a few seconds at a time'], bike: ['EASE OFF BEFORE A BEND', touch ? 'pull down to slow: wheels turn wide' : 'down slows you: wheels turn wide'], high: touch ? [G.P.bike ? 'TAP THE WIND! BUTTON' : 'TAP THE HIGH! BUTTON', 'nothing can stop you'] : ['PRESS C NOW', 'nothing can stop you'] }[step]; if (!L) return; const w = Math.min(W - 2, Math.max(width('t', L[0]), width('sp', L[1].toUpperCase())) + 16), x = Math.round(W / 2 - w / 2); shade(x, y, w, 27); rect(x, y, w, 1, C.yel); rect(x, y + 26, w, 1, C.yel); text('ty', L[0], W / 2 + 1, y + 5, .5); text('sp', L[1].toUpperCase(), W / 2 + 1, y + 18, .5);
    if (touch && step === 'steer') { const q = Math.sin(G.T * 3.2) * 24, hx = W / 2 + q - (port ? lefty() ? -30 : 30 : 0), hy = port ? H - 40 : H - 18; rect(hx - q - 34, hy, 68, 1, C.white); round(Math.round(hx), Math.round(hy), 7, C.ink); round(Math.round(hx), Math.round(hy), 6, C.white); round(Math.round(hx), Math.round(hy), 3, C.tealL); } }

  return { handset, padlock, latch, dial, leader, rewind, PAP, PAPD, SEP, init, camera, C, SEASC, RGB, icon, box, shade, round, ring, begin, hit, btn, trailMap, flagStar, glint, bubble, signal, hud, readout, plain, buttons, banner, coach, pace, cap: Gfx_cap, cap1, get focus() { return focus; }, set focus(f) { focus = f; }, get regs() { return regs; }, rnd };
})();
