// Lossless packer for the sprite sheets. The same model runs both ways: natively to pack (tools/px/pack.py), and as WebAssembly
// to unpack in the browser (js/px.js). Integers only, so the two cannot disagree.
//
// What it knows that PNG doesn't: most pictures come in several sizes, so the next size up says what a dot probably is; and most
// have a frame before them that looks much the same. For each dot it lists the likely colors (the bigger picture's, the frame
// before's, the neighbors'), and asks "is it this one?" down the list. Four adaptive guesses are blended for each question, and
// a range coder (rANS) spends next to nothing on answers it saw coming. Flat stretches are settled with one question.
#include <stdint.h>
typedef struct { int o, w, h, ax, ay, q, par, prv; } R;   // where it starts, size, foot, dots per foot x 1000, next size up, frame before. Pictures lie one after the other, each with an empty column on its right and an empty row below
#define HB 17
#define SURE 64000
static const int T33[34] = {22,36,60,98,162,267,439,722,1179,1919,3110,4972,7812,11953,17625,24743,32768,40793,47911,53583,57724,60564,62426,63617,64357,64814,65097,65269,65374,65438,65476,65500,65514,65514};
static uint16_t SQ[4096]; static int16_t ST[4096]; static int RT[256];
static uint32_t A[1 << 17], B[1 << HB], D[1 << HB], LT[1 << 17], RUN[1 << 9]; static int32_t W[1024];
static uint8_t *in; static int32_t X; static int DEC = 1;
static uint8_t *px; static R *r;
static uint8_t PA0[2200], PA1[2200], PV0[2200], PV1[2200], PAE[2200], PAR[2200], rows[3][2200]; static int mx[2200], me[2200];
#ifndef __wasm__
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
static uint32_t *LOG; static long nlog, cap;
static void note(int p, int b) { if (nlog == cap) { cap = cap ? cap * 2 : 1 << 20; LOG = realloc(LOG, cap * 4); } LOG[nlog++] = (uint32_t)p << 1 | b; }
#else
static void note(int p, int b) {}
#endif
static void fill(uint8_t *d, int v, int n) { for (int i = 0; i < n; i++) { d[i] = v; __asm__(""); } }
static void init(void) {
  for (int d = 0; d < 4096; d++) { int i = d >> 7, f = d & 127; SQ[d] = (T33[i] * (128 - f) + T33[i + 1] * f + 64) >> 7; }
  int k = 0; for (int d = 0; d < 4096; d++) { int v = SQ[d] >> 4; while (k <= v) ST[k++] = d - 2048; } while (k < 4096) ST[k++] = 2047;
  for (int n = 0; n < 256; n++) RT[n] = 65536 / (2 * n + 2);
  for (int i = 0; i < 1 << 17; i++) A[i] = LT[i] = 32768 << 8; for (int i = 0; i < 1 << HB; i++) B[i] = D[i] = 32768 << 8; for (int i = 0; i < 1 << 9; i++) RUN[i] = 32768 << 8; for (int i = 0; i < 1024; i++) W[i] = 6000;
}
static inline int bit(int p, int b) {   // p of 65536 that b is 1
  if (p < 32) p = 32; else if (p > 65504) p = 65504;
  if (!DEC) { note(p, b); return b; }
  int d = X & 65535, h = X >> 16; if (d < p) { X = p * h + d; b = 1; } else { X = (65536 - p) * h + d - p; b = 0; }
  while (X < 1 << 23) X = X << 8 | *in++;
  return b;
}
static inline void up(uint32_t *c, int b, int lim) { uint32_t t = *c; int p = t >> 8, n = t & 255; p += ((b ? 65535 : 0) - p) * RT[n] >> 16; if (n < lim) n++; *c = (uint32_t)p << 8 | n; }
// Blends four guesses, asks, and teaches the blend and each guess what the answer was.
static inline int mix(uint32_t *a, uint32_t *b_, uint32_t *c, uint32_t *e, int32_t *w, int b) {
  int s0 = ST[*a >> 12], s1 = ST[*b_ >> 12], s2 = ST[*c >> 12], s3 = ST[*e >> 12], s = (w[0] * s0 + w[1] * s1 + w[2] * s2 + w[3] * s3) >> 14;
  if (s < -2047) s = -2047; if (s > 2047) s = 2047; int p = SQ[s + 2048]; b = bit(p, b);
  int er = ((b ? 65535 : 0) - p) * 3 >> 4; w[0] += (s0 * er + 8192) >> 14; w[1] += (s1 * er + 8192) >> 14; w[2] += (s2 * er + 8192) >> 14; w[3] += (s3 * er + 8192) >> 14;
  up(a, b, 20); up(b_, b, 14); up(c, b, 14); up(e, b, 14); return b;
}
static inline uint32_t hsh(uint32_t h) { h ^= h >> 15; h *= 0x2C1B3C6Du; h ^= h >> 13; return h & ((1 << HB) - 1); }
#define AT(P, X_, Y_) (px + (P)->o + (Y_) * ((P)->w + 1) + (X_))
void pic(int id) {
  R *a = r + id, *pa = a->par >= 0 ? r + a->par : 0, *pv = a->prv >= 0 ? r + a->prv : 0; int w = a->w, h = a->h, hp = pa != 0, hq = pv != 0;
  for (int i = 0; i < 3; i++) fill(rows[i], 0, w + 8); uint8_t *c = rows[0] + 2, *n1 = rows[1] + 2, *n2 = rows[2] + 2;
  if (pa) for (int x = 0; x < w; x++) { int64_t f = ((int64_t)(2 * (x - a->ax) + 1) * pa->q * 64) / a->q + (int64_t)pa->ax * 128; int m = f >> 7, e = m + ((f & 127) < 64 ? -1 : 1); mx[x] = m >= 0 && m < pa->w ? m : pa->w; me[x] = e >= 0 && e < pa->w ? e : pa->w; }   // off the edge: its empty column
  for (int y = 0; y < h; y++) {
    uint8_t *src = AT(a, 0, y); if (!DEC) for (int x = 0; x < w; x++) c[x] = src[x];
    if (pa) {
      int64_t f = ((int64_t)(2 * (y - a->ay) + 1) * pa->q * 64) / a->q + (int64_t)pa->ay * 128; int Y = f >> 7, Y2 = Y + ((f & 127) < 64 ? -1 : 1);
      uint8_t *q0 = AT(pa, 0, Y >= 0 && Y < pa->h ? Y : pa->h), *q1 = AT(pa, 0, Y2 >= 0 && Y2 < pa->h ? Y2 : pa->h);   // or its empty row
      for (int x = 0; x < w; x++) { int m = mx[x], e = me[x]; PA0[x] = q0[m]; PAE[x] = q0[e]; PA1[x] = q1[m]; PAR[x] = q1[e]; }
    }
    if (pv) {
      int Y = y - a->ay + pv->ay, dx = pv->ax - a->ax; uint8_t *q0 = AT(pv, dx, Y >= 0 && Y < pv->h ? Y : pv->h), *q1 = AT(pv, dx, Y + 1 >= 0 && Y + 1 < pv->h ? Y + 1 : pv->h); int a0 = dx < 0 ? -dx : 0, a1 = pv->w - dx; if (a0 > w + 1) a0 = w + 1; if (a1 > w + 1) a1 = w + 1; if (a1 < a0) a1 = a0;
      for (int x = 0; x < a0; x++) PV0[x] = PV1[x] = 0; for (int x = a0; x < a1; x++) { PV0[x] = q0[x]; PV1[x] = q1[x]; } for (int x = a1; x <= w; x++) PV0[x] = PV1[x] = 0;
    }
    int x = 0, lim = 0;
    while (x < w) {
      int W1 = c[x - 1], N = n1[x];
      if (x >= lim && W1 == N && n1[x - 1] == N) {   // a flat stretch: as far as the row above and the bigger picture stay the same
        int k = 1, m = w - x; if (m > 32) m = 32; while (k < m && n1[x + k] == N) k++; if (n1[x + k] != N) k--;
        if (pa) { int j = 0; while (j < k && PA0[x + j] == N && PAE[x + j] == N && PA1[x + j] == N) j++; k = j; }
        if (k >= 3) {
          int qf = 0, b = 0; if (pv) { qf = 1; for (int j = 0; j < k; j++) if (PV0[x + j] != N) { qf = 2; break; } }
          if (!DEC) { b = 1; for (int j = 0; j < k; j++) if (c[x + j] != N) { b = 0; break; } }
          uint32_t *t = &RUN[hp | qf << 1 | (n2[x] == N && n2[x + k - 1] == N) << 3 | (N == 0) << 4 | (c[x - 2] == N) << 5 | (k < 4 ? 0 : k < 8 ? 1 : k < 16 ? 2 : 3) << 6];
          b = bit(*t >> 8, b); up(t, b, 250); if (b) { for (int j = 0; j < k; j++) { c[x + j] = N; } x += k; continue; } lim = x + k;
        }
      }
      int NW = n1[x - 1], NE = n1[x + 1], WW = c[x - 2], NN = n2[x], v = c[x], p = 0, pe = 0, ps = 0, pr = 0, q0 = 0, qe = 0, qs = 0;
      if (hp) { p = PA0[x]; pe = PAE[x]; ps = PA1[x]; pr = PAR[x]; } if (hq) { q0 = PV0[x]; qe = PV0[x + 1]; qs = PV1[x]; }
      uint32_t eq = (W1 == N) | (N == NW) << 1 | (N == NE) << 2 | (W1 == NW) << 3 | (WW == W1) << 4 | (NN == N) << 5, pq = hp ? ((p == W1) | (p == N) << 1 | (p == pe) << 2 | (p == ps) << 3 | (p == pr) << 4) : 0, vq = hq ? ((q0 == W1) | (q0 == N) << 1 | (q0 == qe) << 2 | (q0 == qs) << 3 | 1 << 4) : 0;
      uint32_t c0 = (eq | pq << 6 | vq << 11 | (uint32_t)hp << 16) * 0x9E3779B1u; c0 = (c0 ^ c0 >> 14) & 16383;
      // likely colors, best first. Most dots are the first one, so the rest of the list is only looked at after a miss
      int like[8], nl = 0, was[6], i = 0, hit = -1; uint32_t h1 = 0, h2 = 0, h3 = 0;
      if (hp) like[nl++] = p; else if (hq) like[nl++] = q0; like[nl++] = W1; like[nl++] = N; if (hp && hq) like[nl++] = q0; if (hp) { like[nl++] = pe; like[nl++] = ps; } like[nl++] = NE; if (nl < 8) like[nl++] = NW;
      for (int l = 0; l < nl && i < 6; l++) {
        int g = like[l], again = 0; for (int k = 0; k < i; k++) again |= was[k] == g; if (again) continue;
        uint32_t *t = &A[c0 << 3 | i]; int s = *t >> 8, b = v == g;
        if (s > SURE || s < 65536 - SURE) { b = bit(s, b); up(t, b, 60); }   // as good as certain: no need to ask the others
        else {
          if (!h1) { h1 = (uint32_t)(W1 | N << 8 | NW << 16 | (uint32_t)NE << 24) * 0x9E3779B1u; h2 = (uint32_t)(p | pe << 8 | ps << 16 | (uint32_t)q0 << 24) * 0x85EBCA6Bu + W1 * 0x165667B1u; h3 = (uint32_t)(W1 | N << 8 | 1 << 16) * 0xC2B2AE35u; }
          uint32_t cc = (uint32_t)(g + 1) * 0x27D4EB2Fu + i * 0x3C6EF372u;
          b = mix(t, &B[hsh(h1 + cc)], &D[hsh(h2 + cc)], &D[hsh(h3 + cc)], &W[(i * 32 + ((W1 == g) | (N == g) << 1 | (hp && p == g) << 2 | (hq && q0 == g) << 3 | hp << 4)) * 4], b);
        }
        if (b) { hit = g; break; } was[i++] = g;
      }
      if (hit < 0) { int t = 1, o = hp ? p : hq ? q0 : NW; for (int k = 7; k >= 0; k--) { int b = mix(&LT[t | N << 8], &LT[t | W1 << 8], &LT[t | o << 8 | 1 << 16], &LT[t | 1 << 16], &W[(192 + k) * 4], v >> k & 1); t = t * 2 + b; } hit = t & 255; }
      c[x++] = hit;
    }
    if (DEC) for (int i = 0; i < w; i++) src[i] = c[i];
    uint8_t *t = n2; n2 = n1; n1 = c; c = t; fill(c - 2, 0, w + 6);
  }
}
void begin(R *recs, uint8_t *s, uint8_t *dots) { r = recs; px = dots; in = s + 4; X = s[0] << 24 | s[1] << 16 | s[2] << 8 | s[3]; init(); }
#ifndef __wasm__
// px IN OUT: IN is the dots of every picture and a record for each, written by pack.py. Packs, unpacks again, and refuses to write anything that isn't identical.
static int rd(FILE *f) { int v; if (fread(&v, 4, 1, f) != 1) exit(2); return v; }
int main(int ac, char **av) {
  FILE *f = fopen(av[1], "rb"); int n = rd(f); px = malloc(n); if (fread(px, 1, n, f) != n) exit(2); int nr = rd(f); r = malloc(nr * sizeof(R)); if (fread(r, sizeof(R), nr, f) != nr) exit(2);
  DEC = 0; init(); for (int i = 0; i < nr; i++) pic(i);
  uint8_t *o = malloc(nlog / 2 + 1000), *e = o + nlog / 2 + 1000, *q = e; int64_t x = 1 << 23;
  for (long i = nlog - 1; i >= 0; i--) { int b = LOG[i] & 1; int64_t p = LOG[i] >> 1, fr = b ? p : 65536 - p, st = b ? 0 : p; while (x >= fr << 15) { *--q = x & 255; x >>= 8; } x = ((x / fr) << 16) + x % fr + st; }
  for (int k = 0; k < 4; k++) { *--q = x & 255; x >>= 8; }
  uint8_t *keep = px; DEC = 1; begin(r, q, calloc(n, 1)); for (int i = 0; i < nr; i++) pic(i);
  if (memcmp(keep, px, n)) { fprintf(stderr, "came back different\n"); return 1; }
  f = fopen(av[2], "wb"); fwrite(q, 1, e - q, f); fclose(f); return 0;
}
#endif
