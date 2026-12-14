import zipfile,re
from xml.dom import minidom
z=zipfile.ZipFile('saved_v23.pptx'); E=lambda v:round(v*12700); new={}
G=re.compile(r'<a:off x="(-?\d+)" y="(-?\d+)"/><a:ext cx="(\d+)" cy="(\d+)"'); SP=re.compile(r'<p:sp>.*?</p:sp>',re.S)
def geo(s,x=None,y=None,w=None,h=None):
    a=[int(v) if q is None else E(q) for v,q in zip(G.search(s).groups(),(x,y,w,h))]; return G.sub('<a:off x="%d" y="%d"/><a:ext cx="%d" cy="%d"'%tuple(a),s,count=1)
ID=lambda s:int(re.search(r'cNvPr id="(\d+)"',s)[1])
# 13쪽 : 쓰는 화면 아래에 HTML 파일명
P='ppt/slides/slide13.xml'; x=z.read(P).decode(); nid=[max(int(v) for v in re.findall(r'cNvPr id="(\d+)"',x))]
F={146:'compare_gu.html · compare_dong_view.html · compare_theme.html',163:'listing.html',180:'match.html'}
def f13(m):
    s=m[0]; i=ID(s)
    if i in (144,161,178): return geo(s,h=52)
    if i in (145,162,179): return geo(s,y=441.5,h=12)
    if i in F:
        v=geo(s,y=454,h=17); nid[0]+=1
        n=geo(s,y=472,h=13,w=251).replace(f'cNvPr id="{i}" name="used screen value"',f'cNvPr id="{nid[0]}" name="used screen html"')
        n=re.sub(r' sz="\d+"',' sz="800"',n); n=re.sub(r' b="1"',' b="0"',n); assert n.count('<a:t>')==1
        return v+re.sub(r'<a:t>.*?</a:t>',f'<a:t>{F[i]}</a:t>',n)
    return s
new[P]=SP.sub(f13,x)
# 14쪽 : 녹색 주석 전부 삭제
P='ppt/slides/slide14.xml'; x=z.read(P).decode(); gone=[]
def f14(m):
    s=m[0]; i=ID(s)
    if 'name="백엔드 주석' in s: gone.append(i); return ''
    if 'name="설명 ' in s: y=int(G.search(s)[2])/12700; return geo(s,y=y+3)
    if i==677: return geo(s,x=717,w=200).replace('algn="l"','algn="r"')
    return s
new[P]=SP.sub(f14,x); assert len(gone)==9
for v in new.values(): minidom.parseString(v.encode())
with zipfile.ZipFile('../내일의_집_기획안_최종_수정_v24.pptx','w',zipfile.ZIP_DEFLATED) as o:
    for n in z.namelist(): o.writestr(n,new[n].encode() if n in new else z.read(n))
