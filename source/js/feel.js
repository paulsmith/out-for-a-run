'use strict';
// How the game feels in the hands: every number behind it, with a switch each, here and nowhere else.
// IN says which ones are in the game for everybody, at the numbers they start with below. The rest are being tried out, on devices that have been backstage. What such a device picks stays on it.
const Feel = (() => {
  // Each number is [what it starts at, least, most, step], in the unit its name says
  const LIST = {
    pull: { pullFeet: [3, 2, 6, .5] },                                  // tokens fly to you from this far to the side, middle to middle. Without it you touch them at 1.9
    side: { sideFeet: [2.5, 1, 5, .5] },                                // the tokens in a row on the ground lie this far to its left and right by turns. Without it, on it
    spring: { downMs: [1050, 1050, 2100, 50] },                         // after a fall, HOP has you running again this soon. Without it, 2150
    hop: { earlyHopMs: [120, 0, 250, 10], fullHops: [2, 1, 6, 1] },     // pressed this long before you land, a hop still counts. This many in a row are full height; without it, one
    turn: { turnTimes: [2, 1, 4, .25] },                                // how many times quicker you change direction
    hit: { stopMs: [130, 0, 300, 10] },                                 // how long the picture holds when you fall. For a bump it is two fifths of this
  }, IN = { pull: 1, spring: 1, hop: 1, turn: 1, hit: 1 }, SET = Object.keys(IN).sort().join();
  const on = {}, num = {}, KEY = 'out606.feel'; let all = true, live = false, one = null, oneOn = true; // one: practicing just this. The others are then as everybody has them
  const fresh = () => { for (const id in LIST) { on[id] = IN[id] || 0; for (const k in LIST[id]) num[k] = LIST[id][k][0]; } };
  const now = {}; // what the game reads, in feet and seconds
  function apply() {
    const mine = id => live && (one ? one === id : all), g = id => one === id ? oneOn : !!(mine(id) ? on[id] : IN[id]), n = (id, k) => mine(id) ? num[k] : LIST[id][k][0];
    now.pull = g('pull') ? n('pull', 'pullFeet') : 0; now.side = g('side') ? n('side', 'sideFeet') : 0; now.down = g('spring') ? n('spring', 'downMs') / 1000 : 0; now.early = g('hop') ? n('hop', 'earlyHopMs') / 1000 : 0; now.full = g('hop') ? n('hop', 'fullHops') : 1; now.turn = g('turn') ? n('turn', 'turnTimes') : 1; now.stop = g('hit') ? n('hit', 'stopMs') / 1000 : 0;
  }
  const keep = () => { apply(); try { localStorage.setItem(KEY, JSON.stringify({ in: SET, all, on, num })); } catch (e) { /* then only until the page is closed */ } };
  /** For a device that has been backstage: bring out what it picked last time. */
  function wake() {
    if (live) return; live = true; try { const s = JSON.parse(localStorage.getItem(KEY) || 'null') || {}, same = s.in === SET; // something went into the game since, or came out: then the switches start again from how everybody has it. The numbers are kept
      all = !same || s.all !== false; for (const id in LIST) { if (same && s.on && id in s.on) on[id] = s.on[id] ? 1 : 0; for (const k in LIST[id]) { const v = s.num && s.num[k], [, lo, hi] = LIST[id][k]; if (Number.isFinite(v)) num[k] = Math.max(lo, Math.min(hi, v)); } } } catch (e) { /* nothing kept yet, or storage is blocked */ } apply();
  }
  fresh(); apply();
  return { LIST, IN, on, num, now, wake, get live() { return live; }, get all() { return one ? oneOn : all; },
    /** Is there anything to switch between: does this device play differently from everybody else's? */
    get any() { return live && (!!one || Object.keys(LIST).some(id => on[id] !== (IN[id] || 0) || on[id] && Object.keys(LIST[id]).some(k => num[k] !== LIST[id][k][0]))); },
    /** For as long as a practice run lasts, only this one. null: back to the switches. */
    solo(id) { one = LIST[id] ? id : null; oneOn = true; apply(); },
    set(id, v) { on[id] = v ? 1 : 0; all = true; keep(); }, tune(k, v) { num[k] = v; all = true; keep(); }, flip() { if (one) { oneOn = !oneOn; apply(); } else { all = !all; keep(); } },
    /** The way everybody has it. */
    reset() { fresh(); all = true; keep(); } };
})();
