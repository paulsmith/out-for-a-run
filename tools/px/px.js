'use strict';
// Unpacks the public site's sprite sheets. tools/px/px.c is the packer and says how it works; the same file, compiled to WebAssembly, is the
// text below. A few workers share the job, so nothing stutters. Where a browser allows no WebAssembly, px-slow.js does the same work in plain script.
const Px = (() => {
  const WASM = '@WASM@';
  /** One batch: a packed stream, eight numbers for each picture, and room for so many dots. Gives back the dots. It stands alone, because workers get it as text. */
  async function unpack(job, wasm) {
    let make; if (wasm) { const bin = atob(wasm), b = new Uint8Array(bin.length); for (let i = 0; i < b.length; i++) b[i] = bin.charCodeAt(i); make = async () => (await WebAssembly.instantiate(b)).instance.exports; } else make = async () => self.PxSlow();
    const x = await make(), s = new Uint8Array(job.stream), up = n => n + 15 & -16, recs = up(x.__heap_base.value), src = up(recs + job.recs.byteLength), out = up(src + s.length + 8);
    const need = Math.ceil((out + job.size - x.memory.buffer.byteLength) / 65536); if (need > 0) x.memory.grow(need);
    const m = new Uint8Array(x.memory.buffer); m.set(new Uint8Array(job.recs.buffer), recs); m.set(s, src);
    x.begin(recs, src, out); const n = job.recs.length / 8; for (let i = 0; i < n; i++) { x.pic(i); if (job.rest && !(i & 7)) await job.rest(); }
    return m.slice(out, out + job.size);
  }
  const AB = new Uint8Array(128); { let n = 0; for (let c = 35; c < 127; c++) if (c !== 39 && c !== 92 && c !== 96) AB[c] = n++; }
  const nums = s => { let i = 0; const at = () => AB[s.charCodeAt(i++)]; return () => { let z = at(); if (z >= 83) z = z < 86 ? 83 + (z - 83) * 89 + at() : 350 + (z - 86) * 7921 + at() * 89 + at(); return z & 1 ? -(z + 1 >> 1) : z >> 1; }; };
  const pairs = a => { const m = new Map(); for (let i = 0; i < a.length; i += 2) m.set(a[i], a[i + 1]); return m; };
  /** The picture table, written by pack.py: every size and foot is the difference from a guess. Also puts the pictures in the order they were packed in: name by name, biggest size first, frame by frame. */
  function table(T) {
    const [head, W, H, X, Y] = T.t.map(nums), dup = pairs(T.dup), odd = pairs(T.odd), near = v => Math.floor(v + .5), S = {}, recs = [], all = []; let n = 0, o = 0;
    for (const name of T.names.split(' ')) {
      const nf = head(), K = head(), qs = T.q[head()], ids = [], many = T.uneven[name], fr = S[name] = Array.from({ length: nf }, () => []);
      for (let k = 0; k < K; k++) for (let f = 0, last = -1; f < nf; f++) {
        if (many && k >= many[f]) continue; const q = odd.has(n) ? odd.get(n) : qs[k], z = { w: W(), h: H(), ax: X(), ay: Y(), q, id: 0, o: 0 };
        if (k) { const a = fr[f][0], r = q / a.q; z.w += near(a.w * r); z.h += near(a.h * r); z.ax += near(a.ax * r); z.ay += near(a.ay * r); } else if (f) { const a = fr[f - 1][0]; z.w += a.w; z.h += a.h; z.ax += (z.w >> 1) + a.ax - (a.w >> 1); z.ay += z.h + a.ay - a.h; } else { z.ax += z.w >> 1; z.ay += z.h; }
        if (dup.has(n)) { const a = all[dup.get(n)]; z.id = a.id; z.o = a.o; } else { z.id = recs.length / 8; z.o = o; recs.push(o, z.w, z.h, z.ax, z.ay, q, k ? fr[f][k - 1].id : -1, last); o += (z.w + 1) * (z.h + 1); }
        last = z.id; fr[f].push(z); all.push(z); n++;
      }
    }
    return { S, recs: Int32Array.from(recs), size: o };
  }
  // until a batch has been fetched, all anybody can know is which names are in it
  if (ART.px) for (const T of [ART, ART.late, ...Object.values(ART.packs)]) { T.spr = {}; for (const p of T.px) for (const n of p.names.split(' ')) T.spr[n] = 1; }

  // ---- workers ----
  const crew = [], wait = []; let broken = typeof Worker !== 'function' || typeof WebAssembly !== 'object', url = '', idle = 0; const MAX = Math.max(1, Math.min(4, navigator.hardwareConcurrency || 2));
  function hand() {
    while (wait.length) {
      let w = crew.find(q => !q.job); if (!w) { if (crew.length >= MAX) return; url = url || URL.createObjectURL(new Blob([`const unpack=${unpack},W='${WASM}';onmessage=e=>unpack(e.data,W).then(p=>postMessage({p},[p.buffer]),e=>postMessage({e:String(e)}))`], { type: 'text/javascript' }));
        const k = new Worker(url); w = { k, job: null }; const end = (ok, v) => { const j = w.job; w.job = null; if (!ok) { broken = true; crew.splice(crew.indexOf(w), 1); k.terminate(); } if (j) ok ? j.ok(v) : j.no(v); hand(); }; k.onmessage = e => e.data.p ? end(true, e.data.p) : end(false, new Error(e.data.e)); k.onerror = e => { if (e.preventDefault) e.preventDefault(); end(false, new Error(e.message || 'no worker')); }; crew.push(w); }
      w.job = wait.shift(); try { w.k.postMessage(w.job.data); } catch (e) { const j = w.job; w.job = null; j.no(e); }
    }
    clearTimeout(idle); idle = setTimeout(() => { if (!crew.some(q => q.job)) { for (const q of crew.splice(0)) q.k.terminate(); } }, 8000);
  }
  let slow = null; const plain = () => slow || (slow = new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'js/px-slow.js'; s.async = true; s.onload = ok; s.onerror = () => { slow = null; no(new Error('px-slow')); }; document.head.append(s); }));
  /** On the page itself, a few milliseconds at a time. */
  function here(data) { let t = performance.now(); const rest = () => { if (performance.now() - t < 9) return; return new Promise(k => setTimeout(() => { t = performance.now(); k(); }, 0)); }; const job = { ...data, rest }; return unpack(job, WASM).catch(() => plain().then(() => unpack(job, ''))); }
  /** A fetched file and its entry in ART: gives back the pictures by name, ready to draw. */
  async function open(stream, T) {
    const { S, recs, size } = table(T), data = { stream, recs, size }; let src = null;
    if (!broken) try { src = await new Promise((ok, no) => { wait.push({ data, ok, no }); try { hand(); } catch (e) { broken = true; wait.pop(); no(e); } }); } catch (e) { src = null; }
    if (!src) src = await here(data); for (const n in S) S[n] = S[n].map(f => f.map(z => ({ src, pw: z.w + 1, o: z.o, w: z.w, h: z.h, ax: z.ax, ay: z.ay, ppf: z.q / 1000 }))); return S;
  }
  return { open, table, unpack, here, plain, WASM, get broken() { return broken; }, set broken(v) { broken = v; } };
})();
