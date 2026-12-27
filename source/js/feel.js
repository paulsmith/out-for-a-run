'use strict';
// How the game feels in the hands. Everything being tried out has its switch and its numbers here, and nowhere else.
// All of it is off, and then the game plays exactly as it always has. Only a device that has been backstage can turn any of it on, and what it picks stays on that device.
const Feel = (() => {
  // Each number is [what it starts at, least, most, step], in the unit its name says
  const LIST = {
    pull: { pullFeet: [3, 2, 6, .5] },                                  // tokens fly to you from this far to the side, middle to middle. Without it you touch them at 1.9
    spring: { downMs: [1050, 1050, 2100, 50] },                         // after a fall, HOP has you running again this soon. Without it, 2150
    hop: { earlyHopMs: [120, 0, 250, 10], fullHops: [2, 1, 6, 1] },     // pressed this long before you land, a hop still counts. This many in a row are full height; without it, one
    turn: { turnTimes: [2, 1, 4, .25] },                                // how many times quicker you change direction
    hit: { stopMs: [130, 0, 300, 10] },                                 // how long the picture holds when you fall. For a bump it is two fifths of this
  };
  const on = {}, num = {}, KEY = 'out606.feel'; let all = true, live = false, one = null, oneOn = true; /* one: practicing just this, whatever the switches say */ for (const id in LIST) { on[id] = 0; for (const k in LIST[id]) num[k] = LIST[id][k][0]; }
  const now = {}; // what the game reads, in feet and seconds
  function apply() {
    const g = id => live && (one ? one === id && oneOn : all && !!on[id]); now.pull = g('pull') ? num.pullFeet : 0; now.down = g('spring') ? num.downMs / 1000 : 0; now.early = g('hop') ? num.earlyHopMs / 1000 : 0; now.full = g('hop') ? num.fullHops : 1; now.turn = g('turn') ? num.turnTimes : 1; now.stop = g('hit') ? num.stopMs / 1000 : 0;
  }
  const keep = () => { apply(); try { localStorage.setItem(KEY, JSON.stringify({ all, on, num })); } catch (e) { /* then only until the page is closed */ } };
  /** For a device that has been backstage: bring out what it picked last time. */
  function wake() {
    if (live) return; live = true; try { const s = JSON.parse(localStorage.getItem(KEY) || 'null') || {}; all = s.all !== false; for (const id in LIST) { on[id] = s.on && s.on[id] ? 1 : 0; for (const k in LIST[id]) { const v = s.num && s.num[k], [, lo, hi] = LIST[id][k]; if (Number.isFinite(v)) num[k] = Math.max(lo, Math.min(hi, v)); } } } catch (e) { /* nothing kept yet, or storage is blocked */ } apply();
  }
  apply();
  return { LIST, on, num, now, wake, get live() { return live; }, get all() { return one ? oneOn : all; }, get any() { return live && (!!one || Object.values(on).some(Boolean)); },
    /** For as long as a practice run lasts, only this one. null: back to the switches. */
    solo(id) { one = LIST[id] ? id : null; oneOn = true; apply(); },
    /** With everything switched off, turning one on turns on only that one. */
    set(id, v) { if (v && !all) { for (const k in on) on[k] = 0; all = true; } on[id] = v ? 1 : 0; keep(); },
    tune(k, v) { num[k] = v; keep(); }, flip() { if (one) { oneOn = !oneOn; apply(); } else { all = !all; keep(); } }, reset() { for (const id in LIST) for (const k in LIST[id]) num[k] = LIST[id][k][0]; keep(); } };
})();
