import zipfile,re
from xml.dom import minidom
src='live3_v15.pptx'; dst='../내일의_집_기획안_최종_수정_v16.pptx'; P='ppt/slides/slide12.xml'
z=zipfile.ZipFile(src); x=z.read(P).decode('utf-8'); txt=lambda s:''.join(re.findall('<a:t>(.*?)</a:t>',s))
def tbl(m):
    t=m[0]; g=re.search(r'<a:tblGrid>.*?</a:tblGrid>',t,re.S)[0]
    cols=re.findall(r'<a:gridCol w="\d+"(?:/>|>.*?</a:gridCol>)',g,re.S); w=[int(re.search(r'w="(\d+)"',c)[1]) for c in cols]; assert len(cols)==4
    new=cols[:2]+[cols[2].replace(f'w="{w[2]}"',f'w="{w[2]+w[3]}"',1)]; t=t.replace(g,'<a:tblGrid>'+''.join(new)+'</a:tblGrid>')
    def row(r):
        c=list(re.finditer(r'<a:tc(?: [^>]*)?>.*?</a:tc>',r[0],re.S)); assert len(c)==4 and txt(c[3][0]) in('상태','적용','예정'),txt(r[0])
        return r[0][:c[3].start()]+r[0][c[3].end():]
    return re.sub(r'<a:tr .*?</a:tr>',row,t,flags=re.S)
x,n=re.subn(r'<p:graphicFrame>.*?</p:graphicFrame>',tbl,x,flags=re.S); assert n==2
def sp(m):
    s=m[0]; t=txt(s)
    if t.startswith('* 적용 ='): return ''
    if '(적용 9개' in t:
        k=iter(['10개 영역 · 25개 기술을 어디에 쓰는지 정리함']); return re.sub(r'<a:t>.*?</a:t>',lambda _:f'<a:t>{next(k,"")}</a:t>',s)
    return s
x=re.sub(r'<p:sp>.*?</p:sp>',sp,x,flags=re.S); assert '예정' not in txt(x) and '* 적용' not in txt(x); minidom.parseString(x.encode())
with zipfile.ZipFile(dst,'w',zipfile.ZIP_DEFLATED) as o:
    for n in z.namelist(): o.writestr(n,x.encode() if n==P else z.read(n))
print('ok')
