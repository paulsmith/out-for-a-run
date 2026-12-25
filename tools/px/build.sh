#!/bin/sh
# Compiles px.c three ways: the packer (native), the unpacker for browsers (WebAssembly inside js/px.js), and its plain-script stand-in (js/px-slow.js).
# Only needed after a change to px.c or px.js here. Needs gcc, clang with wasm-ld, and binaryen from npm (BIN: the folder with wasm-opt and wasm2js).
set -e; cd "$(dirname "$0")"; BIN=${BIN:-node_modules/.bin}; OUT=${OUT:-../../source/js}
gcc -O3 -fwrapv -w -o px px.c
clang --target=wasm32 -O3 -fwrapv -w -nostdlib -fno-builtin -Wl,--no-entry -Wl,--export=pic,--export=begin,--export=__heap_base -Wl,--strip-all -Wl,-z,stack-size=8192 -o /tmp/px0.wasm px.c
"$BIN/wasm-opt" -O4 --strip-producers --strip-target-features /tmp/px0.wasm -o /tmp/px.wasm
"$BIN/wasm2js" -O4 --pedantic /tmp/px.wasm -o /tmp/px2.js 2>/dev/null || "$BIN/wasm2js" -O4 /tmp/px.wasm -o /tmp/px2.js
python3 - "$OUT" <<'P'
import sys,base64,re
o=sys.argv[1]; b=base64.b64encode(open('/tmp/px.wasm','rb').read()).decode(); open(o+'/px.js','w').write(open('px.js').read().replace('@WASM@',b)); s=open('/tmp/px2.js').read(); k=s.index('var retasmFunc = asmFunc('); s=re.sub(r'^import .*$','',s[:k],flags=re.M)
open(o+'/px-slow.js','w').write("'use strict';\n// Made by tools/px/build.sh out of px.c, for browsers that allow no WebAssembly. js/px.js fetches it only then.\nself.PxSlow = function () {\n"+s+"\nreturn asmFunc({});\n};\n")
print('wasm',len(b)*3//4,'js',len(s))
P
