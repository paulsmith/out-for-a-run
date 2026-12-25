'use strict';
// Somebody on the trail is always filming. The last few seconds of every run are kept as positions, not pictures; when something
// genuinely good happens that stretch is saved, and the results screen plays it back, slowed down where it counts.
const Reel = (() => {
  const { clamp, lerp } = Gfx, HZ = 30, RING = 270, MAXA = 80, HN = 26, AN = 8, KEEP = 3, LEAD = 4.8, TAIL = 1.45; // thirty positions a second, nine seconds deep
  const MODES = ['ready', 'run', 'trip', 'roll', 'sit', 'up', 'finish', 'out', 'air'];
  const blank = () => ({ t: 0, n: 0, h: new Float32Array(HN), a: new Float32Array(MAXA * AN), z: new Float64Array(MAXA + 2), who: new Array(MAXA).fill(null), say: new Array(MAXA).fill(null), talk: null });
  let ring = [], head = 0, count = 0, acc = 0, wow = [], pops = [], pend = null, clips = [], spare = [], bops = 0, links = 0, last = null;

  // ---- keeping the last nine seconds -----------------------------------------------------------------------
  function reset(keep) { head = count = 0; acc = 0; wow = []; pops = []; pend = null; bops = 0; links = 0; last = null; if (!keep) { for (const c of clips) spare.push(...c.f); clips = []; } if (!ring.length) for (let i = 0; i < RING; i++) ring.push(blank()); }
  function store(G) {
    const f = ring[head], P = G.P, h = f.h; head = (head + 1) % RING; count = Math.min(RING, count + 1); f.t = G.T; f.z[MAXA] = P.z; f.talk = P.talkT > 0 ? P.talk : null; f.ex = G.C.snap ? G.C.snap() : null;
    h[0] = P.x; h[1] = P.h; h[2] = P.vh; h[3] = P.v; h[4] = Math.max(0, MODES.indexOf(P.mode)); h[5] = P.t; h[6] = P.ph; h[7] = P.lean; h[8] = P.inv; h[9] = G.high; h[10] = G.camx; h[11] = G.pitch; h[12] = G.stage; h[13] = G.light; h[14] = G.combo; h[15] = World.trainOn ? 1 : 0; h[16] = World.train; h[17] = P.draft; h[18] = G.finT; const b = P.bk; h[19] = b ? 1 : 0; if (b) { h[20] = b.x; h[21] = b.t; h[22] = b.v; h[23] = b.flip ? 1 : 0; f.z[MAXA + 1] = b.z; }
    let n = 0; for (const a of Actors.list) { const d = a.z - P.z; if (d < -22 || d > 460 || a.gone || n >= MAXA) continue; const o = n * AN; f.who[n] = a; f.say[n] = a.sayT > 0 ? a.say : null; f.z[n] = a.z; f.a[o] = a.x; f.a[o + 1] = a.h; f.a[o + 2] = a.y; f.a[o + 3] = a.ph; f.a[o + 4] = a.dir; f.a[o + 5] = a.f; f.a[o + 6] = a.t; n++; } f.n = n;
  }

  // ---- deciding what was worth it -----------------------------------------------------------------------------
  // Every feat has a weight. What matters is how many land close together, so four plain passes in a minute are nothing and four in three seconds are something.
  const WEIGHT = { CLOSE: 1, 'SO CLOSE!': 2.1, 'GANGWAY!': 4.4, HOP: 1, 'DIBS!': 1, 'PARTED THEM': 1.6, 'BIG AIR': 2.2, 'CUT IT CLOSE': 2.1, 'MADE IT!': 2.2, 'GOOD JUMP!': 2.6, 'BOP!': .75 }, SPAN = 4.2, LINK = { POLITE: 0, 'SO CLOSE!': 2, 'GANGWAY!': 2, 'PARTED THEM': 2, 'CUT IT CLOSE': 2, 'MADE IT!': 3, 'GOOD JUMP!': 3 }; let BAR = 8.6; const LONG = G => G.save.reel ? 10 : 7, bar = G => G.save.reel ? BAR : 6.8; // the very first one comes easier, so everybody finds out about the camera. After that it is tuned on whole runs by simulated players: about half of all runs earn nothing, and three is a lot
  function feat(G, label) { if (G.demo) return; const l = LINK[label] === undefined ? 1 : LINK[label]; links = G.combo <= l ? l : links + l; G.long = Math.max(G.long, links); if (l && links >= LONG(G)) offer(G, { kind: 'chain', rate: 9 + (links - 10) * .7, n: links, x: G.combo }); pops.push({ t: G.T, label, x: G.combo }); if (pops.length > 60) pops.shift(); let w = WEIGHT[label] || 0; if (label === 'BOP!') { bops++; if (bops >= 6) return star(G, 'bowl', 13 + bops, bops); } add(G, w * (G.combo >= 9 ? 1.15 : 1), label); }
  function add(G, w, label) { wow.push([G.T, w, label]); while (wow.length && G.T - wow[0][0] > SPAN) wow.shift(); let sum = 0, close = 0; for (const q of wow) { sum += q[1]; if (/CLOSE|GANG/.test(q[2])) close++; } if (w && sum >= bar(G)) offer(G, { kind: 'heat', m: wow.reduce((a, q) => q[1] >= a[1] ? q : a)[0], rate: sum, n: wow.filter(q => q[1]).length, close, x: G.combo }); }
  /** Rare things that need no company: the last second of the clock, the snapper, a strike. */
  function star(G, kind, rate, n) { if (!G.demo) offer(G, { kind, rate, n, x: G.combo }); }
  function offer(G, o) { // a longer chain replaces a shorter one; otherwise the rarer thing keeps the camera
    o.t = G.T; o.addr = G.C.addr(Math.round(G.P.z / Course.SL)); if (!pend) { pend = o; return; } if (o.kind === pend.kind) { if (o.rate >= pend.rate) pend = o; return; } const R = { heat: 0, chain: 1 }, a = R[o.kind] === undefined ? 2 : R[o.kind], b = R[pend.kind] === undefined ? 2 : R[pend.kind]; if (a > b || a === b && o.rate > pend.rate) pend = o;
  }
  function name(o) { switch (o.kind) { case 'buzz': return Words.f('WITH {0} SECONDS LEFT', o.n.toFixed(1)); case 'gator': return 'CLEARED THE SNAPPER'; case 'bowl': return Words.f('BOWLED OVER {0}', o.n); case 'sprint': return 'FLYING FINISH'; case 'needle': return 'THREADED THE NEEDLE'; case 'bridge': return 'JUMPED THE RIVER'; case 'chain': return Words.f('{0}-LINK CHAIN', o.n); } return Words.f(o.close >= 3 ? '{0} CLOSE CALLS IN {1} SECONDS' : '{0} MOVES IN {1} SECONDS', o.close >= 3 ? o.close : o.n, Math.ceil(SPAN)); }
  function near(addr) { if (addr > 3728) return 'RIDGEWAY'; let b = null, bd = 1e9; for (const s of Course.STREETS) if (Math.abs(s[1] - addr) < bd) { bd = Math.abs(s[1] - addr); b = s; } return b[0]; }
  /** Lift the frames out of the ring and put fresh ones in their place. */
  function cut(G) {
    let had = []; const o = pend; pend = null; if (!o) return; const twin = clips.find(c => Math.abs(c.t - o.t) < 6); if (twin) { if (twin.rate >= o.rate) return; had = twin.f.filter(q => q.t >= o.t - LEAD); twin.f = twin.f.filter(q => q.t < o.t - LEAD); drop(twin); } if (clips.length >= KEEP) { const low = clips.reduce((a, b) => b.rate < a.rate ? b : a); if (low.rate >= o.rate) return; drop(low); }
    const f = [...had], t0 = o.t - LEAD, t1 = o.t + TAIL; for (let i = 0; i < count; i++) { const k = (head - count + i + RING * 2) % RING, q = ring[k]; if (q.t < t0 || q.t > t1) continue; f.push(q); ring[k] = spare.pop() || blank(); ring[k].t = -1; } if (f.length < 40) { spare.push(...f); return; }
    count = 0; clips.push({ f, t: o.t, m: o.m || o.t, left: o.n, rate: o.rate, kind: o.kind, title: name(o), at: Course.ROUTES[G.route].spot ? Course.ROUTES[G.route].spot(o.addr) : near(o.addr), pops: pops.filter(p => p.t >= f[0].t && p.t <= f[f.length - 1].t), runner: G.runner, kit: G.kit }); clips.sort((a, b) => a.t - b.t); last = clips.find(c => c.t === o.t); if (!G.test) G.save.reel = (G.save.reel | 0) + 1; if (!twin) { G.toasts.push({ t: last.title, a: 0, reel: 1 }); if (!G.demo) Snd.play('snap', .8); }
  }
  const drop = c => { spare.push(...c.f); clips.splice(clips.indexOf(c), 1); };
  function tick(G, dt) { if (G.demo || G.state !== 'race' && G.state !== 'finish') return; if (!(G.high > 0)) bops = 0; acc += dt; if (acc >= 1 / HZ) { acc = Math.min(1 / HZ, acc - 1 / HZ); store(G); } if (pend && G.T - pend.t >= TAIL) cut(G); }
  const close = G => { if (pend) cut(G); };

  // ---- playing it back ---------------------------------------------------------------------------------------------
  let cur = 0, tau = 0, wipe = 0, lap = 0, on = false, low = 0, buf = null; const cast = [], me = {};
  function begin() { on = clips.length > 0; cur = 0; tau = 0; wipe = 1; lap = 0; low = 0; return on; }
  /** How fast time runs, tau seconds in: normal speed, then thick as honey around the moment itself. */
  function rate(c, t) { const d = t - (c.m - c.f[0].t); return d < -.75 ? 1 : d < -.45 ? lerp(1, .30, (d + .75) / .30) : d < .42 ? .30 : d < .75 ? lerp(.30, 1, (d - .42) / .33) : 1; }
  const A = (p, q, k, u) => p[k] + (q[k] - p[k]) * u;
  /** Put the recorded world where the live one would be, w by h pixels, and draw it. Returns the clip. */
  function draw(G, dt, w, h, view) {
    const c = clips[cur], F = c.f, T0 = F[0].t, end = F[F.length - 1].t - T0 - .04, sp = rate(c, tau); tau += dt * sp; low += ((sp < .8 ? 1 : 0) - low) * Math.min(1, dt * 5); if (tau >= end) { wipe += dt * 3.2; tau = end; if (wipe >= 1) { cur = (cur + 1) % clips.length; tau = 0; lap++; Snd.play('zip', .16); return draw(G, 0, w, h, view); } } else wipe = Math.max(0, wipe - dt * 3.2);
    const D = clips[cur], fr = D.f, t = D.f[0].t + tau; let i = Math.min(fr.length - 2, Math.max(0, (tau * HZ | 0) - 2)); while (i < fr.length - 2 && fr[i + 1].t <= t) i++; const p = fr[i], q = fr[i + 1], u = clamp((t - p.t) / Math.max(1e-4, q.t - p.t), 0, 1), a = p.h, b = q.h;
    const mode = MODES[a[4]], same = a[4] === b[4]; const L = G.P, R = World.RUNNERS[D.runner]; Object.assign(me, { z: A(p.z, q.z, MAXA, u), x: A(a, b, 0, u), h: Math.max(0, A(a, b, 1, u)), vh: a[2], v: A(a, b, 3, u), mode, t: same ? A(a, b, 5, u) : a[5], ph: A(a, b, 6, u), lean: A(a, b, 7, u), inv: mode === 'run' ? 0 : a[8], set: R.id, bike: R.bike ? 1 : 0, k: L.k, draft: a[17], talk: p.talk, bk: a[19] ? { x: b[19] ? A(a, b, 20, u) : a[20], z: b[19] ? A(p.z, q.z, MAXA + 1, u) : p.z[MAXA + 1], t: b[19] ? A(a, b, 21, u) : a[21], v: a[22], flip: a[23] > 0 } : null });
    for (let k = 0; k < q.n; k++) q.who[k].rj = k; cast.length = 0; for (let k = 0; k < p.n; k++) { const w0 = p.who[k], j = w0.rj !== undefined && q.who[w0.rj] === w0 ? w0.rj : k, o = k * AN, e = (q.who[j] === w0 ? j : -1) * AN, s = w0.rp || (w0.rp = Object.create(w0)); s.gone = false; if (e < 0) { s.x = p.a[o]; s.z = p.z[k]; s.h = p.a[o + 1]; s.y = p.a[o + 2]; s.ph = p.a[o + 3]; } else { s.x = A2(p.a, q.a, o, e, u); s.z = p.z[k] + (q.z[j] - p.z[k]) * u; s.h = A2(p.a, q.a, o + 1, e + 1, u); s.y = A2(p.a, q.a, o + 2, e + 2, u); s.ph = A2(p.a, q.a, o + 3, e + 3, u); } s.dir = p.a[o + 4]; s.f = p.a[o + 5]; s.t = p.a[o + 6]; s.say = p.say[k]; s.sayT = s.say ? 1 : 0; s.leash = w0.leash && w0.leash.rp || null; s.sx = -999; cast.push(s); }
    for (let k = 0; k < q.n; k++) q.who[k].rj = undefined; cast.sort((x, y) => y.z - x.z);
    if (!buf || buf.length !== w * h) buf = new Uint32Array(w * h); Gfx.aim(w, h, buf); try { G.playback({ P: me, cast, T: t, high: a[9] > 0 && b[9] > 0 ? A(a, b, 9, u) : a[9], camx: A(a, b, 10, u), pitch: A(a, b, 11, u), stage: a[12], light: a[13], finT: a[18], train: a[15] ? A(a, b, 16, u) : null, low, ex: p.ex && q.ex ? p.ex.map(e => { const g = q.ex.find(r => r[0] === e[0]); return [e[0], g ? lerp(e[1], g[1], u) : e[1]]; }) : p.ex, dt: dt * sp, trail: trail(fr, i), runner: D.runner, kit: D.kit, view, after: () => overlay(G, D, t, w, h, sp) }); } finally { Gfx.aim(); } return D;
  }
  const A2 = (p, q, i, j, u) => p[i] + (q[j] - p[i]) * u;
  const trail = (fr, i) => { const o = []; for (let k = Math.max(0, i - 6); k <= i; k++) o.push(fr[k]); return o; };
  function overlay(G, c, t, w, h, sp) { // speech, the chain as it built, and the marks of somebody else's phone
    const P = me; if (P.talk) UI.bubble(P.talk, G.sx, G.sy - P.h * G.ppf - 6.2 * G.ppf * .94, true); for (const a of cast) if (a.say && a.sx > -40 && a.sx < w + 40) UI.bubble(a.say, a.sx, Math.max(20, a.sy - (a.K.low ? a.K.low + .6 : 6.3) * a.ss), a.ss > 6);
    const left = G.sx > w / 2; let y = Math.round(G.sy - G.ppf * 5.6); for (let k = c.pops.length - 1, n = 0; k >= 0 && n < 2; k--) { const p = c.pops[k], d = t - p.t; if (d < 0 || d > .8) continue; const x = left ? G.sx - G.ppf * 2.2 : G.sx + G.ppf * 2.2, al = left ? 1 : 0, st = p.x > 4 ? 'tp3' : 'ty', tw = Gfx.width(st, p.label), X = left ? Math.max(tw + 3, x) : Math.min(w - tw - 3, x); Gfx.text(st, p.label, X, y - d * 6, al); if (p.x > 1) Gfx.text(p.x > 4 ? 'pop3' : 'pop', 'x' + p.x, X, y + 11 - d * 6, al); y += 30; n++; }
    if (c.kind === 'buzz') { const s = c.left + c.t - t; if (s < c.left + 4 && s > c.left - .05) Gfx.text('numr', s.toFixed(1), w / 2, 14, .5); }
    if (sp < .7) { const W = Gfx.W, f = Gfx.fb; for (const Y of [0, 1, 2, 3, h - 4, h - 3, h - 2, h - 1]) f.fill(0xff181014, Y * W, Y * W + W); }
    if (wipe > 0) starWipe(w, h, Math.min(1, wipe));
  }
  /** Between clips the picture closes and opens through a six-pointed star. */
  function starWipe(w, h, k) { const f = Gfx.fb, R = Math.hypot(w, h) * .92 * (1 - k), cx = w / 2, cy = h / 2, c = 0xff3428d8; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const dx = x + .5 - cx, dy = y + .5 - cy, d = Math.sqrt(dx * dx + dy * dy), an = Math.atan2(dx, -dy), m = Math.abs(((an / 1.0472 + 100.5) % 1) - .5) * 1.0472, lim = R * .5 / Math.sin(Math.PI - .5 - m) * Math.sin(.5) * 1.75; if (d > lim) f[y * w + x] = d < lim + 5 ? 0xffffffff : c; } }

  return { reset, tick, feat, star, close, begin, draw, get clips() { return clips; }, get on() { return on; }, set on(v) { on = v; }, get index() { return cur; }, get slow() { return low > .5; }, get buf() { return buf; }, set bar(v) { BAR = v; }, MAXA };
})();
