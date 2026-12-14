import zipfile,re
src='../내일의_집_기획안_최종_수정_v8.pptx'; dst='../내일의_집_기획안_최종_수정_v9.pptx'; P='ppt/slides/slide1.xml'
z=zipfile.ZipFile(src); F={n:z.read(n) for n in z.namelist()}; x=F[P].decode('utf-8')
circ=lambda cx,cy,r:(lambda k:f'M{cx} {cy-r} C{cx+k} {cy-r} {cx+r} {cy-k} {cx+r} {cy} C{cx+r} {cy+k} {cx+k} {cy+r} {cx} {cy+r} C{cx-k} {cy+r} {cx-r} {cy+k} {cx-r} {cy} C{cx-r} {cy-k} {cx-k} {cy-r} {cx} {cy-r} Z')(r*.5523)
ICON={ # 24x24 grid, white outline icons like the rest of the deck
 'safe':'M12 3 C14.4 5.1 17.2 6.1 20 6 C21.6 12.5 18.6 18.6 12 21 C5.4 18.6 2.4 12.5 4 6 C6.8 6.1 9.6 5.1 12 3 Z M8.8 12 L11.1 14.3 L15.3 10',
 'store':'M4.5 10.4 L4.5 20.5 L19.5 20.5 L19.5 10.4 M3 7.5 L5 3.5 L19 3.5 L21 7.5 C21 11.2 15 11.2 15 7.5 C15 11.2 9 11.2 9 7.5 C9 11.2 3 11.2 3 7.5 Z M9.5 20.5 L9.5 15 L14.5 15 L14.5 20.5',
 'won':circ(12,12,9)+' M7.6 8.5 L9.8 15.5 L12 8.5 L14.2 15.5 L16.4 8.5 M6.8 11.8 L17.2 11.8',
 'lipstick':'M7.5 14 L16.5 14 L16.5 21 L7.5 21 Z M9 14 L9 9.5 L15 9.5 L15 14 M10 9.5 L10 5.6 L14 3 L14 9.5 M19.5 4 L19.5 8 M17.5 6 L21.5 6'}
def geom(d):
    out=''
    for c,a in re.findall(r'([MLCZ])([^MLCZ]*)',d):
        n=[round(float(v)*1000) for v in a.split()]; pts=''.join(f'<a:pt x="{n[i]}" y="{n[i+1]}"/>' for i in range(0,len(n),2))
        out+={'M':f'<a:moveTo>{pts}</a:moveTo>','L':f'<a:lnTo>{pts}</a:lnTo>','C':f'<a:cubicBezTo>{pts}</a:cubicBezTo>','Z':'<a:close/>'}[c]
    return f'<a:custGeom><a:avLst/><a:gdLst/><a:ahLst/><a:cxnLst/><a:rect l="0" t="0" r="r" b="b"/><a:pathLst><a:path w="24000" h="24000" fill="none">{out}</a:path></a:pathLst></a:custGeom>'
B=548640; I=347472
CARDS=[ # badge id, number id, title id, question id
 (29,30,31,32,'안전 아이콘','safe','4A7290','안전한 귀갓길','과연 우리 집은 안전할까?'),
 (34,35,36,37,'편의 아이콘','store','4F8A72','편의시설 생활권','필요한 게 다 가까울까?'),
 (11,12,13,14,'실용 아이콘','won','A8843F','실용적인 주거비','이 월세, 적당한 걸까?'),
 (16,17,18,19,'뷰티 아이콘','lipstick','A86A7C','뷰티 라이프','미용실 · 네일샵 가까울까?')]
def sp(i): return next(m for m in re.findall(r'<p:sp>.*?</p:sp>',x,re.S) if f'cNvPr id="{i}" ' in m)
for b,n,t,q,name,ic,col,title,ask in CARDS:
    s=sp(b); assert s.count('schemeClr val="accent1"')==2; x=x.replace(s,s.replace('schemeClr val="accent1"',f'srgbClr val="{col}"'))
    s=sp(n); X,Y=map(int,re.search(r'<a:off x="(\d+)" y="(\d+)"',s).groups()); o=(B-I)//2
    x=x.replace(s,f'<p:sp><p:nvSpPr><p:cNvPr id="{n}" name="{name}" descr="{name}"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="{X+o}" y="{Y+o}"/><a:ext cx="{I}" cy="{I}"/></a:xfrm>{geom(ICON[ic])}<a:noFill/><a:ln w="22225" cap="rnd"><a:solidFill><a:schemeClr val="bg1"/></a:solidFill><a:round/></a:ln></p:spPr><p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:endParaRPr lang="ko-KR" altLang="en-US"/></a:p></p:txBody></p:sp>')
    for k,txt in ((t,title),(q,ask)):
        s=sp(k); assert s.count('<a:t>')==1; x=x.replace(s,re.sub(r'<a:t>.*?</a:t>',f'<a:t>{txt}</a:t>',s))
from xml.dom import minidom; minidom.parseString(x.encode('utf-8')); F[P]=x.encode('utf-8')
with zipfile.ZipFile(dst,'w',zipfile.ZIP_DEFLATED) as o:
    for n,b in F.items(): o.writestr(n,b)
a,b=zipfile.ZipFile(src),zipfile.ZipFile(dst); print('changed:',[n for n in a.namelist() if a.read(n)!=b.read(n)])
