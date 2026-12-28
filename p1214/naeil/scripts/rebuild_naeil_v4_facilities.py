from pathlib import Path
import sqlite3,numpy as np,json
import sys
js=Path(__file__).resolve().parent.parent/'static'/'naeil-v4'/'project.js'
db=sqlite3.connect('file:'+Path(sys.argv[1]).resolve().as_posix()+'?mode=ro',uri=True)
data=json.loads(js.read_text(encoding='utf-8').removeprefix('const project=').strip().rstrip(';'))
rows=db.execute("select kind,lat,lng,qty from find_facility").fetchall()
keys=['cctv','lamp','police','conv','pharmacy','laundry','cafe','hair']
k,lat,lng,qty=zip(*rows)
lat,lng=np.radians(lat),np.radians(lng)
ki=np.array([keys.index(x) for x in k]);q=np.array(qty)
def stats(h,radii):
 if h['sido']!='서울':return
 a,b=np.radians([h['lat'],h['lng']])
 mask=(np.abs(lat-a)<.00034)&(np.abs(lng-b)<.00041)
 u,v=lat[mask],lng[mask]
 m=np.rint(12742000*np.arcsin(np.sqrt(np.sin((a-u)/2)**2+np.cos(a)*np.cos(u)*np.sin((b-v)/2)**2)))
 h['fs']={r:np.bincount(ki[mask][m<=r],weights=q[mask][m<=r],minlength=8).astype(int).tolist() for r in radii}
 if len(radii)>1:h['near']=[int(min(m[ki[mask]==i],default=9999))for i in range(8)]
for h in data['listings']:stats(h,[300,500,1000])
for h in data['dongs']:stats(h,[500])
print(data['listings'][0],len(rows))
js.write_text('const project='+json.dumps(data,separators=(',',':'),ensure_ascii=False)+';\n', encoding='utf-8')
