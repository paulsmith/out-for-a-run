'use strict';
// Sound: one packed MP3 of effects, short voice lines, and looping music decoded on demand.
// Nothing touches the audio hardware until the first tap or key press.
const Snd = (() => {
  const TABLE = {"token":[0.0,0.4245],"star":[0.4545,1.0544],"power":[1.5389,0.5123],"bad":[2.0812,0.717],"hop":[2.8282,0.1746],"land":[3.0327,0.1245],"bump":[3.1873,0.2645],"crash":[3.4818,0.8543],"bark":[4.3661,0.3429],"honk":[4.7389,0.4842],"bell":[5.2531,0.7146],"horn":[5.9976,0.5044],"train":[6.5319,5.2045],"siren":[11.7664,4.2045],"thunder":[16.001,2.6045],"boomf":[18.6355,1.3036],"crowd":[19.9691,3.2045],"dash":[23.2036,0.1604],"scuff":[23.394,0.2227],"whoosh":[23.6467,0.337],"close":[24.0137,0.2162],"cred":[24.2599,0.982],"high":[25.2718,1.2244],"full":[26.5262,0.9202],"tick":[27.4764,0.1845],"splash":[27.6909,0.3423],"wind":[28.0631,2.2045],"clang":[30.2976,0.5045],"count":[30.8321,0.1786],"go":[31.0407,0.7109],"start":[31.7816,0.3456],"blip":[32.1572,0.1044],"dial":[32.2917,0.3245],"chime":[32.6462,1.3254],"conc0":[34.0016,0.0917],"rubr0":[34.1233,0.0917],"deck0":[34.2449,0.1343],"bed0":[34.4093,0.0946],"snow0":[34.5338,0.0943],"conc1":[34.6581,0.0943],"rubr1":[34.7824,0.0899],"deck1":[34.9023,0.1226],"bed1":[35.0549,0.0946],"snow1":[35.1794,0.0946],"conc2":[35.3039,0.0922],"rubr2":[35.4261,0.0936],"deck2":[35.5497,0.1203],"bed2":[35.7,0.0946],"snow2":[35.8245,0.0945],"bucket":[35.949,1.9093],"spin":[37.8883,0.1866],"pop":[38.1049,0.3045],"paper":[38.4393,0.586],"snap":[39.0553,0.1295],"zip":[39.2148,0.4162],"unlock":[39.661,2.1137],"blue":[0.0,11.2,"blue"]};
  // loop: start and end in seconds (whatever comes before plays once). from: where to come in. bpm keeps the bucket drummer honest. cho: the final chorus, on bar lines.
  const SONG = {
    run0: { loop: [7.8947, 134.2105], bpm: 152, hook: 44.21, cho: [107.3684, 132.6316] }, run1: { loop: [9.5238, 139.0476], bpm: 126, hook: 38.10, from: 15.238, cho: [99.0476, 129.5238] }, run2: { loop: [10.1695, 148.4746], bpm: 118, hook: 56.95, cho: [105.7627, 138.3051] },
    old0: { loop: [1.9672, 33.4426], bpm: 122, gain: 1.12 }, old1: { loop: [2.2641, 38.4906], bpm: 106, gain: 1.12 }, old2: { loop: [2.7273, 35.4545], bpm: 88, gain: 1.12 }, old3: { loop: [18, 50], bpm: 120, gain: 1.12 }, old4: { loop: [31.875, 61.875], bpm: 128, gain: 1.12, cho: [31.875, 61.875] },
    new0: { loop: [6, 102], bpm: 160, cho: [78, 102] },
    hi: { bpm: 160, loop: [0, 6], gain: 1.14 }, title: { loop: [11.1111, 46.6667], from: 8.889 }, last: { loop: [3, 51] }, finish: { gain: 1.55 }, out: { gain: 1.35 }, fly: { gain: 1.22 },
  };
  const PLACES = ['at_spaulding', 'at_california', 'at_western', 'at_damen', 'at_ashland', 'at_ridgeway', 'doors', 'over'], CAST = ['pau_', 'fra_', 'oak_', 'hon_'], LINES = ['oops0', 'oops1', 'oops2', 'high', 'left0', 'left1', 'left2', 'left3', 'left4', 'left5'], linesOf = w => LINES.slice(0, w === 'oak_' ? 4 : 10).map(l => w + l); // the bike has a bell instead of "left"
  const MUS = .62; let ctx = null, out = null, mus = null, musF = null, fx = null, vox = null, sfx = null, want = null, cur = null, opt = { mute: false, track: 0 }, stepN = 0, last = {}, loadT = null, hushed = false, lift = 1, duckK = 1, duckEnd = 0, leftT = -99, leftN = 9, final = false, again = null;
  const voice = {}, raw = {}, songs = {}, busy = {}, live = new Map(), bank = {};
  // what the other two routes add, fetched only when somebody goes there
  const MORE = { rail: { fx: {"whistle":[0.0,2.6002,"rail"],"horn2":[2.6302,2.1844,"rail"],"chug":[4.8445,1.9672,"rail"],"rumble":[6.8417,2.0,"rail"],"flash":[8.8717,1.0585,"rail"],"moo":[9.9601,1.2426,"rail"]}, say: ['aboard', 'at_1913', 'at_1941', 'at_1977', 'at_2001', 'at_2015'], song: 'old0' },
    lake: { fx: {"gull":[0.0,1.598,"lake"],"wave":[1.6279,2.5896,"lake"],"cannon":[4.2475,1.8863,"lake"],"drone":[6.1639,2.0,"lake"]}, say: ['used', 'at_elston', 'at_racine', 'at_halsted', 'at_the_zoo', 'at_the_drive', 'at_the_lake'], song: 'new0' } };
  const get = f => raw[f] || (raw[f] = fetch('audio/' + f).then(r => { if (!r.ok) throw new Error(f + ' ' + r.status); return r.arrayBuffer(); }).catch(e => { delete raw[f]; Oops.tell('sound ' + f, e); throw e; }));
  const decode = (buf, rate) => new Promise((ok, bad) => { const no = e => { Oops.tell('sound decode', e); bad(e); }; let c = ctx; if (rate) try { c = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, 1, rate); } catch (e) { c = ctx; } const p = c.decodeAudioData(buf.slice(0), ok, no); if (p && p.catch) p.catch(no); });

  /** A bank of effects. It opens with a click at .06 s and the first effect is at .12: decoders disagree about where an MP3 begins, so the click says where everything else is. */
  const lead = {}, clickAt = b => { const d = b.getChannelData(0), n = Math.min(d.length, b.sampleRate * .25 | 0); let m = 0, at = 0; for (let i = 0; i < n; i++) { const v = Math.abs(d[i]); if (v > m) { m = v; at = i; } } return at / b.sampleRate + .06; };
  const effects = k => get(k + '.mp3').then(b => decode(b)).then(b => { lead[k] = clickAt(b); delete raw[k + '.mp3']; return b; });
  const learn = v => { if (!voice[v]) get('v_' + v + '.mp3').then(b => decode(b)).then(b => { voice[v] = b; delete raw['v_' + v + '.mp3']; }).catch(() => {}); }, runner = () => CAST[(Main.test ? Main.test.runner : opt.runner) | 0]; let taught = '';
  /** Only the voice of whoever is running gets fetched. */
  function cast() { const w = runner(); if (!ctx || taught === w) return; taught = w; linesOf(w).forEach(learn); }

  /** Fetch what the first tap needs before it comes: the title tune, then the effects. The race track is the biggest file of all, so it waits for that tap. */
  function init(o) { opt = o; const more = () => { get('sfx.mp3').catch(() => {}); }; get('title.mp3').then(more, more); }
  function unlock() {
    if (!ctx) {
      const A = window.AudioContext || window.webkitAudioContext; if (!A) return; try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* only some phones */ } try { ctx = new A(); } catch (e) { return; } out = ctx.createGain(); out.gain.value = opt.mute ? 0 : 1; const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -4; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = .001; lim.release.value = .12; out.connect(lim); lim.connect(ctx.destination);
      musF = ctx.createBiquadFilter(); musF.type = 'lowpass'; musF.frequency.value = 19000; musF.Q.value = .4; mus = ctx.createGain(); mus.gain.value = MUS; mus.connect(musF); musF.connect(out); fx = ctx.createGain(); fx.gain.value = .62; fx.connect(out); vox = ctx.createGain(); vox.gain.value = 1; vox.connect(out);
      effects('sfx').then(b => { sfx = b; }).catch(() => {}); PLACES.forEach(learn); cast(); if (want) song(want); get('hi.mp3').then(b => decode(b)).then(b => { star = b; delete raw['hi.mp3']; }).catch(() => {}); get('blue.mp3').then(b => decode(b)).then(b => { bank.blue = b; delete raw['blue.mp3']; }).catch(() => {});
      setTimeout(() => { for (const k of ['fly', 'run' + opt.track]) if (!songs[k] && !busy[k]) get(k + '.mp3').catch(() => {}); }, 900); // what the end of a run needs waits until there is a run: see song()
    }
    if (ctx.state !== 'running' && !hushed) ctx.resume().catch(() => {});
  }
  let quiet = false; const awake = () => ctx && ctx.state === 'running' && !opt.mute && !quiet;
  function play(n, v = 1, rate = 1, pan = 0) {
    const t = TABLE[n], buf = t && t[2] ? bank[t[2]] : sfx; if (!buf || !t || !awake()) return null; const now = ctx.currentTime; if (last[n] && now - last[n] < .028) return null; last[n] = now;
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf; s.playbackRate.value = rate; g.gain.value = v; s.connect(g); if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(fx); } else g.connect(fx); s.start(now, t[0] + (lead[t[2] || 'sfx'] || 0), t[1]); return s;
  }
  /** The Blue Line going over: two trains, eleven seconds, one coming from the right and one leaving that way, loudest about where a runner gets there. */
  let passing = null;
  function pass() { if (!bank.blue) return play('train', .9); if (!awake()) return; const t = ctx.currentTime, s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = bank.blue; g.gain.value = 1.1; s.connect(g); if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); for (const [d, x] of [[0, .5], [3, .3], [4.6, -.45], [6.6, 0], [9.6, .45]]) d ? p.pan.linearRampToValueAtTime(x, t + d) : p.pan.setValueAtTime(x, t); g.connect(p); p.connect(fx); } else g.connect(fx); s.start(t); passing = s; return s; }
  /** Pickups and close calls climb a pentatonic ladder that every track can live with. */
  const LADDER = [0, 3, 5, 7, 10, 12, 15, 17, 19, 22, 24]; const note = (n, v, k) => play(n, v, Math.pow(2, (LADDER[Math.max(0, Math.min(10, k | 0))] + (!band && (cur ? cur.n : 'run' + opt.track) === 'run2' ? 2 : 0)) / 12));
  const step = (surf, v) => play(surf + (stepN = (stepN + 1 + (Math.random() * 2 | 0)) % 3), .8 * v + .1, .94 + Math.random() * .12);

  // music level is one number made of three: the base, the lift during a Runner's High, and any duck under a voice
  function level(tc = .06) { if (!ctx) return; const g = mus.gain, t = ctx.currentTime; g.cancelScheduledValues(t); if (t < duckEnd) { g.setTargetAtTime(MUS * lift * duckK, t, .04); g.setTargetAtTime(MUS * lift, duckEnd, .22); } else g.setTargetAtTime(MUS * lift, t, tc); }
  function duck(d, k) { if (!ctx) return; duckK = k; duckEnd = ctx.currentTime + d; level(); }
  /** A Runner's High brings its own band. What the stage was playing goes on underneath, unheard, and is there again on the downbeat when the High is spent. left: seconds of it to come; 0, it ran its course; -1, it was cut short. */
  let star = null, band = null; function high(left) {
    if (!ctx) return; const t = ctx.currentTime, drop = (b, d) => { b.g.gain.cancelScheduledValues(t); b.g.gain.setTargetAtTime(0, t, d / 3); try { b.s.stop(t + d * 2); } catch (e) { /* over anyway */ } };
    if (left > 0) { if (band) drop(band, .04); if (!star) { lift = 1.22; level(.08); return; } const s = ctx.createBufferSource(), g = ctx.createGain(), v = MUS * 1.14; s.buffer = star; g.gain.setValueAtTime(v, t); g.gain.setTargetAtTime(v * .66, t + .10, .05); g.gain.setTargetAtTime(v, t + 1.0, .10); /* room for the runner to say so */ s.connect(g); g.connect(musF); s.start(t, Math.max(0, High.LEN - left)); band = { s, g }; lift = 0; level(.012); return; }
    lift = 1; level(left ? .1 : .03); if (left && band) drop(band, .12); band = null;
  }
  function say(n, v = 1, delay = 0, under = 0) { const b = voice[n]; if (!b || !awake()) return; const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.playbackRate.value = /left|oops/.test(n) ? .96 + Math.random() * .08 : 1; g.gain.value = v; s.connect(g); g.connect(vox); s.start(ctx.currentTime + delay); if (under) duck(delay + b.duration, under); return s; }
  function speak(k) {
    const who = runner(); if (!ctx) return;
    if (k === 'left' || k === 'wall') { const t = ctx.currentTime; if (k === 'left' && t - leftT < 8) return play('hop', 1, 1.5); leftT = t; let n; do n = Math.random() * 6 | 0; while (n === leftN); leftN = n; return say(who + 'left' + n, .85); } // the bubble shows every time; the voice does not nag, except at a wall, where it is the whole point
    if (k.startsWith('oops')) return say(who + k, .9); if (k === 'high') return say(who + 'high', 1, 0, .6);
    if (k === 'finish') { late = say(Game.C.bye || (Game.dir === 'E' ? 'at_ashland' : 'at_ridgeway'), .72, 4.9); return; } say(k, .72, k.startsWith('at_') ? .95 : k === 'doors' || k === 'aboard' || k === 'used' ? .62 : .25, .55);
  }
  const chime = () => play('chime', .9);

  // ---- music ------------------------------------------------------------------------------------------
  function stopCur(fade = .25) { if (!cur) return; const c = cur; cur = null; c.g.gain.setTargetAtTime(0, ctx.currentTime, fade / 3); for (const s of [c.s, ...c.more]) try { s.stop(ctx.currentTime + fade * 2); } catch (e) { /* already stopped */ } }
  /** Decode ahead of time so the first bar lands on the beat it should. Long tracks are heavy, so only one is kept. */
  function prep(n) { if (!ctx) return Promise.reject(); if (songs[n]) return Promise.resolve(songs[n]); return busy[n] || (busy[n] = get(n + '.mp3').then(b => decode(b, 32000)).then(b => { if (/^(run|new)/.test(n)) for (const k in songs) if (/^(run|old|new)/.test(k)) delete songs[k]; if (n.startsWith('old')) for (const k in songs) if (/^(run|new)/.test(k) || /^old/.test(k) && k !== want && (!cur || k !== cur.n)) delete songs[k]; songs[n] = b; delete raw[n + '.mp3']; delete busy[n]; return b; }, e => { delete busy[n]; throw e; })); }
  function begin(n, b, at) {
    const s = ctx.createBufferSource(), p = ctx.createGain(), g = ctx.createGain(), S = SONG[n], o = n === 'fly' ? Ends.on ? 7.68 + Ends.show.t : Fly.t : at !== undefined ? at : S.from || 0; s.buffer = b; if (S.loop) { s.loop = true; s.loopStart = S.loop[0]; s.loopEnd = Math.min(S.loop[1], b.duration - .01); }
    g.gain.value = S.gain || 1; s.connect(p); p.connect(g); g.connect(mus); s.start(ctx.currentTime, o); cur = { n, s, p, g, more: [], t0: ctx.currentTime - o }; if (!S.loop) s.onended = () => { if (!cur || cur.s !== s) return; cur = null; if (want && want !== n) song(want); }; if (final && S.cho) climax();
  }
  /** Play something. If a race track is still on its way, the title tune keeps the room warm, and a lost file is asked for again. */
  function song(n, at) {
    want = n; clearTimeout(again); if (!n || !SONG[n].cho) final = false; cast(); if (!ctx || cur && cur.n === n) return;
    if (n && !songs[n] && SONG[n].cho && songs.title && at === undefined) { if (!cur) begin('title', songs.title); } else stopCur(n ? .2 : .35);
    if (n) prep(n).then(b => { if (/^(run|old|new)/.test(n)) for (const k of ['finish', 'last', 'out']) if (!songs[k]) get(k + '.mp3').catch(() => {}); if (want !== n || cur && cur.n === n) return; stopCur(.1); begin(n, b, at); }).catch(() => { if (want === n) again = setTimeout(() => { if (want === n) song(n, at); }, 2000); });
  }
  /** The last gate is behind you: cut to the final chorus on the next bar line and go round it until somebody stops the band. */
  function climax() {
    if (!ctx || !cur || !SONG[cur.n].cho) { final = true; return; } final = false; if (cur.more.length) return;
    const c = cur, S = SONG[c.n], [a, z] = S.cho, bar = 240 / S.bpm, t0 = c.t0 + Math.ceil((Math.max(ctx.currentTime + .15, duckEnd) - c.t0) / bar) * bar; /* after the announcer has finished, so the chorus comes in at full height */ let s0 = c.s, p0 = c.p;
    for (let i = 0; i < 5; i++) { // five times round is longer than any clock allows
      const t = t0 + i * (z - a), s = ctx.createBufferSource(), p = ctx.createGain(); s.buffer = c.s.buffer; s.connect(p); p.connect(c.g); p.gain.setValueAtTime(0, 0); p.gain.setValueAtTime(0, t); p.gain.linearRampToValueAtTime(1, t + .004); s.start(t, a);
      p0.gain.setValueAtTime(1, t - .008); p0.gain.linearRampToValueAtTime(0, t + .001); try { s0.stop(t + .01); } catch (e) { /* fine */ } c.more.push(s); s0 = s; p0 = p;
    }
    s0.stop(t0 + 5 * (z - a));
  }
  /** Time has moved on: the next arrangement comes in on its own pickup bar, and the one after it starts to get ready. */
  function era(k) { const n = 'old' + k; stopCur(.08); song(n, 0); if (SONG['old' + (k + 1)]) setTimeout(() => { if (want === n) prep('old' + (k + 1)).catch(() => {}); }, 4000); }
  /** Everything one of the other routes needs before it starts. Missing sounds are no reason not to go. */
  function pack(k) { const m = MORE[k]; if (!m) return Promise.resolve(); if (m.p) { fill(k); return m.p; } return m.p = Promise.all([k + '.mp3', m.song + '.mp3', ...m.say.map(v => 'v_' + v + '.mp3')].map(f => get(f))).then(() => fill(k), () => { m.p = null; }); }
  function fill(k) { const m = MORE[k]; if (!ctx || m.done) return; m.done = 1; effects(k).then(b => { bank[k] = b; Object.assign(TABLE, m.fx); }).catch(() => { m.done = 0; }); m.say.forEach(learn); prep(m.song).catch(() => {}); }
  /** While choosing a station: come in on the hook. */
  function preview(i) { const n = 'run' + i; stopCur(.1); want = n; play('dial', .6); clearTimeout(loadT); loadT = setTimeout(() => { if (want === n) song(n, SONG[n].hook); }, 160); }
  function muffle(k) { if (musF) musF.frequency.setTargetAtTime(k ? 700 : 19000, ctx.currentTime, k ? .08 : .22); }
  /** Sounds that follow something in the world, such as the bucket drummer, who plays along. level 0 stops it. */
  function near(n, lv, pan = 0) {
    if (!ctx || !TABLE[n]) return; const buf = TABLE[n][2] ? bank[TABLE[n][2]] : sfx; if (!buf) return; let l = live.get(n); const t = ctx.currentTime;
    if (lv > .01 && !l && awake()) { const s = ctx.createBufferSource(), g = ctx.createGain(), p = ctx.createStereoPanner ? ctx.createStereoPanner() : null, q = TABLE[n], q0 = q[0] + (lead[q[2] || 'sfx'] || 0), bpm = (SONG[cur ? cur.n : want] || {}).bpm || 126, bar = 240 / bpm; s.buffer = buf; s.loop = true; s.loopStart = q0; s.loopEnd = q0 + q[1]; s.playbackRate.value = q[1] / bar; g.gain.value = 0; s.connect(g); if (p) { g.connect(p); p.connect(fx); } else g.connect(fx); s.start(cur ? cur.t0 + Math.ceil((t - cur.t0) / bar) * bar : t, q0); l = { s, g, p }; live.set(n, l); }
    if (!l) return; if (lv <= .01) { try { l.g.gain.setTargetAtTime(0, t, .05); l.s.stop(t + .3); } catch (e) { /* gone */ } live.delete(n); return; } l.g.gain.setTargetAtTime(lv, t, .05); if (l.p) l.p.pan.value = pan;
  }
  /** Nothing in the world is making noise any more. */
  let late = null; // the finish announcement waits five seconds, by which time somebody may be running again
  function still() { if (late) { try { late.stop(); } catch (e) { /* already said */ } late = null; } if (passing) { try { passing.stop(); } catch (e) { /* gone already */ } passing = null; } if (band) high(-1); for (const n of [...live.keys()]) near(n, 0); if (ctx) muffle(false); }
  function mute(m) { opt.mute = m; if (out) out.gain.setTargetAtTime(m ? 0 : 1, ctx.currentTime, .02); if (m) for (const n of [...live.keys()]) near(n, 0); }
  /** Where a tune really is, for a picture that has to land on it. */
  const clock = n => cur && cur.n === n && ctx.state === 'running' ? ctx.currentTime - cur.t0 : 0;
  /** Pick a tune up again at the spot the picture has reached. */
  function cue(n) { stopCur(.07); song(n); }
  return { get quiet() { return quiet; }, set quiet(v) { quiet = v; if (v) for (const n of [...live.keys()]) near(n, 0); }, TABLE, SONG, MORE, clickAt, cue, era, pack, pass, still, clock, init, unlock, play, note, step, voice: speak, chime, climax, music: song, prep(n) { prep(n).catch(() => {}); }, preview, high, muffle, near, mute, pause() { hushed = true; for (const n of [...live.keys()]) near(n, 0); if (ctx) ctx.suspend().catch(() => {}); }, resume() { hushed = false; if (ctx) ctx.resume().catch(() => {}); }, get state() { return { ctx: ctx && ctx.state, want, cur: cur && cur.n, sfx: !!sfx, voices: Object.keys(voice).length, songs: Object.keys(songs), mus: mus && +mus.gain.value.toFixed(3) }; } };
})();
