"""Build the approved calendar direction as reviewable HTML, then install checked JPGs.
Usage: python3 calendar_build.py [--install]
Browser screenshots are rendered separately through the in-app preview.
"""
from pathlib import Path
import sys,re,json,shutil,html,tarfile
from urllib.parse import unquote,urlparse
from collections import Counter
from render import page,screen_uri
from calendar_copy import COPY
from calendar_photography import decorate,prepare_assets,PAIRS,MODES
import posts,posts_a,posts_b,posts_c,posts_d,posts_refined
ROOT=Path(__file__).resolve().parents[4]
QUEUE=ROOT/'marketing/instagram/posts'
OUT=ROOT/'output/instagram-reflect-refinement/calendar'
KEYS=json.loads((Path(__file__).parent/'selected.json').read_text())
ALL={}
for mod in [posts,posts_a,posts_b,posts_c,posts_d]:ALL.update(mod.POSTS)
PALETTES={
 'black':('#0e0e0e','#fff7ed','#d8ccbc','#e1b866','rgba(38,67,153,.65)','rgba(210,159,72,.38)'),
 'indigo':('#171c32','#fff7ed','#d4d9e6','#e6c580','rgba(65,88,160,.42)','rgba(211,163,80,.22)'),
 'umber':('#251e19','#fff7ed','#ddcdb8','#e6bb76','rgba(71,72,104,.34)','rgba(184,119,49,.34)'),
 'gold':('#e9d5ad','#29231d','#514535','#684719','rgba(166,132,72,.16)','rgba(255,245,216,.4)'),
}
SCREEN_MAP={
 'ss_1.png':'2026-12-09/daily-alignment.png',
 'ss_2.png':'2026-12-09/sacred-timing-plan.png',
 'ss_3.png':'2026-12-09/guidance.png',
 'ss_4.png':'2026-12-09/guidance.png',
 'ss_5.png':'2026-12-09/guidance.png',
 'ss_6.png':'2026-12-09/guidance.png',
 'ss_7.png':'2026-12-09/guidance.png',
}
JOST=(Path(__file__).parent/'fonts/jost/Jost-Variable.ttf').as_uri()
def style(palette):
 bg,fg,body,accent,blue,gold=PALETTES[palette]
 return f'''<style>@font-face{{font-family:Jost;src:url("{JOST}");font-weight:100 900}}
 .slide{{--fg:{fg};--body:{body};--muted:{body};--accent:{accent};--stroke:{accent}}}
 .bg-calendar{{background:radial-gradient(ellipse 800px 650px at 100% -5%,{gold},transparent 75%),radial-gradient(ellipse 1000px 900px at -4% 108%,{blue},transparent 75%),{bg}}}
 .copy{{position:absolute;left:96px;right:96px;top:320px;z-index:2;text-align:left}}
 .headline{{font-family:Jost,sans-serif;font-weight:450;line-height:1.13;letter-spacing:-1.5px;color:{fg};margin:0}}
 .support{{font-family:Inter,sans-serif;font-size:35px;line-height:1.5;color:{body};margin-top:46px}}
 .kicker{{position:absolute;left:96px;top:165px;font-size:22px;letter-spacing:.18em;text-transform:uppercase;color:{accent};max-width:880px}}
 .reference{{margin-top:52px;display:grid;gap:0;font-size:36px;line-height:1.4;color:{body}}}
 .reference div{{padding:20px 0;border-top:1px solid {accent}44}}
 .screens{{position:absolute;z-index:2;display:flex;align-items:center;justify-content:center;gap:24px}}
 .screens img{{display:block;width:auto;height:auto;max-height:930px;max-width:430px;object-fit:contain;border:1px solid {accent}55;border-radius:18px}}
 .counter{{font-size:21px}}.cta{{font-size:20px;letter-spacing:.18em}}
 </style>'''
def make_slide(head,body,imgs,idx,total,category,palette,postidx):
 esc=html.escape
 title_size=108 if len(head)<32 else 94 if len(head)<52 else 80
 label=category if idx==1 else f'{category} · {idx:02}'
 s=style(palette)+f'<div class="kicker">{esc(label)}</div>'
 if imgs:
  if len(imgs)==1:
   title_size=76 if len(head)<40 else 66
   s+=f'<div class="copy safe" style="top:365px;right:auto;width:420px"><h1 class="headline" style="font-size:{title_size}px">{esc(head)}</h1><div class="support" style="font-size:31px">{esc(body)}</div></div>'
   s+=f'<div class="screens safe" style="left:564px;top:220px;width:430px"><img src="{screen_uri(imgs[0])}" alt="Full Mihira app screenshot"></div>'
  else:
   s+=f'<div class="copy safe" style="top:245px"><h1 class="headline" style="font-size:74px">{esc(head)}</h1><div class="support" style="font-size:30px;margin-top:22px">{esc(body).replace(";","<br>")}</div></div>'
   s+='<div class="screens safe" style="left:96px;right:96px;top:565px">'+''.join(f'<img style="max-height:570px;max-width:270px" src="{screen_uri(im)}" alt="Full Mihira app screenshot">' for im in imgs)+'</div>'
 else:
  # Reference slides retain short lists instead of becoming walls of prose.
  rows=body.split(';')
  top=275 if len(rows)>2 else (335 if idx==1 else 330)
  if total==1:top=325;title_size=100 if len(head)<65 else 88
  s+=f'<div class="copy safe" style="top:{top}px"><h1 class="headline" style="font-size:{title_size}px">{esc(head)}</h1>'
  if len(rows)>1:
   s+='<div class="reference" style="font-size:'+('32' if len(rows)>4 else '36')+'px">'+''.join(f'<div>{esc(r)}</div>' for r in rows)+'</div>'
  else:s+=f'<div class="support">{esc(body)}</div>'
  s+='</div>'
 return page(s,idx,total,'bg-calendar','',None,end_cta='EXPLORE MIHIRA · LINK IN BIO' if category.startswith('APP') else 'MIHIRA · KEEP EXPLORING')
CAPTION_EDITS = {
 '2026-12-14_what_is_kharmas': [('Swipe for the dates, the reason, and what pauses vs carries on.', 'Swipe for the meaning of Kharmas and what pauses or continues.')],
 '2026-12-16_gita_in_18_weeks': [('Swipe for all 18 weeks, chapter by chapter. Save it and tick them off.', 'Follow the three reading blocks on slide 3, one chapter each week.')],
 '2026-12-17_gita_2_20': [('Swipe for the verse word by word, the context, and a reflection for anyone carrying a loss this season.', 'Swipe for the teaching in brief, three key words, and a reflection on loss.')],
 '2026-12-28_sankalpa_2027': [('Swipe for the difference, the three parts and a fill-in template for 2027.', 'Swipe for a simple way to shape your intention and give it an action today.')],
 '2027-01-01_this_or_that_practice': [('1. Brahma Muhurta or sunset sandhya?', '1. Dawn or sunset?'), ('2. Japa or Tratak?', '2. Japa or quiet sitting?'), ('4. Ekadashi fast or a day of silence?', '4. A moment of prayer or quiet reflection?'), ("Comment your five letters (like A B A A B), then tag the friend you'd do it with. No wrong answers, only the one you'll keep. 👇", "Choose one practice to return to this week.")],
}
def edited_caption(key):
 text=(QUEUE/key/'caption.md').read_text()
 for old,new in CAPTION_EDITS.get(key,[]):text=text.replace(old,new)
 return text

def build():
 OUT.mkdir(parents=True,exist_ok=True);(OUT/'assets').mkdir(exist_ok=True)
 prepare_assets(OUT)
 manifest=[]
 rhythm=['black','black','indigo','black','gold','black','umber','black','indigo','black','gold','umber']
 for pi,key in enumerate(KEYS):
  orig=ALL[key];slug=key[11:];total=len(orig['slides']);folder=OUT/key;folder.mkdir(exist_ok=True)
  cap=edited_caption(key)
  category='APP · MIHIRA' if 'Type: product' in cap else 'LEARN · MIHIRA'
  palette='black' if key==posts_refined.KEY else rhythm[pi%len(rhythm)]
  if key==posts_refined.KEY:
   content=[]
   for i,sl in enumerate(orig['slides'],1):
    # The approved prototype is retained, with the same background on every slide.
    content.append(page(sl['html']+style(palette),i,total,'bg-calendar','',None,end_cta=orig['end_cta']))
   title='Before you check your notifications.'
  else:
   entries=COPY[slug].splitlines();assert len(entries)==total,(key,len(entries),total)
   content=[]
   for i,(line,sl) in enumerate(zip(entries,orig['slides']),1):
    head,body=line.split('|',1)
    imgs=re.findall(r'src="[^"]*/([^/\"]+\.png)"',sl['html'])
    if i==total and category.startswith('APP') and not imgs:
     imgs=['ss_2.png' if any(x in slug for x in ['timing','muhurat','kharmas','rahu','ekadashi_week']) else 'ss_5.png' if 'guidance' in slug or 'what_brings' in slug else 'ss_1.png']
    if slug in ('daily_new_year_habit','first_morning_2027'):imgs=[x for x in imgs if x!='ss_6.png']
    imgs=list(dict.fromkeys(SCREEN_MAP.get(x,x) for x in imgs))
    content.append(make_slide(head,body,imgs,i,total,category,palette,pi))
   title=entries[0].split('|')[0]
  def localize(m):
   src=Path(unquote(urlparse(m.group(0)).path))
   if src.name in SCREEN_MAP:src=ROOT/'screens'/SCREEN_MAP[src.name]
   dest=OUT/'assets'/('current-'+src.name if '2026-12-09' in str(src) else src.name)
   if not dest.exists() or src.stat().st_mtime>dest.stat().st_mtime:shutil.copy2(src,dest)
   return '../assets/'+dest.name
  for i,h in enumerate(content,1):(folder/f'{i:02}.html').write_text(re.sub(r'''file:///[^\s'"<>\)]+''',localize,decorate(h,pi,i)))
  manifest.append({'key':key,'title':title,'count':total,'palette':palette,'category':category,'photography':PAIRS[pi],'cover_composition':MODES[pi%len(MODES)]})
  cards=''.join(f'<a href="{i:02}.jpg"><img src="{i:02}.jpg" alt="Slide {i}"></a>' for i in range(1,total+1))
  (folder/'index.html').write_text(f'<meta charset="utf-8"><title>{html.escape(title)}</title><style>body{{background:#111;color:#faf7f2;font:18px sans-serif;padding:30px}}main{{display:flex;flex-wrap:wrap;gap:20px}}img{{width:330px}}pre{{white-space:pre-wrap;max-width:900px;line-height:1.6}}a{{color:#e6bb76}}</style><a href="../index.html">← Calendar</a><h1>{html.escape(title)}</h1><main>{cards}</main><h2>Caption</h2><pre>{html.escape(cap)}</pre>')
 (OUT/'manifest.json').write_text(json.dumps(manifest,indent=2))
 cards=''.join(f'<a href="{m["key"]}/index.html"><img loading="lazy" src="{m["key"]}/01.jpg"><span>{m["key"][:10]} · {m["count"]} slides<br>{html.escape(m["title"])}</span></a>' for m in manifest)
 (OUT/'index.html').write_text('<meta charset="utf-8"><title>Mihira · Calendar review</title><style>@font-face{font-family:Jost;src:url(assets/Jost-Variable.ttf)}body{margin:0;padding:42px;background:#111;color:#faf7f2;font:18px Jost,sans-serif}h1{font-size:44px;font-weight:450}main{display:grid;grid-template-columns:repeat(3,1fr);gap:22px;max-width:1250px;margin:auto}a{color:inherit;text-decoration:none}img{width:100%;display:block}span{display:block;padding:12px 0 24px}header{max-width:1250px;margin:0 auto 35px}@media(max-width:650px){main{grid-template-columns:repeat(2,1fr)}body{padding:18px}}</style><header><h1>Mihira · The calendar</h1><p>52 posts · 227 slides · App-style clay artwork and photography, varied compositions</p><p>Choose a cover to view its full carousel. <a href="photo-credits.md">Photo sources</a></p></header><main>'+cards+'</main>')
 feed=''.join(f'<img src="{m["key"]}/01.jpg">' for m in manifest[:12])
 (OUT/'feed.html').write_text('<meta charset="utf-8"><style>body{margin:0;padding:24px;background:#111;color:#faf7f2;font:22px sans-serif;width:1032px;box-sizing:border-box}h1{font-size:28px;font-weight:400;margin:0 0 20px}main{display:grid;grid-template-columns:repeat(3,1fr);gap:9px}img{width:100%;display:block}</style><h1>Mihira · Calendar cover preview</h1><main>'+feed+'</main>')
 print(len(manifest),'posts',sum(m['count'] for m in manifest),'slides',dict(Counter(m['palette'] for m in manifest)))
 if '--install' in sys.argv:
  validation=json.loads((OUT/'checks.json').read_text())
  assert len(validation)==227 and all(not c['issues'] for c in validation)
  backup=OUT/'before-calendar-refresh.tar.gz'
  if not backup.exists():
   with tarfile.open(backup,'w:gz') as tar:
    for key in KEYS:tar.add(QUEUE/key,arcname=key)
  for m in manifest:
   dest=QUEUE/m['key']
   old_images=[f for f in dest.iterdir() if f.suffix.lower() in ('.png','.jpg','.jpeg')]
   assert len(old_images)==m['count'],m['key']
   if m['key'] in CAPTION_EDITS:(dest/'caption.md').write_text(edited_caption(m['key']))
   for i in range(1,m['count']+1):shutil.copy2(OUT/m['key']/f'{i:02}.jpg',dest/f'{i:02}.jpg')
   for old in old_images:
    if old.suffix.lower()!='.jpg':old.unlink()
   (dest/'brief.md').write_text(f'# {m["title"]}\n\nType: {m["category"]}\nSlides: {m["count"]} (preserved)\nPalette: {m["palette"]}; topic-specific photography and app-style clay artwork with varied compositions.\n\nJost headings, Google Sans body, official Mihira logo and wordmark. Concise copy; full updated screenshots in iPhone frames at natural aspect ratio where used. Longer explanations remain in caption.md.\n\nSource: `_generator/calendar_copy.py` and `_generator/calendar_build.py`.\n')
  print('Installed 227 validated slides. Schedule retained; five caption references aligned to revised slides.')
if __name__=='__main__':build()
