#!/usr/bin/env node
// Builds the Google Play listing images into mobile/assets/playstore/<locale>/images
// (fastlane `supply` layout): phoneScreenshots/*.png (1080x1920), featureGraphic.png (1024x500), icon.png (512x512).
//
//   node scripts/playstore-listing/build.mjs <folder with the raw iPhone screenshots>
//
// The "Mihira" wordmark uses Charmonman, as on the website (web/components/site-nav.tsx).
// Raw screenshots are 1179x2556 iPhone captures, named as in SHOTS below. Copy lives in ./copy.<locale>.json.
// Needs headless Chromium (Playwright's chrome-headless-shell) and macOS for sips + Kohinoor Devanagari.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const HERE = path.dirname(new URL(import.meta.url).pathname);
const MOBILE = path.resolve(HERE, '../..');
const OUT_ROOT = path.join(MOBILE, 'assets/playstore');
const FONTS = path.join(HERE, 'fonts');
const SRC = path.resolve(process.argv[2] ?? '');
if (!process.argv[2] || !fs.existsSync(SRC)) {
  console.error('usage: node build.mjs <folder with raw screenshots>');
  process.exit(1);
}

const CHROME = process.env.CHROME ?? (() => {
  const base = path.join(os.homedir(), 'Library/Caches/ms-playwright');
  const dir = fs.readdirSync(base).filter((d) => d.startsWith('chromium_headless_shell-')).sort().pop();
  return path.join(base, dir, 'chrome-headless-shell-mac-arm64/chrome-headless-shell');
})();

// Screen order on the listing. `src` is the raw screenshot file name (without .png).
const SHOTS = [
  { id: '1-brand', layout: 'brand', src: 'IMG_1998' },
  { id: '2-guidance', src: 'IMG_1998' },
  { id: '3-daily-alignment', src: 'IMG_1997' },
  { id: '4-sacred-calendar', src: 'IMG_2001' },
  { id: '5-find-the-moment', src: 'IMG_2002' },
  { id: '6-gurukul', src: 'IMG_1999' },
];

const logoSvg = fs.readFileSync(path.join(MOBILE, 'assets/logo.svg'), 'utf8').replace(/<\?xml[^>]*>/, '');
const logo = (size) => logoSvg.replace(/<svg([^>]*?)width="\d+"\s+height="\d+"/, `<svg$1width="${size}" height="${size}"`);
const img = (name) => `file://${path.join(SRC, name + '.png')}`;

// ---------- shared pieces ----------
function background(w, h, cx, cy, { rings = 8, gap = 120, start = 260, topFade = true } = {}) {
  const ringEls = Array.from({ length: rings }, (_, i) => `<circle cx="${cx}" cy="${cy}" r="${start + i * gap}"/>`).join('');
  const rays = Array.from({ length: 24 }, (_, i) => {
    const t = (i * 15 * Math.PI) / 180;
    return `<line x1="${cx}" y1="${cy}" x2="${(cx + 2000 * Math.cos(t)).toFixed(0)}" y2="${(cy + 2000 * Math.sin(t)).toFixed(0)}"/>`;
  }).join('');
  const R = start + rings * gap;
  return `<svg class="bg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg"><defs>
 <radialGradient id="g1" cx="${w * 0.15}" cy="${h * 0.125}" r="${Math.max(w, h) * 0.4}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#f6a840" stop-opacity=".22"/><stop offset="1" stop-color="#f6a840" stop-opacity="0"/></radialGradient>
 <radialGradient id="g2" cx="${w * 0.95}" cy="${h * 0.81}" r="${Math.max(w, h) * 0.4}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#2f8f8a" stop-opacity=".20"/><stop offset="1" stop-color="#2f8f8a" stop-opacity="0"/></radialGradient>
 <radialGradient id="g3" cx="${cx}" cy="${cy - h * 0.14}" r="${Math.max(w, h) * 0.32}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#c8743a" stop-opacity=".16"/><stop offset="1" stop-color="#c8743a" stop-opacity="0"/></radialGradient>
 <radialGradient id="fade" cx="${cx}" cy="${cy}" r="${R}" gradientUnits="userSpaceOnUse"><stop offset=".3" stop-color="#fff"/><stop offset="1" stop-color="#000"/></radialGradient>
 <linearGradient id="topfade" x1="0" y1="0" x2="0" y2="1"><stop offset="${topFade ? 0.12 : 0}" stop-color="${topFade ? '#000' : '#fff'}"/><stop offset="${topFade ? 0.42 : 1}" stop-color="#fff"/></linearGradient>
 <mask id="m1"><rect width="${w}" height="${h}" fill="url(#fade)"/></mask>
 <mask id="m2"><rect width="${w}" height="${h}" fill="url(#topfade)"/></mask></defs>
<rect width="${w}" height="${h}" fill="#050505"/>
<rect width="${w}" height="${h}" fill="url(#g1)"/><rect width="${w}" height="${h}" fill="url(#g2)"/><rect width="${w}" height="${h}" fill="url(#g3)"/>
<g mask="url(#m2)"><g mask="url(#m1)">
 <g fill="none" stroke="#f3c27a" stroke-opacity=".28" stroke-width="1.6">${ringEls}</g>
 <g stroke="#f3c27a" stroke-opacity=".13" stroke-width="1.3">${rays}</g>
</g></g></svg>`;
}

// iPhone 17 Pro style frame. Sizes scale from an 800px-wide phone.
function phone(src, { width = 800, height = 1720 } = {}) {
  const k = width / 800;
  const px = (n) => `${(n * k).toFixed(1)}px`;
  const btn = (side, top, h, extra = '') =>
    `<div class="btn ${side}" style="top:${px(top)};height:${px(h)};width:${px(7)};${side === 'l' ? 'left' : 'right'}:${px(-6)};${extra}"></div>`;
  return `<div class="phone" style="width:${px(800)};height:${height}px;border-radius:${px(128)};padding:${px(6)}">
  ${btn('l', 250, 78)}${btn('l', 370, 132)}${btn('l', 530, 132)}${btn('r', 400, 200)}
  ${btn('r', 760, 116, `width:${px(5)};right:${px(-4)};background:linear-gradient(90deg,#2c2c2e,#8e8e93)`)}
  <div class="bezel" style="border-radius:${px(122)};padding:${px(16)}"><div class="screen" style="border-radius:${px(106)}">
    <img src="${img(src)}"><div class="island" style="top:${px(22)};width:${px(236)};height:${px(70)};border-radius:${px(35)}"></div>
  </div></div></div>`;
}

function page(w, h, body, { hi = false } = {}) {
  const f = (fam, wt, file) => `@font-face{font-family:"${fam}";font-weight:${wt};src:url("file://${path.join(FONTS, file)}")}`;
  const head = hi ? '"Kohinoor Devanagari",Jost' : 'Jost';
  const text = hi ? '"Kohinoor Devanagari","Google Sans"' : '"Google Sans"';
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
${f('Jost', 400, 'Jost_400Regular.ttf')}${f('Jost', 500, 'Jost_500Medium.ttf')}
${f('Charmonman', 400, 'Charmonman_400Regular.ttf')}${f('Charmonman', 700, 'Charmonman_700Bold.ttf')}
${f('Google Sans', 400, 'GoogleSans_400Regular.ttf')}${f('Google Sans', 500, 'GoogleSans_500Medium.ttf')}
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:${w}px;height:${h}px;background:#050505;overflow:hidden;-webkit-font-smoothing:antialiased;position:relative}
.bg{position:absolute;inset:0}
.h{font-family:${head};color:#fff;font-weight:500}
.t{font-family:${text};color:#a8a29a;font-weight:400}
.rule{width:64px;height:4px;border-radius:2px;background:linear-gradient(90deg,#f6b04f,#e08a3c)}
.phone{position:absolute;background:linear-gradient(120deg,#5c5c60 0%,#d9d9de 14%,#7a7a7f 30%,#3d3d40 50%,#8e8e93 72%,#e3e3e8 88%,#5c5c60 100%);
  box-shadow:0 50px 140px rgba(0,0,0,.75),0 0 80px rgba(246,168,64,.10)}
.bezel{width:100%;height:100%;background:#000;box-shadow:inset 0 0 0 2px #1a1a1a}
.screen{width:100%;height:100%;overflow:hidden;position:relative;background:#000}
.screen img{width:100%;display:block}
.island{position:absolute;left:50%;transform:translateX(-50%);background:#000}
.btn{position:absolute;background:linear-gradient(90deg,#3d3d40,#bdbdc2,#5c5c60)}
.l{border-radius:4px 0 0 4px}.r{border-radius:0 4px 4px 0}
</style></head><body>${body}</body></html>`;
}

// ---------- layouts ----------
// Screenshots are laid out on a 1080px-wide canvas. Play: 1080x1920. App Store: drawn at 1080x2347 and
// rendered at 1.2222x, which gives the 6.9" iPhone size 1320x2868; the taller canvas shows the whole phone.
const W = 1080;
const TARGETS = {
  play: { h: 1920, scale: 1, phoneTop: 660, phoneH: 1720, brandPhoneTop: 1170 },
  appstore: { h: 2347, scale: 1320 / 1080, phoneTop: 620, phoneH: 1683, brandPhoneTop: 1240, out: [1320, 2868] },
};

function featureShot(shot, c, hi, t) {
  const H = t.h;
  const ph = phone(shot.src, { height: t.phoneH }).replace('style="', `style="left:140px;top:${t.phoneTop}px;`);
  return page(W, H, `${background(W, H, 540, t.phoneTop + 600)}
  <div style="position:absolute;left:96px;right:96px;top:140px">
    <div class="rule" style="margin-bottom:40px"></div>
    <div class="h" style="font-size:${hi ? 86 : 96}px;line-height:${hi ? 1.3 : 1.04};letter-spacing:${hi ? 0 : -1}px">${c.head}</div>
    <div class="t" style="margin-top:34px;font-size:39px;line-height:${hi ? 1.6 : 1.42}">${c.sub}</div>
  </div>${ph}`, { hi });
}

function brandShot(shot, c, hi, t) {
  const H = t.h;
  const pills = c.pills.map((p) => `<span style="padding:16px 30px;border-radius:999px;border:1.5px solid rgba(246,190,110,.35);background:rgba(246,168,64,.08);color:#f3c27a">${p}</span>`).join('');
  const ph = phone('IMG_1997', { height: t.phoneH }).replace('style="', `style="left:140px;top:${t.brandPhoneTop}px;`);
  return page(W, H, `${background(W, H, 540, 470, { rings: 10, gap: 110, start: 230, topFade: false })}
  <div style="position:absolute;left:0;right:0;top:170px;display:flex;flex-direction:column;align-items:center;text-align:center">
    ${logo(300)}
    <div class="h" style="font-family:Charmonman;font-weight:400;color:#F2EAD9;font-size:128px;margin-top:10px;line-height:1.25">Mihira</div>
    <div class="t" style="margin-top:36px;font-size:42px;line-height:${hi ? 1.6 : 1.38};max-width:860px;color:#d6cfc4">${c.sub}</div>
    <div class="t" style="margin-top:52px;display:flex;flex-wrap:wrap;gap:18px;justify-content:center;max-width:900px;font-size:31px;font-weight:500">${pills}</div>
  </div>${ph}`, { hi });
}

function featureGraphic(c, hi) {
  const w = 1024, h = 500;
  const a = phone('IMG_1998', { width: 330, height: 715 }).replace('style="', 'style="left:600px;top:70px;transform:rotate(-8deg);');
  const b = phone('IMG_2001', { width: 300, height: 650 }).replace('style="', 'style="left:800px;top:120px;transform:rotate(7deg);');
  return page(w, h, `${background(w, h, 800, 330, { rings: 7, gap: 70, start: 120, topFade: false })}
  ${b}${a}
  <div style="position:absolute;left:64px;top:0;bottom:0;width:520px;display:flex;flex-direction:column;justify-content:center">
    <div style="display:flex;align-items:center;gap:20px">${logo(92)}<div class="h" style="font-family:Charmonman;font-weight:400;color:#F2EAD9;font-size:70px;line-height:1.25">Mihira</div></div>
    <div class="h" style="margin-top:28px;font-size:${hi ? 36 : 40}px;line-height:${hi ? 1.45 : 1.18};font-weight:500">${c.head}</div>
    <div class="t" style="margin-top:16px;font-size:${hi ? 20 : 22}px;line-height:1.5;max-width:470px">${c.sub}</div>
  </div>`, { hi });
}

// ---------- render ----------
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'playstore-'));
function render(html, out, w, h, scale = 1, exact = null) {
  const file = path.join(work, path.basename(out) + '.html');
  fs.writeFileSync(file, html);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  execFileSync(CHROME, ['--headless', '--disable-gpu', '--hide-scrollbars', `--force-device-scale-factor=${scale}`,
    '--allow-file-access-from-files', '--virtual-time-budget=3000', `--window-size=${w},${h}`,
    `--screenshot=${out}`, `file://${file}`], { stdio: 'ignore' });
  // Scaled renders can land a pixel off; crop to the exact store size.
  if (exact) execFileSync('sips', ['-c', String(exact[1]), String(exact[0]), out], { stdio: 'ignore' });
  // Play wants 24-bit PNG (no alpha); a lossless BMP round trip drops the alpha channel for the feature graphic and screenshots.
  execFileSync('sips', ['-s', 'format', 'bmp', out, '--out', out + '.bmp'], { stdio: 'ignore' });
  execFileSync('sips', ['-s', 'format', 'png', out + '.bmp', '--out', out], { stdio: 'ignore' });
  fs.rmSync(out + '.bmp');
  console.log(path.relative(MOBILE, out));
}

for (const file of fs.readdirSync(HERE).filter((f) => /^copy\..+\.json$/.test(f))) {
  const locale = file.slice(5, -5);
  const copy = JSON.parse(fs.readFileSync(path.join(HERE, file), 'utf8'));
  const hi = locale.startsWith('hi');
  const dir = path.join(OUT_ROOT, locale, 'images');
  fs.rmSync(path.join(dir, 'phoneScreenshots'), { recursive: true, force: true });
  const asDir = path.join(MOBILE, 'assets/appstore/screenshots', locale);
  fs.rmSync(asDir, { recursive: true, force: true });
  for (const shot of SHOTS) {
    const c = copy.screens[shot.id];
    const make = (t) => (shot.layout === 'brand' ? brandShot(shot, c, hi, t) : featureShot(shot, c, hi, t));
    render(make(TARGETS.play), path.join(dir, 'phoneScreenshots', `${shot.id}.png`), W, TARGETS.play.h);
    const a = TARGETS.appstore;
    render(make(a), path.join(asDir, `${shot.id}.png`), W, a.h, a.scale, a.out);
  }
  render(featureGraphic(copy.featureGraphic, hi), path.join(dir, 'featureGraphic.png'), 1024, 500);
  // 512x512 hi-res icon from the app icon.
  execFileSync('sips', ['-z', '512', '512', '-s', 'format', 'png', path.join(MOBILE, 'assets/icon.png'), '--out', path.join(dir, 'icon.png')], { stdio: 'ignore' });
  console.log(path.relative(MOBILE, path.join(dir, 'icon.png')));
}
fs.rmSync(work, { recursive: true, force: true });
