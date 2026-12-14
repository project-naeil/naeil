import zipfile,re
from xml.dom import minidom
src='user_v12.pptx'; dst='../내일의_집_기획안_최종_수정_v13.pptx'; P='ppt/slides/slide6.xml'
z=zipfile.ZipFile(src); x=z.read(P).decode('utf-8'); D=round(30*12700)
def mv(m):
    s=m[0]; i=int(re.search(r'cNvPr id="(\d+)"',s)[1])
    if not 5<=i<=28: return s
    def off(o):
        X,Y=int(o[1]),int(o[2])
        if i==6: X=5074920          # '내일의 집' 제목을 아래 글자 시작선에 맞춤
        if i==25: Y=3950208         # 세 번째 줄만 살짝 내려가 있던 글자
        return f'<a:off x="{X}" y="{Y+D}"/>'
    return re.sub(r'<a:off x="(\d+)" y="(\d+)"/>',off,s,count=1)
x=re.sub(r'<p:(sp|pic|cxnSp)>.*?</p:\1>',mv,x,flags=re.S); minidom.parseString(x.encode('utf-8'))
with zipfile.ZipFile(dst,'w',zipfile.ZIP_DEFLATED) as o:
    for n in z.namelist(): o.writestr(n,x.encode('utf-8') if n==P else z.read(n))
