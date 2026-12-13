"""Code-native iPhone frame; the source screenshot remains uncropped."""
import re
CSS='''<style>
.iphone-frame{position:relative;flex:none;width:430px;padding:12px;border:3px solid #777779;border-radius:57px;background:#070708;box-shadow:inset 0 0 0 2px #242428,0 22px 45px #0009;isolation:isolate}
.iphone-frame.compact{width:270px;padding:8px;border-width:2px;border-radius:37px}
.iphone-display{position:relative;overflow:hidden;border-radius:42px;background:#080809}
.iphone-frame.compact .iphone-display{border-radius:27px}
.screens .iphone-display img,.screen-detail .iphone-display img{display:block!important;width:100%!important;height:auto!important;max-width:none!important;max-height:none!important;object-fit:contain!important;border:0!important;border-radius:0!important;transform:none!important}
.iphone-island{position:absolute;z-index:2;top:2.0%;left:34%;width:32%;height:3.0%;border-radius:30px;background:#020203;box-shadow:0 0 1px #333}
.iphone-island:after{content:'';position:absolute;right:14%;top:35%;height:30%;aspect-ratio:1;border-radius:50%;background:#10131b;box-shadow:inset 0 0 2px #283444}
.iphone-frame:before{content:'';position:absolute;left:-6px;top:19%;width:4px;height:7%;background:linear-gradient(90deg,#49494d,#95959a);border-radius:3px;box-shadow:0 78px 0 #646468}
.iphone-frame:after{content:'';position:absolute;right:-6px;top:25%;width:4px;height:10%;background:linear-gradient(90deg,#99999d,#454549);border-radius:3px}
.screen-detail{overflow:visible!important;border:0!important;box-shadow:none!important;background:transparent!important;border-radius:0!important}
</style>'''
def frame_screens(html):
 def wrap(match):
  tag=match.group(0)
  if 'Full Mihira' not in tag:return tag
  compact=' compact' if 'max-width:270px' in tag else ''
  return f'<div class="iphone-frame{compact}" aria-label="iPhone displaying the full Mihira app screen"><div class="iphone-display">{tag}<span class="iphone-island" aria-hidden="true"></span></div></div>'
 result=re.sub(r'<img\b[^>]*>',wrap,html)
 return result.replace('</body>',CSS+'</body>') if result!=html else html
