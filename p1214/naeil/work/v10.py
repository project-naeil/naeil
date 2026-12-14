import zipfile,re
from xml.dom import minidom
src='../내일의_집_기획안_최종_수정_v9.pptx'; dst='../내일의_집_기획안_최종_수정_v10.pptx'
z=zipfile.ZipFile(src); F={n:z.read(n) for n in z.namelist()}
g=lambda n:F[n].decode('utf-8')
def put(n,s): minidom.parseString(s.encode('utf-8')); F[n]=s.encode('utf-8')
E=lambda v:round(v*12700); nid=100
def ident(name,tb=False):
    global nid; nid+=1
    return f'<p:nvSpPr><p:cNvPr id="{nid}" name="{name}"/><p:cNvSpPr{" txBox=%s1%s"%(chr(34),chr(34)) if tb else ""}/><p:nvPr/></p:nvSpPr>'
xf=lambda x,y,w,h:f'<a:xfrm><a:off x="{E(x)}" y="{E(y)}"/><a:ext cx="{E(w)}" cy="{E(h)}"/></a:xfrm>'
def box(name,x,y,w,h,col,r=8): return f'<p:sp>{ident(name)}<p:spPr>{xf(x,y,w,h)}<a:prstGeom prst="roundRect"><a:avLst><a:gd name="adj" fmla="val {round(r/min(w,h)*100000)}"/></a:avLst></a:prstGeom><a:solidFill><a:schemeClr val="{col}"/></a:solidFill><a:ln><a:noFill/></a:ln></p:spPr><p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:endParaRPr lang="ko-KR" altLang="en-US"/></a:p></p:txBody></p:sp>'
def text(name,x,y,w,h,t,sz,col,b=False,al='l',wrap='square'): return f'<p:sp>{ident(name,True)}<p:spPr>{xf(x,y,w,h)}<a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/><a:ln/></p:spPr><p:txBody><a:bodyPr wrap="{wrap}" lIns="0" tIns="0" rIns="0" bIns="0" rtlCol="0" anchor="ctr"/><a:lstStyle/><a:p><a:pPr marL="0" indent="0" algn="{al}"><a:buNone/></a:pPr><a:r><a:rPr lang="ko-KR" sz="{round(sz*100)}"{" b=%s1%s"%(chr(34),chr(34)) if b else ""} dirty="0"><a:solidFill><a:schemeClr val="{col}"/></a:solidFill></a:rPr><a:t>{t}</a:t></a:r></a:p></p:txBody></p:sp>'
S='ppt/slides/slide13.xml'; x=g(S)
el={int(re.search(r'cNvPr id="(\d+)"',m[0])[1]):m[0] for m in re.finditer(r'<p:(sp|pic)>.*?</p:\1>',x,re.S)}
out=el[2]+el[3]+el[4].replace('데이터 분석은 동네 점수화 · 적정 월세 예측 · 비슷한 동네 찾기 3가지에 적용함','5단계로 분석하고, 결과는 동네 점수화 · 적정 월세 예측 · 비슷한 동네 찾기 3가지에 적용함')
# --- top: 5 steps ---
STEPS=[('수집','requests · Selenium · BeautifulSoup','공공데이터 + 웹스크래핑'),('전처리','pandas','좌표 정리 · 동 단위 집계'),('탐색','Matplotlib · Seaborn','분포 · 상관관계 확인'),('모델','scikit-learn','학습 · 튜닝 · MAE 평가'),('반영','joblib · Django','점수 · 예측을 화면에')]
Y=150
for i,(t,tool,d) in enumerate(STEPS):
    X=43.2+177.3*i; last=i==4
    out+=box(f'step {i+1}',X,Y,164,102,'tx2' if last else 'bg2')
    out+=text(f'step {i+1} title',X+14,Y+9,80,24,t,16,'bg1' if last else 'tx1',True)
    out+=text(f'step {i+1} no',X+94,Y+9,56,24,f'Step 0{i+1}',10,'accent2' if last else 'accent1',True,'r')
    out+=text(f'step {i+1} tool',X+14,Y+38,138,28,tool,10,'accent2' if last else 'tx2',True)
    out+=text(f'step {i+1} desc',X+14,Y+73,140,18,d,10.5,'bg1' if last else 'accent5')
    if not last: out+=text(f'step arrow {i+1}',X+164,Y+30,13.3,40,'›',20,'accent1',True,'ctr')
# --- bottom: 3 analyses ---
A=[('분석 1 · 동네 점수화','이 집이 나와 맞을까?','순위 · 등급','표준화 · 가중 평균','안전 · 편의 · 실용 · 뷰티 등의 데이터','동네 점수 · 등급','구별비교 · 동네 성적표 · 테마 순위',7),
   ('분석 2 · 적정 월세 예측','이 월세, 비싼 걸까?','가성비 판단','회귀 (LinearRegression · RandomForest)','시설 점수 · 역과의 거리 · 면적','적정 월세','맞춤매물 매물 월세 비교',23),
   ('분석 3 · 비슷한 동네 찾기','내 조건과 가까운 동네','맞춤추천','KNN (최근접 이웃)','궁합테스트 답 · 동네별 점수','비슷한 동네','동네궁합테스트 TOP 5',39)]
T=264
for i,(h,q,r,m,inp,o,scr,pic) in enumerate(A):
    X=43.2+295.2*i; W=283
    out+=box(f'analysis {i+1}',X,T,W,232,'bg2')+box(f'analysis {i+1} head',X,T,W,34,'tx2')
    out+=re.sub(r'<a:xfrm>.*?</a:xfrm>',xf(X+15,T+7,20,20),el[pic])
    out+=text(f'analysis {i+1} title',X+44,T,230,34,h,13,'bg1',True)
    out+=text(f'analysis {i+1} question',X+16,T+42,170,26,q,14,'tx1',True)
    out+=text(f'analysis {i+1} result',X+182,T+42,86,26,'→ '+r,11,'accent1',True,'r')
    for k,(a,b) in enumerate((('방법',m),('입력',inp),('산출물',o))):
        y=T+75+33*k
        out+=box(f'row {a}',X+11,y,W-22,28,'bg1',6)+text(f'label {a}',X+21,y,34,28,a,9,'accent6')+text(f'value {a}',X+60,y,208,28,b,10.5,'tx1')
    y=T+174
    out+=box('used screen',X+11,y,W-22,47,'accent2',6)+text('used screen label',X+21,y+6,230,14,'쓰는 화면',9,'accent1',True)+text('used screen value',X+21,y+21,240,20,scr,12,'tx2',True)
out+=text('footnote',43.2,502,500,16,'* 현재 화면은 예시 데이터(data.js)',9,'accent6')+el[53]
a=x.index(el[2]); b=x.index(el[53])+len(el[53]); put(S,x[:a]+out+x[b:])
# --- drop slide 14 ---
P='ppt/presentation.xml'; PR='ppt/_rels/presentation.xml.rels'; p=g(P)
assert len(re.findall(r'<p:sldId id="269" r:id="rId15"/>',p))==1
p=p.replace('<p:sldId id="269" r:id="rId15"/>',''); p,n=re.subn(r'<p14:sldId id="269"/>','',p); assert n==1; put(P,p)
r,n=re.subn(r'<Relationship [^>]*slides/slide14\.xml"[^>]*/>','',g(PR)); assert n==1; put(PR,r)
c,n=re.subn(r'<Override [^>]*/(?:slides/slide14|notesSlides/notesSlide14)\.xml"[^>]*/>','',g('[Content_Types].xml')); assert n==2; put('[Content_Types].xml',c)
for q in ('ppt/slides/slide14.xml','ppt/slides/_rels/slide14.xml.rels','ppt/notesSlides/notesSlide14.xml','ppt/notesSlides/_rels/notesSlide14.xml.rels'): del F[q]
for k in range(15,24):      # cached page numbers
    q=f'ppt/slides/slide{k}.xml'; s=re.sub(r'(type="slidenum".*?<a:t>)%d(</a:t>)'%k,lambda m:f'{m[1]}{k-1}{m[2]}',g(q),flags=re.S); put(q,s)
app=g('docProps/app.xml'); put('docProps/app.xml',app.replace('<Slides>23</Slides>','<Slides>22</Slides>').replace('<Notes>23</Notes>','<Notes>22</Notes>'))
left=[n for n,b in F.items() if n.endswith(('.xml','.rels')) and (b'slide14.xml' in b or b'notesSlide14.xml' in b)]; print('dangling refs:',left)
with zipfile.ZipFile(dst,'w',zipfile.ZIP_DEFLATED) as o:
    for n,b in F.items(): o.writestr(n,b)
