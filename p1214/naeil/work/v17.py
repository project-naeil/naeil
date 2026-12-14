import zipfile,re
from xml.dom import minidom
src='live4_v16.pptx'; dst='../내일의_집_기획안_최종_수정_v17.pptx'
z=zipfile.ZipFile(src); E=lambda v:round(v*12700)
G=re.compile(r'<a:off x="(-?\d+)" y="(-?\d+)"/><a:ext cx="(\d+)" cy="(\d+)"')
txt=lambda s:''.join(re.findall('<a:t>(.*?)</a:t>',s))
def geo(s,x=None,y=None,w=None,h=None):
    o=[int(v) for v in G.search(s).groups()]; n=[a if b is None else E(b) for a,b in zip(o,(x,y,w,h))]
    return G.sub('<a:off x="%d" y="%d"/><a:ext cx="%d" cy="%d"'%tuple(n),s,count=1)
def each(x,f): return re.sub(r'<p:(sp|pic|cxnSp)>.*?</p:\1>',lambda m:f(int(re.search(r'cNvPr id="(\d+)"',m[0])[1]),m[0]),x,flags=re.S)
# --- 8쪽 : 헤더 항목을 아래 카테고리 칸과 같은 중앙선으로
P8='ppt/slides/slide8.xml'; x8=z.read(P8).decode()
cat={}
def scan(i,s):
    if 'name="cat ' in s: a=[int(v) for v in G.search(s).groups()]; cat[len(cat)+1]=(a[0]/12700,a[2]/12700)
    return s
each(x8,scan); assert len(cat)==6; C={k:a+w/2 for k,(a,w) in cat.items()}
def h8(i,s):
    if i==6: return geo(s,x=C[1]-41)
    if i==7: return geo(s,x=C[1]-16.5,w=62)
    if i==8: return geo(s,x=C[1]+50,w=24)
    if i in(9,10,11): return geo(s,x=C[i-7]-63)            # 맞춤매물→2칸, 구별비교→3칸, 동네궁합테스트→4칸
    L=cat[5][0]
    if i==12: return geo(s,x=L+1,y=160.9,w=18,h=18)
    if i==13: return geo(s,x=L+25,y=160.9,w=18,h=18)
    if i==14: return geo(s,x=L+50,w=95)
    if i==15: return geo(s,x=C[6]-17.3)
    if i==16: return geo(s,x=C[6]-10.1)
    return s
x8=each(x8,h8)
# --- 22쪽 : 상태 칸 삭제, 남은 자리만큼 작업 · 담당 칸 넓힘
P22='ppt/slides/slide22.xml'; x22=z.read(P22).decode(); gone=[]
def h22(i,s):
    a=G.search(s); X,Y,W,H=[round(int(v)/12700,1) for v in a.groups()] if a else (0,)*4; t=txt(s)
    if (X==464.4 and t=='상태') or X==461.5: gone.append((i,t)); return ''
    if X==360.0 and Y>=147: return geo(s,x=392,w=112)
    if X==118.8 and Y>=147: return geo(s,w=266)
    return s
x22=each(x22,h22); print(len(gone),'removed',[t for _,t in gone if t]); assert len(gone)==27
new={P8:x8,P22:x22}
for v in new.values(): minidom.parseString(v.encode())
with zipfile.ZipFile(dst,'w',zipfile.ZIP_DEFLATED) as o:
    for n in z.namelist(): o.writestr(n,new[n].encode() if n in new else z.read(n))
