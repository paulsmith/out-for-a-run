'use strict';
// How the game feels in the hands: what is being tried out, and what is already in the game. The switches and numbers live in js/feel.js, and this is the one page that can change them.
(() => {
  const ALL = [-9, -6, -3, 0, 3, 6, 9], row = (put, kind, z, xs, o) => xs.forEach((x, i) => put(kind, x, z + (i & 1) * .6, o));
  /** The most level spot within reach of z, judged from a feet before it to b feet after. A hop is shorter uphill, and that is not what is being tried. */
  const level = (z, a, b) => { let best = z, least = 9; for (let q = z; q < z + 170; q += 6) { let m = 0; for (let s = q + a; s < q + b; s += 9) m = Math.max(m, Math.abs(World.deckY(s + 5) - World.deckY(s - 5)) / 10); if (m < least) { least = m; best = q; } } return best; };
  /** A stretch laid out to practice one of them on: gym(where you start, where to stop, put(kind, x, z, extras)). Everything else that could be hopped or picked up is cleared away first. The two about tokens have none: they are tried on the trail as it is. */
  const GYM = {
    spring(z0, z1, put) { for (let z = z0 + 190; z < z1; z += 300) row(put, 'dibs', z, ALL); },
    hop(z0, z1, put) { for (let z = z0 + 170; z < z1; z += 250) { z = level(z, -30, 80); row(put, 'dibs', z, ALL); row(put, 'dibs', z + 50, ALL); } },
    turn(z0, z1, put) { for (let z = z0 + 170, k = 0; z < z1; z += k % 8 ? 60 : 130, k++) { const g = [6, -6, 6, -6, 0, -7, 7, 0][k % 8]; for (let x = -11; x <= 11.1; x += 1.9) if (Math.abs(x - g) > 2.9) put('cone', x, z); } },
    hit(z0, z1, put) { const W = [['ww', 'jb', 'wl', 'jh'], ['wa', 'wo', 'jf', 'wt'], ['share', 'share', 'share', 'share']]; for (let z = z0 + 170, k = 0; z < z1; z += 170, k++) W[k % 3].forEach((n, i) => put(n, -7.5 + i * 5, z + i * 4, { v: k % 3 > 1 ? 9 : 4 })); },
  };
  const secs = v => v >= 1000 ? (v / 1000).toFixed(2).replace(/0$/, '') + ' s' : v + ' ms', feet = v => v + ' ft', plain = v => String(v);
  // id, name, what it does, what to do when you try it, and its sliders: [number, label, how to say it, what it is without it]
  const PAGE = [
    ['pull', 'Tokens fly to you', 'The rows stay where they always were. Run close and they fly in.', 'The usual trail, with the usual rows.', [['pullFeet', 'Reach', feet, '1.9 ft']]],
    ['side', 'Tokens side to side', 'Each row zigzags instead of running in a line.', 'The usual trail, with the rows spread out.', [['sideFeet', 'How far to each side', feet, '0 ft']]],
    ['spring', 'Spring up after a fall', "Press Hop while you're down.", 'Run into the chairs, then press Hop.', [['downMs', 'Back on your feet after', secs, '2.15 s']]],
    ['hop', 'A more forgiving hop', 'Pressing just before you land counts, and a second hop is as high as the first.', 'Chairs come in pairs. Press Hop again as you land.', [['earlyHopMs', 'How early you can press', secs, '0 ms'], ['fullHops', 'Full hops in a row', plain, '1']]],
    ['turn', 'Snappier turns', 'You change direction sooner. On a keyboard, the newer arrow wins.', 'Weave through the gaps.', [['turnTimes', 'How much quicker', v => v + '\u00d7', '1\u00d7']]],
    ['hit', 'Weight on a hit', 'The picture holds for an instant, and whoever you hit lights up.', 'Bump into the walkers, then into the bikes.', [['stopMs', 'Hold after a fall', secs, '0 ms']]],
  ];
  Bench.page('feel', { open(el) {
    Feel.solo(null); if (!Feel.all) Feel.flip(); // what the switches show is what you get
    const { h, put, toggle, slider, ref, go } = Bench, L = Feel.LIST, tag = ref(''), said = () => tag.set('feel: ' + PAGE.map(([id, , , , nums]) => id + (Feel.on[id] ? ' on, ' : ' off, ') + nums.map(([k]) => k + ' ' + Feel.num[k]).join(', ')).join('; '));
    const card = ([id, name, what, how, nums]) => h('section.feel', toggle(name, what, () => Feel.on[id], v => { Feel.set(id, v); said(); }),
      nums.map(([k, label, say, was]) => { const [first, lo, hi, step] = L[id][k], out = h('b', say(Feel.num[k])); return h('div.dial', h('span', label), out, slider(label, lo, hi, step, Feel.num[k], v => { Feel.tune(k, v); out.textContent = say(v); said(); }), h('small', 'In the game: ' + (Feel.IN[id] ? say(first) : was))); }),
      h('div.try', h('button.round', { onclick: () => { const g = GYM[id], calm = id === 'hop' || id === 'turn'; go('E', g ? 3186 : 3222, { still: true, safe: calm, crowd: g ? 0 : 1, bot: false, slow: false, full: false, boxes: false, info: false, feel: id, what: name.toUpperCase(), gym: g }); } }, 'Try it'), h('p.dim', how)));
    const tries = h('div.feels'), has = h('div.feels'), draw = () => { put(tries, PAGE.filter(q => !Feel.IN[q[0]]).map(card)); put(has, PAGE.filter(q => Feel.IN[q[0]]).map(card)); said(); };
    put(el, h('div.stack', h('p', 'The switches change your own runs, on this device.'), h('p.dim', 'Try it is for one at a time, with a tag in the corner to turn it off and on.')), h('h3', 'Not in the game'), tries, h('h3', 'In the game'), has, h('div.row', h('button.pick', { onclick: () => { Feel.reset(); draw(); } }, h('b', 'Back to how players have it'))), tag); draw();
  } });
})();
