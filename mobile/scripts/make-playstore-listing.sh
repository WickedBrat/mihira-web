#!/bin/zsh
# Usage: make.sh <srcdir> <outdir>
set -e
SRC=$1; OUT=$2; WORK=${0:A:h}/html
CHROME=~/Library/Caches/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-mac-arm64/chrome-headless-shell
mkdir -p $OUT $WORK

# id | source | headline | subline
screens=(
  "01-daily-alignment|IMG_1997|Your day, read<br>with intention|A verse, a reflection and guidance on where to place your energy today."
  "02-guidance|IMG_1998|Ask with clarity|Bring a real question. Get guidance grounded in scripture, with steps you can take today."
  "03-sacred-calendar|IMG_2001|Never miss<br>a sacred day|Festivals, Ekadashi, eclipses and the days that favour you, for your city."
  "04-find-the-moment|IMG_2002|Find the<br>right moment|Describe what you are planning. Mihira scans the dates for the most supportive windows."
  "05-gurukul|IMG_1999|Learn from<br>the sages|Short lessons retold from the epics, for your words, relationships and choices."
)

for s in $screens; do
  IFS='|' read -r id src head sub <<< "$s"
  cat > $WORK/$id.html <<EOF
<!DOCTYPE html><html><head><meta charset="utf-8"><style>
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:1080px;height:1920px;background:#000;overflow:hidden;
  font-family:-apple-system,"SF Pro Display","Helvetica Neue",sans-serif;-webkit-font-smoothing:antialiased}
.glow{position:absolute;left:50%;top:1150px;width:1300px;height:1100px;transform:translateX(-50%);
  background:radial-gradient(closest-side,rgba(246,168,64,.16),rgba(246,168,64,0) 75%)}
.copy{position:absolute;left:96px;right:96px;top:150px}
h1{color:#fff;font-weight:400;font-size:92px;line-height:1.08;letter-spacing:-1.5px}
p{margin-top:36px;color:#9a9a9a;font-size:40px;line-height:1.42;font-weight:400}
.phone{position:absolute;left:50%;top:640px;width:796px;height:1700px;transform:translateX(-50%);
  border-radius:118px;padding:20px;background:#0b0b0b;
  box-shadow:0 0 0 3px #3a3a3c,0 0 0 6px #8e8e93,0 0 0 8px #2c2c2e,0 40px 120px rgba(0,0,0,.6)}
.screen{width:100%;height:100%;border-radius:98px;overflow:hidden;position:relative;background:#000}
.bar{height:84px;background:#0c0c0c;display:flex;align-items:center;justify-content:space-between;padding:0 64px 0 70px;color:#fff;font-family:Roboto,"Helvetica Neue",sans-serif;font-size:30px;font-weight:500;position:relative}
.cam{position:absolute;left:50%;top:24px;width:36px;height:36px;margin-left:-18px;border-radius:50%;background:#000;box-shadow:inset 0 0 0 3px #1c1c1e}
.icons{display:flex;gap:14px;align-items:center}
.view{position:absolute;top:84px;left:0;right:0;bottom:0;overflow:hidden}
.view img{width:100%;display:block;margin-top:-92px}
.btn{position:absolute;width:8px;border-radius:4px;background:#5a5a5e}
</style></head><body>
<div class="glow"></div>
<div class="copy"><h1>$head</h1><p>$sub</p></div>
<div class="phone">
  <div class="btn" style="left:-14px;top:280px;height:90px"></div>
  <div class="btn" style="left:-14px;top:400px;height:150px"></div>
  <div class="btn" style="right:-14px;top:400px;height:220px"></div>
  <div class="screen"><div class="bar"><span>1:35</span><div class="cam"></div><div class="icons">
<svg width="34" height="28" viewBox="0 0 24 20"><path fill="#fff" d="M12 19.5 0 5.5C3.3 2.4 7.5.5 12 .5s8.7 1.9 12 5L12 19.5z"/></svg>
<svg width="30" height="30" viewBox="0 0 20 20"><path fill="#fff" d="M20 0v20H0z"/></svg>
<svg width="20" height="34" viewBox="0 0 12 22"><rect x="3.5" y="0" width="5" height="2.5" rx="1" fill="#fff"/><rect x="0" y="2" width="12" height="20" rx="2.5" fill="#fff"/></svg>
</div></div><div class="view"><img src="file://$SRC/$src.png"></div></div>
</div>
</body></html>
EOF
  $CHROME --headless --disable-gpu --hide-scrollbars --force-device-scale-factor=1 \
    --allow-file-access-from-files --window-size=1080,1920 \
    --screenshot=$OUT/$id.png file://$WORK/$id.html >/dev/null 2>&1
  echo "$id -> $(sips -g pixelWidth -g pixelHeight $OUT/$id.png | tail -2 | awk '{print $2}' | paste -sd x -)"
done
