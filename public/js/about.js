'use strict';
// The page about the real trail, opened from HOW TO or at #about. Whoever you play as runs along the top of the wall while you scroll, from Ashland at sunrise
// to Ridgeway at sunset, and everything there is to say is on the wall underneath. The pictures are frames of the game (tools/aboutpics.py), the people on the
// wall are its own runners seen from the side (tools/sdf/side.c), and the words are in tools/lang/about.txt.
const About = (() => {
  const { S, ix, clamp, lerp, mix3, hex, pack, rect, px, text, width } = Gfx, opt = Game.save.opt, RGB = UI.RGB, SITE = 'https://www.bloomingdaletrail.org/', KEY = 'out606.bingo';
  const calm = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches), B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

  // ---- what it says -------------------------------------------------------------------------------------------------------------------
  const ERAS = [
    ['1873', 'Trains start running down the middle of Bloomingdale Avenue.'],
    ['1915', 'Too many people were hit at the crossings, so the tracks now run on top of a wall.'],
    ['1955', 'Freight trains serve the factories along the line.'],
    ['2001', 'The last train leaves. Wildflowers move in, and neighbors climb up to walk there.'],
    ['2015', 'It opens as a park on June 6.'],
    ['Next', 'The city plans to take it across Ashland Avenue, and later over the river.'],
  ];
  // [picture, what it claims, whether that is so, what to know about it]
  const QUIZ = [
    [0, 'The trail has a soft blue edge for runners.', 1, 'There is a strip of blue rubber along both sides, all the way.'],
    [1, 'The trail goes up and down steep hills.', 0, 'The real one is almost flat.'],
    [2, 'The L crosses over the trail.', 1, 'It’s the Blue Line, near Milwaukee Avenue. The train in the game is twice as big as the real one.'],
    [3, 'People save a spot on the trail with a chair.', 0, 'They do that on the street, with parking spots they have shoveled. It’s called dibs.'],
    [4, 'A steel ring at the west end lines up with the sunset.', 1, 'It has notches for the first day of each season. Neighbors meet there to watch.'],
    [5, 'There’s a giant jar of giardiniera at Damen Avenue.', 0, 'The sculptures in the game are made up. The plaza is real, and so is the art there.'],
    [6, 'The trees are part of a climate study.', 1, 'Volunteers write down when the serviceberries bloom each spring.'],
    [7, 'You can run all the way to Lake Michigan.', 0, 'Not yet. For now it ends at Ashland Avenue.'],
  ];
  const BINGO = [['dogs', 'Dog'], [0, 'Mural'], ['skaters', 'Skater'], ['skyline', 'Skyline'], [1, 'Blue Line train'], ['rabbit', 'Rabbit'], ['prams', 'Stroller'], ['divvy', 'Divvy bike'], ['ring', 'Steel ring']];
  const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
  const VISIT = [
    ['Where', '1800 North, from Ashland Avenue to Ridgeway Avenue'],
    ['Open', 'Every day, 6 am to 11 pm'],
    ['Train', 'Blue Line to Damen or Western'],
    ['Entrances', '12, all with ramps'],
    ['Water', 'At every entrance'],
    ['Restrooms', 'Behind the YMCA at Ridgeway, and next to the trail at Western'],
    ['Rules', 'Keep right. Dogs on a leash.'],
  ];

  // ---- small tools --------------------------------------------------------------------------------------------------------------------
  let table = null, told = ''; const t = s => table && table[s] && table[s][['es', 'pl', 'zh', 'zt'].indexOf(told)] || s;
  /** h('p.big', { onclick }, child, 'text', ...). Text goes in as text, never as markup. */
  function h(tag, a, ...kids) {
    const [n, ...c] = tag.split('.'), e = document.createElement(n || 'div'); if (c.length) e.className = c.join(' '); if (a && (a.nodeType || typeof a !== 'object' || Array.isArray(a))) { kids.unshift(a); a = null; }
    for (const k in a || {}) { const v = a[k]; if (v === undefined || v === null || v === false) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? '' : v); }
    for (const q of kids.flat(9)) if (q !== null && q !== undefined && q !== false) e.append(q.nodeType ? q : String(q)); return e;
  }
  const canvas = (w, hh, cls) => { const c = h('canvas' + (cls ? '.' + cls : ''), { 'aria-hidden': 'true' }); c.width = w; c.height = hh; c.style.width = `calc(${w} * var(--p))`; c.style.height = `calc(${hh} * var(--p))`; return c; };
  /** The bits of a buffer, on a canvas of the same size. */
  function show(cv, buf) { const g = cv.getContext('2d'), im = cv.im && cv.im.width === cv.width && cv.im.height === cv.height ? cv.im : cv.im = g.createImageData(cv.width, cv.height); new Uint32Array(im.data.buffer).set(buf); g.putImageData(im, 0, 0); }
  const hash = n => { n = Math.imul(n ^ n >>> 15, 0x2c1b3c6d); n = Math.imul(n ^ n >>> 12, 0x297a2d39); return ((n ^ n >>> 15) >>> 0) / 4294967296; };
  const seen = el => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; };

  // ---- the pictures -------------------------------------------------------------------------------------------------------------------
  let sheet = null; const PW = 670, ERA = i => [0, i * 146, 234, 146], ASK = i => [234 + i % 2 * 218, (i >> 1) * 136, 218, 136], TILE = i => [234 + i * 68, 544, 68, 50];
  const pictures = () => new Promise((ok, no) => { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); sheet = new Uint32Array(g.getImageData(0, 0, im.width, im.height).data.buffer); ok(); }; im.onerror = () => no(new Error('about.webp')); im.src = 'assets/about.webp'; });
  function cut([x, y, w, hh], out) { for (let j = 0; j < hh; j++) { const o = (y + j) * PW + x; out.set(sheet.subarray(o, o + w), j * w); } return out; }

  // ---- the light: one summer day --------------------------------------------------------------------------------------------------------
  const DAY = [[0, 'dawn'], [.2, 'noon'], [.66, 'noon'], [.84, 'gold'], [1, 'sunset']], luts = new Map(); let hour = -1, L = null;
  function light(u) {
    let i = 0; while (i < DAY.length - 2 && u > DAY[i + 1][0]) i++; const [t0, from_] = DAY[i], [t1, to] = DAY[i + 1], k = from_ === to ? 0 : Math.round(clamp((u - t0) / (t1 - t0), 0, 1) * 16) / 16, q = i + k; if (q === hour) return false; hour = q; luts.clear(); const a = World.LIGHTS[from_], b = World.LIGHTS[to]; // sixteen steps from one light to the next, and none at all around noon
    L = { ...a, sky: a.sky.map((c, n) => mix3(hex(c), hex(b.sky[n]), k)) }; for (const n of ['amb', 'add', 'haze']) L[n] = mix3(a[n], b[n], k); for (const n of ['thick', 'night', 'sat', 'far']) L[n] = lerp(a[n], b[n], k); return true;
  }
  /** The game's colors at this hour. who: 'cast' and which outfit, 'run' and which runner in which kit, 'far' for things in the distance. */
  function lut(who = '', no = 0) { const k = who + no; let p = luts.get(k); if (p) return p; const own = who === 'run' ? World.RUNNERS[no >> 2].kits[no & 3] : who === 'cast' ? World.over.cast[no] : null; p = Gfx.palette(Gfx.newPal(), L, Object.assign([], World.seasOver.summer, own), own ? 1.05 : 1, who === 'far' ? 1 : 0); luts.set(k, p); return p; }

  // ---- the top of the wall --------------------------------------------------------------------------------------------------------------
  // SH: rows of pixels in the strip. FAR, NEAR: where people walking the other way and the runner have their feet. LEN: how long the trail is here, a pixel to each house number.
  const SH = 62, FAR = 48, NEAR = 53, LEN = 2150, STOPS = [[0, 'ASHLAND'], [400, 'DAMEN'], [625, 'MILWAUKEE'], [800, 'WESTERN'], [1200, 'CALIFORNIA'], [1400, 'HUMBOLDT'], [1600, 'KEDZIE'], [1800, 'KIMBALL'], [2000, 'CENTRAL PARK'], [2150, 'RIDGEWAY']], GEESE = [560, 1300, 1905], MOUND = LEN + 66, ELL = 176;
  const run = { x: 0, to: 0, v: 0, dist: 0, back: false, still: 9, hop: 0, honk: -1, honkT: 0 }; let T = 0, buf = null, skyline = null, folk = null;
  /** Who is out this morning: [drawing, kind, outfit, speed in pixels a second (minus is coming the other way), where they start, what goes with them]. */
  const company = () => folk || (folk = [['wh_s', 'wh', 1, -19, 90], ['bk_s', 'kid', 5, -46, 420], ['sp_s', 'dad', 2, -17, 610], ['wo_s', 'wo', 4, -15, 300, ['dg_s', 6, 26]], ['wr_s', 'wr', 1, 58, 40], ['wa_s', 'wa', 3, -18, 830, ['dd_s', 9, 22]], ['bl_s', 'blade', 5, -40, 1010], ['wl_s', 'wl', 2, -20, 1190]].map(([s, kind, n, v, at, pet]) => { const K = Actors.KIND[kind], W = K ? Actors.wear(K) : [0]; return { s, v, at, pet, wear: kind === 'kid' ? n : W[n * 7 % W.length] }; }));
  const spr = (n, f) => S[n][((f | 0) % S[n].length + S[n].length) % S[n].length][0];
  function strip(W, dt) {
    const u = clamp(run.x / LEN, 0, 1), rx = Math.round(lerp(.22, .56, u) * W), cam = Math.round(run.x) - rx, ground = FAR + 1; if (!buf || buf.length !== W * SH) { buf = new Uint32Array(W * SH); skyline = null; } const fresh = light(u);
    // the skyline, drawn small once for every change of light and then slid along
    if (fresh || !skyline) { const sp = S.sky[0][0], w = 368; if (!skyline) { skyline = new Uint32Array(w * 38); skyline.w = w; } skyline.fill(0); Gfx.aim(w, 38, skyline); Gfx.blitSoft({ ...sp, ax: 0, ay: sp.h }, 0, 38, w / sp.w, lut('far'), 256 * 4, 38); Gfx.aim(); }
    Gfx.aim(W, SH, buf); try {
      const fb = buf, p = lut(), G = (n, k) => p[ix(n, k)], sky = L.sky;
      for (let y = 0; y <= ground; y++) { const f = Math.min(4.998, y / (ground - 6) * 4.999), i = f | 0; const row = [0, 1, 2, 3].map(x => pack(mix3(sky[i], sky[i + 1], Math.min(1, Math.floor((f - i) * 4 + (B4[(y & 3) * 4 + x] + .5) / 16) / 4)))); for (let x = 0; x < W; x++) fb[y * W + x] = row[x & 3]; }
      { // the sun comes up at Ashland and goes down behind the ring at Ridgeway
        const end = MOUND - (LEN - lerp(.22, .56, 1) * W), sx = Math.round(lerp(W * .10, end, u)), sy = Math.round(37 - Math.sin(Math.PI * u) * 30 - 7 * u), low = Math.abs(u - .5) * 2, r = 4.6 + 3.4 * low * low, c = RGB('#fff6cc'), o = pack(mix3(hex('#fff0a8'), hex('#ffa048'), low));
        for (let y = -10; y <= 10; y++) for (let x = -10; x <= 10; x++) { const d = Math.hypot(x, y); if (sy + y <= ground) if (d <= r) px(sx + x, sy + y, c); else if (d <= r + 1.2) px(sx + x, sy + y, o); }
      }
      { const w = skyline.w, off = Math.round(224 - W * .2 + run.x * .05), y0 = FAR - 12 - 37; for (let y = Math.max(0, -y0); y < 38; y++) for (let x = 0; x < W; x++) { const c = skyline[y * w + ((x + off) % w + w) % w]; if (c) fb[(y0 + y) * W + x] = c; } } // downtown is south and east, so it slips away behind you
      { const sp = S.skynear[0][0], off = ((Math.round(cam * .22) + 40) % 1024 + 1024) % 1024; for (let x = -off; x < W; x += sp.w) Gfx.blit({ ...sp, ax: 0, ay: 0 }, x, FAR - 26, 1, lut('far'), 256 * 6, false, FAR - 2); }
      rect(0, FAR - 6, W, 7, G('LEAFA', 0)); for (let i = Math.floor((cam * .55 - 20) / 9); i * 9 < cam * .55 + W + 20; i++) { const x = Math.round(i * 9 + hash(i) * 5 - cam * .55), r = 3 + hash(i + 77) * 3.4, y = FAR - 2 - r * .6; for (let j = -Math.ceil(r); j <= r; j++) { const n = Math.round(Math.sqrt(Math.max(0, r * r - j * j))); for (let k = -n; k <= n; k++) if (y + j < ground) px(x + k, Math.round(y + j), G('LEAFA', -k * .5 - j > r * .4 ? 2 : -k * .5 - j < -r * .3 ? 0 : 1)); } }
      { // the Blue Line, going over by Milwaukee Avenue
        const x0 = Math.round(662 - cam), a = x0 - ELL, b = x0 + ELL, y = 17; if (b > 0 && a < W) { const s = G('LGLD', 2), d = G('LGLD', 0); for (let k = -ELL + 7; k <= ELL; k += 32) { rect(x0 + k, y + 4, 2, FAR - y - 5, d); rect(x0 + k, y + 4, 1, FAR - y - 5, s); rect(x0 + k - 3, y + 4, 8, 1, d); }
          const q = calm ? .5 : T / 13 % 1, tx = Math.round(lerp(b + 14, a - 190, q)); for (let c = 0; c < 4; c++) for (let i = 0; i < 44; i++) { const X = tx + c * 46 + i; if (X < a || X >= b) continue; const door = i % 15 > 10 && i % 15 < 14, nose = i < 2 && c === 0; for (let j = 0; j < 10; j++) { const Y = y - 10 + j; if (j === 0 && (i < 1 || i > 42)) continue; px(X, Y, j === 9 ? G('INK', 0) : nose ? G('GLAS', 1) : j > 1 && j < 5 && i % 15 !== 10 && i % 15 !== 14 ? RGB('#1c2c54') : j === 6 && !door ? RGB('#2c5cc0') : j === 7 && !door ? RGB('#d83440') : door ? G('GALV', 2) : G('GALV', j < 2 ? 4 : 3)); } }
          rect(a, y, 2 * ELL, 1, G('LGLD', 4)); rect(a, y + 1, 2 * ELL, 2, s); rect(a, y + 3, 2 * ELL, 1, d); for (let k = 0; k < 2 * ELL; k += 4) px(a + k, y + 2, d); } }
      const size = (n, i, hh) => S[n][i % S[n].length].reduce((a, q) => Math.abs(q.h - hh) < Math.abs(a.h - hh) ? q : a), plant = (n, i, at, hh, down) => { const x = Math.round(at - cam); if (x > -50 && x < W + 50) Gfx.blit(size(n, i, hh), x, FAR + down, 1, p, 256, i & 1, FAR - 1); };
      for (let i = Math.floor((cam - 60) / 47); i * 47 < cam + W + 60; i++) { const at = i * 47 + Math.floor(hash(i * 3 + 1) * 22); if (at < 24 || at > LEN - 24 || at > 1862 && at < 2000 || Math.abs(at - 662) < ELL + 12 || STOPS.some(q => Math.abs(q[0] - at) < 30)) continue; if (hash(i + 9) < .34) plant('oak', i, at, 42, 4); else plant('serv_j', i, at, 38, 13); } // serviceberries the whole way, and an oak now and then
      for (const k of [-1, 1]) for (const [i, d] of [[1, 10], [0, -14], [2, 32]]) plant('oak', i, 662 + k * (ELL + d), 60, 9); // the L comes out from behind some oaks and goes in behind some others
      for (let i = 0; i < 8; i++) plant('aspen', i * 5 + 1, 1876 + i * 15 + hash(i + 31) * 6, 62, 12 + hash(i) * 7 | 0); // the aspens
      if (cam < 60) { for (const [a, w, hh] of [[-150, 60, 13], [-86, 44, 9], [-38, 30, 5]]) { const x = a - cam; rect(x, FAR - hh, w, hh + 1, G('CONC', 3)); rect(x, FAR - hh, w, 1, G('CONC', 5)); rect(x + w - 1, FAR - hh, 1, hh, G('CONC', 1)); for (let k = 5; k < w - 3; k += 9) { const sp = S.bush[k & 1].reduce((m, q) => Math.abs(q.h - 7) < Math.abs(m.h - 7) ? q : m); Gfx.blit(sp, x + k, FAR - hh + 1, 1, p, 0, false, FAR); } } } // the big planters at Ashland
      if (MOUND - cam - 84 < W) { // the green mound, the path up it, and the ring
        const x0 = MOUND - cam, top = FAR - 19; for (let x = -84; x <= 84; x++) { const y = Math.round(FAR - 19 * Math.pow(Math.cos(x / 84 * Math.PI / 2), 1.25)); for (let j = Math.max(top + 1, y); j < ground; j++) px(x0 + x, j, j === y ? G('GRASS', 4) : G('GRASS', hash((x + 90) * 61 + j) < .22 ? 2 : 3)); }
        for (let x = -70; x < 34; x++) { const y = Math.round(FAR - 2 - (x + 70) / 104 * 11); rect(x0 + x, y, 1, 2, G('CONC', 4)); } for (let x = -26; x <= 26; x++) if (Math.abs(x) > 3) { rect(x0 + x, top - 4, 1, 6, G('GALV', Math.abs(x) > 23 ? 1 : 3)); px(x0 + x, top - 4, G('GALV', 4)); }
      }
      { const g = G('GALV', 3), d = G('GALV', 1); for (let x = 0; x < W; x++) { const q = ((x + cam) % 13 + 13) % 13, on = x + cam > -8 && x + cam < LEN + 4; if (!on) continue; px(x, FAR - 8, g); if (q === 0) for (let j = -7; j < 0; j++) px(x, FAR + j, d); else if (x & 1) { px(x, FAR - 5, d); px(x, FAR - 2, d); } } }
      for (const [at, name] of STOPS) { const x = at - cam, w = Math.ceil(width('tp', name)) + 12; if (x < -w || x > W + w) continue; rect(x - 1, 9, 2, FAR - 8, G('GALV', 2)); const a = Math.round(x - w / 2); rect(a, 1, w, 18, UI.C.ink); rect(a + 1, 2, w - 2, 16, UI.C.white); rect(a + 2, 3, w - 4, 14, RGB('#0c7a4a')); text('tp', name, a + 6, 5, 0, 1); }
      for (let y = FAR - 1; y < SH; y++) { // the path from the side: blue, concrete, blue, and then the top of the wall
        for (let x = 0; x < W; x++) { const X = x + cam, j = y - FAR, near = STOPS.some(q => q[0] > 0 && Math.abs(q[0] - X) < 21), grass = X < -160; fb[y * W + x] = j < 0 ? G('RUBR', 2) : j < 5 ? (X % 32 === 0 && !grass ? G('CONC', 3) : G('CONC', j < 1 ? 4 : 5)) : j < 8 ? G('RUBR', j === 5 ? 4 : 3) : near ? (j === 8 ? G('MARN', 5) : j > 12 ? G('MARN', 0) : (X & 3) === 0 && (j === 9 || j === 12) ? G('MARN', 5) : G('MARN', 3)) : j === 8 ? G('CONC', 5) : j > 12 ? G('CONC', 0) : X % 48 === 0 ? G('CONC', 1) : G('CONC', 3); }
      }
      for (const q of company()) { // everybody else, one after another, for as long as you care to watch
        const span = Math.max(1300, W + 200), x = Math.round((((q.at + (calm ? 0 : q.v * T) - cam) % span + span) % span) - 90), f = calm ? 2 : T * Math.abs(q.v) * (q.s === 'bk_s' || q.s === 'wr_s' || q.s === 'bl_s' ? .16 : .42) + q.at, dir = q.v < 0; if (x > W + 60) continue; const X = x + cam; if (X < -20 || X > LEN - 16) continue;
        if (q.pet) { const [n, wear, ahead] = q.pet, dog = spr(n, T * 8 + q.at), dx = x - ahead; for (let k = 0; k < ahead - 5; k++) px(dx + 5 + k, Math.round(FAR + 1 - lerp(dog.h * .7, 14, k / (ahead - 5)) + Math.sin(k / (ahead - 5) * 3.14) * 3), UI.C.red); Gfx.shadow(dx, FAR + 1, dog.w * .4, 1.2); Gfx.blit(dog, dx, FAR + 2, 1, lut('cast', wear), 0, true, SH); }
        const sp = spr(q.s, f); Gfx.shadow(x, FAR + 1, sp.w * .4, 1.4); Gfx.blit(sp, x, FAR + 2, 1, lut('cast', q.wear), 0, dir, SH);
      }
      GEESE.forEach((g, i) => { const x = g - cam, d = Math.abs(run.x - g); if (x < -20 || x > W + 20) return; const f = run.honk === i ? (run.honkT > .45 ? 3 : 2) : d < 40 && d > 12 ? 2 : (T * .6 + i * .7) % 3 > 2.2 ? 1 : 0, sp = spr('goose_s', f); Gfx.shadow(x, NEAR + 1, 7, 1.4); Gfx.blit(sp, x, NEAR + 2 - (run.honk === i && run.honkT > .5 ? 3 : 0), 1, lut('cast', 0), 0, run.x < g, SH); if (run.honk === i) bubble('HONK!', x, 24); });
      { const R = World.RUNNERS[opt.runner], up = Math.round(run.up || 0), n = R.id + (up > 2 ? '_h' : run.still > .22 ? '_t' : '_s'), f = up > 2 ? (up > 7 ? 1 : 0) : run.still > .22 ? (calm ? 0 : T * 5) : run.dist / (R.bike ? 5 : 5.6), sp = spr(n, f); Gfx.shadow(rx, NEAR + 1, sp.w * .4, 1.6); Gfx.blit(sp, rx, NEAR + 2 - up, 1, lut('run', opt.runner * 4 + opt.kit), 0, run.back, SH); }
    } finally { Gfx.aim(); }
  }
  function bubble(s, x, y) { const n = width('sk', s) + 6; x = clamp(Math.round(x - n / 2), 1, 999); rect(x + 1, y, n - 2, 9, UI.C.ink); rect(x, y + 1, n, 7, UI.C.ink); rect(x + 1, y + 1, n - 2, 7, UI.C.white); text('sk', s, x + n / 2 + .5, y + 2, .5, 1); }
  /** Keep up with the scrolling, stand still when it stops, and never stop on top of a goose. */
  function follow(dt) {
    const max = root.scrollHeight - root.clientHeight; let to = max > 0 ? clamp(root.scrollTop / max, 0, 1) * LEN : 0; for (const g of GEESE) if (Math.abs(to - g) < 26) to = g + (run.x > g ? 26 : -26); const was = run.x, k = 1 - Math.exp(-dt * 16); run.x += clamp((to - run.x) * k, -46, 46); if (Math.abs(to - run.x) < .6) run.x = to; const d = run.x - was; run.dist += Math.abs(d); if (Math.abs(d) > .25) { run.back = d < 0; run.still = 0; } else run.still += dt;
    let up = 0; for (const g of GEESE) { const q = Math.abs(run.x - g) / 25; if (q < 1) up = Math.max(up, 17 * (1 - q * q)); } if (run.hop > 0) { run.hop = Math.max(0, run.hop - dt / .46); up = Math.max(up, 52 * run.hop * (1 - run.hop)); } run.up = up; if (run.honk >= 0 && (run.honkT -= dt) <= 0) run.honk = -1;
  }

  // ---- then and now -------------------------------------------------------------------------------------------------------------------
  const time = { at: 0, to: 0, drawn: -1, hold: false };
  function thenAndNow() {
    const cv = canvas(234, 146, 'pic'), says = ERAS.map(([y, s], i) => h('p', { 'data-on': i === 0 }, t(s))), years = ERAS.map(([y]) => h('span', t(y))), knob = h('i'), bar = h('div.time', { role: 'slider', tabindex: '0', 'aria-label': t('Year'), 'aria-valuemin': '0', 'aria-valuemax': String(ERAS.length - 1), 'aria-valuenow': '0', 'aria-valuetext': t(ERAS[0][0]) }, h('div.rail', knob), h('div.years', years));
    const n = ERAS.length, a = new Uint32Array(234 * 146), b = new Uint32Array(234 * 146), out = new Uint32Array(234 * 146); let had = -1, now = 0; time.drawn = -1;
    const place = v => { knob.style.left = `${(v + .5) / n * 100}%`; }, mark = i => { if (i === now) return; now = i; says.forEach((p, k) => p.toggleAttribute('data-on', k === i)); years.forEach((y, k) => y.toggleAttribute('data-on', k === i)); bar.setAttribute('aria-valuenow', String(i)); bar.setAttribute('aria-valuetext', t(ERAS[i][0])); Snd.play('dial', .35, 1.1); };
    years[0].toggleAttribute('data-on', true); place(time.at); const pull = e => { const r = bar.getBoundingClientRect(); time.to = clamp((e.clientX - r.left) / r.width * n - .5, 0, n - 1); };
    bar.addEventListener('pointerdown', e => { time.hold = true; try { bar.setPointerCapture(e.pointerId); } catch (_) { /* a made-up event */ } pull(e); }); bar.addEventListener('pointermove', e => { if (time.hold) pull(e); }); for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) bar.addEventListener(k, () => { if (time.hold) { time.hold = false; time.to = Math.round(time.to); } });
    bar.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, Home: -9, End: 9 }[e.key]; if (d) { e.preventDefault(); time.to = clamp(Math.round(time.to) + d, 0, n - 1); } });
    time.tick = dt => { // on the way from one year to another every year in between goes by
      const d = time.to - time.at; if (d) { time.at += calm ? d : clamp(d * (1 - Math.exp(-dt * 12)), -dt * 7, dt * 7); if (Math.abs(time.to - time.at) < .01) time.at = time.to; place(time.at); mark(Math.round(time.at)); } if (!sheet || time.drawn === time.at) return;
      const i = Math.min(n - 2, Math.floor(time.at)), k = clamp((time.at - i - .22) / .56, 0, 1) * 16; if (i !== had) { had = i; cut(ERA(i), a); cut(ERA(i + 1), b); } for (let y = 0, q = 0; y < 146; y++) for (let x = 0; x < 234; x++, q++) out[q] = B4[(y & 3) * 4 + (x & 3)] < k ? b[q] : a[q]; show(cv, out); time.drawn = time.at;
    };
    return h('section.then', { 'aria-labelledby': 'ab-then' }, h('div.in.two', h('h2', { id: 'ab-then' }, t('Then and now')), h('div.pane', cv), h('div', bar, h('div.stack', { 'aria-live': 'polite' }, says))));
  }

  // ---- real or made up ----------------------------------------------------------------------------------------------------------------
  let party = null;
  function quiz() {
    const cv = canvas(218, 136, 'pic'), stamp = h('b.stamp', { hidden: true }), ask = h('p.ask'), foot = h('div.foot', { 'aria-live': 'polite' }), dots = QUIZ.map(() => h('i')), card = h('div.card', h('div.pane', cv, stamp), h('div.body', ask, foot, h('div.dots', { 'aria-hidden': 'true' }, dots))); let order = [], at = 0, good = 0; const px_ = new Uint32Array(218 * 136);
    const deal = () => { order = QUIZ.map((_, i) => i); for (let i = order.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [order[i], order[j]] = [order[j], order[i]]; } at = good = 0; dots.forEach(d => { d.className = ''; }); next(); };
    const next = () => { party = null; const [pic, s] = QUIZ[order[at]]; stamp.hidden = true; ask.className = 'ask two'; ask.textContent = t(s); quiz.draw = () => { if (sheet) { show(cv, cut(ASK(pic), px_)); quiz.draw = null; } }; dots.forEach((d, i) => d.toggleAttribute('data-on', i === at)); foot.replaceChildren(h('div.pair', h('button.yes', { onclick: () => answer(1) }, t('Real')), h('button.no', { onclick: () => answer(0) }, t('Made up')))); };
    const answer = v => { const [, , so, why] = QUIZ[order[at]], ok = v === so; good += ok; dots[at].className = ok ? 'ok' : 'bad'; stamp.textContent = t(so ? 'Real' : 'Made up'); stamp.className = 'stamp ' + (so ? 'yes' : 'no'); stamp.hidden = false; Snd.play(ok ? 'cred' : 'bad', ok ? .5 : .4); const b = h('button.next', { onclick: () => { if (++at < order.length) next(); else done(); foot.querySelector('button').focus({ preventScroll: true }); } }, t(at + 1 < order.length ? 'Next one' : 'See your score')); ask.className = 'ask'; foot.replaceChildren(h('p', h('b', { class: ok ? 'hit' : 'miss' }, t(ok ? 'Right!' : 'Wrong.')), t(why)), b); b.focus({ preventScroll: true }); };
    const done = () => { stamp.hidden = true; dots.forEach(d => d.removeAttribute('data-on')); ask.className = 'ask score'; ask.textContent = t('{0} of {1} right').replace('{0}', good).replace('{1}', QUIZ.length); const all = good === QUIZ.length; if (all) Snd.play('unlock', .6); party = { cv, t: 0, what: all ? 'high' : Cast.star(opt.runner, 'summer', 24) }; foot.replaceChildren(h('button.next', { onclick: deal }, t('Play again'))); };
    deal(); return h('section.quiz', { 'aria-labelledby': 'ab-quiz' }, h('div.in', h('h2', { id: 'ab-quiz' }, t('Real or made up?')), h('p', t('Which parts of the game did we invent?')), card));
  }

  // ---- bingo --------------------------------------------------------------------------------------------------------------------------
  let tiles = [];
  function bingo() {
    let got = 0; try { got = parseInt(localStorage.getItem(KEY) || '0', 36) & 511; } catch (e) { /* a card without a memory */ } const line = () => LINES.filter(l => l.every(i => got >> i & 1)), says = h('p', { 'aria-live': 'polite' }), wipe = h('button.wipe', { onclick: () => { got = 0; keep(); draw(); } }, t('Clear the card')); let lines = line().length;
    const keep = () => { try { localStorage.setItem(KEY, got.toString(36)); } catch (e) { /* fine without it */ } };
    const draw = () => { const w = new Set(line().flat()), n = line().length; tiles.forEach((q, i) => { q.el.setAttribute('aria-pressed', String(!!(got >> i & 1))); q.el.toggleAttribute('data-won', w.has(i)); }); says.textContent = got === 511 ? t('Full card!') : n ? t('Bingo!') : t('Take this along on a visit and tap what you see. Three in a row wins.'); says.className = n ? 'won' : ''; wipe.hidden = !got; lines = n; };
    tiles = BINGO.map(([what, name], i) => { const cv = canvas(68, 50), q = { cv, what, t0: hash(i) * 3, pop: 1, buf: new Uint32Array(68 * 50), on: () => got >> i & 1 }; q.el = h('button.tile', { 'aria-pressed': 'false', onclick: () => { got ^= 1 << i; const was = lines; keep(); draw(); if (q.on()) { q.pop = 0; Snd.play(got === 511 ? 'unlock' : lines > was ? 'full' : 'star', .5); } else Snd.play('blip', .5); } }, cv, h('span', t(name))); return q; });
    draw(); return h('section.bingo', { 'aria-labelledby': 'ab-bingo' }, h('div.in', h('h2', { id: 'ab-bingo' }, t('Trail bingo')), says, h('div.grid', tiles.map(q => q.el)), wipe));
  }
  /** Standing inside the ring at Ridgeway on the one evening when the sun goes down in the notch. */
  function ring(at) {
    const sky = World.LIGHTS.sunset.sky.map(hex), c = ['#6c4c60', '#a88898', '#d8bcc0', '#fff0e4'].map(RGB), sy = 21 + (calm ? 1 : Math.sin(at * .5) * 1.5 + 1); for (let y = 0; y < 50; y++) for (let x = 0; x < 68; x++) { const f = Math.min(4.998, y / 28 * 4.999), i = f | 0; px(x, y, pack(mix3(sky[i], sky[i + 1], Math.min(1, Math.floor((f - i) * 4 + (B4[(y & 3) * 4 + (x & 3)] + .5) / 16) / 4)))); }
    for (let y = -12; y <= 12; y++) for (let x = -12; x <= 12; x++) { const d = Math.hypot(x, y); if (d <= 11) px(34 + x, Math.round(sy) + y, RGB(d <= 9.4 ? '#fff6cc' : '#ffa850')); }
    for (let x = 0; x < 68; x++) { const q = (x + .5 - 34) / 34, h0 = 25 - (hash(x >> 2) * 3 | 0), top = Math.round(27 + 9 * q * q), low = Math.round(35 + 14 * q * q), gap = Math.abs(x + .5 - 34) < 5; for (let y = h0; y < 30; y++) if (!gap || y > 28) px(x, y, RGB(y - h0 < 1 ? '#8c3c4c' : '#5c2840')); for (let y = 29; y < 50; y++) { const lane = Math.abs(x + .5 - 34) < 5 + (y - 33) * .5; px(x, y, y < low ? RGB('#4c5c2c') : RGB(lane ? '#ffd890' : (x * 7 + y * 13) % 11 < 1 ? '#d08c78' : '#e09c84')); } if (!gap) for (let y = top; y < low; y++) px(x, y, y === top ? c[3] : y === low - 1 ? c[0] : x % 11 === 6 ? c[0] : y - top < 3 ? c[2] : c[1]); else px(x, low - 1, RGB('#b0a060')); }
  }
  /** One tile: the game's own little window, or a still, and a red star over it once it has been seen. */
  function tile(q, dt) {
    const still = calm; q.t = (q.t || q.t0) + dt; q.pop = Math.min(1, q.pop + dt * 5); if (typeof q.what === 'number' && !sheet) return;
    Cast.show(() => { if (typeof q.what === 'number') cut(TILE(q.what), Gfx.fb); else if (q.what === 'skyline') Cast.VIEW.E(); else if (q.what === 'ring') ring(q.t); else Cast.SHOW[q.what](); if (q.on()) { for (let i = 0; i < 3400; i++) if (i + (i / 68 | 0) & 1) Gfx.fb[i] = ((Gfx.fb[i] >>> 1 & 0x7f7f7f) | 0xff000000) >>> 0; star(34, 25, lerp(24, 14, q.pop), lerp(12, 7.4, q.pop)); } }, 68, 50, q.t, still, q.buf); show(q.cv, q.buf);
  }
  /** Six points, as on the city's flag. */
  function star(cx, cy, R, r) { for (const [g, c] of [[2, UI.C.ink], [1, UI.C.white], [0, RGB('#d81c30')]]) for (let y = -26; y <= 26; y++) for (let x = -26; x <= 26; x++) { const a = Math.atan2(y, x), d = Math.hypot(x, y), k = Math.abs(((a + Math.PI / 2) / (Math.PI / 3) % 1 + 1.5) % 1 - .5) * 2, A = Math.PI / 6 * k, q = R * r * Math.sin(Math.PI / 6) / (r * Math.sin(Math.PI / 6 - A) + R * Math.sin(A)); if (d <= q + g) px(cx + x, cy + y, c); } }

  // ---- going there, and the end of the page --------------------------------------------------------------------------------------------
  const link = (href, ...kids) => h('a', { href, ...(window.self === window.top ? { target: '_blank', rel: 'noopener' } : {}) }, ...kids); // inside somebody else's page a new window is refused, and a plain link works
  const visit = () => h('section.visit', { 'aria-labelledby': 'ab-visit' }, h('div.in', h('h2', { id: 'ab-visit' }, t('Go see it')), h('dl', VISIT.map(([a, b]) => h('div', h('dt', t(a)), h('dd', t(b))))), h('div.friends', h('p', h('b', 'Friends of the Bloomingdale Trail'), t('The neighbors who look after it. They have a map, events and ways to help.')), link(SITE, 'bloomingdaletrail.org'))));
  const outro = () => h('section.end', h('div.in', h('button.go', { onclick: () => close('title') }, t('Play')), h('p', t('The city, the park district and the Friends have nothing to do with this game.'), document.querySelector('script[src="js/oops.js"]') ? [' ', link('credits.txt', t('Credits and privacy'))] : null)));

  // ---- the wall itself ----------------------------------------------------------------------------------------------------------------
  /** Concrete that was poured between boards a hundred years ago: seams, plugs, a few stains. */
  function concrete() {
    const w = 176, hh = 128, c = document.createElement('canvas'); c.width = w; c.height = hh; const b = new Uint32Array(w * hh), P = ['#b9b1a1', '#c4bcac', '#cac3b4', '#cfc8ba', '#d5cfc2'].map(RGB);
    for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) { const r = hash(y * w + x), board = hash(900 + (y >> 4)) * .5; let k = r < .05 ? 2 : r > .94 ? 4 : 3; if (y % 16 === 0) k = hash(x >> 2 | y << 8) < .8 ? 1 : 2; else if (y % 16 === 1) k = 4; else if (r + board > 1.2) k = 2; if (x === 87 || x === 175) k = 1; b[y * w + x] = P[k]; }
    for (const [x, y] of [[22, 40], [66, 40], [110, 40], [154, 40], [22, 104], [66, 104], [110, 104], [154, 104]]) for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (i * i + j * j < 6) b[(y + j) * w + x + i] = P[j < 0 ? 0 : j > 1 ? 4 : 1];
    for (let n = 0; n < 7; n++) { const x = hash(n + 40) * w | 0, y = hash(n + 50) * hh | 0, l = 8 + hash(n + 60) * 22 | 0; for (let j = 0; j < l; j++) if (hash(n * 99 + j) > j / l * .8) b[(y + j) % hh * w + (x + (hash(n + j * 7) < .2 ? 1 : 0)) % w] = P[2]; }
    show(c, b); return `url(${c.toDataURL()})`;
  }
  /** The edge of a painted panel: uneven where the roller stopped, with a few runs below. */
  function paint(color, seed, below) { const w = 176, hh = below ? 14 : 5, c = document.createElement('canvas'); c.width = w; c.height = hh; const g = c.getContext('2d'); g.fillStyle = color; let x = 0, k = 0; while (x < w) { const n = 3 + hash(seed + k) * 9 | 0, d = below ? (hash(seed + k + 300) < .17 ? 6 + hash(seed + k + 400) * 8 : 1 + hash(seed + k + 500) * 3) | 0 : 1 + hash(seed + k + 600) * 4 | 0, m = d > 5 ? 2 : n; if (d > 5) g.fillRect(x, 0, n, 2); g.fillRect(x + (n - m >> 1), below ? 0 : hh - d, m, d); x += n; k++; } return `url(${c.toDataURL()})`; }

  // ---- open and shut ------------------------------------------------------------------------------------------------------------------
  let root = null, top = null, raf = 0, last = 0, from = 'title', pushed = false, built = '', title = '';
  /** p: a picture pixel, s: a pixel of the strip along the top, both a whole number of the screen's own pixels unless that leaves the pictures tiny. */
  function fit() {
    if (!root || root.hidden) return; const d = window.devicePixelRatio || 1, w = root.clientWidth, hh = innerHeight, half = Math.min(w - 48, 1040) * .5, whole = r => Math.max(1, Math.floor(r * d / 234)), wide = w >= 700 && (w > hh * 1.2 || whole(half) * 234 > half * d * .8), room = wide ? half : Math.min(w, 560); let p = whole(room); while (p > 1 && 146 * p / d > hh * .72) p--; if (!wide && p * 234 / d < Math.min(w, 400) * .8) p = Math.min(w - 36, 400) * d / 234; let s = Math.max(1, Math.round(Math.min(w, hh * 1.5) * d / 236)); while (s > 1 && SH * s / d > Math.min(128, hh * .27)) s--;
    root.style.setProperty('--p', p / d + 'px'); root.classList.toggle('wide', wide); const W = Math.ceil(w * d / s); if (top.width !== W) { top.width = W; top.height = SH; } top.style.width = W * s / d + 'px'; top.style.height = SH * s / d + 'px'; top.k = s / d;
  }
  function build() {
    if (!root) {
      top = h('canvas.strip', { 'aria-hidden': 'true' }); root = h('div', { id: 'about', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'ab-title', tabindex: '-1' }); root.style.setProperty('--concrete', concrete()); [['quiz', '#5a2d8c', 11], ['bingo', '#f6b01e', 42], ['visit', '#0f6a6c', 73]].forEach(([n, c, s]) => { root.style.setProperty('--' + n, c); root.style.setProperty(`--${n}-a`, paint(c, s, false)); root.style.setProperty(`--${n}-b`, paint(c, s + 9, true)); });
      document.body.append(root); addEventListener('resize', fit); addEventListener('popstate', () => { pushed = false; if (!root.hidden) close(); }); addEventListener('keydown', e => { if (!root.hidden && e.key === 'Escape' && !e.repeat) { e.preventDefault(); e.stopPropagation(); close(); } }, true);
      top.addEventListener('pointerdown', e => { const r = top.getBoundingClientRect(), x = (e.clientX - r.left) / top.k + Math.round(run.x) - Math.round(lerp(.22, .56, clamp(run.x / LEN, 0, 1)) * top.width), g = GEESE.findIndex(q => Math.abs(q - x) < 15); if (g >= 0) { run.honk = g; run.honkT = .8; Snd.play('honk', .6); } else if (run.hop <= 0) { run.hop = 1; Snd.play('hop', .5); } });
    }
    root.lang = Words.TAG && Words.TAG[told] || 'en'; root.replaceChildren(h('div.top', top, h('button.x', { 'aria-label': t('Back to the game'), onclick: () => close() }, h('span'))), h('main', h('section.lead', h('div.in', h('h1', { id: 'ab-title' }, t('The Bloomingdale Trail')), h('p.big', t('The trail in this game is real. It’s a park in Chicago, 2.7 miles long, on an old railroad line about 18 feet above the street.')), h('p', t('People run, walk and ride there every day. It’s also called The 606, because ZIP codes in Chicago start with 606.')))), thenAndNow(), quiz(), bingo(), visit(), outro())); built = told;
  }
  function frame(now) {
    if (root.hidden) return; raf = requestAnimationFrame(frame); const dt = Math.min(.1, (now - last) / 1000 || 0); if (dt < (run.still > .4 && !time.hold ? .029 : .015)) return; last = now; T += dt; // half as many pictures while nobody is scrolling
    try { follow(dt); if (S.goose_s) { strip(top.width, dt); show(top, buf); } if (time.tick) time.tick(dt); if (quiz.draw) quiz.draw(); if (party && seen(party.cv)) { party.t += dt; if (!party.buf) party.buf = new Uint32Array(218 * 136); Cast.show(party.what, 218, 136, party.t, calm, party.buf); show(party.cv, party.buf); } for (const q of tiles) if (seen(q.cv) && (!calm || !q.done)) { tile(q, dt); q.done = calm && q.pop >= 1 && sheet; } }
    catch (e) { Gfx.home(); if (!frame.bad) { frame.bad = 1; console.error(e); Oops.tell('about', e); } }
  }
  async function open(at) {
    from = at === 'how' ? 'how' : 'title'; const l = Words.lang || 'en'; if (l !== 'en' && !table) { try { table = await (await fetch('assets/about.json?v=9a55925ce7')).json(); } catch (e) { table = null; Oops.tell('about words', e); } } told = l; if (!root || built !== told) build(); for (const q of tiles) q.done = false;
    root.hidden = false; root.scrollTop = 0; run.x = run.to = run.dist = 0; run.still = 9; time.to = time.at = 0; time.drawn = -1; fit(); title = title || document.title; document.title = t('The Bloomingdale Trail'); try { if (location.hash !== '#about') { window.history.pushState({ about: 1 }, '', '#about'); pushed = true; } } catch (e) { /* some frames do not allow it */ }
    document.getElementById('screen').blur(); root.focus({ preventScroll: true }); last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); Gfx.loadPack('about').catch(e => Oops.tell('pack about', e)); if (!sheet) pictures().catch(e => Oops.tell('about pictures', e));
  }
  /** Back to wherever this was opened from, or to the title for a game. */
  function close(to) { if (!root || root.hidden) return; root.hidden = true; party = null; cancelAnimationFrame(raf); document.title = title; try { if (pushed && window.self === window.top) window.history.back(); else window.history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* see above */ } pushed = false; document.getElementById('screen').focus({ preventScroll: true }); Main.front(null, to || from); }
  /** For tests: the strip with somebody at x, as a picture. */
  const film = (W, x, at) => { run.x = x; run.still = x > 0 && x < LEN ? 0 : 9; run.dist = x; run.up = 0; for (const g of GEESE) { const q = Math.abs(x - g) / 25; if (q < 1) run.up = 17 * (1 - q * q); } T = at; strip(W, 0); return new ImageData(new Uint8ClampedArray(buf.slice().buffer), W, SH); };
  return { open, close, film, t, get root() { return root; }, run, time, QUIZ, ERAS, BINGO, VISIT };
})();
