import zipfile,re
from xml.dom import minidom
z=zipfile.ZipFile('saved_v17.pptx'); P='ppt/slides/slide3.xml'; x=z.read(P).decode(); n=[]
ids=set(range(27,39))|set(range(40,46)); D=round((203.0-180.0)*12700)   # 위 여백을 좌우 여백(21.6pt)과 같게
def f(m):
    i=int(re.search(r'cNvPr id="(\d+)"',m[0])[1])
    if i not in ids: return m[0]
    n.append(i); return re.sub(r'<a:off x="(\d+)" y="(\d+)"/>',lambda o:f'<a:off x="{o[1]}" y="{int(o[2])-D}"/>',m[0],count=1)
x=re.sub(r'<p:sp>.*?</p:sp>',f,x,flags=re.S); assert len(n)==18; minidom.parseString(x.encode())
with zipfile.ZipFile('../내일의_집_기획안_최종_수정_v18.pptx','w',zipfile.ZIP_DEFLATED) as o:
    for k in z.namelist(): o.writestr(k,x.encode() if k==P else z.read(k))
