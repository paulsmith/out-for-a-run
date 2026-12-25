'use strict';
// Everything out there with words on it. Boards are drawn fresh each frame at the exact size the distance calls for, on whole
// pixels, and the letters are averaged down from large masters, so a sign grows smoothly all the way from a speck to a passing blur.
const Signs = (() => {
  const { S, ix, clamp, lerp } = Gfx, M = 30, TOP = 4, LOW = 9, masks = {}; // capitals are M tall in the masters, with a little room above and below
  const ROW = new Float32Array(2400);

  // ---- lettering ------------------------------------------------------------------------------------------
  /** One line of text as a running-total table, so any rectangle of it can be averaged with four reads. */
  function mask(font, t) {
    const key = font + ':' + t; if (masks[key]) return masks[key]; const F = S['font_' + font], gs = [...t].map(c => F[c.charCodeAt(0) - 32][0]); let pen = 0; const at = gs.map(g => { const x = pen; pen += g.ppf; return x; });
    const last = gs[gs.length - 1], x0 = -gs[0].ax, w = Math.max(1, Math.ceil(at[at.length - 1] - last.ax + last.w - x0)), h = TOP + M + LOW, px = new Uint8Array(w * h);
    gs.forEach((g, i) => { if (g.w < 2) return; const X = Math.round(at[i] - g.ax - x0), Y = TOP + M - g.ay; for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) if (g.src[g.o + y * g.pw + x]) { const a = X + x, b = Y + y; if (a >= 0 && a < w && b >= 0 && b < h) px[b * w + a] = 1; } });
    const sat = new Uint32Array((w + 1) * (h + 1)); for (let y = 0; y < h; y++) { let r = 0; for (let x = 0; x < w; x++) { r += px[y * w + x]; sat[(y + 1) * (w + 1) + x + 1] = sat[y * (w + 1) + x + 1] + r; } }
    return masks[key] = { w, h, sat };
  }
  const mix = (a, b, t) => { const q = k => ((a >> k & 255) * (1 - t) + (b >> k & 255) * t) | 0; return (0xff000000 | q(16) << 16 | q(8) << 8 | q(0)) >>> 0; }, ramps = new Map();
  /** Nine steps from the board's colour to the ink's. */
  function ramp(a, b) { const k = a + '/' + b; let r = ramps.get(k); if (!r) { if (ramps.size > 400) ramps.clear(); r = new Uint32Array(9); for (let i = 0; i < 9; i++) r[i] = mix(a, b, i / 8); ramps.set(k, r); } return r; }
  const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]; let th = 0; // how many sixteenths of a sign have already melted away
  let lid = 1e9; // the row where nearer ground begins: a sign that is drawn late still disappears behind a hill
  function rect(x, y, w, h, c) { if (y + h > lid) { h = lid - y; if (h < .5) return; } if (th <= 0) { Gfx.rect(x, y, w, h, c); return; } const W = Gfx.W, H = Gfx.H, fb = Gfx.fb; x = Math.round(x); y = Math.round(y); const x1 = Math.min(W, x + Math.round(w)), y1 = Math.min(H, y + Math.round(h)); for (let j = Math.max(0, y); j < y1; j++) for (let i = Math.max(0, x); i < x1; i++) if (B4[(j & 3) * 4 + (i & 3)] >= th) fb[j * W + i] = c; }
  /** Letters with their feet and heads on whole pixel rows: x is the left edge, y the top row of the capitals, cap their height, sx pixels per master pixel. */
  function type(m, x, y, cap, sx, cols) {
    const W = Gfx.W, H = Gfx.H, fb = Gfx.fb, sy = cap / M, w1 = m.w + 1, y0 = Math.max(0, Math.floor(y - TOP * sy)), y1 = Math.min(H, lid, Math.ceil(y + (M + LOW) * sy)), xa = Math.max(0, Math.floor(x)), xb = Math.min(W, Math.ceil(x + m.w * sx)), k = sx * sy * 8 * 1.16; if (xa >= xb) return;
    for (let j = y0; j < y1; j++) {
      const v0 = clamp((j - y) / sy + TOP, 0, m.h), v1 = clamp((j + 1 - y) / sy + TOP, 0, m.h); if (v1 <= v0) continue; const a = Math.min(m.h - 1, v0 | 0), fa = v0 - a, b = Math.min(m.h - 1, v1 | 0), fb1 = v1 - b, ra = a * w1, rb = b * w1, s = m.sat;
      const at = u => { if (u <= 0) return 0; if (u >= m.w) u = m.w - 1e-6; const i = u | 0, f = u - i, p = s[rb + i] + (s[rb + w1 + i] - s[rb + i]) * fb1 - s[ra + i] - (s[ra + w1 + i] - s[ra + i]) * fa, q = s[rb + i + 1] + (s[rb + w1 + i + 1] - s[rb + i + 1]) * fb1 - s[ra + i + 1] - (s[ra + w1 + i + 1] - s[ra + i + 1]) * fa; return p + (q - p) * f; };
      let l = at((xa - x) / sx); for (let i = xa, d = j * W + xa; i < xb; i++, d++) { const r = at((i + 1 - x) / sx), c = (r - l) * k + .42 | 0; l = r; if (c > 0 && (th <= 0 || B4[(j & 3) * 4 + (i & 3)] >= th)) fb[d] = cols[c > 8 ? 8 : c]; }
    }
  }
  void ROW;
  /** Centered line. Returns nothing; draws nothing much when it is too small to matter. */
  const line = (font, t, cx, y, cap, sx, cols) => { const m = mask(font, t); type(m, cx - m.w * sx / 2, y, cap, sx, cols); };

  // A remembered whole number that only moves when the true value has clearly left it: no trembling between two pixels.
  const hold = (o, k, v) => { const q = o[k]; return q !== undefined && Math.abs(v - q) < .72 ? q : (o[k] = Math.round(v)); };
  const panel = (x, y, w, h, c, hi, lo, ink) => { rect(x - 1, y - 1, w + 2, h + 2, ink); rect(x, y, w, h, c); if (h > 5) { rect(x, y, w, 1, hi); rect(x, y + h - 1, w, 1, lo); } };

  // ---- street signs: green, on an arm over the path at the far side of each bridge ----------------------------
  const COND = .84; // lettering is a little narrower than the master, like the ones on the real poles
  const cam = { E1: 6.6, hush: 0 }; // hush: the title is standing where the names would hang
  /** Close up, signs are true to scale. Farther off they shrink more slowly than the road does, so a name can be read for a whole bridge instead of a blink. */
  function near(s, z) { const E = cam.E1, t = clamp((390 - z) / 150, 0, 1), k = t * t * (3 - 2 * t); return s >= E ? E + (s - E) * .22 : lerp(s, E * Math.pow(s / E, .52), k); }
  function street(o, x, y, s, z, c) {
    const nm = mask('ov', o.a), sd = o.x < 0 ? -1 : 1, e = near(s, z), W0 = Gfx.W, q = o.q || (o.q = {}), cap = 1.72, wf = nm.w / M * cap * COND + 1.3, hf = 3.5, base = 11.5, w = Math.max(6, hold(q, 'w', wf * e)), k = w / wf, h = Math.max(3, Math.round(hf * k)); if (x < -W0 || x > 2 * W0) return;
    const hang = Math.max(e, s), px = hold(q, 'p', x), out = clamp((s - E0(z)) / 1, 0, 1), edge = sd > 0 ? Math.min(x - .5 * e, W0 - 3) : Math.max(x + .5 * e, 3), free = x - sd * .5 * e, tz = clamp((30 - z) / 13, 0, 1), end = lerp(edge, free, tz * tz); void out;
    const X = hold(q, 'x', sd > 0 ? end - w : end), Y = hold(q, 'y', y - base * hang - h * (hang > e ? .5 + .5 * e / hang : 1)), arm = Math.max(1, Math.round(.34 * e)), pw = Math.max(1, Math.round(.42 * e)), top = Y - Math.max(1, Math.round(.55 * e)) - arm;
    // post, arm, two hangers
    const G = i => c(ix('GALV', i)); if (e > 2.6) rect(px - (pw >> 1) - 1, top - 1, pw + 2, y - top + 1, c(ix('INK', 0))); rect(px - (pw >> 1), top, pw, y - top, G(2)); rect(px - (pw >> 1), top, Math.max(1, pw >> 1), y - top, G(3));
    const a0 = sd > 0 ? X + Math.round(w * .08) : px, a1 = sd > 0 ? px : X + Math.round(w * .92); if (e > 2.6) rect(a0, top - 1, a1 - a0, arm + 2, c(ix('INK', 0))); rect(a0, top, a1 - a0, arm, G(3)); if (arm > 1) rect(a0, top + arm - 1, a1 - a0, 1, G(1)); for (const f of [.14, .86]) rect(X + Math.round(w * f), top + arm, Math.max(1, arm - 1), Y - top - arm, G(2));
    const green = c(ix('GRNP', 1)), white = c(ix('GRAY', 7)); rect(X - 1, Y - 1, w + 2, h + 2, c(ix('INK', 0))); rect(X, Y, w, h, mix(green, white, clamp((k - 1.7) / 2.2, 0, 1))); if (h > 3) rect(X + 1, Y + 1, w - 2, h - 2, green); // the white border fades up with size
    const cp = Math.max(1, Math.round(cap * k)), ca = Math.max(1, Math.round(.78 * k)), yy = Y + Math.max(1, Math.round(.42 * k)), sx = cap * k / M * COND, cx = X + w / 2; line('ov', o.a, cx, yy, cp, sx, ramp(green, white)); line('ov', o.b, cx, yy + cp + Math.max(1, Math.round(.30 * k)), ca, .78 * k / M, ramp(green, c(ix('GRNP', 3))));
  }
  const E0 = () => 9;

  // ---- barricades with something to say -------------------------------------------------------------------------
  const NOTE = { relocate: ['ORNG', ['SKYLINE', 'TEMPORARILY', 'RELOCATED FOR', 'YOUR', 'CONVENIENCE']], returned: ['ORNG', ['SKYLINE', 'RETURNED.', 'THANK YOU', 'FOR YOUR', 'PATIENCE']], wet: ['YELO', ['SLOW', 'ICE']], noscoot: ['GRAY', ['NO SCOOTERS', 'THIS MEANS', 'YOU']], aplaza: ['TEAL', ['DAMEN', 'ARTS PLAZA']], berry: ['GRNP', ['453', 'SERVICEBERRIES,', 'ONE LONG', 'THERMOMETER']] };
  function notice(o, x, y, s, z, c) {
    const [r, tx] = NOTE[o.n], g = r === 'GRAY', q = o.q || (o.q = {}), ms = tx.map(t => mask('ov', t)), cap = tx.length < 3 ? 1.7 : tx.length < 4 ? 1.25 : 1.02, lead = cap * 1.42, wf = Math.max(...ms.map(m => m.w)) / M * cap * COND + 1.2, hf = lead * tx.length + .55, e = Math.min(o.n === 'aplaza' ? s * 1.35 : 99, near(s, z), Math.max(s, ((o.room || 1e4) - 12.8 * s - 2) / wf)) /* any bigger and the corner of a nearer building cuts it off */, sd = o.x < 0 ? -1 : 1, w = Math.max(5, hold(q, 'w', wf * e)), k = w / wf, h = Math.max(4, Math.round(hf * k)), leg = Math.round(2.6 * k);
    const mid = cam0 + sd * Math.max(Math.abs(o.x) * s, 12.8 * s + w / 2) + (x - cam0 - o.x * s), X = hold(q, 'x', mid - w / 2), B = hold(q, 'y', y), Y = B - leg - h, pw = Math.max(1, Math.round(.34 * e));
    for (const f of [.12, .88]) { const lx = X + Math.round(w * f); rect(lx - (pw >> 1), B - leg - 1, pw, leg + 1, c(ix('GRAY', 2))); if (e > 2) rect(lx - Math.round(.7 * e), B - 1, Math.round(1.4 * e), 1, c(ix('GRAY', 1))); }
    const park = r === 'TEAL' || r === 'GRNP', bg = c(ix(r, g ? 7 : park ? 1 : 2)), ink = c(ix('INK', 0)), pen = park ? c(ix('GRAY', 7)) : ink; panel(X, Y, w, h, bg, c(ix(r, g ? 7 : 3)), c(ix(r, g ? 5 : park ? 0 : 1)), ink); if (e > 2.4 && !park) for (const f of [.10, .90]) { const R = Math.max(1, Math.round(.42 * e)), lx = X + Math.round(w * f); rect(lx - R, Y - R * 2 - 1, R * 2, R * 2, ink); rect(lx - R + 1, Y - R * 2, R * 2 - 2, R * 2 - 1, c(ix('ORNG', (T * 2.4 | 0) + (f > .5 ? 1 : 0) & 1 ? 3 : 1))); }
    const cp = Math.max(1, Math.round(cap * k)), R0 = ramp(bg, pen); ms.forEach((m, i) => type(m, X + w / 2 - m.w * cap * k / M * COND / 2, Y + Math.round((i * lead + (lead - cap) / 2 + .3) * k), cp, cap * k / M * COND, R0));
  }

  // ---- billboards on the roofs --------------------------------------------------------------------------------
  const BB = [['DIBS & SONS', 'LAWN CHAIR RENTAL', 'SNOW'], ['TRAIL TO ELSTON', 'COMING SOON. PROBABLY.', 'ORNG'], ["O'HARE - LOOP", '22 MIN (AT 3 AM ONLY)', 'BLUP'], ['THIS SIGN LEASED', 'UNTIL 2084', 'GRNP'], ['JIBARITO', 'CALIFORNIA AVE, SINCE 1996', 'YELO'], ['WEST BUCKTOWN', "(IT'S HUMBOLDT PARK)", 'REDP'],
    ['TRAIL TO ELSTON', 'TOLD YOU. PROBABLY.', 'ORNG'], ['PARKING SPOT', '$2.4 MILLION, OR DIBS', 'GRNP'], ['RIVERWALK LOFTS', 'CORROSION INCLUDED', 'BLUP'], ['THIS SIGN LEASED', 'UNTIL 2184', 'REDP']];
  function board(o, x, y, s, z, c) {
    const [a, b, r] = BB[o.f], q = o.q || (o.q = {}), W0 = o.w || 66, leg = o.leg || 14, w = Math.max(6, hold(q, 'w', W0 * s)), k = w / 66, h = Math.max(3, Math.round(22 * k)), X = hold(q, 'x', x - w / 2), B = hold(q, 'y', y - leg * s), Y = B - h, foot = Math.max(1, Math.round(5.4 * k)), dark = r === 'YELO', ink = c(ix('INK', 0));
    for (const f of [-.3, -.1, .1, .3]) rect(x + f * w, B, Math.max(1, .8 * s), leg * s + 1, c(ix('GRAY', 2)));
    const bg = c(r === 'SNOW' ? ix('BLUP', 2) : ix(r, dark ? 2 : 1)), fg = dark ? ink : c(ix('GRAY', 7)), strip = c(ix('GRAY', 7)); panel(X, Y, w, h, bg, c(r === 'SNOW' ? ix('SNOW', 4) : ix(r, 3)), strip, ink); rect(X, Y + h - foot, w, foot, strip); rect(X, Y + h + 1, w, Math.max(1, Math.round(.6 * k)), c(ix('GRAY', 3)));
    const ma = mask('bg', a), ca0 = Math.min(9.6, 60 / (ma.w / M) / .9), ca = Math.max(1, Math.round(ca0 * k)), sx = ca0 * k / M * .9, mb = mask('ov', b), cb0 = Math.min(3.4, 61 / (mb.w / M) / .92), cb = Math.max(1, Math.round(cb0 * k)); type(ma, X + w / 2 - ma.w * sx / 2, Y + Math.round((h - foot - ca) / 2), ca, sx, ramp(bg, fg)); if (cb > 1) type(mb, X + w / 2 - mb.w * cb0 * k / M * .92 / 2, Y + h - foot + Math.round((foot - cb) / 2), cb, cb0 * k / M * .92, ramp(strip, ink));
  }

  // ---- the trail's own fingerposts ------------------------------------------------------------------------------
  const FP = [[['ASHLAND', 1], ['RIDGEWAY', -1], ['SPAULDING', 1]], [['HUMBOLDT', 1], ['OBSERVATORY', -1], ['CALIFORNIA', 1]], [['WESTERN', 1], ['HUMBOLDT', -1], ['ROCKWELL', 1]], [['ARTS PLAZA', 1], ['HUMBOLDT', -1], ['DAMEN', 1]], [['WALSH PARK', 1], ['ARTS PLAZA', -1], ['ASHLAND', 1]], [['ASHLAND', 1], ['ARTS PLAZA', -1], ['WALSH PARK', 1]], [['DONT FRET PARK', 1], ['HUMBOLDT', -1], ['ARTS PLAZA', 1]], [['ARTS PLAZA', 1], ['DONT FRET PARK', -1], ['DAMEN', 1]],
    [['THE LAKE', 1], ['RIDGEWAY', -1], ['ELSTON', 1]], [['THE RIVER', 1], ['ASHLAND', -1], ['ELSTON', 1]], [['THE ZOO', 1], ['THE RIVER', -1], ['RACINE', 1]], [['THE LAKE', 1], ['ASHLAND', -1], ['PENGUINS', 1]], [['THE LAKE', 1], ['THE ZOO', -1], ['MORE LAKE', 1]]];
  const HEAD = ['BLOOMINGDALE', 'TRAIL'];
  function finger(o, x, y, s, z, c) {
    const rows = FP[o.f % FP.length], q = o.q || (o.q = {}), cap = .92, af = Math.max(...rows.map(r => mask('ov', r[0]).w)) / M * cap * COND + 1.7, e = Math.min(lerp(s, near(s, z), .55), Math.max(s, ((o.room || 1e4) - Math.abs(o.x) * s - 2) / af)), w = Math.max(4, hold(q, 'w', af * e)), k = w / af, h = Math.max(3, Math.round(1.62 * k)), gp = Math.max(1, Math.round(.22 * k)), px = hold(q, 'x', x), B = hold(q, 'y', y), arms = B - Math.round(9.4 * e), hh = Math.max(4, Math.round(2.72 * k)), top = arms - hh - gp, pw = Math.max(1, Math.round(.44 * e)), te = i => c(ix('TEAL', i)), ink = c(ix('INK', 0));
    if (e > 2.4) rect(px - (pw >> 1) - 1, top - 1, pw + 2, B - top + 1, ink); rect(px - (pw >> 1), top, pw, B - top, te(2)); rect(px - (pw >> 1), top, Math.max(1, pw >> 1), B - top, te(3)); const cp = Math.max(1, Math.round(cap * k)), sx = cap * k / M * COND, bg = te(1), white = c(ix('GRAY', 7)), R = ramp(bg, white);
    rows.forEach(([t, d], i) => { const sg = d * (World.course && World.course.dir === 'W' ? -1 : 1), Y = arms + 1 + (i === 2 ? h + gp + 1 : 0), X = sg > 0 ? px + pw - (pw >> 1) : px - (pw >> 1) - w, m = mask('ov', t), tip = Math.max(1, Math.round(.34 * k)); panel(X, Y, w, h, bg, te(3), te(0), ink); const ax = sg > 0 ? X + w - tip - 2 : X + tip + 1; if (h > 5) for (let j = 0; j <= tip; j++) rect(ax + (tip - j - (sg > 0 ? 1 : 0)) * sg, Y + (h >> 1) - j, 1, 2 * j + 1, white); const room = w - tip - 4; type(m, (sg > 0 ? X + 1 : X + tip + 3) + (room - m.w * sx) / 2, Y + Math.round((h - cp) / 2), cp, sx, R); });
    { const m = HEAD.map(t => mask('ov', t)), W = Math.round(m[0].w * sx + 1.0 * k), X = Math.round(px - W / 2), bg2 = te(0), R2 = ramp(bg2, white); panel(X, top, W, hh, bg2, te(2), ink, ink); m.forEach((q2, i) => type(q2, px - q2.w * sx / 2, top + Math.round((.38 + i * 1.12) * k), cp, sx, R2)); } // whose trail it is
  }

  // ---- station boards on the gantries: amber on black, like the ones downstairs ----------------------------------
  const GATE = [['RIDGEWAY', '3750 W', 'START', 'BLOOMINGDALE TRAIL'], ['SPAULDING', '3300 W', 'CHECKPOINT'], ['CALIFORNIA', '2800 W', 'CHECKPOINT'], ['WESTERN', '2400 W', 'CHECKPOINT'], ['DAMEN', '2000 W', 'CHECKPOINT'], ['ASHLAND', '1600 W', 'START', 'BLOOMINGDALE TRAIL'], ['FINISH', '', ''],
    ['ASHLAND', '1600 W', 'START', 'THE REST OF THE WAY'], ['ELSTON', '1480 W', 'CHECKPOINT'], ['RACINE', '1200 W', 'CHECKPOINT'], ['HALSTED', '800 W', 'CHECKPOINT'], ['THE DRIVE', '100 W', 'CHECKPOINT']];
  function gate(k, x, y, s, c) { // y is the deck under the board
    if (s < .8) return; const [a, b, t, name] = GATE[k], fin = k === 6, bt = y - 17.6 * s + .62 * s, bh = 3.78 * s * (fin ? .66 : 1), ma = mask('ov', a), cap0 = fin ? 1.9 : 2.3, cap = Math.max(1, Math.round(cap0 * s)), sx = cap0 * s / M, dk = c(ix('GRAY', 1)), am = 0xff24b4ff, mb = b ? mask('ov', b) : null, sb = 1.25 * s / M, gap = 1.1 * s, tw = ma.w * sx + (mb ? gap + mb.w * sb : 0), X = x - tw / 2, Y = Math.round(bt + (bh - cap) / 2);
    if (name) { const m = mask('ov', name), n = mask('ov', a + '  ' + b), q = 1.62 * s / M, r = 1.02 * s / M, c1 = Math.max(1, Math.round(1.62 * s)), c2 = Math.max(1, Math.round(1.02 * s)), y1 = Math.round(bt + .42 * s); type(m, x - m.w * q / 2, y1, c1, q, ramp(dk, am)); type(n, x - n.w * r / 2, y1 + c1 + Math.max(1, Math.round(.46 * s)), c2, r, ramp(dk, 0xff2084e0)); }
    else { type(ma, X, Y, cap, sx, ramp(dk, am)); } if (mb && !name) { const cb = Math.max(1, Math.round(1.25 * s)); type(mb, X + ma.w * sx + gap, Y + cap - cb, cb, sb, ramp(dk, 0xff2084e0)); }
    if (t && s > 1.1) { const m = mask('ov', t), cp = Math.max(2, Math.round(1.0 * s)), q = 1.0 * s / M, w = Math.round(m.w * q + 1.3 * s), h = cp + Math.max(2, Math.round(.8 * s)), X1 = Math.round(x - w / 2), Y1 = Math.round(bt + 3.78 * s + .3 * s); rect(X1 - 1, Y1 - 1, w + 2, h + 2, 0xff1c1014); rect(X1, Y1, w, h, 0xff30ccfc); type(m, x - m.w * q / 2, Y1 + ((h - cp) >> 1), cp, q, ramp(0xff30ccfc, 0xff1c1014)); }
  }

  const DRAW = { street, finger, board, relocate: notice, returned: notice, wet: notice, noscoot: notice, aplaza: notice, berry: notice }; let T = 0, cam0 = 0;
  /** o: the thing on the course. x, y: where its foot lands. s: pixels per foot there. gone: how much of it has melted out of the way. mid: the path's center on that row. */
  function draw(o, x, y, s, z, lut, lo, gone, time, mid, floor) { if (cam.hush && o.n === 'street') return; T = time; cam0 = mid; lid = floor ?? 1e9; th = gone > .03 ? gone * 16 : 0; DRAW[o.n](o, x, y, s, z, i => lut[lo + i]); th = 0; lid = 1e9; }
  return { FP, NOTE, draw, gate(k, x, y, s, lut, lo) { th = 0; gate(k, x, y, s, i => lut[lo + i]); }, has: n => !!DRAW[n], mask, line, type, ramp, near, BB, GATE, cam };
})();
