#!/bin/bash
# usage: still.sh frame... -> /tmp/stills/<frame>.jpg at 50%
mkdir -p /tmp/stills
[ -z "$NOBUNDLE" ] && npx remotion bundle src/index.ts --out-dir /tmp/rb --log=error >/dev/null 2>&1
for f in "$@"; do npx remotion still /tmp/rb KuchBolteKyunNahi /tmp/stills/$f.jpg --frame=$f --scale=${S:-0.4} --image-format=jpeg --browser-executable=/opt/pw-browsers/chromium_headless_shell --log=error & while [ $(jobs -r|wc -l) -ge 3 ]; do sleep .2; done; done; wait
python3 - "$@" <<'P'
import sys
from PIL import Image
ims=[Image.open(f'/tmp/stills/{f}.jpg') for f in sys.argv[1:]]
w,h=ims[0].size; n=min(len(ims),4); r=-(-len(ims)//n)
s=Image.new('RGB',(w*n,h*r))
for i,m in enumerate(ims): s.paste(m,((i%n)*w,(i//n)*h))
s.save('/tmp/stills/sheet.jpg',quality=88)
P
