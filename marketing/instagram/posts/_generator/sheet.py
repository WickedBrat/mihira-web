"""python3 sheet.py <key> [<key>...] -> scratchpad/sheet_<key>.png (slides at 360x450)"""
import sys, pathlib
from PIL import Image
SP = pathlib.Path("/tmp/claude-0/-home-claude/b99ee14b-d1d6-5950-9317-2c47cd4affd7/scratchpad")
for k in sys.argv[1:]:
    fs = sorted(pathlib.Path("out", k).glob("*.png"))
    ims = [Image.open(f).convert("RGB").resize((360, 450)) for f in fs]
    c = Image.new("RGB", (360 * len(ims), 450), "white")
    for i, im in enumerate(ims): c.paste(im, (i * 360, 0))
    p = SP / f"sheet_{k}.png"; c.save(p); print(p)
