"""python3 build.py <module> [keys...]  -> renders POSTS from posts_<x>.py into out/<key>/"""
import sys, importlib, pathlib
from render import render, ROOT
mod = importlib.import_module(sys.argv[1])
keys = sys.argv[2:] or list(mod.POSTS)
for k in keys:
    d = ROOT / "out" / k
    for f in d.glob("*.png"): f.unlink()
    render(mod.POSTS[k], d)
    print("rendered", k, len(mod.POSTS[k]["slides"]))
