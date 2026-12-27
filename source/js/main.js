'use strict';
// Boot, the frame loop, and the order things happen in.
const Main = (() => {
  const cv = document.getElementById('screen'), G = Game, opt = G.save.opt, I = Input, { clamp } = Gfx, calm = matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  let scr = 'load', T = 0, last = 0, avg = 1 / 60, scale = 1, dpr = 1, lite = 0, odd = 0, debt = 0, slow = 0, count = 0, wipe = 0, wipeTo = null, flown = {}, quick = false, hold = 0, demoT = 0, fps = 60, mapOn = false, coachStep = null, coachT = 0, coachQ = [], waited = 0, sawTitle = false;

  // ---- fit the picture to the glass in whole device pixels --------------------------------------------
  function fit() {
    dpr = devicePixelRatio || 1; const w = Math.max(1, Math.round(innerWidth * dpr)), h = Math.max(1, Math.round(innerHeight * dpr)), port = h >= w * .68; let s = Math.max(1, Math.round((port ? w : h) / 236)); while (w / s > 680) s++; while (s > 1 && (port ? w / s < 186 || h / s < 290 : h / s < 206 || w / s < (innerWidth < 640 ? 376 : 400))) s--;
    scale = s; const W = Math.ceil(w / s), H = Math.ceil(h / s); cv.style.width = W * s / dpr + 'px'; cv.style.height = H * s / dpr + 'px'; document.documentElement.style.setProperty('--px', s / dpr + 'px'); if (W === Gfx.W && H === Gfx.H) return; Gfx.resize(W, H); if (G.C) { G.layout(); G.camera(0); }
  }
  const toGame = (x, y) => { const r = cv.getBoundingClientRect(); return [(x - r.left) / r.width * Gfx.W, (y - r.top) / r.height * Gfx.H]; };

  // ---- moving between screens ------------------------------------------------------------------------
  function go(s, fast) { if (wipeTo) return; if (fast) { wipe = 0; enter(s); } else { wipe = .0001; wipeTo = s; } }
  function enter(s) {
    if (s === 'fly' && (calm || !Fly.ready)) s = 'race'; const from = scr; scr = s; T = 0; Screens.opened(); UI.focus = null; Signs.cam.hush = s === 'title' ? 1 : 0; I.playing = s === 'race'; I.setZones([]); I.release(I.playing);
    if (s === 'title') { Feel.solo(null); if (!G.demo || from === 'load' || G.runner !== opt.runner) demo(); Snd.music('title'); sawTitle = true; }
    if (s === 'setup') { Snd.music('title'); if (!calm) { Snd.prep('fly'); Fly.prep(); } }
    if (s === 'fly') { const d = new Date(), today = d.getFullYear() * 400 + d.getMonth() * 32 + d.getDate(); /* the whole map once a day, otherwise only the drop */ Fly.start(opt.dir, G.save.map === today ? 4.6 : 0); flown[opt.dir] = 1; G.save.map = today; G.persist(); Snd.music('fly'); Snd.prep('run' + opt.track); quick = false; }
    if (s === 'warp') { warpOk = 0; fast = Gfx.hasPack(Course.ROUTES[opt.via].pack); Snd.music(null); Snd.play('zip', .8, .8); packs(opt.via).then(() => { warpOk = 1; }, e => { warpOk = -1; Oops.tell('pack ' + opt.via, e); }); }
    if (s === 'race') { old = 0; quick = from !== 'fly' && from !== 'warp'; grand = from === 'fly' || from === 'title' || from === 'setup' || from === 'unlock' && after === 'race'; begin(); } if (s === 'results' || s === 'initials') Snd.music('last'); if (s === 'results') { G.render(); Screens.rolling(); } else Reel.on = false; if (s === 'unlock') { const n = from === 'title' ? 'title' : 'last'; Snd.music(null); setTimeout(() => { if (scr === 'unlock') Snd.music(n); }, 1900); /* the fanfare holds a chord the band is not playing */ Snd.play('unlock', .9); G.save.wheels = 2; G.persist(); }
  }
  let show = 0; function demo() { Snd.still(); const [dir, at] = [['E', 3700], ['W', 2424], ['E', 2300], ['W', 3390], ['E', 2790], ['W', 1690], ['E', 1985], ['W', 2830], ['E', 3240]][show++ % 9]; G.start({ dir, runner: opt.runner, kit: opt.kit, demo: true, at }); G.state = 'race'; G.P.mode = 'run'; G.P.v = 50; demoT = 0; }
  let grand = false, old = 0, warpOk = 0, fast = 0, pulled = false; const start = () => opt.via && Course.ROUTES[opt.via] ? 'warp' : flown[opt.dir] && G.save.runs ? 'race' : 'fly';
  let contAt = null, fromFly = false, after = 'results', test = null, halted = false;
  function begin() { Feel.solo(test && test.feel); Snd.still(); const at = contAt; contAt = null; const via = test ? test.route : opt.via || opt.dir; if (Course.ROUTES[via].pack && !Gfx.hasPack(Course.ROUTES[via].pack)) { packs(via).then(() => { if (scr === 'race') { contAt = at; begin(); } }, () => { opt.via = ''; test = null; enter('title'); }); if (!G.C) demo(); G.state = 'idle'; return; } if (test) G.start({ dir: test.dir, route: test.route, runner: test.runner, kit: test.kit, at: at === null ? test.at : 0, cont: at, show: test.show, test: { ...test } }); else G.start({ dir: opt.dir, route: via, runner: opt.runner, kit: opt.kit, cont: at }); G.calm = calm; count = quick ? 1.64 : 0; const site = grand && !test && at === null && Ends.begin('in', G); if (site) { quick = false; count = Ends.COUNT - Ends.IN; } grand = false; G.countN = 4; Snd.prep(G.C.song ? G.C.song(G) : 'run' + opt.track); hold = 0; const tg = G.save.taught || (G.save.taught = {}); if (site) { if (!fromFly || Math.abs(Snd.clock('fly') - 7.68) > .3) Snd.cue('fly'); } else if (!fromFly) Snd.music(null); fromFly = false; Snd.high(-1); coachStep = null; coachQ = []; if (test) return; G.save.runs++; G.persist(); if (!tg.steer) coachQ.push('steer'); if (opt.runner === 2 && !tg.bike) coachQ.push('bike'); }
  function finishRun() { G.settle(); Screens.prepare(G); after = 'results'; if (G.state === 'out') go('breather'); else go(Screens.wantInitials ? 'initials' : 'results'); }
  /** Wherever the player was headed, there is somebody with a bike standing in the way the first time. */
  function leave(act) { if (test) { if (act === 'title') { test = null; go('title'); return; } if (act === 'other') { test.dir = test.dir === 'E' ? 'W' : 'E'; test.route = test.dir; test.at = 0; } go('race'); return; } if (act === 'beyond') { opt.via = 'L'; if (G.save.wheels !== 1) { go('warp', true); return; } } if (act === 'other') { if (opt.via) opt.via = ''; else opt.dir = opt.dir === 'E' ? 'W' : 'E'; G.persist(); } const to = act === 'gift' ? 'results' : act === 'title' || act === 'setup' ? act : act === 'beyond' ? 'warp' : act === 'again' || flown[opt.dir] ? 'race' : 'fly'; if (G.save.wheels === 1 && to !== 'title') { after = to; go('unlock', true); } else go(to, act === 'setup'); }

  // ---- first-run coaching: one hint at a time, each only until it has been done ---------------------------
  function coach(dt) {
    if (test || G.extra) return; const t = G.save.taught || (G.save.taught = {}), seen = G.save.hints || (G.save.hints = {}), P = G.P; if (G.state !== 'race') return; const near = f => Actors.list.find(a => { const d = a.z - P.z; return d > 70 && d < 270 && f(a, d); }), ok = s => !t[s] && (seen[s] || 0) < 3;
    if (!coachStep) { waited += dt; if (coachQ.length) set(coachQ.shift()); else if (waited > 1.2 && !G.banner && !G.wallSign) { if (ok('hey') && near(a => a.dir > 0 && !a.K.still && !a.K.dog && !a.K.item && Math.abs(a.x - P.x) < 5)) set('hey'); else if (ok('hop') && near(a => a.K.low && !a.K.item && !a.K.safe && Math.abs(a.x - P.x) < 7)) set('hop'); else if (ok('high') && G.meter >= 1) set('high'); else if (ok('curve') && Math.abs(P.cv) > .045 && P.v > 40) set('curve'); else if (ok('blue') && G.time > 24) set('blue'); } return; }
    if (coachStep === 'hey' && ok('hop') && Actors.list.some(a => a.K.low && !a.K.item && !a.K.safe && a.z > P.z + 40 && a.z - P.z < 190 && Math.abs(a.x - P.x) < 7)) set('hop'); // geese do not wait for the end of a sentence
    if (!G.banner && !G.wallSign) coachT += dt; const s = coachStep, done = s === 'steer' ? Math.abs(I.steer) > .3 && coachT > 1.2 : s === 'hey' ? I.hey : s === 'hop' ? P.h > .2 : s === 'high' ? G.high > 0 : s === 'curve' ? I.steer * P.cv > .02 : s === 'bike' ? coachT > 3.4 : P.onRub; if (done) t[s] = 1; if (done && coachT > .8 || coachT > (s === 'steer' ? 5 : 3.8)) { seen[s] = (seen[s] || 0) + 1; G.persist(); coachStep = null; waited = done ? .6 : -4; }
  }
  const set = s => { coachStep = s; coachT = 0; };
  const sigX = () => Gfx.W / 2 - (G.port && Gfx.H > 400 ? 0 : Math.min(G.port ? 78 : Math.max(78, Math.min(110, Gfx.W * .21)), Gfx.W / 2 - 34)); // unless the screen is tall, the light stands beside the gantry, not in front of its name

  // ---- one frame ---------------------------------------------------------------------------------------
  function step(dt) {
    T += dt; I.poll(dt); I.typing = scr === 'initials'; const blocked = !!wipeTo || scr !== 'race' && scr !== 'fly' && T < (GUARD[scr] || .35), Q = blocked ? NOPE : I; if (scr === 'initials' && I.hop && T < 2.4) I.enter = false; /* still hopping, not signing */ let act = null; if (scr === 'title' && !blocked) { const d = I.nav === 'l' ? -1 : I.nav === 'r' ? 1 : I.tap && Math.abs(I.tap.dx) > 40 ? -Math.sign(I.tap.dx) : 0; if (d && Screens.turn(T, d)) I.nav = I.tap = null; } UI.begin(Q, T); if (I.mute) toggleMute();
    if (scr === 'title' || scr === 'setup' || scr === 'cred' || scr === 'how' || scr === 'lang') {
      if (scr === 'title' && !calm && Screens.filming(T)) { if (!mapOn) { mapOn = true; Fly.start(opt.dir, 0, true); } Fly.frame(dt); } else { if (mapOn && scr === 'title') wipe = .5; mapOn = false; demoT += dt; sim(dt, NOPE); if (G.state !== 'race' || demoT > 25) demo(); G.render(); }
      if (scr === 'title') act = Screens.title(T, Q); else if (scr === 'setup') act = Screens.setup(T, Q); else act = Screens[scr](T, Q);
      if (act === 'backstage') { backstage(); act = null; }  else if (act === 'about') { api.about(); act = null; } else if (act === 'mute') toggleMute(); else if (act === 'track') Snd.preview(opt.track); else if (act === 'setup' && G.save.wheels === 1) leave('setup'); else if (act === 'go') go(start()); else if (act) go(act, true); if (blocked) act = null;
    } else if (scr === 'fly') { Fly.frame(dt); if (T > .5 && Fly.t < 7) Gfx.text('s', I.kind === 'touch' ? 'TAP TO SKIP' : 'SPACE TO SKIP', Gfx.W - 6, Gfx.H - 12, 1); if (T > .35 && (I.any || I.tap) && !Fly.done) { Fly.skip(); Snd.play('blip', .5); } if (Fly.done && !wipeTo) { wipe = .5; wipeTo = null; fromFly = true; enter('race'); } }
    else if (scr === 'race') race(dt);
    else if (scr === 'warp') { Screens.warp(T, opt.via, warpOk, pulled); if (warpOk > 0 && T > (fast ? 1.5 : 2.6) || warpOk < 0 && T > 3.4) { pulled = false; if (warpOk > 0) go('race'); else { opt.via = ''; G.persist(); go('title'); } } }
    else if (scr === 'pause') { G.render(); act = Screens.pause(T, Q, test); if (act === 'back') { Snd.resume(); Snd.still(); Snd.music(null); if (test.feel) backstage('feel'); else backstage('playtest', { route: G.route, at: clamp(G.C.addr(G.P.z / Course.SL), Math.min(G.C.addr(G.C.start + 1), G.C.addr(G.C.finish - 40)), Math.max(G.C.addr(G.C.start + 1), G.C.addr(G.C.finish - 40))) }); act = null; } else if (act === 'next') { Snd.resume(); test.at = nextStage(1); go('race'); } else if (act === 'same') { Snd.resume(); test.at = nextStage(0); go('race'); } if (act === 'resume') { scr = 'race'; I.playing = true; I.release(true); G.state = G.was; Snd.resume(); T = 9; hold = G.was === 'race' ? 1.23 : 0; G.countN = 4; } else if (act === 'again') { Snd.resume(); go('race'); } else if (act === 'title') { test = null; Snd.resume(); go('title'); } else if (act === 'mute') toggleMute(); else if (act === 'feel') Feel.flip(); }
    else if (scr === 'breather') { G.update(dt, NOPE); G.render(); act = Screens.breather(T, Q, G); if (act === 'cont') { Screens.file(); contAt = G.splits.length || null; go('race'); } else if (act === 'stop') go(Screens.wantInitials ? 'initials' : 'results', true); }
    else if (scr === 'initials') { G.update(dt, NOPE); G.render(); act = Screens.initials(T, Q); if (act) go(act, true); }
    else if (scr === 'unlock') { if (after === 'setup') sim(dt, NOPE); else G.update(dt, NOPE); G.render(); act = Screens.unlock(T, Q); if (act === 'ride') { opt.runner = 2; opt.kit = 0; G.persist(); go(after !== 'race' && !flown[opt.dir] ? 'fly' : 'race'); } else if (act === 'later') go(after, after === 'setup'); }
    else if (scr === 'results') { if (!Reel.on) { G.update(dt, NOPE); G.render(); } act = Screens.results(T, Q, dt); if (act) leave(act); }
    if (wipeTo) { wipe += dt * 3.6; Fly.mosaic(Math.min(1, wipe)); if (wipe >= 1) { const s = wipeTo; wipeTo = null; wipe = .999; enter(s); } } else if (wipe > 0) { wipe = Math.max(0, wipe - dt * 3.2); if (scr !== 'fly') Fly.mosaic(wipe); }
    if (busy > .3 || busy < 0) { const t = busy > 0 ? 'ONE MOMENT' : 'NO CONNECTION. TRY AGAIN.', w = Gfx.width('t', t) + 18, y = Math.round(Gfx.H * .44); UI.box((Gfx.W - w) / 2, y, w, 22, UI.C.deep, UI.C.sky); Gfx.text('t', t, Gfx.W / 2 + 1, y + 6, .5); } if (busy > 0) busy += dt; else if (busy < 0) busy = Math.min(0, busy + dt);
    Gfx.present(); I.did = I.hey ? 'hey' : I.hop ? 'hop' : null; I.flush();
  }
  /** Art and sound for a route from another time, fetched the first time somebody goes there. */
  const packs = r => { const k = Course.ROUTES[r].pack; return k ? Promise.all([Gfx.loadPack(k), Snd.pack ? Snd.pack(k).catch(() => {}) : 0]) : Promise.resolve(); };
  const GUARD = { unlock: 1.4, breather: .8, initials: .8, results: .5, pause: .2 }; // nobody means to press the button that just slid under their thumb
  const NOPE = { free: false, steer: 0, brake: 0, hop: false, hey: false, power: false, dash: 0, typed: '', nav: null, tap: null, held: null, get kind() { return I.kind; } };
  function sim(dt, q) { const n = Math.max(1, Math.ceil(dt * 90 - .2)), h = dt / n; for (let i = 0; i < n; i++) { G.update(h, i ? { ...q, hop: false, hey: false, power: false, dash: 0 } : q); } }
  function race(dt) {
    if (I.flip && Feel.any) { Feel.flip(); Snd.play('blip', .6, Feel.all ? 1.2 : .8); if (!(test && test.feel)) G.pop('NEW FEEL', Feel.all ? 'tgn' : 'trd', Feel.all ? 'ON' : 'OFF'); }
    if (I.pause && G.state !== 'finish' && !wipeTo) { G.was = G.state; G.state = 'paused'; G.drop(); scr = 'pause'; T = 0; Screens.opened(); I.playing = false; UI.focus = 'res'; Snd.pause(); G.render(); return; }
    if (hold > 0) { hold -= dt; const n = Math.ceil(hold / .41); if (n !== G.countN && n > 0) { G.countN = n; Snd.play('count', .7); } G.render(); UI.hud(G, I); I.setZones(UI.buttons(G, I, dt)); if (G.C.leader) UI.leader(sigX(), G.port ? 122 : 84, Math.max(1, Math.min(3, n)), 1 - (hold / .41 % 1)); else UI.signal(sigX(), G.port ? 98 : 60, Math.max(1, Math.min(3, n))); return; }
    if (G.state === 'ready') {
      { // whoever pulls back hard enough at the start line pulls the years back too
        const pull = !test && G.route === 'E' && !G.cont && Course.ROUTES.R && I.brake > .5; old = pull ? old + dt : Math.max(0, old - dt * 2.4); if (pull && old > .12 && old - dt <= .12) Snd.play('dial', .6, .7); if (old > 1.5) { old = 0; opt.via = 'R'; if (!G.save.routes.R) G.save.routes.R = { n: 0, best: 0, fast: 0 }; G.persist(); pulled = true; go('warp', true); return; } }
      const site = Ends.on; if (site) { if (old > 0) Ends.tick(-dt * 1.7, G); else if (wipe < .4) Ends.tick(dt, G); if (count < -.1 && T > .4 && (I.any || I.tap || I.hop || I.hey)) { Ends.show.t = Math.max(Ends.show.t, Ends.IN - Ends.COUNT - .05); Snd.cue('fly'); } count = Ends.show.t - (Ends.IN - Ends.COUNT); } else if (wipe < .4 && old <= 0) count += dt; const n = 3 - Math.floor(count / .82); if (n !== G.countN && n >= 0 && n <= 3) { G.countN = n; if (n === 3) { if (!G.C.hello) Snd.chime(); Snd.voice(G.C.hello || 'doors'); } else if (n > 0) Snd.play('count', .8); }
      if ((I.hop || I.hey) && count > 1.2) G.early = count; if (n <= 0) { Ends.stop(true); G.state = 'race'; G.P.mode = 'run'; G.P.v = 16; Snd.play('go', .9); Snd.music(G.C.song ? G.C.song(G) : 'run' + opt.track); if (G.splits.length === 4 && !G.extra) Snd.climax(); G.goT = 1.1; if (G.cont) G.pops.length = 0; const q = 2.46 - (G.early || 0); if (q >= 0 && q < .30) { G.P.v = 66; G.pop('PERFECT', 'tgn', 'START'); G.boostT = 1; } G.early = 0; }
    }
    sim(test && test.slow ? dt * .5 : dt, I); if (G.goT > 0) G.goT -= dt; coach(dt); G.render(); if (G.state === 'ready' && count < -.35) { I.setZones([]); Screens.place(G, Ends.show.t, Gfx.W, Gfx.H); return; } UI.hud(G, I); { const Z = G.state === 'finish' || G.state === 'out' ? [] : UI.buttons(G, I, dt); if (test && test.feel && G.state === 'race') Z.push(...UI.ab(test.what)); I.setZones(Z); }
    const port = G.port, W = Gfx.W, y = port ? 98 : 60; if (G.state === 'ready') {
      const st = G.C.stages[G.stage].title, g = G.C.stages[G.splits.length], t = Words.f('REACH {0} IN {1} SEC', g.name, Math.round(G.clock)); if (old <= 0) { const n = Math.max(1, Math.min(3, G.countN)); if (G.C.leader) UI.leader(sigX(), y + 24, n, count / .82 % 1); else UI.signal(sigX(), y, n); }
      if (port) { Gfx.text('h', st, W / 2, y - 32, .5); Gfx.text(Gfx.fit(['t', 's'], t, W - 8), t, W / 2 + 1, y - 13, .5); } else { { const f = Gfx.fit(['h', 'ty', 'sy'], st, sigX() - 42); Gfx.text(f, st, sigX() - 38, y + (f === 'h' ? 12 : 16), 1); } Gfx.text(Gfx.fit(['t', 's'], t, W / 2 - 46), t, W / 2 + 41, y + 14); }
    } else if (G.goT > 0 && !G.C.leader) UI.signal(sigX(), y, 0);
    if (test) { if (test.info) UI.readout(G, fps, slow); else UI.plain(G); } if (coachStep && !(G.goT > 0) && G.state === 'race') UI.coach(G, I, coachStep);
    if (old > 0) UI.rewind(clamp(old / 1.5, 0, 1), T, sigX(), (G.port ? 98 : 60) + 24);
    if (G.state === 'finish') { // the headline sits high and the sums sit low, so nothing stands in front of the sky
      const t = G.finT, q = clamp(t * 4, 0, 1), y1 = port ? Math.min(Math.round(Gfx.H * .79), Gfx.H - 72) : 58, y2 = y1 + 29, X = port ? W / 2 : Math.max(100, W * .21); Gfx.text(Gfx.fit(['big', 'mid', 'h'], G.C.headline || '', port ? W - 8 : W * .42), G.C.headline || (G.dir === 'E' ? 'ASHLAND!' : 'RIDGEWAY!'), X, y1 + (port ? 1 : -1) * (1 - q) * 30, .5);
      if (t > .5) Gfx.text('h', Game.mss(G.time), X, y2, .5); if (t > 1) { Gfx.text('ty', Words.f('TIME BONUS {0}', Game.fmt(G.paid)), X + 1, y2 + 19, .5); if (G.sprint) Gfx.text('tp3', 'SPRINT FINISH +20,000', X + 1, y2 + 32, .5); } if (t > (Ends.on ? Ends.len : 6.6) || t > 1.6 && (I.any || I.tap)) finishRun();
    }
    if (G.state === 'out') { if (G.finT > .2) Gfx.text('cool', 'OUT OF TIME', Gfx.W / 2, Gfx.H * .20, .5); if (G.finT > 1.7) finishRun(); }
  }
  /** Playtest: where the stage we are in begins, or the one after it. */
  const nextStage = n => { const C = G.C, i = Math.min(4, G.stage + n); return C.addr(i ? C.gates[i - 1].seg + 1 : C.start + 1); };
  /** Leave the game standing and put another page over it. The code for that is only fetched when somebody asks for it. */
  const pages = {}; let busy = 0; function page(n, open) { if (halted || busy > 0) return; busy = .001; if (!pages[n]) pages[n] = new Promise((ok, no) => { let left = 2; const got = () => { if (!--left) ok(); }, c = document.createElement('link'), s = document.createElement('script'); c.rel = 'stylesheet'; c.href = `css/${n}.css`; c.onload = c.onerror = got; s.src = `js/${n}.js`; s.onload = got; s.onerror = no; document.head.append(c, s); }); pages[n].then(() => { busy = 0; halted = true; Snd.music(null); open(); }, () => { pages[n] = null; busy = -2.6; Oops.tell(n + ' page', new Error('did not load')); }); }
  // Backstage is for whoever works on the game. Nothing on the screen leads there until this device has been in by its address, and from then on it knows you. The private copy says so in its own page.
  const PASS = 'out606.pass'; let crew = 'backstage' in document.documentElement.dataset; try { crew = crew || localStorage.getItem(PASS) === '1'; } catch (e) { /* storage is blocked */ }
  if (crew) Feel.wake(); const admit = () => { crew = true; Feel.wake(); try { localStorage.setItem(PASS, '1'); } catch (e) { /* then only until the page is closed */ } };
  const backstage = (tab, at) => page('bench', () => Bench.open(tab, at)), about = () => { const from = scr; page('about', () => About.open(from)); };
  /** Back from another page: into a playtest if one was set up, otherwise to the title, or to the screen it was opened from. */
  function front(o, to) { halted = false; last = performance.now(); I.flush(); G.demo = false; Snd.resume(); if (o) { test = o; wipeTo = null; wipe = .5; enter('race'); } else { test = null; wipeTo = null; enter('title'); if (to === 'how') enter('how'); } }
  function toggleMute() { opt.mute = !opt.mute; G.persist(); Snd.mute(opt.mute); }

  function loop(now) {
    if (!api.manual) requestAnimationFrame(loop); if (halted) { last = now; return; } if (lite && (odd ^= 1)) return;
    // even out the timer's jitter, but pay back every millisecond borrowed so the clock stays honest
    const real = Math.min(.05, Math.max(.001, (now - last) / 1000 || .016)); last = now; avg += (Math.min(real, .04) - avg) * .06; let dt = Math.abs(real - avg) < .004 ? avg : real; debt += real - dt; const pay = clamp(debt, -dt * .2, dt * .2); dt += pay; debt -= pay; fps = 1 / avg;
    const t0 = performance.now(); try { step(dt); bad = 0; } catch (e) { stumble(e); } slow += (performance.now() - t0 - slow) * .03; if (scr === 'race' && T > 4 && !lite && slow > 14.5) lite = 1; // a steady thirty beats a stumbling sixty
    document.documentElement.classList.toggle('crt', !!opt.crt);
  }
  /** Something broke in the middle of a frame. Make a note of it, let that frame go, and if every frame after it breaks too, go back to the title rather than stand there frozen. */
  let bad = 0; function stumble(e) { Gfx.home(); if (!bad++) { console.error(e); Oops.tell('frame', e); } if (bad === 40) { opt.via = ''; front(); } else if (bad > 400) bad = 1; }
  const lost = what => e => Oops.tell(what, e);
  let SORRY = 'Lost a shoelace on the way in. Tap to try again.';
  async function boot(data) {
    const bar = document.getElementById('bar'), msg = document.getElementById('msg'); G.calm = calm;
    try {
      const L = opt.lang || Words.guess(), hi = { es: ['Atando los cordones', 'Se perdió un cordón. Toca para intentar otra vez.'], pl: ['Wiązanie butów', 'Zgubiło się sznurowadło. Dotknij, by spróbować.'], zh: ['系鞋带', '鞋带掉了。点一下重试。'], zt: ['繫鞋帶', '鞋帶掉了。點一下重試。'] }[L]; if (hi) { msg.textContent = hi[0]; msg.lang = Words.TAG[L]; } if (hi) SORRY = hi[1];
      const word = L === 'en' ? 0 : Words.load().catch(() => 0); Gfx.attach(cv); await Gfx.load('assets/', p => { bar.style.width = Math.round(p * 100) + '%'; }); World.initTex(); World.initSky(7); UI.init(); if (word) { await Promise.race([Words.set(L), new Promise(r => setTimeout(r, 6000))]); document.documentElement.lang = Words.TAG[Words.lang]; } fit(); I.attach(cv, toGame); if (data && data.flown) flown = data.flown;
      addEventListener('blur', () => { if (scr === 'race' && I.kind === 'key' && !api.manual && (G.state === 'race' || G.state === 'ready')) { I.pause = true; step(.001); } }); addEventListener('resize', fit); addEventListener('orientationchange', () => setTimeout(fit, 120)); if (window.visualViewport) visualViewport.addEventListener('resize', fit);
      document.addEventListener('visibilitychange', () => { if (document.hidden) { if (!halted && scr === 'race' && (G.state === 'race' || G.state === 'ready')) I.pause = true, step(.001); Snd.pause(); } else if (halted || scr !== 'pause') Snd.resume(); });
      const wake = () => Snd.unlock(); for (const e of ['pointerdown', 'pointerup', 'keydown', 'touchend']) addEventListener(e, wake, { passive: true });
      document.getElementById('load').remove(); Oops.up = performance.now(); Gfx.loadPack('ends').catch(lost('pack ends')); Gfx.loadPack('street').then(World.painted, lost('pack street')).then(() => Gfx.loadPack('plaza')).catch(lost('pack plaza')); /* murals come in behind the title, and the walls stand bare without them */ enter('title'); { const go = () => { const h = (location.hash || '').slice(1); if (halted) return; if (h === 'about') about(); else if (/^(backstage|playtest|bench-[a-z]+)$/.test(h)) { admit(); backstage(h.replace('bench-', '')); } }; go(); addEventListener('hashchange', go); addEventListener('keydown', e => { if (e.code === 'Backquote' && crew && !halted && !e.repeat && (test || scr !== 'race' && scr !== 'pause')) backstage(); }); /* not in the middle of somebody's run */ } Snd.init(opt); if (!calm) setTimeout(Fly.prep, 700); window.claude?.hot?.snapshot?.(() => ({ flown })); if (!api.manual) requestAnimationFrame(loop);
    } catch (e) { msg.textContent = SORRY; addEventListener('pointerdown', () => location.reload(), { once: true }); console.error(e); Oops.tell('boot', e); }
  }
  const api = { manual: false, packs, backstage, about, front, get crew() { return crew; }, get halted() { return halted; }, get test() { return test; }, step, fit, go, enter, boot, get scr() { return scr; }, get T() { return T; }, get fps() { return fps; }, get ms() { return slow; }, get lite() { return !!lite; }, get scale() { return scale; }, set coachQ(q) { coachQ = q; } };
  return api;
})();
if (!window.HOLD) { if (window.claude?.hot?.ready) window.claude.hot.ready(d => Main.boot(d || {})); else Main.boot(window.claude?.hot?.data ?? {}); }
