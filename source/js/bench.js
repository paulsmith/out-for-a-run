'use strict';
// Backstage: a playtest page and a workbench for each part of the game. Everything here is read straight from the running
// game (the same sprites, palettes, course, sounds and words), so what you see is always what is really in it.
// The Feel page can change how the game plays, on this device only. The others only show things, and each keeps what it shows in one plain object, ready for editing later.
const Bench = (() => {
  const { S, clamp } = Gfx, G = Game, opt = G.save.opt, KEY = 'out606.bench';
  const mem = { tab: 'playtest', at: {}, test: { route: 'E', at: 0, runner: 0, kit: 0, still: true, safe: false, crowd: 1, boxes: false, info: true, slow: false, bot: false, full: false } };
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && typeof s === 'object') { if (typeof s.tab === 'string') mem.tab = s.tab; if (s.at && typeof s.at === 'object') mem.at = s.at; if (s.test && typeof s.test === 'object') for (const k in mem.test) if (typeof s.test[k] === typeof mem.test[k]) mem.test[k] = s.test[k]; } } catch (e) { /* first visit, or storage is blocked */ }
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) { /* fine without it */ } };

  // ---- small tools for building pages -------------------------------------------------------------------
  /** h('div.row', { onclick }, child, 'text', ...). Text goes in as text, never as markup. */
  function h(tag, a, ...kids) {
    const [t, ...c] = tag.split('.'), e = document.createElement(t || 'div'); if (c.length) e.className = c.join(' '); if (a && (a.nodeType || typeof a !== 'object' || Array.isArray(a))) { kids.unshift(a); a = null; }
    for (const k in a || {}) { const v = a[k]; if (v === undefined || v === null || v === false) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'style') e.style.cssText = v; else if (k in e && typeof v !== 'string') e[k] = v; else e.setAttribute(k, v === true ? '' : v); }
    for (const q of kids.flat(9)) if (q !== null && q !== undefined && q !== false) e.append(q.nodeType ? q : String(q)); return e;
  }
  const put = (e, ...kids) => { e.replaceChildren(...kids.flat(9).filter(q => q !== null && q !== undefined && q !== false)); return e; };
  /** One of several: each option is [value, title, line under it]. */
  function choose(label, opts, get, set, cls = 'grid2') { const box = h('div.' + cls, { role: 'radiogroup', 'aria-label': label }); const draw = () => put(box, opts.map(([v, a, b]) => h('button.pick', { role: 'radio', 'aria-checked': String(get() === v), onclick: () => { set(v); draw(); } }, h('b', a), b || null))); draw(); box.redraw = draw; return box; }
  function toggle(label, note, get, set) { const e = h('button.sw', { role: 'switch', 'aria-checked': String(!!get()), onclick: () => { set(!get()); e.setAttribute('aria-checked', String(!!get())); } }, h('span', label, note ? h('small', note) : null), h('i')); return e; }
  const slider = (label, min, max, step, v, fn) => h('input', { type: 'range', 'aria-label': label, min: String(min), max: String(max), step: String(step), value: String(v), oninput: e => fn(+e.target.value) });

  /** Small choices in a line that scrolls sideways when it has to. */
  function chips(label, opts, get, set) { const box = h('div.chips', { role: 'radiogroup', 'aria-label': label }), draw = () => { put(box, opts.map(([v, a]) => h('button.chip', { role: 'radio', 'aria-checked': String(get() === v), onclick: () => { set(v); draw(); } }, a))); const on = box.querySelector('[aria-checked=true]'); if (on) requestAnimationFrame(() => { box.scrollLeft = Math.max(0, on.offsetLeft - box.offsetLeft - box.clientWidth / 2 + on.clientWidth / 2); }); }; draw(); box.redraw = draw; return box; }
  /** Names on the left, values on the right. */
  const facts = rows => h('dl.facts', rows.filter(r => r && r[1] !== null && r[1] !== undefined && r[1] !== '').map(([k, v]) => h('div', h('dt', k), h('dd', v))));
  /** What to call a thing when asking for a change to it, with a button that copies it. */
  function ref(text) { const code = h('code', text), b = h('button.copy', { onclick: () => copy(code.textContent, b) }, 'Copy'), e = h('div.ref', h('small', 'To ask for a change, copy this:'), h('div', code, b)); e.set = t => { code.textContent = t; b.textContent = 'Copy'; }; return e; }
  /** The old way first: it answers at once, while the tap still counts, and a page inside another page is often refused the new one. */
  async function copy(t, b) { let ok = false; const a = h('textarea', { style: 'position:fixed;left:0;top:0;opacity:0;font-size:16px', readOnly: true }); a.value = t; root.append(a); try { a.select(); a.setSelectionRange(0, t.length); ok = document.execCommand('copy'); } catch (e) { ok = false; } a.remove(); b.focus({ preventScroll: true }); if (!ok) try { await navigator.clipboard.writeText(t); ok = true; } catch (e) { ok = false; } b.textContent = ok ? 'Copied' : 'Press and hold the text'; setTimeout(() => { b.textContent = 'Copy'; }, 1800); }
  /** Something that moves for as long as its page is open: fn(seconds since the last frame, seconds since the first). */
  let loops = []; function loop(fn) { const L = { on: true, stop() { L.on = false; } }; let last = 0, t0 = 0; const f = t => { if (!L.on) return; if (!t0) t0 = t; const dt = last ? Math.min(.1, (t - last) / 1000) : 0; last = t; fn(dt, (t - t0) / 1000); if (L.on) requestAnimationFrame(f); }; requestAnimationFrame(f); loops.push(L); return L; }
  /** Put one sprite on a canvas, one canvas pixel for each of its own. o: { w, h, x, y } places it in a bigger picture. */
  function paint(cv, sp, lut, o = {}) {
    const w = o.w || sp.w, hh = o.h || sp.h, X = o.x || 0, Y = o.y || 0, c = cv.getContext('2d'); if (!o.over) { if (cv.width !== w || cv.height !== hh) { cv.width = w; cv.height = hh; } else c.clearRect(0, 0, w, hh); } const im = o.over ? c.getImageData(0, 0, cv.width, cv.height) : c.createImageData(w, hh), d = new Uint32Array(im.data.buffer), W = im.width, H = im.height;
    for (let y = 0; y < sp.h; y++) { const yy = Y + y; if (yy < 0 || yy >= H) continue; const r = sp.o + y * sp.pw; for (let x = 0; x < sp.w; x++) { const i = sp.src[r + (o.flip ? sp.w - 1 - x : x)], xx = X + x; if (i && xx >= 0 && xx < W) d[yy * W + xx] = lut[i]; } } c.putImageData(im, 0, 0); return cv;
  }
  /** Sound for the benches. One player for music and voices, so nothing ever talks over anything else, and one for the effects.
      A recording is fetched whole and played from memory: not every host will hand out part of a file, and without that Safari plays nothing and nobody can skip ahead. */
  const reels = {}, reel = src => reels[src] || (reels[src] = fetch(src).then(r => { if (!r.ok) throw new Error(src + ' ' + r.status); return r.blob(); }).then(b => (reels[src].url = URL.createObjectURL(b))).catch(e => { delete reels[src]; throw e; }));
  const tape = { el: null, src: '', turn: 0, wait: false, from: 0, to: 0, done: null,
    play(src, from = 0, to = 0, done) {
      const n = ++this.turn, q = this.done; this.done = null; if (q) q(); let a = this.el; if (!a) { a = this.el = new Audio(); a.onended = () => this.stop(); a.ontimeupdate = () => { if (this.to && a.currentTime >= this.to) this.stop(); }; const p = a.play(); if (p && p.catch) p.catch(() => {}); /* a phone only trusts a player it saw somebody tap for, and the file is not here yet */ }
      this.to = to; this.from = from; this.done = done || null; const go = () => { if (n !== this.turn) return; this.wait = false; if (this.src !== src) { a.src = reels[src].url; this.src = src; } const at = () => { if (n === this.turn) a.currentTime = this.from; }; if (a.readyState) at(); else a.addEventListener('loadedmetadata', at, { once: true }); const p = a.play(); if (p && p.catch) p.catch(() => { if (n === this.turn) this.stop(); }); };
      if (reels[src] && reels[src].url) go(); else { this.wait = true; if (this.src) a.pause(); reel(src).then(go, () => { if (n === this.turn) this.stop(); }); } },
    stop() { this.turn++; this.wait = false; if (this.el) this.el.pause(); const q = this.done; this.done = null; if (q) q(); }, get on() { return this.wait || !!this.el && !this.el.paused; }, get t() { return this.wait ? this.from : this.el ? this.el.currentTime : 0; }, set t(v) { if (this.wait) this.from = v; else if (this.el) this.el.currentTime = v; } };
  let actx = null; const banks = {}; async function effect(name, v = 1, rate = 1) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; if (!actx) actx = new A(); if (actx.state !== 'running') actx.resume().catch(() => {}); let q = Snd.TABLE[name], f = 'sfx'; if (!q) for (const k in Snd.MORE) if (Snd.MORE[k].fx[name]) { q = Snd.MORE[k].fx[name]; } if (!q) return; f = q[2] || 'sfx'; const b = await (banks[f] || (banks[f] = fetch('audio/' + f + '.mp3').then(r => r.arrayBuffer()).then(x => new Promise((ok, no) => actx.decodeAudioData(x, ok, no))).catch(e => { delete banks[f]; throw e; }))); const s = actx.createBufferSource(), g = actx.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = v * .7; s.connect(g); g.connect(actx.destination); s.start(0, q[0] + (f === 'blue' ? 0 : Snd.clickAt(b)), q[1]); return q[1] / rate; }
  /** An outline of a sound, drawn as bars. t: how far along, 0 to 1. */
  const bytes = b => Uint8Array.from(atob(b), c => c.charCodeAt(0));
  function wave(cv, env, t = -1, o = {}) { const k = Math.min(3, devicePixelRatio || 1), w = Math.max(40, Math.round(cv.clientWidth * k)), hh = Math.max(20, Math.round(cv.clientHeight * k)), c = cv.getContext('2d'), n = Math.min(env.length, Math.floor(w / (3 * k))), bw = w / n; if (cv.width !== w || cv.height !== hh) { cv.width = w; cv.height = hh; } c.clearRect(0, 0, w, hh); for (const [a, z, col] of o.bands || []) { c.fillStyle = col; c.fillRect(a * w, 0, (z - a) * w, hh); } for (let i = 0; i < n; i++) { let m = 0; for (let j = Math.floor(i * env.length / n), e = Math.max(j + 1, Math.floor((i + 1) * env.length / n)); j < e; j++) m = Math.max(m, env[j]); const q = Math.max(k, m / 255 * (hh - 4 * k)); c.fillStyle = i / n < t ? o.lit || '#ffd83c' : o.col || '#8fc0e4'; c.fillRect(i * bw, (hh - q) / 2, Math.max(1, bw - k), q); } if (t >= 0) { c.fillStyle = '#fff'; c.fillRect(Math.round(t * w) - k / 2, 0, Math.max(1, k), hh); } }
  let facts_ = null; const data = () => facts_ || (facts_ = fetch('assets/bench.json').then(r => { if (!r.ok) throw new Error('bench ' + r.status); return r.json(); }).catch(e => { facts_ = null; throw e; }));
  /** The light of every stage, under a name a person would use, plus the sprites' own plain colors. */
  const PLAIN = { sky: ['#8a94a0', '#8a94a0', '#8a94a0', '#8a94a0', '#8a94a0', '#8a94a0'], amb: [1, 1, 1], add: [0, 0, 0], haze: [138, 148, 160], thick: 0, night: 0, sat: 1 };
  function lights() { const L = [['', 'Plain', '', 0]], seen = new Set(); for (const [k, R] of Object.entries(Course.ROUTES)) for (const [i, st] of Course.STAGES[k].entries()) if (!seen.has(st.light)) { seen.add(st.light); L.push([st.light, cases(st.title), k, i]); } return L; }
  /** A palette for things as they look in some light: what they wear, and what the season does to the leaves. */
  function dye(light, over, season) { const p = Gfx.newPal(); Gfx.palette(p, light ? World.LIGHTS[light] : PLAIN, { ...(season && World.seasOver[season] || {}), ...(over || {}) }); return p; }

  // ---- a still from the real renderer ----------------------------------------------------------------------
  let buf = null, stage = '';
  /** Draw a spot on the trail into a canvas. o: { route, at, runner, kit, w, h, after(G) } */
  function still(cv, o) {
    const { w, h: hh } = o, R = Course.ROUTES[o.route], key = [o.route, o.runner, o.kit].join(); if (!buf || buf.length !== w * hh) buf = new Uint32Array(w * hh); Gfx.aim(w, hh, buf);
    try {
      if (key !== stage || !G.C || !G.demo) { G.start({ dir: R.dir, route: o.route, runner: o.runner || 0, kit: o.kit || 0, at: o.at, demo: true }); stage = key; }
      const C = G.C, s = clamp(C.segOf(o.at), C.start - 9, C.finish + 2), P = G.P; Actors.clear(); G.evs.length = G.queue.length = 0; G.state = 'race'; P.mode = 'run'; P.v = 56; P.ph = o.ph || .3; P.x = o.x === undefined ? 3 : o.x; P.h = 0; P.gone = o.empty ? 1 : 0; if (C.art) Course.hangShow(C, o.show || 0); P.z = s * Course.SL; G.stage = C.stage[s | 0]; G.light = 1; G.camx = P.x * .86; G.high = 0; G.toasts.length = G.pops.length = 0; World.setLight(G.stage, 1, true); G.layout(); G.pitch = 0; G.cy = undefined; for (let i = 0; i < 40; i++) G.camera(1 / 30); const hush = Signs.cam.hush; Signs.cam.hush = 0; try { if (o.before) o.before(G); G.render(); if (o.after) o.after(G); } finally { Signs.cam.hush = hush; P.gone = 0; }
    } finally { Gfx.aim(); }
    if (cv.width !== w || cv.height !== hh) { cv.width = w; cv.height = hh; } const im = cv.getContext('2d').createImageData(w, hh); new Uint32Array(im.data.buffer).set(buf); cv.getContext('2d').putImageData(im, 0, 0);
  }
  /** Some routes keep their art in a file of their own. True when it is here; otherwise it is fetched and then() is called once it is. */
  const gone = {}, art = (route, then) => { const r = Course.ROUTES[route], k = r.pack; if (!k && !Gfx.hasPack('plaza') && !gone.plaza) { Gfx.loadPack('plaza').catch(() => { gone.plaza = 1; }).then(then); return false; } if (!k || Gfx.hasPack(k)) return true; Main.packs(route).then(then, () => {}); return false; };
  /** The street nearest to an address, and how far along the route that is. */
  function place(C, a) { let b = null, bd = 1e9; for (const t of [{ name: 'RIDGEWAY', addr: 3750 }, ...C.streets]) { const d = Math.abs(t.addr - a); if (d < bd) { bd = d; b = t; } } return b ? b.name.replace(/\w\S*/g, w => w[0] + w.slice(1).toLowerCase()) : ''; }
  /** The game thinks in capitals. These put a name, or a whole sentence, back into ordinary letters. */
  const SMALL = /^(a|an|and|at|by|for|from|in|of|on|or|the|to|with)$/, OWN = /\b(humboldt park|bloomingdale|lincoln park|new york|chicago|ashland|ridgeway|ohare|kennedy|milwaukee|western|california|damen|july|june|fort dearborn|puerto rico)\b/g, cases = s => s.replace(/[A-Z\u00c0-\u024f][^\s]*/g, (w, i) => { const l = w.toLowerCase(); return i && SMALL.test(l) ? l : w[0] + l.slice(1); }), sentence = s => { const l = s.toLowerCase().replace(OWN, n => n.replace(/\b\w/g, c => c.toUpperCase())); return l[0].toUpperCase() + l.slice(1).replace(/([.!?] )(\w)/g, (_, a, b) => a + b.toUpperCase()); };

  // ---- playtest ---------------------------------------------------------------------------------------------
  const TABS = [];
  const course = {}, courseOf = r => course[r] || (course[r] = Course.build(r));
  TABS.push({ id: 'playtest', name: 'Playtest', open(el) {
    const T = mem.test; if (!Course.ROUTES[T.route]) T.route = 'E'; if (T.runner === 2 && !World.RUNNERS[2]) T.runner = 0; const cv = h('canvas', { style: 'width:100%' }), pit = h('div.pit', cv), where = h('h3'), sub = h('p.dim'), stages = h('div.grid5'), bar = h('div.row', { style: 'flex-wrap:nowrap' }); let pend = 0;
    const lo = C => C.addr(C.start + 1), hi = C => C.addr(C.finish - 40), draw = () => { cancelAnimationFrame(pend); pend = requestAnimationFrame(() => { if (!cur || !art(T.route, draw)) return; const w = innerWidth > innerHeight || innerWidth > 700 ? 400 : 234; still(cv, { route: T.route, at: T.at, runner: T.runner, kit: T.kit, w, h: w === 234 ? 184 : 234 }); }); };
    const show = () => { const C = courseOf(T.route), s = C.segOf(T.at), i = C.stage[clamp(s, 0, C.N)], st = C.stages[i]; where.textContent = place(C, T.at) + ', ' + Math.round(T.at) + ' west'; sub.textContent = 'Stage ' + (i + 1) + ' of 5, ' + st.title.toLowerCase() + '. The next gate is ' + cases(st.name) + '.'; [...stages.children].forEach((b, k) => b.setAttribute('aria-checked', String(k === i))); keep(); draw(); };
    const route = () => { const C = courseOf(T.route), a = lo(C), b = hi(C); if (!T.at || T.at < Math.min(a, b) || T.at > Math.max(a, b)) T.at = a;
      put(stages, C.stages.map((st, i) => { const L = World.LIGHTS[st.light], at = i ? C.addr(C.gates[i - 1].seg + 1) : a; return h('button.pick', { role: 'radio', 'aria-label': 'Stage ' + (i + 1) + ', ' + st.title, style: 'padding:6px 4px 4px;text-align:center', onclick: () => { T.at = at; rng.value = String(Math.abs(at - a)); show(); } }, h('b', String(i + 1)), h('div', { style: 'height:18px;border-radius:3px;background:linear-gradient(' + L.sky.join() + ')' })); }));
      const n = Math.abs(b - a), rng = slider('Where to start', 0, n, 1, Math.abs(T.at - a), v => { T.at = a + Math.sign(b - a) * v; show(); }), nudge = d => h('button.pick', { style: 'min-width:52px;text-align:center', 'aria-label': (d < 0 ? 'Back ' : 'On ') + Math.abs(d), onclick: () => { rng.value = String(clamp(+rng.value + d, 0, n)); T.at = a + Math.sign(b - a) * +rng.value; show(); } }, h('b', d < 0 ? '\u2212' + -d : '+' + d)); put(bar, nudge(-10), h('div', { style: 'flex:1' }, rng), nudge(10)); show(); };
    const R = Course.ROUTES, who = choose('Runner', World.RUNNERS.map((r, i) => [i, cases(r.name), r.bike ? 'By bike' : 'On foot']), () => T.runner, v => { if (T.runner === v) T.kit = (T.kit + 1) % 3; T.runner = v; show(); });
    put(el, h('div.two', h('div.stack', pit, h('div', where, sub), h('button.go', { onclick: () => close({ dir: R[T.route].dir, ...T }) }, 'Play from here'), stages, bar),
      h('div.stack', h('h3', 'Route'), choose('Route', Object.entries(R).map(([k, r]) => [k, r.name, r.line]), () => T.route, v => { T.route = v; T.at = 0; route(); }), h('h3', { style: 'margin-top:8px' }, 'Runner'), who, h('h3', { style: 'margin-top:8px' }, 'Rules'),
        h('div', toggle('Frozen clock', 'Run as long as you like', () => T.still, v => { T.still = v; keep(); }), toggle('No falls', 'Walk through people. Each hit is counted', () => T.safe, v => { T.safe = v; keep(); }), toggle('Show hit boxes', 'Red falls, green stumbles, orange is how high to hop', () => T.boxes, v => { T.boxes = v; keep(); }), toggle('Show numbers', 'Frame rate, address, speed, bend and hill', () => T.info, v => { T.info = v; keep(); }), toggle('Half speed', null, () => T.slow, v => { T.slow = v; keep(); }), toggle('Full ring at the start', "Runner's High ready to go", () => T.full, v => { T.full = v; keep(); }), toggle('Let the computer run', 'Sit back and watch', () => T.bot, v => { T.bot = v; keep(); })),
        h('h3', { style: 'margin-top:8px' }, 'Crowd'), choose('Crowd', [[0, 'Nobody'], [1, 'Normal'], [2, 'Double']], () => T.crowd, v => { T.crowd = v; keep(); }, 'grid3'), h('p.dim', 'Nothing from a playtest is saved: no scores, no cred, no unlocks. Pause during one to skip to the next stage or come back here.')))); route();
  } });

  // every other page is a file of its own, fetched when it is first opened
  for (const [id, name] of [['feel', 'Feel'], ['sprites', 'Sprites'], ['music', 'Music'], ['speech', 'Speech'], ['sounds', 'Sounds'], ['light', 'Backgrounds'], ['course', 'Course'], ['scenes', 'Scenes'], ['art', 'Art and signs'], ['crowd', 'Crowd'], ['words', 'Words'], ['rules', 'Rules']]) TABS.push({ id, name, late: 1 });
  const page = (id, def) => Object.assign(TABS.find(t => t.id === id), def), files = {}, script = f => files[f] || (files[f] = new Promise((ok, no) => { const e = document.createElement('script'); e.src = 'js/bench/' + f + '.js'; e.onload = ok; e.onerror = () => { delete files[f]; no(new Error(f)); }; document.head.append(e); }));

  // ---- the frame around the pages -------------------------------------------------------------------------------
  let root = null, main = null, nav = null, cur = null;
  addEventListener('popstate', () => { pushed = false; if (root && !root.hidden) close(); }); // a swipe back means out of here, not out of the game
  function build() {
    nav = h('nav', { 'aria-label': 'Workbenches' }); main = h('main', { tabindex: '-1' }); root = h('div', { id: 'bench', role: 'dialog', 'aria-label': 'Backstage' }, h('header', h('div.top', h('h1', 'Backstage'), h('button.out', { onclick: () => close() }, 'Back to the game')), nav), main);
    put(nav, TABS.map(t => h('button', { 'data-id': t.id, onclick: () => show(t.id) }, t.name))); document.body.append(root);
    addEventListener('keydown', e => { if (!root.hidden && (e.key === 'Escape' || e.code === 'Backquote') && !e.repeat) { e.preventDefault(); e.stopPropagation(); close(); } }, true);
  }
  function leave() { for (const l of loops) l.on = false; loops = []; tape.stop(); if (cur && cur.shut) cur.shut(); }
  function show(id) {
    const t = TABS.find(q => q.id === id) || TABS[0]; leave(); cur = t; mem.tab = t.id; keep(); for (const b of nav.children) { if (b.dataset.id === t.id) { b.setAttribute('aria-current', 'page'); b.scrollIntoView({ inline: 'center', block: 'nearest' }); } else b.removeAttribute('aria-current'); }
    const el = h('div.in'); put(main, el); main.scrollTop = 0; if (t.open) t.open(el); else { const go = () => { put(el, h('p.dim', 'Bringing it out\u2026')); script('names').then(() => script(t.id)).then(() => { if (cur !== t) return; put(el); t.open(el); }, () => { if (cur === t) put(el, h('p', 'This page did not arrive. The connection may have dropped.'), h('button.pick', { onclick: go }, h('b', 'Try again'))); }); }; go(); } try { history.replaceState(null, '', '#' + (t.id === 'playtest' ? 'playtest' : 'bench-' + t.id)); } catch (e) { /* the address is only a convenience */ }
  }
  let pushed = false;
  function open(tab, at) { if (!root) build(); if (at) Object.assign(mem.test, at); root.hidden = false; stage = ''; try { if (!pushed) { history.pushState({ bench: 1 }, ''); pushed = true; } } catch (e) { /* some frames do not allow it */ } document.getElementById('screen').blur(); show(tab && tab !== 'backstage' ? tab : mem.tab); main.focus({ preventScroll: true }); }
  /** Leave: with a playtest to run, or simply back to the title. */
  function close(test) { if (root.hidden) return; leave(); cur = null; root.hidden = true; try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* see above */ } document.getElementById('screen').focus({ preventScroll: true }); Main.front(test); }
  /** Off to a playtest that starts right here. */
  const go = (route, at, o) => close({ ...mem.test, route, dir: Course.ROUTES[route].dir, at: Math.round(at), ...o });
  /** A run-up. Where the trail opens out there is a way in to see first, so start short of it; anywhere else, start right there. */
  const ahead = (route, at) => { const C = courseOf(route); let s = clamp(Math.round(C.segOf(at)), 0, C.N); if (!C.ww || !C.ww[s]) return at; while (s > 0 && C.ww[s - 1]) s--; return C.addr(Math.max(C.start + 1, s - 44)); };
  /** What a page was showing last time, so it can show it again. */
  const recall = (id, d) => { const m = mem.at[id] && typeof mem.at[id] === 'object' ? mem.at[id] : (mem.at[id] = {}); for (const k in d) if (typeof m[k] !== typeof d[k]) m[k] = d[k]; return m; };
  /** A way down to the shelves on a narrow screen, where they are below the thing on show. */
  const jump = (label, el) => h('button.jump', { onclick: () => main.scrollTo({ top: el.offsetTop - main.offsetTop - 12, behavior: 'smooth' }) }, label);
  const top = () => main.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  return { open, close, page, TABS, h, put, choose, chips, toggle, slider, facts, ref, loop, paint, tape, effect, wave, bytes, data, lights, dye, PLAIN, still, art, place, cases, sentence, courseOf, go, ahead, recall, keep, top, jump, get cur() { return cur; }, get wide() { return main.clientWidth >= 860 || innerWidth >= 640 && innerHeight <= 520; } };
})();
