"""Topic-specific, licensed real photography and varied compositions.
Sources and license records: backgrounds/sources.json. No generated imagery.
"""
from pathlib import Path
import re,shutil,json
from iphone_frame import frame_screens
# Primary and secondary image choices, in calendar order.
PAIRS=[
('diya','temple'),('moon','moon_horizon'),('journal','notebook'),('moon','dawn'),
('dawn','horizon'),('tea','sunrise'),('moon_horizon','moon'),('forest','journal'),
('temple','diya'),('notebook','temple'),('desk','tea'),('rain','notebook'),
('horizon','dawn'),('journal','temple'),('candle','horizon'),('road','dawn'),
('rain_green','rain'),('notebook','forest'),('diya','temple'),('temple','journal'),
('temple','diya'),('tea','journal'),('flame','candle'),('rain','forest'),
('road','notebook'),('dawn','horizon'),('forest','roots'),('temple','notebook'),
('rain_green','forest'),('tea','diya'),('temple','horizon'),('roots','temple'),
('horizon','dawn'),('notebook','moon'),('moon','horizon'),('journal','candle'),
('notebook','dawn'),('journal','forest'),('desk','temple'),('moon_horizon','road'),
('dawn','diya'),('tea','horizon'),('candle','notebook'),('temple','dawn'),
('forest','journal'),('sunrise','tea'),('diya','forest'),('journal','horizon'),
('moon','horizon'),('notebook','diya'),('dawn','horizon'),('temple','notebook')]
CLAY_OVERRIDES={
0:('clay_diya','temple'),1:('clay_moon','moon'),2:('clay_journal','notebook'),
5:('clay_journal','sunrise'),6:('clay_moon','moon_horizon'),12:('app_winter','dawn'),
13:('app_gita','clay_journal'),14:('app_gita','candle'),17:('clay_journal','forest'),
18:('app_vishnu','clay_diya'),19:('clay_journal','app_gita'),20:('app_gita','clay_diya'),
22:('clay_diya','flame'),28:('app_gita','forest'),29:('app_winter','tea'),
30:('clay_diya','temple'),32:('clay_moon','dawn'),33:('clay_moon','notebook'),
35:('app_newyear','journal'),36:('clay_journal','dawn'),40:('clay_diya','dawn'),
41:('clay_journal','horizon'),42:('clay_journal','candle'),45:('app_winter','tea'),
46:('app_vishnu','clay_diya'),47:('clay_journal','horizon'),48:('clay_moon','horizon'),
49:('clay_diya','notebook'),50:('app_winter','horizon')}
for pi,pair in CLAY_OVERRIDES.items():PAIRS[pi]=pair
MODES=['full','bottom','split','full','bottom','light','full','split','full','light','light','full','bottom','split','full','bottom']
def photo_spec(pi,idx,html):
 primary,secondary=PAIRS[pi]
 image=primary if idx==1 or idx%2 else secondary
 mode=MODES[pi%len(MODES)] if idx==1 else 'quiet'
 if idx==1 and image.startswith('app_'):mode='bottom'
 if idx==1 and image.startswith('clay_'):mode='full'
 if pi==2 and idx==1:mode='quiet'
 if 'class="screens safe"' in html or 'class="screen-detail"' in html:mode='product'
 elif 'class="reference"' in html:mode='reference'
 return image,mode

def decorate(html,pi,idx):
 image,mode=photo_spec(pi,idx,html)
 base='#101010'
 common='''
 .bg-calendar{display:none!important}
 .slide{--fg:#fff7ed;--body:#ece4d6;--muted:#d4c6b3;--accent:#f0cd8a;background:#101010!important}
 .headline,.title{color:#fff7ed!important}.support,.reference,.body{color:#ece4d6!important}
 .kicker,.eyebrow{color:#f0cd8a!important;z-index:3}.counter{color:#d4c6b3!important}
 .photo-bg{position:absolute;inset:0;width:1080px;height:1350px;object-fit:cover;object-position:center;z-index:0}
 .photo-shade{position:absolute;inset:0;z-index:1;pointer-events:none}
 .footer{z-index:4}.footer .brand span,.footer .cta{color:#fff7ed!important}
 .reference div{border-color:#e0c79e44!important}.copy,.safe{z-index:3}
 '''
 if mode=='full':
  css='.photo-shade{background:linear-gradient(180deg,rgba(0,0,0,.72),rgba(0,0,0,.55) 44%,rgba(0,0,0,.10) 72%,rgba(0,0,0,.75))}.copy{top:290px!important}.support{margin-top:32px}.headline{font-size:104px!important}'
 elif mode=='bottom':
  css='.photo-shade{background:linear-gradient(180deg,rgba(0,0,0,.4),rgba(0,0,0,.05) 30%,rgba(0,0,0,.85) 64%,#101010 100%)}.copy{top:760px!important}.headline{font-size:84px!important}.support{font-size:32px;margin-top:25px}.kicker{top:670px}'
 elif mode in ('split','light'):
  css='.photo-bg{top:760px;height:590px;object-position:center 60%}.photo-shade{background:linear-gradient(180deg,#101010 0%,#101010 54%,transparent 64%,transparent 85%,rgba(0,0,0,.85))}.copy{top:245px!important}.headline{font-size:88px!important}.support{font-size:33px;margin-top:30px}'
  if mode=='light':
   common=common.replace('background:#101010!important','background:#e9dfca!important')
   css=css.replace('#101010','#e9dfca')+'.headline{color:#29231d!important}.support{color:#514535!important}.kicker{color:#74501f!important}.counter{color:#514535!important}'
 elif mode=='reference':
  css='.photo-bg{opacity:.35;object-position:70% center}.photo-shade{background:linear-gradient(90deg,rgba(12,14,18,.94) 5%,rgba(12,14,18,.86) 65%,rgba(12,14,18,.2))}'
 elif mode=='product':
  css='.photo-bg{opacity:.42}.photo-shade{background:linear-gradient(90deg,rgba(10,12,16,.92),rgba(10,12,16,.6)),linear-gradient(0deg,#101010,transparent 30%)}'
 else:
  css='.photo-shade{background:linear-gradient(180deg,rgba(0,0,0,.8),rgba(0,0,0,.72) 50%,rgba(0,0,0,.26) 80%,rgba(0,0,0,.8))}'
 # Images are content-visible DOM elements so render validation also checks loading.
 suffix=next(p.suffix for p in (Path(__file__).parent/'backgrounds').glob(image+'.*') if p.suffix in ('.jpg','.png','.webp'))
 layers=f'<img class="photo-bg" src="../assets/photo_{image}{suffix}" alt=""><div class="photo-shade"></div>'
 html=html.replace('<div class="bg bg-calendar"></div>',layers)
 return frame_screens(html.replace('</body>',f'<style>{common}{css}</style></body>'))

def prepare_assets(out):
 source=Path(__file__).parent/'backgrounds'
 for f in source.iterdir():
  if f.suffix in ('.jpg','.png','.webp'):shutil.copy2(f,out/'assets'/('photo_'+f.name))
 items=json.loads((source/'sources.json').read_text())
 lines=['# Background photography','', 'Real photographs sourced under the [Unsplash License](https://unsplash.com/license). Original photos are stored locally; crops, overlays and text are composed in HTML/CSS.','']
 for x in items:lines.append(f'- **{x["name"]}** — [{x["title"]}]({x["source_page"]})')
 lines+=['','## App-style generated artwork','', 'Seven clay-style images supplement the photographs: four reused from Mihira’s December app artwork and three new backgrounds created with the built-in image generation tool. Sources and prompts: `_generator/backgrounds/clay-sources.json` and `clay-prompts.md`.']
 (out/'photo-credits.md').write_text('\n'.join(lines)+'\n')
