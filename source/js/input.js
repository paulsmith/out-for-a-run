'use strict';
// Touch, mouse, keyboard and gamepad, boiled down to: steer, brake, hop, hey, sidestep, and taps for the menus.
const Input = (() => {
  const clamp = (x, a, b) => x < a ? a : x > b ? b : x, now = () => performance.now();
  const ptr = new Map(), keys = new Set(); let steerK = 0, map = (x, y) => [x, y], zones = [], kind = matchMedia && matchMedia('(pointer: coarse)').matches ? 'touch' : 'key';
  const I = { steer: 0, brake: 0, hop: false, hey: false, power: false, dash: 0, pause: false, mute: false, tap: null, press: null, held: null, nav: null, enter: false, back: false, any: false, typed: '', playing: false, typing: false, get kind() { return kind; }, get touching() { return ptr.size > 0; }, stick: null };

  /** Zones are the on-screen buttons, in game pixels: { id, x, y, r }. They only count while a run is on. */
  const zoneAt = (x, y) => { let b = null, bd = 1e9; for (const z of zones) { const d = Math.hypot(x - z.x, y - z.y) - z.r; if (d < 9 && d < bd) { bd = d; b = z.id; } } return b; };
  const fire = id => { if (id === 'hop') I.hop = true; else if (id === 'hey') I.hey = I.power = true; else if (id === 'pause') I.pause = true; else if (id === 'feel') I.flip = true; };
  const steering = () => { for (const q of ptr.values()) if (q.role === 'steer') return true; return false; };
  const throwPx = () => clamp(innerWidth * .085, 26, 40);

  function down(e, quiet) {
    if (e.isPrimary && !quiet) ptr.clear(); // a first finger means every older one has gone, even if nobody said so
    if (e.pointerType !== 'mouse') kind = 'touch'; const [x, y] = map(e.clientX, e.clientY), t = now(); if (!quiet) { I.any = true; I.press = { x, y }; }
    const p = { x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, t0: quiet ? -1e4 : t, ax: e.clientX, ay: e.clientY, gx: x, gy: y, role: 'ui', hist: [[t, e.clientY]], hopT: 0, moved: 0 };
    if (I.playing) {
      const z = quiet ? null : zoneAt(x, y); if (z) { p.role = 'btn'; p.id = z; fire(z); }
      else if (steering()) { // a second finger that misses the buttons still means something
        const hop = zones.find(q => q.id === 'hop'), hey = zones.find(q => q.id === 'hey'); p.role = 'btn'; p.id = hop && hey ? (Math.hypot(x - hop.x, y - hop.y) <= Math.hypot(x - hey.x, y - hey.y) ? 'hop' : 'hey') : 'hop'; if (!quiet) { if (p.id === 'hey') I.hey = true; else fire(p.id); } // only the button itself spends the High
      } else p.role = 'steer';
    }
    ptr.set(e.pointerId, p); try { e.target.setPointerCapture(e.pointerId); } catch (_) { /* synthetic events have no capture */ }
  }
  function move(e) {
    let p = ptr.get(e.pointerId); if (!p) { if (!I.playing || !(e.buttons || e.pointerType === 'touch')) return; down(e, true); p = ptr.get(e.pointerId); } // a thumb already down when the run starts can steer
    p.x = e.clientX; p.y = e.clientY; p.moved = Math.max(p.moved, Math.hypot(p.x - p.x0, p.y - p.y0)); [p.gx, p.gy] = map(p.x, p.y); const t = now();
    if (p.role === 'btn' && p.id !== 'pause' && p.moved > 13 && !steering()) { p.role = 'steer'; p.ax = p.x0; p.ay = p.y0 = p.y; p.hist = [[t, p.y]]; p.hopT = t; p.t0 = -1e4; } // landing on a button and sliding away meant to steer
    if (p.role !== 'steer') return;
    const R = throwPx(); if (p.x - p.ax > R) p.ax = p.x - R; else if (p.ax - p.x > R) p.ax = p.x + R; // the anchor trails the thumb, so changing your mind is instant
    if (p.y < p.ay || t - p.hopT < 600) p.ay = p.y; else if (p.y - p.ay > 110) p.ay = p.y - 110;
    p.hist.push([t, p.y]); while (p.hist.length > 1 && t - p.hist[0][0] > 130) p.hist.shift();
    let hi = p.y; for (const h of p.hist) hi = Math.max(hi, h[1]); if (hi - p.y > 25 && t - p.hopT > 260) { p.hopT = t; p.hist = [[t, p.y]]; I.hop = true; p.moved = 99; }
  }
  function up(e) {
    const p = ptr.get(e.pointerId); if (!p) return; ptr.delete(e.pointerId); [p.gx, p.gy] = map(e.clientX, e.clientY); const age = now() - p.t0, quick = age < 230 && p.moved < 11, dx = p.x - p.x0, dy = p.y - p.y0; if (e.type !== 'pointerup') return;
    if (p.role === 'steer') { if (quick) I.hey = true; else if (age < 280 && Math.abs(dx) > 26 && Math.abs(dx) > 1.4 * Math.abs(dy)) I.dash = Math.sign(dx); }
    if (p.role === 'ui') { const [x0, y0] = map(p.x0, p.y0); I.tap = { x: p.gx, y: p.gy, x0, y0, dx: p.x - p.x0 }; }
  }

  const K = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowDown: 'd', KeyS: 'd', ArrowUp: 'u', KeyW: 'u', Space: 'hop', KeyK: 'hop', KeyZ: 'hop', KeyX: 'hey', KeyE: 'hey', KeyJ: 'hey', ShiftLeft: 'hey', ShiftRight: 'hey', KeyC: 'pow', KeyV: 'pow', Enter: 'ok', NumpadEnter: 'ok', Escape: 'esc', KeyP: 'esc', KeyM: 'mute', KeyF: 'feel', Backspace: 'bksp' };
  let lastK = '', lastT = 0;
  function key(e) {
    if (e.type === 'keyup') { keys.delete(K[e.code]); return; } if (Main.halted) return; if (e.ctrlKey || e.metaKey || e.altKey) return;
    const letter = e.key.length === 1 && e.key !== ' ', k = I.typing && letter ? undefined : K[e.code]; if (letter && !e.repeat && /[a-z0-9.!-]/i.test(e.key)) I.typed += e.key.toUpperCase(); if (!k) return;
    kind = 'key'; if (k !== 'mute') I.any = true; if (e.code.startsWith('Arrow') || k === 'hop' || k === 'bksp') e.preventDefault(); const dir = k === 'l' || k === 'r' || k === 'u' || k === 'd';
    if (e.repeat) { if (dir) { if (!I.nav) I.nav = k; keys.add(k); } return; } keys.add(k);
    if (k === 'l' || k === 'r') { const t = now(); if (lastK === k && t - lastT < 230) { I.dash = k === 'l' ? -1 : 1; lastT = 0; } else { lastK = k; lastT = t; } }
    if (k === 'hop' || k === 'u') I.hop = true; if (k === 'hey') I.hey = true; if (k === 'pow' || k === 'ok') I.power = true; if (k === 'esc') { I.pause = true; I.back = true; } if (k === 'mute') I.mute = true; if (k === 'feel') I.flip = true; if (k === 'ok' || k === 'hop') I.enter = true; if (dir) I.nav = k; if (k === 'bksp') I.back = true;
  }

  let padB = [], padN = 0;
  function pad() { // standard mapping: stick or d-pad steers, A hops, B and X shout, Y is the Runner's High, bumpers sidestep, triggers ease off
    let g = null; try { g = [...(navigator.getGamepads ? navigator.getGamepads() : [])].find(q => q && q.connected); } catch (_) { g = null; } if (!g) { I.padBrake = 0; padB = []; return 0; }
    const b = g.buttons.map(q => q.pressed), hit = i => b[i] && !padB[i]; if (b.some(q => q)) kind = 'key'; if (hit(0)) { I.hop = true; I.enter = true; I.any = true; } if (hit(1) || hit(2)) I.hey = true; if (hit(3)) I.power = true; if (hit(1)) I.back = true; if (hit(4)) I.dash = -1; if (hit(5)) I.dash = 1; if (hit(9)) { I.pause = true; I.any = true; }
    if (hit(14)) I.nav = 'l'; if (hit(15)) I.nav = 'r'; if (hit(12)) I.nav = 'u'; if (hit(13)) I.nav = 'd'; padB = b; const a = g.axes[0] || 0, v = g.axes[1] || 0; I.padBrake = b[6] || b[7] ? 1 : 0;
    if (Math.abs(a) > .6 || Math.abs(v) > .6) { if (!padN) { I.nav = Math.abs(a) > Math.abs(v) ? (a < 0 ? 'l' : 'r') : v < 0 ? 'u' : 'd'; padN = 1; } } else padN = 0; return b[14] ? -1 : b[15] ? 1 : Math.abs(a) > .16 ? clamp(a * 1.1, -1, 1) : 0;
  }

  /** Call once per frame before the game reads anything. */
  function poll(dt) {
    let s = 0, b = 0, st = null; for (const p of ptr.values()) if (p.role === 'steer') {
      const R = throwPx(), q = clamp((p.x - p.ax) / R, -1, 1), a = Math.abs(q), dead = .09; s = a < dead ? 0 : Math.sign(q) * Math.pow((a - dead) / (1 - dead), 1.15);
      b = clamp((p.y - Math.max(p.ay, p.y0) - 52) / 44, 0, 1); st = { x: map(p.ax, p.y)[0], y: p.gy, q }; // easing off takes a deliberate pull below where the thumb first landed
    }
    let kt = (keys.has('r') ? 1 : 0) - (keys.has('l') ? 1 : 0); const q = Feel.now.turn; if (q > 1) { if (!kt) for (const k of keys) if (k === 'l' || k === 'r') kt = k === 'l' ? -1 : 1; /* both down: the newer one wins */ if (kt * steerK < 0) steerK = 0; } const rate = (kt === 0 ? 14 : 9) * (1 + (q - 1) * .8) * dt; steerK += clamp(kt - steerK, -rate, rate); const g = pad(); I.steer = clamp(s || g || steerK, -1, 1); I.brake = Math.max(b, keys.has('d') ? 1 : 0, I.padBrake || 0); I.stick = st; I.free = kind === 'touch' && !st;
    I.held = null; for (const p of ptr.values()) if (p.role === 'ui') { const [x0, y0] = map(p.x0, p.y0); I.held = { x: p.gx, y: p.gy, x0, y0 }; } I.btn = new Set([...ptr.values()].filter(p => p.role === 'btn').map(p => p.id));
  }
  /** Forget the menu's taps. A finger still resting on the glass when play starts becomes the steering thumb from where it is. */
  function release(play) { const t = now(); let first = true; for (const [id, p] of ptr) if (play && first && p.role !== 'btn') { first = false; Object.assign(p, { role: 'steer', x0: p.x, y0: p.y, ax: p.x, ay: p.y, t0: -1e4, moved: 99, hopT: t, hist: [[t, p.y]] }); } else ptr.delete(id); steerK = 0; }
  function flush() { I.dash = 0; I.flip = I.hop = I.hey = I.power = I.pause = I.mute = I.enter = I.back = I.any = false; I.tap = I.press = I.nav = null; I.typed = ''; }
  function attach(el, toGame) {
    map = toGame; const o = { passive: false };
    el.addEventListener('pointerdown', e => { e.preventDefault(); try { window.focus(); el.focus({ preventScroll: true }); } catch (_) { /* focus is a courtesy to the keyboard */ } down(e); }, o); // in a frame, a cancelled press would otherwise never hand over the keyboard
    el.addEventListener('pointermove', move, o); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(t, up, o);
    for (const t of ['touchstart', 'touchmove', 'contextmenu', 'gesturestart', 'dblclick']) el.addEventListener(t, e => e.preventDefault(), o); addEventListener('keydown', key); addEventListener('keyup', key); addEventListener('blur', () => { keys.clear(); ptr.clear(); });
  }
  return Object.assign(I, { attach, poll, flush, setZones(z) { zones = z; }, release });
})();
