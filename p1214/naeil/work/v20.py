import zipfile,re
from xml.dom import minidom
z=zipfile.ZipFile('saved_v19.pptx'); P='ppt/slides/slide12.xml'; x=z.read(P).decode()
L,R=re.findall(r'<p:graphicFrame>.*?</p:graphicFrame>',x,re.S)
hs=lambda t:[int(v) for v in re.findall(r'<a:tr h="(\d+)"',t)]
l,r=hs(L),hs(R); H=sum(l); n=len(r)-1; b=(H-r[0])//n; new=[r[0]]+[b]*n; new[-1]+=H-sum(new); k=iter(new)
t=re.sub(r'<a:tr h="\d+"',lambda m:f'<a:tr h="{next(k)}"',R)
ext=lambda s,h:re.sub(r'(<p:xfrm><a:off [^>]*/><a:ext cx="\d+" cy=")\d+',lambda m:m[1]+str(h),s,count=1)
x=x.replace(R,ext(t,H)).replace(L,ext(L,H)); minidom.parseString(x.encode()); print(H,sum(new))
with zipfile.ZipFile('../내일의_집_기획안_최종_수정_v20.pptx','w',zipfile.ZIP_DEFLATED) as o:
    for q in z.namelist(): o.writestr(q,x.encode() if q==P else z.read(q))
