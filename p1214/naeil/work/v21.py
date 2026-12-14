import zipfile,re,sys
from xml.dom import minidom
from xml.sax.saxutils import escape
z=zipfile.ZipFile('s3_v20.pptx'); P='ppt/slides/slide14.xml'; x=z.read(P).decode(); E=lambda v:round(v*12700)
sp={int(re.search(r'cNvPr id="(\d+)"',s)[1]):s for s in re.findall(r'<p:sp>.*?</p:sp>',x,re.S)}
if len(sys.argv)>1: print(sp[607],'\n\n',sp[608],'\n\n',sp[677]); sys.exit()
NOTE=["urls.py의 name='index'를 찾아 주소 '/'로 바꿔 줌",
"context_processors.py가 MENU에서 3개를 골라 넘김",
"@login_required : 로그인 안 했으면 로그인 페이지로",
"Django LoginView가 확인 · 회원은 auth_user 테이블",
"서버가 넘긴 MENU를 반복해 5개 카테고리를 만듦",
"views.py의 index()가 index.html을 만들어 보냄",
"views.py의 listing()이 q를 받아 지도 화면에 넘김",
"예시 숫자 · 실제 시설 수는 지도에서 DB로 조회"]
def run(t,sz,c,b=0): return f'<a:r><a:rPr lang="ko-KR" altLang="en-US" sz="{sz}" b="{b}" dirty="0"><a:solidFill><a:schemeClr val="{c}"/></a:solidFill></a:rPr><a:t>{escape(t)}</a:t></a:r>'
def para(*r): return '<a:p><a:pPr marL="0" indent="0"><a:buNone/></a:pPr>'+''.join(r)+'</a:p>'
def box(i,name,X,Y,W,H,body,fill='<a:noFill/>',geom='rect',ins=0):
    return (f'<p:sp><p:nvSpPr><p:cNvPr id="{i}" name="{name}"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="{E(X)}" y="{E(Y)}"/><a:ext cx="{E(W)}" cy="{E(H)}"/></a:xfrm><a:prstGeom prst="{geom}"><a:avLst/></a:prstGeom>{fill}<a:ln><a:noFill/></a:ln></p:spPr>'
            f'<p:txBody><a:bodyPr wrap="square" lIns="{E(ins)}" tIns="0" rIns="0" bIns="0" anchor="ctr"/><a:lstStyle/>{body}</p:txBody></p:sp>')
pale='<a:solidFill><a:schemeClr val="accent2"/></a:solidFill>'
nid=max(int(v) for v in re.findall(r'cNvPr id="(\d+)"',x))+1
for k in range(8):
    T,D=sp[607+4*k],sp[608+4*k]; Y=149+44*k
    ps=re.findall(r'<a:p>.*?</a:p>',D,re.S); assert len(ps)==2
    desc=re.findall(r'<a:r>.*?</a:r>',ps[0],re.S)
    gap=run('  ',1000,'accent5')
    T2=T.replace('</a:r>','</a:r>'+gap+''.join(desc).replace('sz="1000"','sz="950"').replace('아이콘 버튼 · 마우스를 올리면 이름','마우스를 올리면 이름'),1); assert T.count('<a:r>')==1
    D2=D.replace(ps[0],'')
    D2=re.sub(r'<a:off x="(\d+)" y="\d+"/><a:ext cx="(\d+)" cy="\d+"',lambda m:f'<a:off x="{m[1]}" y="{E(Y+15.3)}"/><a:ext cx="{m[2]}" cy="{E(12)}"',D2,count=1)
    note=box(nid+k,f'백엔드 주석 {k+1}',659,Y+27.3,258,12.7,para(run('# ',900,'accent1',1),run(NOTE[k],900,'tx2')),pale,'rect',5)
    x=x.replace(T,T2).replace(D,D2+note)
L=sp[677]
x=x.replace(L,re.sub(r'<a:off x="\d+" y="(\d+)"/><a:ext cx="\d+"',lambda m:f'<a:off x="{E(659)}" y="{m[1]}"/><a:ext cx="{E(140)}"',L,count=1).replace('algn="r"','algn="l"')
  +box(nid+8,'백엔드 주석 안내',829,133.2,88,13.5,para(run('# ',900,'accent1',1),run('백엔드 기술 설명',900,'tx2')),pale,'rect',5))
minidom.parseString(x.encode())
with zipfile.ZipFile('../내일의_집_기획안_최종_수정_v21.pptx','w',zipfile.ZIP_DEFLATED) as o:
    for q in z.namelist(): o.writestr(q,x.encode() if q==P else z.read(q))
