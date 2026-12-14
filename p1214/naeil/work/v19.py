import zipfile,re
from xml.dom import minidom
z=zipfile.ZipFile('s2_v18.pptx'); P='ppt/slides/slide5.xml'; x=z.read(P).decode()
old=re.search(r'<p:graphicFrame>.*?</p:graphicFrame>',x,re.S)[0]; t=old
cols=re.findall(r'<a:gridCol .*?</a:gridCol>',t,re.S); assert len(cols)==4
add=(60000,480000,447552); assert sum(add)==987552
for c,a in zip(cols,add): t=t.replace(c,re.sub(r'w="(\d+)"',lambda m:f'w="{int(m[1])+a}"',c,count=1))
t=t.replace(cols[3],'')
def row(r):
    c=list(re.finditer(r'<a:tc(?: [^>]*)?>.*?</a:tc>',r[0],re.S)); assert len(c)==4; return r[0][:c[3].start()]+r[0][c[3].end():]
t=re.sub(r'<a:tr .*?</a:tr>',row,t,flags=re.S); x=x.replace(old,t); minidom.parseString(x.encode())
with zipfile.ZipFile('../내일의_집_기획안_최종_수정_v19.pptx','w',zipfile.ZIP_DEFLATED) as o:
    for k in z.namelist(): o.writestr(k,x.encode() if k==P else z.read(k))
print(b'x' and zipfile.ZipFile('../내일의_집_기획안_최종_수정_v19.pptx').testzip())
