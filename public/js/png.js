'use strict';
// Minimal PNG reader. The atlases are palette PNGs, and the renderer wants the palette
// indices themselves, not RGBA, so this pulls the raw index bytes straight out of the file.
const PNG = (() => {
  // Fallback inflate for browsers without DecompressionStream.
  const LB = [3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258];
  const LX = [0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0];
  const DB = [1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577];
  const DX = [0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13];
  const ORD = [16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15];
  function tree(len, n) {
    const count = new Uint16Array(16), offs = new Uint16Array(16), sym = new Uint16Array(n);
    for (let i = 0; i < n; i++) count[len[i]]++;
    count[0] = 0;
    for (let i = 1; i < 16; i++) offs[i] = offs[i - 1] + count[i - 1];
    for (let i = 0; i < n; i++) if (len[i]) sym[offs[len[i]]++] = i;
    return { count, sym };
  }
  function inflateJS(src, size) {
    const out = new Uint8Array(size); let p = 2, bit = 0, nb = 0, o = 0;
    const bits = n => { while (nb < n) { if (p > src.length + 4) throw new Error('short sheet'); bit |= src[p++] << nb; nb += 8; } const v = bit & ((1 << n) - 1); bit >>>= n; nb -= n; return v; };
    const dec = t => { let code = 0, first = 0, idx = 0; for (let l = 1; l < 16; l++) { code |= bits(1); const c = t.count[l]; if (code - c < first) return t.sym[idx + code - first]; idx += c; first = (first + c) << 1; code <<= 1; } throw new Error('bad code'); };
    let last;
    do {
      last = bits(1); const type = bits(2);
      if (type === 0) { bit = nb = 0; const n = src[p] | src[p + 1] << 8; p += 4; out.set(src.subarray(p, p + n), o); p += n; o += n; continue; }
      let lt, dt;
      if (type === 1) { const l = new Uint8Array(288); l.fill(8, 0, 144); l.fill(9, 144, 256); l.fill(7, 256, 280); l.fill(8, 280, 288); lt = tree(l, 288); dt = tree(new Uint8Array(30).fill(5), 30); }
      else {
        const nl = bits(5) + 257, nd = bits(5) + 1, nc = bits(4) + 4, l = new Uint8Array(320);
        for (let i = 0; i < nc; i++) l[ORD[i]] = bits(3);
        const ct = tree(l, 19), ll = new Uint8Array(320); let i = 0;
        while (i < nl + nd) { const s = dec(ct); if (s < 16) ll[i++] = s; else { let prev = 0, r; if (s === 16) { prev = ll[i - 1]; r = 3 + bits(2); } else if (s === 17) r = 3 + bits(3); else r = 11 + bits(7); while (r--) ll[i++] = prev; } }
        lt = tree(ll.subarray(0, nl), nl); dt = tree(ll.subarray(nl, nl + nd), nd);
      }
      for (;;) {
        const s = dec(lt); if (s === 256) break;
        if (s < 256) { out[o++] = s; continue; }
        const n = LB[s - 257] + bits(LX[s - 257]), d = dec(dt), dist = DB[d] + bits(DX[d]);
        for (let i = 0; i < n; i++, o++) out[o] = out[o - dist];
      }
    } while (!last);
    return out;
  }
  async function inflate(z, size) {
    if (typeof DecompressionStream === 'function') {
      try { return new Uint8Array(await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()); } catch (e) { /* fall through */ }
    }
    return inflateJS(z, size);
  }
  async function decode(buf) {
    const b = new Uint8Array(buf), dv = new DataView(buf); let p = 8, w = 0, h = 0; const parts = []; let n = 0;
    while (p < b.length) {
      const len = dv.getUint32(p), type = String.fromCharCode(b[p + 4], b[p + 5], b[p + 6], b[p + 7]);
      if (type === 'IHDR') { w = dv.getUint32(p + 8); h = dv.getUint32(p + 12); if (b[p + 16] !== 8 || b[p + 17] !== 3) throw new Error('expected an 8-bit palette PNG'); }
      else if (type === 'IDAT') { parts.push(b.subarray(p + 8, p + 8 + len)); n += len; }
      p += 12 + len;
    }
    const z = new Uint8Array(n); let o = 0; for (const q of parts) { z.set(q, o); o += q.length; }
    const raw = await inflate(z, (w + 1) * h), px = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) { // undo the row filters (one byte per pixel)
      const f = raw[y * (w + 1)], s = y * (w + 1) + 1, d = y * w;
      for (let x = 0; x < w; x++) {
        const a = x ? px[d + x - 1] : 0, u = y ? px[d + x - w] : 0, c = x && y ? px[d + x - w - 1] : 0; let v = raw[s + x];
        if (f === 1) v += a; else if (f === 2) v += u; else if (f === 3) v += (a + u) >> 1;
        else if (f === 4) { const q = a + u - c, pa = Math.abs(q - a), pb = Math.abs(q - u), pc = Math.abs(q - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? u : c; }
        px[d + x] = v;
      }
    }
    return { w, h, px };
  }
  return { decode, inflateJS };
})();
