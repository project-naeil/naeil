import zipfile,re
from xml.dom import minidom
src='now_v13.pptx'; dst='../내일의_집_기획안_최종_수정_v14.pptx'; P='ppt/slides/slide8.xml'
z=zipfile.ZipFile(src); x=z.read(P).decode('utf-8'); E=lambda v:round(v*12700)
G=re.compile(r'<a:off x="(\d+)" y="(\d+)"/><a:ext cx="(\d+)" cy="(\d+)"'); box=None; log=[]
def setg(s,x,y,w,h): return G.sub(f'<a:off x="{x}" y="{y}"/><a:ext cx="{w}" cy="{h}"',s,count=1)
def center(s):
    s=re.sub(r'<a:r>(?:(?!</a:r>).)*?<a:t>[\s\u3000]+</a:t></a:r>','',s,flags=re.S)      # 가운데로 보이게 넣은 공백 제거
    return re.sub(r'<a:pPr marL="0" indent="0"(?: algn="\w+")?>','<a:pPr marL="0" indent="0" algn="ctr">',s)
def f(m):
    global box
    s=m[0]; i,name=re.search(r'cNvPr id="(\d+)" name="(.*?)"',s).groups(); i=int(i)
    if i in (9,10,11): return center(s)                       # 헤더 메뉴 3개
    g=G.search(s)
    if not 17<=i<=92 or not g: return s
    X,Y,W,H=map(int,g.groups())
    if name.startswith(('cat ','menu ')):
        s=center(s)
        if i==46: H+=E(5); s=setg(s,X,Y,W,H)                  # 설명이 두 줄인 칸만 조금 높게
        box=(name,X,Y,W,H); return s
    note='↳' in s; dy=0 if note else E(4) if box[0].startswith('cat') else E(3) if box[4]<E(35) else E(2)
    if note: log.append(i); return center(setg(s,box[1],Y+(E(3) if i==49 else 0),box[3],H)).replace('sz="900"','sz="800"')
    log.append(i); return center(setg(s,box[1]+E(3),Y+dy+(E(3) if i==49 else 0),box[3]-E(6),H))
x=re.sub(r'<p:(sp|pic|cxnSp)>.*?</p:\1>',f,x,flags=re.S); minidom.parseString(x.encode('utf-8')); print(len(log),'texts centered')
with zipfile.ZipFile(dst,'w',zipfile.ZIP_DEFLATED) as o:
    for n in z.namelist(): o.writestr(n,x.encode('utf-8') if n==P else z.read(n))
