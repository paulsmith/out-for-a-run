'use strict';
// Everybody else on the trail: who they are, how they move, and what happens when they hear "On your left!"
const Actors = (() => {
  // what people say, by occasion. The same tables feed the Speech bench.
  const SAY = { heard: ['SORRY!', 'GO AHEAD', 'YEP!', 'ALL YOURS', '¡PÁSALE!', '¡DALE!', '¡ADELANTE!', 'PROSZĘ!', 'SIGE!'], bike: ['SORRY!', 'YEP!', 'GO AHEAD'], mixed: ['MY LEFT?', 'WHOSE LEFT?'], wrong: ['KEEP RIGHT!'], bump: ['HEY!', 'OOF!', 'EASY!', 'WATCH IT!', '¡OYE!', 'UWAŻAJ!'], fall: ['YIKES!', 'YOU OK?', 'WHOA!', '¿ESTÁS BIEN?'], goose: ['HONK!', 'HISSS!'], dog: ['WOOF!'], cow: ['MOO'], stroller: ['OH! SORRY!'], club: ['GO GET IT!'], music: ['\u266a'] };
  const { S, clamp } = Gfx; let rnd = Math.random; const rr = (a, b) => a + rnd() * (b - a), pick = a => a[rnd() * a.length | 0]; // rnd is swapped for the day's own deck while people are being placed
  // s: sprite set, v: feet per second, hw: half width, soft: a bump rather than a tumble, hear: chance of moving over
  const KIND = {
    ww:    { s: 'ww', fps: 9, v: 5, hw: .95, soft: 1, hear: .92 },
    wm:    { s: 'wm', fps: 8, v: 4.6, hw: 1.05, soft: 1, hear: .12, buds: 1, drift: .8 },
    wo:    { s: 'wo', fps: 7, v: 3.8, hw: 1.0, soft: 1, hear: .8 },
    wc:    { s: 'wc', fps: 8, v: 4.4, hw: 1.1, soft: 1, hear: .7 },
    jw:    { s: 'jw', fps: 13, v: 16, hw: .95, soft: 1, hear: .9 },
    jm:    { s: 'jm', fps: 13, v: 18, hw: 1.05, soft: 1, hear: .85 },
    share: { s: 'bs', fps: 9, v: 25, hw: 1.15, hear: .8, pal: 'share', bike: 1 },
    road:  { s: 'br', fps: 13, v: 46, hw: 1.05, hear: .5, bike: 1 },
    kid:   { s: 'bk', fps: 12, v: 13, hw: .85, hear: .6, wob: [2.2, 1.7], bike: 1 },
    // more of the neighbours. skin and hair name the outfits that suit them (see COSTUMES in world.js)
    wa:    { s: 'wa', fps: 9, v: 5, hw: 1.0, soft: 1, hear: .92, skin: 'mbde' },
    wh:    { s: 'wh', fps: 9, v: 4.8, hw: .95, soft: 1, hear: .92, scarf: 1 },
    wl:    { s: 'wl', fps: 8, v: 4.8, hw: 1.05, soft: 1, hear: .85, skin: 'mbde' },
    wt:    { s: 'wt', fps: 7, v: 4.4, hw: 1.05, soft: 1, hear: .85, skin: 'omb', hat: ['yel', 'tan', 'cream', 'black'] }, // colours that would pass for hair from behind
    tot:   { s: 'ww', fps: 11, v: 4.6, hw: .6, soft: 1, hear: .7, big: .60 }, tyke: { s: 'wa', fps: 11, v: 4.6, hw: .6, soft: 1, hear: .7, big: .60, skin: 'mbde' }, lad: { s: 'wm', fps: 11, v: 4.6, hw: .6, soft: 1, hear: .7, big: .62 },
    wi:    { s: 'wi', fps: 8, v: 4.5, hw: 1.1, soft: 1, hear: .85, scarf: 1 },
    wv:    { s: 'wv', fps: 7, v: 3.6, hw: 1.0, soft: 1, hear: .55, hair: 'gy' },
    wg:    { s: 'wg', fps: 7, v: 3.2, hw: 1.2, soft: 1, hear: .7, hair: 'gy', len: 1.6 },
    wd:    { s: 'wd', fps: 8, v: 4.5, hw: 1.1, soft: 1, hear: .75, skin: 'mbde' },
    jb:    { s: 'jb', fps: 13, v: 17, hw: .95, soft: 1, hear: .9, skin: 'mbde' },
    jh:    { s: 'jh', fps: 13, v: 15, hw: .95, soft: 1, hear: .9, scarf: 1 },
    jf:    { s: 'jf', fps: 13, v: 19, hw: 1.05, soft: 1, hear: .88, skin: 'mbde' },
    js:    { s: 'js', fps: 11, v: 13, hw: 1.0, soft: 1, hear: .7, hair: 'gy' },
    wr:    { s: 'wr', fps: 9, v: 33, hw: 1.45, hear: .92, len: 2.4 },
    dad:   { s: 'sp', fps: 9, v: 5.2, hw: 1.15, hear: .75, len: 2 },
    pram:  { s: 'st', fps: 9, v: 5.2, hw: 1.15, hear: .75, len: 2 },
    twin:  { s: 'sd', fps: 9, v: 4.8, hw: 1.75, hear: .75, len: 2 },
    blade: { s: 'bl', fps: 5.5, v: 24, hw: 1.35, hear: .6, wob: [3.6, 2.3] },
    gold:  { s: 'dg', fps: 11, v: 5, hw: .75, low: 2.2, soft: 1, hear: 0, dog: 1 },
    frenc: { s: 'df', fps: 12, v: 5, hw: .6, low: 1.4, soft: 1, hear: 0, dog: 1 },
    dach:  { s: 'dd', fps: 14, v: 5, hw: .55, low: 1.0, soft: 1, hear: 0, dog: 1 },
    pops:  { s: 'palet', fps: 6, v: 3, hw: 1.7, hear: .3, pal: 'palet', len: 2 },
    ski:   { s: 'ski', fps: 9, v: 15, hw: 1.2, hear: .7 },
    scoot: { s: 'scoot', fps: 6, v: 33, hw: .9, hear: .3 },
    trex:  { s: 'trex', fps: 11, v: 19, hw: 1.5, soft: 1, hear: .5, pal: 'trex' },
    egg:   { s: 'egg', fps: 9, v: 40, hw: 1.6, hear: .4 },
    lost:  { s: 'car', fps: 5, v: 10, hw: 3.0, hear: 0, len: 5 },
    coyo:  { s: 'cy', fps: 13, v: 50, hw: .8, low: 2.4, soft: 1, hear: 0, pal: 'coyote' },
    goose: { s: 'goose', fps: 5, v: 1.4, hw: .8, low: 2.6, soft: 1, hear: .5, bird: 1 },
    sqrl:  { s: 'sqrl', fps: 14, v: 0, hw: .5, low: 1.0, soft: 1, cross: 15, side: 1, pal: 'critter' },
    bun:   { s: 'bun', fps: 9, v: 0, hw: .5, low: 1.2, soft: 1, cross: 13, side: 1, pal: 'critter' },
    rat:   { s: 'rat', fps: 12, v: 0, hw: .7, low: .9, soft: 1, cross: 7, side: 1, safe: 1, big: 1.3 },
    gator: { s: 'gator', fps: 3, v: 0, hw: 1.5, low: 1.7, soft: 0, hear: 0, pal: 'critter', big: 1.55 },
    robot: { s: 'robot', fps: 3, v: 4, hw: 1.0, low: 2.2, hear: 1, still: 1 },
    dibs:  { s: 'dibs', fps: 0, v: 0, hw: 1.05, low: 3.0, still: 1 },
    cone:  { s: 'tcone', fps: 0, v: 0, hw: .55, low: 1.9, soft: 1, still: 1 },
    fallen:{ s: 'fallen', fps: 0, v: 0, hw: 2.0, low: 1.5, still: 1 },
    limb:  { s: 'limb', fps: 0, v: 0, hw: 2.1, low: 1.7, still: 1, line: 0 },
    // people who came to stand and look, or to lie on the grass. f says which of them
    look:  { s: 'lk', fps: 0, v: 0, hw: .85, soft: 1, still: 1, side: 1 }, lookw: { s: 'lkw', fps: 0, v: 0, hw: .95, soft: 1, still: 1, side: 1 }, sit: { s: 'sat', set: 1, fps: .7, v: 0, hw: 1.3, soft: 1, still: 1, side: 1 }, kite: { s: 'kite', fps: 2.4, v: 0, hw: .7, soft: 1, still: 1, side: 1 },
    drum:  { s: 'drum', fps: 9, v: 0, hw: 1.5, still: 1, front: 1 },
    fan:   { s: 'fan', fps: 7, v: 0, hw: 1.0, soft: 1, still: 1, front: 1, vs: 1 }, ymc: { s: 'ymc', fps: 5, v: 0, hw: 1.0, soft: 1, still: 1, front: 1, vs: 1 },
    sci:   { s: 'sci', fps: 1.1, v: 0, hw: .9, soft: 1, still: 1, side: 1 }, // with a clipboard
    // things worth running into
    token: { s: 'token', fps: 14, v: 0, hw: 1.15, item: 1, still: 1, ft: 1.3, k: 1.1, min: 6 },
    star:  { s: 'star', fps: 9, v: 0, hw: 1.7, item: 1, still: 1, ft: 2.0, k: 1.55, min: 12, line: 1 },
    water: { s: 'water', fps: 5, v: 0, hw: 1.5, item: 1, still: 1, ft: 1.9, k: 1.4, min: 10, line: 1 }, pizza: { s: 'pizza', fps: 5, v: 0, hw: 1.6, half: 2.05, item: 1, still: 1, ft: 1.4, k: 1.45, min: 8, line: 1 }, slice: { s: 'slice', fps: 5, v: 0, hw: .95, item: 1, still: 1, ft: 2.0, k: 1.2, min: 9 },
    giard: { s: 'giard', fps: 5, v: 0, hw: 1.5, item: 1, still: 1, ft: 1.8, k: 1.45, min: 10, line: 1 }, paleta: { s: 'pal', fps: 5, v: 0, hw: 1.5, item: 1, still: 1, ft: 1.9, k: 1.4, min: 10, line: 1 },
  };
  const list = [], far = (p, q) => q.z - p.z; let time = 0; // far: farthest first, the order everything is drawn in
  /** Which outfits this kind can wear: all of them, or only those with the right skin or hair. */
  const wear = K => K.wear || (K.wear = World.cosPal.map((_, i) => i).filter(i => { const c = World.COSTUMES[i]; return (!K.skin || K.skin.includes(c[0])) && (!K.hair || K.hair === c[1]) && !(K.hat && K.hat.includes(c[5])) && !(K.scarf && c[5] === c[2]); }));

  /** Where a token of a row lies: on the line it was laid along, or beside it, by turns, for as long as that is being tried. */
  const inRow = a => { const w = Feel.now.side; return w ? clamp(a.x0, w - 11, 11 - w) + a.alt * w : a.x0; };
  class Actor {
    constructor(kind, x, z, dir, o) {
      const K = KIND[kind]; this.kind = kind; this.K = K; this.x = x; this.z = z; this.dir = dir; this.v = K.v * rr(.9, 1.1); this.tx = x; this.ph = rnd() * 8; { const w = K.old ? World.OLD : wear(K), i = rnd() * w.length | 0; this.pal = K.old ? i : w[i]; } this.h = 0; this.vh = 0; this.x0 = x; this.passed = false; this.hit = 0; this.say = null; this.sayT = 0; this.heard = false; this.t = rnd() * 9; this.f = 0; this.y = 0; this.gone = false; this.leash = null; this.sx = -999; this.sy = 0; this.ss = 0;
      this.set = K.set ? S[K.s + (o && o.f || 0)] : K.front ? S[K.s + (K.vs ? '' + (o && o.v || 0) : '') + '_f'] : K.still && !S[K.s + '_r'] ? S[K.s] : K.side ? S[K.s + '_s'] || S[K.s] : S[K.s + (dir > 0 ? '_r' : '_f')] || S[K.s + '_f'] || S[K.s]; Object.assign(this, o); if (this.alt) this.x = this.tx = inRow(this);
    }
    talk(t, d = 1.1) { this.say = t; this.sayT = d; }
    draw(x, y, s, lo) {
      if (this.gone || !this.set) return; const K = this.K, fr = this.set; const s0 = s; if (K.big) s *= K.big; if (K.item) s = Math.max(s * K.k, K.min * clamp((s - .45) / 1.0, .3, 1) / K.ft); // worth seeing, so never a speck
      const f = K.fps ? (this.ph | 0) % fr.length : this.f % fr.length, sp = Gfx.pick(fr[f], s), up = (this.h + this.y) * s0; this.sx = x; this.sy = y - up; this.ss = s;
      if (s > 1.4) Gfx.shadow(x, y, (K.item ? .8 : K.hw * .95) * s, .28 * s);
      if (this.kind === 'token') { const d = s * 1.385, D = Math.max(5, Math.min(27, Math.round((d - 1) / 2) * 2 + 1)); Gfx.blit(Gfx.coin(D, f), x, Math.round(y - up - s * 1.46), d > 29 ? d / 27 : 1, World.runPal, 0, false, Gfx.H); return; }
      const lut = K.item ? World.runPal : K.pal === 'share' ? World.sharePal[this.pal % World.sharePal.length] : K.pal ? World.spPal[K.pal] : K.old ? World.oldPal[this.pal] : World.cosPal[this.pal];
      if (K.line && s0 > .5) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) Gfx.blitSolid(sp, x + a, y - up + b, s / sp.ppf, 0xffffffff, false, Gfx.H);
      if (K.low && !K.safe && s > 1.1 && (s < 7 || K.s === 'limb')) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) Gfx.blitSolid(sp, x + a, y - up + b, s / sp.ppf, 0xff30202a, K.side ? this.dir < 0 : this.kind === 'fallen' && this.pal & 1, Gfx.H);
      Gfx.blit(sp, x, y - up, s / sp.ppf, lut, K.item ? 0 : lo, K.side ? this.dir < 0 : this.kind === 'fallen' && this.pal & 1, Gfx.H);
      if (Game.struck === this && Game.stop > 0 && Game.flash > 0) Gfx.blitSolid(sp, x, y - up, s / sp.ppf, 0xffffffff, K.side ? this.dir < 0 : this.kind === 'fallen' && this.pal & 1, Gfx.H); // you, there
      if (this.kind === 'star' && s0 > .6 && (this.t * 1.4 % 1) < .22) { const gx = Math.round(x + s * .5), gy = Math.round(y - up - s * 2.1); for (let i = -2; i < 3; i++) { Gfx.px(gx + i, gy, 0xfffff0c0); Gfx.px(gx, gy + i, 0xfffff0c0); } }
      if (this.leash && s > 1.6) { const d = this.leash, a = World.project(this.z + .6 * this.dir, this.x + (d.x > this.x ? .9 : -.9), 2.7), b = World.project(d.z, d.x, d.K.low * .82 + d.h), n = Math.max(6, Math.abs(a.x - b.x) + Math.abs(a.y - b.y) | 0), c = lut[lo + Gfx.ix('ACC', 2)]; for (let i = 0; i <= n; i++) { const t = i / n, sg = Math.sin(t * 3.14) * .5 * s; Gfx.px(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t + sg, c); if (s > 6) Gfx.px(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t + sg + 1, c); } }
    }
  }
  const add = (kind, x, z, dir = 1, o) => { const a = new Actor(kind, x, z, dir, o); list.push(a); return a; };
  const clear = () => { list.length = 0; };

  /** Where the middle of the second path is, for somebody walking on it. Nothing where there is no second path. */
  const wideAt = z => (World.course.ww[z / Course.SL | 0] === 3 ? Course.SPUR : Course.LAWN).half; // half the width of the second path
  const laneAt = z => { const C = World.course, q = z / Course.SL, i = q | 0, p = C && C.xp; return p && p[i] && p[i + 1] ? p[i] + (p[i + 1] - p[i]) * (q - i) : 0; };
  function update(dt, P0, T) {
    time = T; const n = list.length;
    for (let i = 0; i < n; i++) {
      const a = list[i], K = a.K, ln = a.lane ? laneAt(a.z) : 0; if (a.lane && !ln) a.lane = 0; if (ln) { a.x -= ln; a.tx -= ln; } const P = ln ? { x: P0.x - ln, z: P0.z, v: P0.v, vx: P0.vx } : P0; // on the other path, left and right are measured from the middle of that one
 a.t += dt; a.ph += dt * K.fps * (a.spot || (K.v && !K.dog ? clamp(a.v / K.v, .3, 1.6) : 1)); if (a.sayT > 0) a.sayT -= dt;
      if (a.vh || a.h > 0) { a.h += a.vh * dt; a.vh -= 40 * dt; if (a.h <= 0) { a.h = 0; a.vh = 0; } }
      if (K.item) { a.y = a.lift || 0; if (a.alt && !a.fly) { const to = inRow(a); if (a.x !== to) { a.x = Math.abs(to - a.x) < .02 ? to : a.x + (to - a.x) * Math.min(1, dt * 9); a.tx = a.x; } } continue; }
      if (K.cross) { if (a.wake || Math.abs(a.z - P.z) < 130 + P.v * .9) { a.wake = 1; a.x += a.dir * K.cross * dt; } if (Math.abs(a.x) > (K.far || 24)) a.gone = true; continue; }
      if (a.owner) { // dogs orbit their people
        const o = a.owner, L = 5.5; a.tx = clamp(o.x + a.side * (3.2 + 2.4 * Math.sin(a.t * .8)), -11.2, 11.2); a.z = o.z + o.dir * (2.2 + 2.2 * Math.sin(a.t * .55)); a.x += clamp(a.tx - a.x, -L * dt, L * dt); if (a.hit > 0) a.hit -= dt; continue;
      }
      if (K.still) continue;
      let v = a.v, tx = a.tx; if (a.tow > 0) { a.tow -= dt; v = clamp(P.v + (20 - (a.z - P.z)) * .9, 40, 90); if (a.tow <= 0) a.v = 94; }
      if (a.heard && !a.split && !a.confused && a.dir > 0 && a.z > P.z + 3 && a.z - P.z < 75) { const aim = P.x + P.vx * .3, d = a.x - aim; if (Math.abs(d) < K.hw + 2.4) { const side = d >= 0 ? (aim > 6.4 ? -1 : 1) : (aim < -6.4 ? 1 : -1); tx = a.tx = clamp(aim + side * (K.hw + 3), -11, 11); } } // whoever heard you keeps an eye on where you are going
      if (a.wait && a.z - P.z < 135) { // a crowd hears you from far off, and opens up as you arrive
        const side = a.x >= P.x ? 1 : -1; a.wait = 0; a.split = 1; tx = a.tx = clamp(P.x + side * (5.4 + Math.abs(a.x - P.x) * .5), -11.4, 11.4); if (Math.abs(tx - P.x) < 3.4) tx = a.tx = P.x - side * 5.4; /* no room out there: come round the other way */ if (a.word && !list.some(b => b !== a && b.wall === a.wall && b.sayT > 0)) a.talk(a.word, 1.6);
      }
      if (a.split && a.z > P.z + 3 && a.z - P.z < 130) { const aim = P.x + P.vx * .3, need = K.hw + 2.7; if (Math.abs(a.tx - aim) < need) { const side = a.x >= aim ? 1 : -1; let t = aim + side * (need + .6); if (Math.abs(t) > 11.4 && a.z - P.z > 60) t = aim - side * (need + .6); tx = a.tx = clamp(t, -11.4, 11.4); } } // so does a crowd that has made you a gap
      if (K.wob && !a.heard) tx = a.tx + Math.sin(a.t * 6.283 / K.wob[1]) * K.wob[0]; // no weaving once they know you are there
      if (K.drift && !a.heard) tx += Math.sin(a.t * .7) * K.drift * 1.6;
      // overtake anyone slower without ploughing through them
      if (a.v > 8 && !ln) for (let j = 0; j < n; j++) { const b = list[j]; if (b === a || b.K.item || b.dir !== a.dir && !b.K.still) continue; const gap = (b.z - a.z) * a.dir; if (gap > 1 && gap < 34 && Math.abs(b.x - a.x) < a.K.hw + b.K.hw + .6) { if (a.dir > 0) tx = b.x > -3 ? b.x - (a.K.hw + b.K.hw + 1.6) : b.x + (a.K.hw + b.K.hw + 1.6); else tx = b.x < 3 ? b.x + (a.K.hw + b.K.hw + 1.6) : b.x - (a.K.hw + b.K.hw + 1.6); if (gap < 9 && !a.tail) v = Math.min(v, b.v); break; } }
      if (a.dir > 0 && a.v > P.v + 2 && a.z < P.z + 3 && P.z - a.z < 60 && Math.abs(P.x - a.x) < 3) { tx = P.x > -6 ? P.x - 3.6 : P.x + 3.6; a.x += clamp(tx - a.x, -9 * dt, 9 * dt); } // riders behind you do look where they are going
      { const e = ln ? wideAt(a.z) - 1 : a.lim || (a.split ? 11.4 : 11); tx = clamp(tx, -e, e); } const m = (a.split ? 14 : a.tail ? 11 : a.heard ? 9 : K.wob ? 7 : 4.5) * dt; a.x += clamp(tx - a.x, -m, m); a.z += v * a.dir * dt; if (a.hit > 0) a.hit -= dt; if (ln) { const l2 = laneAt(a.z) || ln; a.x += l2; a.tx += l2; }
    }
    for (let i = list.length - 1; i >= 0; i--) { const a = list[i]; if (a.gone || a.z < P0.z - (a.v > 30 && a.dir > 0 ? 130 : 26) || a.z > P0.z + 1150) list.splice(i, 1); }
    list.sort(far);
  }
  /** The polite shout. Returns how many people actually got out of the way. */
  function shout(P, power) {
    let moved = 0; if (!power) { const w = list.find(a => a.wall && !a.K.low && !a.heard && a.z - P.z > 3 && a.z - P.z < 345); if (w) for (const a of list) if (a.wall === w.wall && !a.heard) { a.heard = true; a.wait = 1; moved++; } }
    for (const a of list) {
      const K = a.K, d = a.z - P.z; if (K.item || K.still && !K.hear || d < 3 || d > (power ? 170 : 118) || Math.abs(a.x - P.x) > (power ? 24 : 7.5) || a.heard || K.cross) continue;
      if (K.dog) continue; if (!power && a.dir < 0 && a.x < -8 && P.x < -8) { a.talk(SAY.wrong[0], 1.2); a.deaf = 1; continue; } // it is their side
      if (K.bird) { a.talk(SAY.goose[0], 1.2); a.vh = 7; a.dir = -a.dir; a.x += Math.sign(a.x || 1) * 1.6; a.heard = true; moved++; continue; }
      if (!power && rnd() > (a.hear !== undefined ? a.hear : K.hear)) { if (K.buds) a.talk('\u266a', 1.4); a.deaf = 1; continue; }
      a.heard = true; moved++; if (K.cow) { a.talk('MOO', 1.2); a.tx = a.x + (a.x >= P.x ? 7 : -7); a.lim = 22; continue; }
      if (a.lane) { const l = laneAt(a.z); const e = wideAt(a.z) - 1.2; a.tx = l + (a.x >= P.x ? e : -e); if (rnd() < .3) a.talk(pick(SAY.heard), .9); continue; } // there is only so much room over there
      if (!power && a.dir > 0 && rnd() < .09) { a.tx = clamp(a.x - 5, -10, 10); a.talk(pick(SAY.mixed), 1.6); a.confused = 1; continue; } // it happens every time
      const aim = P.x + clamp(P.vx * .35, -4, 4), side = a.x >= aim ? (a.x > 8.6 && a.x - aim < 2.2 ? -1 : 1) : (a.x < -8.6 && aim - a.x < 2.2 ? 1 : -1); a.tx = clamp(a.x + side * (power ? 6 : 5), -10.8, 10.8); if (Math.abs(a.tx - aim) < 3) a.tx = clamp(aim + side * 4.8, -10.8, 10.8); if (power) a.vh = 9; else if (rnd() < .3) a.talk(pick(K.bike ? SAY.bike : SAY.heard), .9); if (a.leash) { a.leash.side = side * .5; }
    }
    return moved;
  }

  // ---- who turns up, and where ---------------------------------------------------------------
  // Patterns place people relative to z. Right lane goes with you, left lane comes at you.
  const R1 = () => rr(1, 4.3), R2 = () => rr(5.6, 8.2), L1 = () => rr(-4.3, -1), L2 = () => rr(-8.2, -5.6);
  const walker = w => w ? pick(['wc', 'wd', 'wc', 'wd', 'wi']) : pick(['ww', 'wm', 'wo', 'wa', 'wh', 'wl', 'wt', 'wv', 'wg', 'wa', 'wl', 'ww']), jogger = () => pick(['jw', 'jm', 'jb', 'jf', 'jh', 'js', 'jb', 'jf']), pram = () => pick(['pram', 'dad']);
  const dogs = ['gold', 'frenc', 'dach'];
  function dogwalk(z, x, dir, side, w) { const o = add(w ? pick(['wc', 'wd']) : pick(['ww', 'wo', 'wm', 'wa', 'wl', 'wv']), x, z, dir), d = add(pick(dogs), clamp(x + side * 4.5, -11, 11), z + dir * 2, dir, { owner: o, side }); o.leash = d; return o; }
  const K0 = (kind, pal, own) => { const c = World.COSTUMES, w = wear(KIND[kind]).filter(i => c[i][0] === c[pal][0]); return w.length ? w[rnd() * w.length | 0] : own; }; // children take after whoever has them by the hand
  const PAT = {
    solo: (z, w) => add(walker(w), rnd() < .5 ? R1() : R2(), z), pair: (z, w) => { const x = R1() + 1; add(walker(w), x, z); add(walker(w), x + 2.5, z + rr(-1, 1)); },
    trio: (z, w) => { const x = rr(1.6, 3); for (let i = 0; i < 3; i++) add(walker(w), x + i * 2.7, z + rr(-1.5, 1.5)); }, jog: z => add(jogger(), rnd() < .4 ? rr(10.3, 11.3) : R1(), z), jogOn: z => add(jogger(), rnd() < .4 ? -rr(10.3, 11.3) : L1(), z, -1),
    walkOn: (z, w) => add(walker(w), L2(), z, -1), pairOn: (z, w) => { const x = L1(); add(walker(w), x, z, -1); add(walker(w), x - 2.5, z, -1); }, dogR: (z, w) => dogwalk(z, 9.4, 1, -1, w), dogL: (z, w) => dogwalk(z, -9.4, -1, 1, w), dogMid: (z, w) => dogwalk(z, rr(3, 5), 1, pick([-1, 1]), w),
    pram: z => add(pram(), R1(), z), pramOn: z => add(pram(), L1(), z, -1), twin: z => add(rnd() < .5 ? 'twin' : pram(), R2() - 1, z), family: z => { const x = R1() + 1, a = add(pick(['wa', 'ww', 'wl', 'wh', 'wo']), x, z), k = add(a.kind === 'wa' || a.kind === 'wl' ? 'tyke' : pick(['tot', 'lad']), x + (x > 3.4 ? -2.1 : 2.1), z + .6); k.pal = K0(k.kind, a.pal, k.pal); k.v = a.v; }, racer: z => add('wr', R1(), z), racerOn: z => add('wr', L1(), z, -1), share: z => add('share', R1(), z), shareOn: z => add('share', L1(), z, -1), roadOn: z => { for (let i = 0; i < 1 + (rnd() * 3 | 0); i++) add('road', L1(), z + i * 15, -1); },
    blade: z => add('blade', rr(1, 4), z), bladeOn: z => add('blade', rr(-5, -3), z, -1), kids: z => { const n = 2 + (rnd() * 2 | 0); for (let i = 0; i < n; i++) add('kid', rr(2.5, 6), z + i * 13); add('share', 7.5, z + n * 13 + 6); },
    battalion: z => { const g = pick([-1, 0, 1]); [-8.2, -3.6, 1, 5.4, 9.4].forEach((x, i) => { if (i === g + 2) return; add(i % 2 ? pram() : 'twin', x, z + rr(-3, 3) + (i % 2) * 9, 1); }); },
    geese: z => { const c = rr(-4, 4), n = 3 + (rnd() * 3 | 0); for (let i = 0; i < n; i++) add('goose', c + rr(-3.4, 3.4), z + i * 5, pick([-1, 1])); }, sqrl: z => { const d = pick([-1, 1]); add(rnd() < .6 ? 'sqrl' : 'bun', -d * 16, z, d); }, cones: z => { const x = pick([-5.5, 0, 5.5]); for (let i = 0; i < 3; i++) add('cone', x + (i - 1) * 2.1, z + i * 5); },
    pops: z => { add('pops', 6.5, z); add(walker(), 9.6, z + 7); }, robot: z => add('robot', rr(-2, 5), z), fallen: z => add('fallen', pick([-7, 7, 0]), z), limb: z => add('limb', pick([-6.5, 6.5, -1, 1]), z, 1, { f: rnd() * 3 | 0 }), dibs: z => { const x = pick([-6, 0, 6]), n = 1 + (rnd() * 2.4 | 0); for (let i = 0; i < n; i++) add('dibs', x + (i - (n - 1) / 2) * 4.2, z + rr(-2, 2), 1, { f: rnd() * 3 | 0 }); }, ski: z => { add('ski', R1(), z); if (rnd() < .5) add('ski', R1() + 3.4, z + 12); }, skiOn: z => add('ski', L1(), z, -1), scoot: z => add('scoot', rr(-4, 4), z, pick([1, -1])),
    edge: z => { const sd = rnd() < .5 ? 1 : -1; for (let i = 0; i < 2; i++) add(jogger(), sd * rr(10.3, 11.3), z + i * rr(36, 58), sd); if (rnd() < .5) add(walker(), -sd * rr(2, 6), z + 30, 1); }, edgeDog: (z, w) => { const sd = rnd() < .5 ? 1 : -1; dogwalk(z, sd * 10.6, sd, -sd, w); add(jogger(), -sd * rr(10.3, 11.3), z + 34, -sd); },
    peloton: z => { const s0 = rnd() < .5 ? 1 : -1, x0 = rr(-3, 3); for (let i = 0; i < 4; i++) add('road', x0 + s0 * (i - 1.5) * 2.9, z + i * 9, -1); }, wheels: z => { add('blade', rr(2, 5), z); add('scoot', rr(-6, -2), z + 40, -1); },
    crowd: (z, w) => { add(walker(w), R1(), z); add(walker(w), L1(), z + 8, -1); add(jogger(), 10.4, z + 26); add('share', L1(), z + 60, -1); }, slalom: z => { for (let i = 0; i < 4; i++) add(i & 1 ? walker() : jogger(), i & 1 ? 5.5 : -1.5, z + i * 34); },
  };
  /** One wall per stage, edge to edge. There is no way round: either they hear you or you go over. */
  let wallN = 0; const row = (kinds, x0, dx, z, o = {}) => { const id = ++wallN; kinds.forEach((k, i) => add(k, x0 + i * dx, z + (i & 1) * 1.6, 1, { wall: id, hear: 1, ...o, ...(o.fr ? { f: i % 3 } : {}) })); };
  const WALL = {
    strollers: z => { const id = ++wallN; [['twin', -9.4], ['pram', -5.2], ['twin', -1], ['dad', 3.2], ['twin', 7.4], ['jb', 10.9]].forEach(([k, x], i) => add(k, x, z + (i & 1) * 2, 1, { wall: id, hear: 1, v: 5, word: SAY.stroller[0] })); }, // Lincoln Park sent reinforcements
    club: z => row(['jw', 'jf', 'jb', 'jm', 'jh', 'jf', 'js', 'jb'], -10.9, 3.11, z, { v: 0, spot: .8, word: SAY.club[0] }),
    geese: z => row(Array(9).fill('goose'), -10.4, 2.6, z, { v: 0 }), dibs: z => row(Array(7).fill('dibs'), -9.9, 3.3, z, { fr: 1 }), branch: z => row(Array(5).fill('limb'), -9.4, 4.7, z, { fr: 1 }),
  };
  const MENU = { // who is out, by season or by the light: [pattern, weight, how far into the run it starts to turn up]
    spring: [['solo', 5], ['pair', 3], ['jog', 4], ['jogOn', 4], ['walkOn', 3], ['dogR', 3], ['dogL', 2], ['pram', 2], ['share', 2], ['geese', 2], ['sqrl', 3], ['shareOn', 2, .15], ['cones', 1], ['kids', 1, .2], ['edge', 3], ['edgeDog', 2], ['racer', 1.2], ['family', 2]],
    summer: [['pair', 4], ['solo', 2], ['trio', 2, .35], ['jog', 3], ['jogOn', 4], ['pairOn', 3], ['dogMid', 3], ['dogL', 2], ['pram', 2], ['twin', 2], ['share', 2], ['shareOn', 3], ['roadOn', 2, .35], ['blade', 3], ['bladeOn', 2, .5], ['kids', 2, .25], ['pops', 1.6], ['sqrl', 2], ['robot', 1], ['crowd', 2, .35], ['edge', 4], ['edgeDog', 3], ['racer', 1.4], ['racerOn', 1.2, .2], ['family', 2.4]],
    storm: [['pair', 3], ['solo', 3], ['jog', 4], ['jogOn', 4], ['pairOn', 2], ['walkOn', 3], ['dogR', 2], ['pram', 2], ['share', 2], ['shareOn', 3], ['roadOn', 2, .35], ['limb', 3], ['fallen', 1.4], ['cones', 1.5], ['geese', 3], ['trio', 2, .35], ['crowd', 2, .4], ['edge', 4], ['edgeDog', 2]],
    fall: [['pair', 3], ['trio', 2], ['jog', 4], ['jogOn', 4], ['pairOn', 3], ['dogMid', 3], ['dogR', 2], ['twin', 2], ['roadOn', 4, .35], ['shareOn', 3], ['blade', 3], ['kids', 2], ['sqrl', 4], ['geese', 2], ['cones', 1.5], ['limb', 1.2], ['crowd', 2.4, .4], ['slalom', 2.4, .5], ['edge', 4], ['edgeDog', 3], ['racer', 1.4], ['racerOn', 1.2], ['family', 2]],
    winter: [['solo', 4], ['pair', 4], ['walkOn', 3], ['pairOn', 3], ['dibs', 6], ['ski', 4], ['skiOn', 3], ['dogR', 2], ['dogMid', 2], ['jog', 3], ['jogOn', 2], ['twin', 1.5], ['robot', 1.5], ['geese', 2], ['trio', 2], ['slalom', 1.6, .6], ['edge', 3], ['edgeDog', 2]],
    night: [['roadOn', 3], ['share', 2], ['shareOn', 3], ['blade', 4], ['bladeOn', 3], ['wheels', 4], ['peloton', 3, .7], ['kids', 3], ['jog', 3], ['jogOn', 3], ['slalom', 3], ['crowd', 3], ['pair', 2], ['dogMid', 2], ['edge', 4], ['edgeDog', 2]],
    sunset: [['pair', 2], ['trio', 3], ['pairOn', 3], ['twin', 3], ['battalion', 2], ['roadOn', 3], ['peloton', 3, .7], ['blade', 3], ['bladeOn', 2], ['wheels', 2], ['kids', 3], ['slalom', 3], ['crowd', 4], ['pops', 1.5], ['dogMid', 3], ['edge', 4], ['edgeDog', 3], ['racerOn', 1.4], ['family', 2]],
  };
  const COST = { battalion: 1.7, crowd: 1.6, slalom: 2.2, kids: 1.5, roadOn: 1.2, geese: 1.1, solo: .7, walkOn: .7, sqrl: .6, jog: .7, jogOn: .7, trio: 1.2, edge: 1.1, edgeDog: 1.1, peloton: 1.3, wheels: 1.2 };
  /** Fill the trail ahead, a phrase at a time: a few patterns close together, then a breath. hard is 0..1 progress plus the direction's own bias.
      The deck is dealt from the date, so everybody running today meets the same crowd. */
  const shuffle = n => { let q = n | 0; return () => { q = q + 0x6D2B79F5 | 0; let t = Math.imul(q ^ q >>> 15, 1 | q); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const Spawn = { z: 0, last: '', left: 0, curb: 0, deck: Math.random, shuffle,
    seed(n) { this.deck = shuffle(n); this.left = 0; this.last = ''; this.curb = 0; },
    /** Place people using the day's deck, or a fresh one of their own when given a number. */
    deal(fn, n) { rnd = n === undefined ? this.deck : shuffle(n); try { return fn(); } finally { rnd = Math.random; } },
    next(c, z, hard, density) { return this.deal(() => {
      const st = c.stages[c.stage[clamp(z / c.SL | 0, 0, c.N)]], win = st.season === 'winter', menu = (MENU[c.menuAt ? c.menuAt(z / c.SL | 0) : st.light] || MENU[st.season]).filter(m => !m[2] || hard >= m[2]);
      if (this.left <= 0) this.left = hard < .25 ? 2 : hard < .6 ? 3 : 3 + (rnd() < .5 ? 1 : 0); let k, n = 0; do { let w = rnd() * menu.reduce((a, m) => a + m[1], 0); k = menu[0][0]; for (const m of menu) { w -= m[1]; if (w <= 0) { k = m[0]; break; } } } while (k === this.last && ++n < 4); this.last = k; PAT[k](z, win); this.left--;
      if (z > this.curb && !c.route) { const sd = rnd() < .5 ? 1 : -1; if (win) add('dibs', sd * 10.6, z + 20, 1, { f: rnd() * 3 | 0 }); else if (rnd() < .25) add('robot', sd * 10.4, z + 20); else for (let i = 0; i < 3; i++) add('cone', sd * (9.7 + i * .95), z + 20 + i * 4); this.curb = z + rr(330, 520); } // the rubber is always being patched somewhere
      return (COST[k] || 1) * rr(42, 58) / density + (this.left <= 0 ? rr(90, 150) : 0);
    }); } };
  return { list, far, add, clear, update, shout, KIND, PAT, WALL, MENU, SAY, COST, wear, Spawn, Actor, pick, rr, rnd: () => rnd() };
})();
