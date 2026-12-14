import json,sys
v=json.load(open('chanakya-niti/build/sources.json'))
chs=set(int(a) for a in sys.argv[1:])
for x in v:
    if x['chapter'] in chs: print(f"{x['chapter']}.{x['verse']}", ' / '.join(x['lines']))
