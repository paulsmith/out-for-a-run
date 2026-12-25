'use strict';
// Languages. The English text is the key: whatever is about to be drawn is looked up here first, so the rest of the
// game goes on thinking in English. What is painted out in the world (street signs, billboards) stays as it is in Chicago.
const Words = (() => {
  const LANGS = [['en', 'ENGLISH'], ['es', 'ESPAÑOL'], ['pl', 'POLSKI'], ['zh', '简体中文'], ['zt', '繁體中文']], TAG = { en: 'en-US', es: 'es-US', pl: 'pl-PL', zh: 'zh-Hans', zt: 'zh-Hant' };
  let lang = 'en', T = null, rows = null, wait = null, job = 0; const miss = new Set(), made = new Set(), has = s => /[A-Z\u00c0-\u024f\u2e80-\uffff]{2}/i.test(s);
  /** The words for this text in the language of the moment, or the text itself. */
  function tr(s) { if (!T) return s; const t = T.get(s); if (t !== undefined) return t; if (has(s) && !made.has(s)) miss.add(s); return s; }
  /** Text with something in it that changes: f('REACH {0} IN {1} SEC', 'WESTERN', 48). Any words put in are looked up as well. */
  function f(s, ...a) { const t = tr(s).replace(/\{(\d)\}/g, (_, i) => typeof a[i] === 'string' ? tr(a[i]) : a[i]); if (T) { if (made.size > 900) made.clear(); made.add(t); } return t; }
  /** Note that this is already in the language of the moment, so nobody goes looking for it. */
  const put = s => { if (T) { if (made.size > 900) made.clear(); made.add(s); } return s; };
  /** Today, the way people here would write it. */
  function day(d = new Date()) { try { const t = new Intl.DateTimeFormat(TAG[lang], { weekday: 'short', month: 'short', day: 'numeric' }).format(d).toUpperCase().replace(/[.,]/g, '').replace(/\s+/g, ' '); made.add(t); return t; } catch (e) { return d.toDateString().toUpperCase(); } }
  /** Break into lines no wider than w. Chinese may turn anywhere except before a full stop or a comma. */
  function wrap(st, s, w) {
    const t = tr(s), out = [], cjk = /[\u2e80-\uffff]/.test(t); let l = ''; const bits = cjk ? t.match(/[A-Za-z0-9.+:'’-]+\s?|./gu) || [] : t.split(' ');
    for (const q of bits) { const n = l ? cjk ? l + q : l + ' ' + q : q; made.add(n); if (Gfx.width(st, n) > w && l && !/^[，。！？、：；）”]/.test(q)) { const open = /[“（]$/.test(l) ? l.slice(-1) : ''; /* an opening mark goes with what it opens */ if (open) l = l.slice(0, -1); made.add(l); out.push(l); l = open + q.trimStart(); made.add(l); } else l = n; } if (l) out.push(l); return out;
  }
  const load = () => rows ? Promise.resolve(rows) : wait || (wait = fetch('assets/words.json?v=9a55925ce7').then(r => { if (!r.ok) throw new Error('words ' + r.status); return r.json(); }).then(j => rows = j).catch(e => { wait = null; Oops.tell('words', e); throw e; }));
  /** Change language. Resolves true once the words, and any letters they need, have arrived. */
  async function set(l) {
    const me = ++job; if (!TAG[l]) l = 'en'; if (l === 'en') { lang = l; T = null; miss.clear(); return true; }
    try { const [r] = await Promise.all([load(), l === 'zh' || l === 'zt' ? Gfx.han(l) : 0]); if (me !== job) return false; const m = new Map(); for (const q of r) if (q[l]) m.set(q.en, q[l]); lang = l; T = m; miss.clear(); made.clear(); Gfx.relang(); return true; } catch (e) { return false; }
  }
  /** The first language on this person's own list that we have. */
  function guess() { for (const q of navigator.languages || [navigator.language || 'en']) { const s = q.toLowerCase(); if (s.startsWith('zh')) return /hant|tw|hk|mo/.test(s) ? 'zt' : 'zh'; for (const l of ['en', 'es', 'pl']) if (s.startsWith(l)) return l; } return 'en'; }
  return { LANGS, TAG, tr, f, put, day, wrap, load, set, guess, miss, get lang() { return lang; }, get rows() { return rows; }, get tight() { return lang === 'zh' || lang === 'zt'; }, get acc() { return lang === 'es' || lang === 'pl' ? 1 : 0; } }; // tight: taller letters; acc: capitals that wear hats
})();
