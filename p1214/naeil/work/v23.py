import zipfile,re
from xml.dom import minidom
b=zipfile.ZipFile('new_v19.pptx'); old=zipfile.ZipFile('saved_v19.pptx'); v=zipfile.ZipFile('../내일의_집_기획안_최종_수정_v22.pptx')
N=lambda i:f'ppt/slides/slide{i}.xml'; R=lambda i:f'ppt/slides/_rels/slide{i}.xml.rels'
def sig(z,i): return [(re.search(r'name="(.*?)"',m[0])[1],re.findall(r'<a:(?:off|ext) [^>]*\d"/>',m[0]),re.findall('<a:t>(.*?)</a:t>',m[0])) for m in re.finditer(r'<p:(sp|pic|cxnSp|graphicFrame)>.*?</p:\1>',z.read(N(i)).decode(),re.S) if 'Slide Number' not in m[0]]
rel=lambda z,i:{re.search(r' Id="(.*?)"',e)[1]:re.search(r'relationships/(\w+)"',e)[1] for e in re.findall(r'<Relationship [^>]*>',z.read(R(i)).decode())}
new={}
for dst,src in ((12,12),(14,14),(15,17),(19,21)):
    print(dst,'user changed this page:',sig(b,dst)!=sig(old,src),rel(b,dst),rel(v,src))
    x=v.read(N(src)).decode()
    used=set(re.findall(r'r:(?:id|embed|link)="(\w+)"',x)); assert used<=set(rel(b,dst)),used
    x=re.sub(r'(<a:fld [^>]*type="slidenum".*?<a:t>)\d+(</a:t>)',lambda m:f'{m[1]}{dst}{m[2]}',x,flags=re.S); minidom.parseString(x.encode()); new[N(dst)]=x.encode()
with zipfile.ZipFile('../내일의_집_기획안_최종_수정_v23.pptx','w',zipfile.ZIP_DEFLATED) as o:
    for n in b.namelist(): o.writestr(n,new.get(n) or b.read(n))
c=zipfile.ZipFile('../내일의_집_기획안_최종_수정_v23.pptx'); print(c.testzip(),[n for n in b.namelist() if b.read(n)!=c.read(n)])
t=' '.join(''.join(re.findall('<a:t>(.*?)</a:t>',c.read(N(i)).decode())) for i in range(1,22)); print('refs to deleted pages:',re.findall(r'.{15}(?:프론트엔드 메인|백엔드 메인).{10}',t))
