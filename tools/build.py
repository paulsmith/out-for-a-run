#!/usr/bin/env python3
"""Builds public/ from source/:  python3 tools/build.py

source/ has the game's page, its scripts and its sprite sheets, as people read and edit them. This squeezes them into public/:
  - the scripts the page starts with become one file, js/game.js; the others are minified one by one. Source maps go beside them, so error reports still name the real files and lines.
  - the sheets go from PNG to .px, less than half the size, and every dot is checked (tools/px/px.c says how).
  - everything the page asks for gets this build's stamp on the end, so a new page never runs with old files.
Music, words, fonts and pictures that need no work are in public/ already. Needs Python with Pillow, gcc, and Node (for esbuild).
"""
import glob, hashlib, json, os, re, shutil, subprocess, sys, tempfile
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SRC, PUB = ROOT + '/source', ROOT + '/public'; sys.path.insert(0, ROOT + '/tools/px'); sys.dont_write_bytecode = True
ESBUILD = os.environ.get('ESBUILD', 'npx --yes esbuild@0.28.2').split()
read = lambda f: open(f, encoding='utf8').read()
def write(f, t): os.makedirs(os.path.dirname(f), exist_ok=True); open(f, 'w', encoding='utf8').write(t)
def every(d): return sorted(f for f in glob.glob(d + '/**/*', recursive=True) if os.path.isfile(f))

# the stamp: over everything that can end up in front of a player
page = read(SRC + '/index.html'); js = lambda f: f.startswith(PUB + '/js/') or f.endswith(('.px', '/index.html', '/build.txt'))
stamp = hashlib.sha1(b''.join(os.path.relpath(f, ROOT).encode() + open(f, 'rb').read() for f in every(SRC) + [f for f in every(PUB) if not js(f)] + every(ROOT + '/tools') if '__pycache__' not in f and not f.endswith('/px/px'))).hexdigest()[:10]

# sheets
import pack
for f in glob.glob(PUB + '/assets/*.px'): os.remove(f)
if not os.path.exists(ROOT + '/tools/px/px') or os.path.getmtime(ROOT + '/tools/px/px') < os.path.getmtime(ROOT + '/tools/px/px.c'): subprocess.run(['gcc', '-O3', '-fwrapv', '-w', '-o', ROOT + '/tools/px/px', ROOT + '/tools/px/px.c'], check=True)
with tempfile.TemporaryDirectory() as t:
    shutil.copytree(SRC + '/assets', t + '/a'); pack.main(t + '/a'); art = read(t + '/a/art.js')
    for f in glob.glob(t + '/a/*.px'): shutil.copy(f, PUB + '/assets/')

# scripts: first the addresses of files that are fetched later get the stamp
text = {os.path.relpath(f, SRC): read(f) for f in every(SRC + '/js')}; text['assets/art.js'] = art
for f, *spots in (('js/main.js', '`css/${n}.css`', '`js/${n}.js`'), ('js/bench.js', "'js/bench/' + f + '.js'", "'assets/bench.json'"), ('js/words.js', "'assets/words.json'"), ('js/about.js', "'assets/about.json'"), ('js/px.js', "'js/px-slow.js'"), ('js/oops.js', "'js/oops-lib.js'")):
    for a in spots:
        if f in text: assert text[f].count(a) == 1, (f, a, text[f].count(a)); text[f] = text[f].replace(a, a[:-1] + f'?v={stamp}' + a[-1])
def squeeze(names):
    """Minifies scripts, all at once. Gives back {name: (code, map)}."""
    with tempfile.TemporaryDirectory() as t:
        for n in names: write(f'{t}/in/{n}', text[n])
        subprocess.run([*ESBUILD, *[f'{t}/in/{n}' for n in names], '--minify', '--charset=utf8', '--sourcemap=external', '--log-level=error', f'--outbase={t}/in', f'--outdir={t}/out'], check=True)
        out = {}
        for n in names: m = json.loads(read(f'{t}/out/{n}.map')); m['sources'] = ['source/' + n]; out[n] = (read(f'{t}/out/{n}').rstrip('\n'), m)
        return out
first = re.findall(r'<script src="([^"]+)"></script>\n', page); assert len(first) > 20 and first[0] == 'assets/art.js', first; small = squeeze(list(text)); shutil.rmtree(PUB + '/js', ignore_errors=True)
code, parts = "'use strict';\n", []   # every one of these scripts is strict, and one file has room for one such line
for n in first:
    c, m = small[n]; parts.append({'offset': {'line': code.count('\n'), 'column': 0}, 'map': m}); code += c + '\n'
write(PUB + '/js/game.js', code + '//# sourceMappingURL=game.js.map\n'); write(PUB + '/js/game.js.map', json.dumps({'version': 3, 'file': 'game.js', 'sections': parts}, separators=(',', ':'), ensure_ascii=False))
for n, (c, m) in small.items():
    if n in first: continue
    lib = 'oops-lib' in n; write(f'{PUB}/{n}', text[n] if lib else c + f'\n//# sourceMappingURL={os.path.basename(n)}.map\n')   # somebody else's library, minified already
    if not lib: write(f'{PUB}/{n}.map', json.dumps(m, separators=(',', ':'), ensure_ascii=False))

# the page
tags = ''.join(f'<script src="{n}"></script>\n' for n in first); assert page.count(tags) == 1; early = ['assets/' + q['f'] for q in json.loads(re.search(r'\{.*\}', art, re.S)[0])['px']]   # what the title needs: asked for before the script that needs it has come
page = page.replace(tags, f'<script>var EARLY = {{}}; {json.dumps(early)}.forEach(function (u) {{ if (window.fetch) (EARLY[u] = fetch(u)).catch(function () {{}}); }});</script>\n<script src="js/game.js?v={stamp}"></script>\n')
page = page.replace('<script src="js/oops.js" async>', f'<script src="js/oops.js?v={stamp}" async>').replace('{{BUILD}}', stamp); assert page.count(stamp) >= 3 and '{{' not in page
write(PUB + '/index.html', page); write(PUB + '/build.txt', stamp + '\n')
kb = lambda fs: sum(map(os.path.getsize, fs)) / 1024
print('build', stamp, '| scripts', f"{kb(glob.glob(PUB + '/js/**/*.js', recursive=True)):.0f} KB, of them game.js {kb([PUB + '/js/game.js']):.0f}", '| everything a player can fetch', f"{kb([f for f in every(PUB) if not f.endswith('.map')]) / 1024:.2f} MB")
