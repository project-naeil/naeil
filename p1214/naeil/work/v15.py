import zipfile,re,sys
from xml.dom import minidom
NEW='카테고리 하나를 앱 하나로 정리 · 화면(html)은 각 앱의 templates 폴더에 정리 · 공통 틀과 css · js는 static에 정리'
f='../내일의_집_기획안_최종_수정_v%s.pptx'
a,b,s=zipfile.ZipFile('user_v12.pptx'),zipfile.ZipFile('live2_v12.pptx'),zipfile.ZipFile(f%14)
sl=lambda z:sorted(n for n in z.namelist() if re.fullmatch(r'ppt/slides/slide\d+\.xml',n))
norm=lambda t:re.sub(r' (dirty|err)="\d"','',t)
print('live v12 vs saved v12, slides differing:',sl(a)!=sl(b) or [n for n in sl(a) if norm(a.read(n).decode())!=norm(b.read(n).decode())])
txt=lambda q:''.join(re.findall('<a:t>(.*?)</a:t>',q)); hit=[n for n in sl(s) if '카테고리 하나 = 앱' in txt(s.read(n).decode())]; assert len(hit)==1; P=hit[0]; x=s.read(P).decode()
shape=[m[0] for m in re.finditer(r'<p:sp>.*?</p:sp>',x,re.S) if '카테고리 하나 = 앱' in txt(m[0])]; assert len(shape)==1; o=shape[0]
print(P,re.findall('<a:t>(.*?)</a:t>',o),re.findall(r'sz="(\d+)"',o))
k=iter([NEW]); n=re.sub(r'<a:t>.*?</a:t>',lambda m:f'<a:t>{next(k,"")}</a:t>',o)
x=x.replace(o,n); minidom.parseString(x.encode())
with zipfile.ZipFile(f%15,'w',zipfile.ZIP_DEFLATED) as w:
    for q in s.namelist(): w.writestr(q,x.encode() if q==P else s.read(q))
