import swisseph as swe, datetime as dt
swe.set_sid_mode(swe.SIDM_LAHIRI)
IST=dt.timezone(dt.timedelta(hours=5,minutes=30))
TITHI=["Pratipada","Dwitiya","Tritiya","Chaturthi","Panchami","Shashthi","Saptami","Ashtami","Navami","Dashami","Ekadashi","Dwadashi","Trayodashi","Chaturdashi"]
def tname(i): # i 0..29
    if i==14: return "Purnima"
    if i==29: return "Amavasya"
    return ("Shukla " if i<15 else "Krishna ")+TITHI[i%15]
NAK=["Ashwini","Bharani","Krittika","Rohini","Mrigashira","Ardra","Punarvasu","Pushya","Ashlesha","Magha","Purva Phalguni","Uttara Phalguni","Hasta","Chitra","Swati","Vishakha","Anuradha","Jyeshtha","Mula","Purva Ashadha","Uttara Ashadha","Shravana","Dhanishta","Shatabhisha","Purva Bhadrapada","Uttara Bhadrapada","Revati"]
RASHI=["Mesha","Vrishabha","Mithuna","Karka","Simha","Kanya","Tula","Vrishchika","Dhanu","Makara","Kumbha","Meena"]
def lon(jd,p,sid=False):
    f=swe.FLG_SWIEPH|(swe.FLG_SIDEREAL if sid else 0)
    return swe.calc_ut(jd,p,f)[0][0]
def elong(jd): return (lon(jd,swe.MOON)-lon(jd,swe.SUN))%360
def jd2ist(jd):
    y,m,d,h=swe.revjul(jd); return (dt.datetime(y,m,d,tzinfo=dt.timezone.utc)+dt.timedelta(hours=h)).astimezone(IST)
def sunrise(date,lat=28.6139,lng=77.209):
    jd=swe.julday(date.year,date.month,date.day,0)-5.5/24
    r=swe.rise_trans(jd,swe.SUN,swe.CALC_RISE|swe.BIT_DISC_CENTER,(lng,lat,0))
    return r[1][0]
def find_cross(f,jd0,jd1,target):
    # f increasing angle mod 360; bisection on crossing target
    a,b=jd0,jd1
    for _ in range(50):
        m=(a+b)/2
        if (f(m)-target)%360<180: b=m
        else: a=m
    return b
# tithi transitions between Dec 1 and Jan 20
jd=swe.julday(2026,12,1,0); end=swe.julday(2027,1,20,0)
print("TITHI STARTS (IST):")
while jd<end:
    i=int(elong(jd)//12); nxt=((i+1)%30)*12
    t=find_cross(elong,jd,jd+1.3,nxt)
    print(f"  {tname((i+1)%30):24s} starts {jd2ist(t):%a %d %b %H:%M}")
    jd=t+0.01
print("SANKRANTI:")
jd=swe.julday(2026,12,1,0)
while jd<end:
    s=lon(jd,swe.SUN,True); i=int(s//30); t=find_cross(lambda x:lon(x,swe.SUN,True),jd,jd+32,((i+1)%12)*30)
    if t<end: print(f"  Sun enters {RASHI[(i+1)%12]} {jd2ist(t):%a %d %b %Y %H:%M}")
    jd=t+0.5
print("DAILY at New Delhi sunrise:")
d=dt.date(2026,12,4)
while d<=dt.date(2027,1,16):
    sr=sunrise(d); e=elong(sr); n=lon(sr,swe.MOON,True)
    print(f"  {d:%a %d %b}  sunrise {jd2ist(sr):%H:%M}  {tname(int(e//12)):22s} nak {NAK[int(n//(360/27))]:18s} moon {RASHI[int(n//30)]}")
    d+=dt.timedelta(1)
