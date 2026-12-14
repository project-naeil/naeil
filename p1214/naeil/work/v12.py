import zipfile,re,html
from xml.dom import minidom
src='../내일의_집_기획안_최종_수정_v11.pptx'; dst='../내일의_집_기획안_최종_수정_v12.pptx'
z=zipfile.ZipFile(src); F={n:z.read(n) for n in z.namelist()}
E=lambda v:round(v*12700); g=lambda n:F[n].decode('utf-8'); esc=lambda t:html.escape(t,quote=False)
def put(n,x): minidom.parseString(x.encode('utf-8')); F[n]=x.encode('utf-8')
def run(t,sz,col,b=0,font=None): return f'<a:r><a:rPr lang="ko-KR" sz="{round(sz*100)}" b="{b}" dirty="0"><a:solidFill><a:schemeClr val="{col}"/></a:solidFill>'+(f'<a:latin typeface="{font}"/>' if font else '')+f'</a:rPr><a:t>{esc(t)}</a:t></a:r>'
def paras(ps,al='l'): return ''.join(f'<a:p><a:pPr marL="0" indent="0" algn="{al}"><a:buNone/></a:pPr>{"".join(run(*r) for r in p)}</a:p>' for p in ps)
class S:
    def __init__(s,path):
        s.n=path; s.x=g(path); ms=list(re.finditer(r'<p:(sp|cxnSp|pic)>.*?</p:\1>',s.x,re.S)); s.a,s.b=ms[0].start(),ms[-1].end()
        s.els=[m[0] for m in ms]; s.out=[]; s.nid=600
    name=staticmethod(lambda e:re.search(r'cNvPr id="\d+" name="(.*?)"',e)[1]); text=staticmethod(lambda e:''.join(re.findall('<a:t>(.*?)</a:t>',e)))
    geo=staticmethod(lambda e:[int(v)/12700 for v in re.search(r'<a:off x="(-?\d+)" y="(-?\d+)"/><a:ext cx="(\d+)" cy="(\d+)"',e).groups()])
    def id(s): s.nid+=1; return s.nid
    def put(s,e,x=None,y=None,w=None,h=None,t=None,sz=None):
        G=s.geo(e); x,y,w,h=[d if v is None else v for v,d in zip((x,y,w,h),G)]
        e=re.sub(r'<a:off x="-?\d+" y="-?\d+"/><a:ext cx="\d+" cy="\d+"',f'<a:off x="{E(x)}" y="{E(y)}"/><a:ext cx="{E(w)}" cy="{E(h)}"',e,count=1)
        e=re.sub(r'cNvPr id="\d+"',f'cNvPr id="{s.id()}"',e,count=1)
        if t is not None: assert e.count('<a:t>')==1; e=re.sub(r'<a:t>.*?</a:t>',lambda m:f'<a:t>{esc(t)}</a:t>',e)
        if sz: e=re.sub(r' sz="\d+"',f' sz="{round(sz*100)}"',e)
        s.out.append(e)
    def scale(s,es,o,n,k,fk):
        for e in es:
            x,y,w,h=s.geo(e); q=re.findall(r' sz="(\d+)"',e)
            if 'marker' in s.name(e): s.put(e,n[0]+(x+w/2-o[0])*k-8.5,n[1]+(y+h/2-o[1])*k-8.5,17,17,sz=9)
            else: s.put(e,n[0]+(x-o[0])*k,n[1]+(y-o[1])*k,w*k,h*k,sz=int(q[0])/100*fk if q else None)
    def box(s,name,x,y,w,h,col,r=6): s.out.append(f'<p:sp><p:nvSpPr><p:cNvPr id="{s.id()}" name="{name}"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="{E(x)}" y="{E(y)}"/><a:ext cx="{E(w)}" cy="{E(h)}"/></a:xfrm><a:prstGeom prst="roundRect"><a:avLst><a:gd name="adj" fmla="val {round(r/min(w,h)*100000)}"/></a:avLst></a:prstGeom><a:solidFill><a:schemeClr val="{col}"/></a:solidFill><a:ln><a:noFill/></a:ln></p:spPr><p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:endParaRPr lang="ko-KR"/></a:p></p:txBody></p:sp>')
    def txt(s,name,x,y,w,h,ps,anchor='t',al='l'): s.out.append(f'<p:sp><p:nvSpPr><p:cNvPr id="{s.id()}" name="{name}"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="{E(x)}" y="{E(y)}"/><a:ext cx="{E(w)}" cy="{E(h)}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/></p:spPr><p:txBody><a:bodyPr wrap="square" lIns="0" tIns="0" rIns="0" bIns="0" anchor="{anchor}"/><a:lstStyle/>{paras(ps,al)}</p:txBody></p:sp>')
    def save(s,path=None):
        x=s.x[:s.a]+''.join(s.out)+s.x[s.b:]; ids=re.findall(r'cNvPr id="(\d+)"',x); assert len(ids)==len(set(ids)); put(path or s.n,x)

# ========== 메인 : 프론트엔드 / 백엔드 ==========
MAIN='ppt/slides/slide16.xml'
FRONT=('스토리보드 — 프론트엔드 메인','화면 움직임은 순수 자바스크립트로 구현함 · 번호마다 쓴 기법과 실제 코드',[
 ('소통창구 등장','IntersectionObserver','화면에 보이는 순간, 아래에서 올라오며 나타남',["io = new IntersectionObserver(…)","en.target.classList.add('in')"]),
 ('전체 메뉴 ☰','클릭 이벤트 · classList','☰ 를 누르면 열리고, 배경 · ✕ · ESC 키로 닫힘',["menuBtn.addEventListener('click',","  () => setMenu(true))"]),
 ('카테고리 펼침','DOM 탐색 · toggle','누른 카테고리를 찾아 펼치거나 접음',["const cat = btn.parentElement","cat.classList.toggle('open', willOpen)"]),
 ('5개 카테고리','반복문 forEach','하나를 열면 나머지 카테고리는 모두 닫힘',["querySelectorAll('.dr-cat').forEach(","  c => c.classList.remove('open'))"]),
 ('사진 배너','타이머 setInterval','동네 4곳을 7초마다 넘기고, 동네 글자에 마우스를 올리면 멈춤',["timer = setInterval(","  () => show(cur + 1), DUR)  // 7초"]),
 ('숫자 카운트','requestAnimationFrame','구 · 동 · 데이터 개수가 0부터 빠르게 올라가며 표시됨',["el.textContent = v.toLocaleString()","if (p < 1) requestAnimationFrame(step)"])],
 '* + 표시는 그림에 없는 메인 위쪽 영역의 기능')
BACK=('스토리보드 — 백엔드 메인','주소 → 뷰 → DB 조회 → 컨텍스트 → 템플릿 순서로 화면을 만듦 · 번호마다 쓴 기법과 실제 코드',[
 ('소통창구','ORM 조회','DB에서 공지 · FAQ를 3개씩만 꺼냄 (SQL LIMIT 3)',["Notice.objects.all()[:3]","Faq.objects.all()[:3]"]),
 ('로그인 · 회원가입','템플릿 조건문','로그인 여부에 따라 버튼 또는 아이디를 보여줌',["{% if user.is_authenticated %}","  {{ user.username }}님"]),
 ('카테고리 펼침','resolver_match','지금 열린 주소를 읽어 해당 카테고리를 펼쳐 둠',["match = request.resolver_match","open = (match.namespace == cat['key'])"]),
 ('5개 카테고리','컨텍스트 프로세서','메뉴 목록을 한 곳에서 만들어 모든 페이지에 자동으로 넘김',["return {'MENU': menu, …}","{% for cat in MENU %}"]),
 ('화면에 값 전달','컨텍스트 · render','뷰에서 조회한 값을 딕셔너리에 담아 index.html로 보냄',["context = {'notices': …, 'faqs': …}","render(request, 'index.html', context)"]),
 ('주소 연결 · 공통 틀','URLconf · 템플릿 상속','주소를 뷰에 연결하고, 헤더 · 푸터는 물려받음',["path('', views.index, name='index')","{% extends 'base.html' %}"])],
 '* + 표시는 화면 전체에 적용되는 기능 · AJAX는 메인이 아니라 맞춤매물 지도에서 사용함')
def main(page,path):
    title,sub,rows,foot=page; s=S(MAIN); e=s.els; mk=[i for i,v in enumerate(e) if s.name(v).startswith('wf marker')]; assert len(mk)==4
    fr=[i for i,v in enumerate(e) if s.name(v) in('Shape 3','drawer frame') or (s.geo(v)[3]==250)]; L,R=fr[0],fr[1]
    s.put(e[0]); s.put(e[1],t=title); s.put(e[2],t=sub)
    k1,k2=290/480,290/383; s.scale(e[L:mk[0]+1],(43.2,148),(43.2,148),k1,.68); s.scale(e[R:mk[3]+1],(533.5,148),(43.2,148+151+9),k2,.8)
    num=next(v for v in e if 'type="slidenum"' in v); mark=next(v for v in e if s.name(v)=='marker 6' or s.name(v)=='marker 1'); 
    nt=next(v for v in e[mk[3]+1:] if s.text(v)=='1')
    X,W=345,572
    for i,(t,tech,d,code) in enumerate(rows):
        y=148+58.6*i; s.box(f'row {i+1}',X,y,W,54,'bg2')
        s.put(mark,X+11,y+17); s.put(nt,X+11,y+17,t=str(i+1) if i<4 else '+')
        s.txt(f'row {i+1} text',X+42,y+4,270,46,[[(t,12,'tx1',1),('   '+tech,10,'accent1',1)],[(d,9.5,'accent5')]],'ctr')
        s.box(f'row {i+1} code box',X+324,y+6,W-331,42,'bg1',5)
        s.txt(f'row {i+1} code',X+333,y+6,W-345,42,[[(c,9,'tx2',0,'Consolas')] for c in code],'ctr')
    s.txt('footnote',43.2,503,700,14,[[(foot,9,'accent6')]],'ctr'); s.put(num); s.save(path)
NEW='ppt/slides/slide24.xml'; assert NEW not in F
main(BACK,NEW); main(FRONT,MAIN)
F['ppt/slides/_rels/slide24.xml.rels']=re.sub(r'<Relationship [^>]*notesSlide[^>]*/>','',g('ppt/slides/_rels/slide16.xml.rels')).encode()
put(NEW,g(NEW).replace('<p:cSld name="Slide 16">','<p:cSld name="Slide 24">'))
c=g('[Content_Types].xml'); o=re.search(r'<Override [^>]*/ppt/slides/slide16\.xml"[^>]*/>',c)[0]; put('[Content_Types].xml',c.replace(o,o+o.replace('slide16','slide24')))
r=g('ppt/_rels/presentation.xml.rels'); o=re.search(r'<Relationship [^>]*slides/slide16\.xml"[^>]*/>',r)[0]; oid=re.search(r'Id="(rId\d+)"',o)[1]
put('ppt/_rels/presentation.xml.rels',r.replace(o,o+o.replace(oid,'rId90').replace('slide16','slide24')))
p=g('ppt/presentation.xml'); sid=re.search(rf'<p:sldId id="(\d+)" r:id="{oid}"/>',p)[1]; assert 'id="290"' not in p
p=p.replace(f'<p:sldId id="{sid}" r:id="{oid}"/>',f'<p:sldId id="{sid}" r:id="{oid}"/><p:sldId id="290" r:id="rId90"/>').replace(f'<p14:sldId id="{sid}"/>',f'<p14:sldId id="{sid}"/><p14:sldId id="290"/>'); put('ppt/presentation.xml',p)
put('docProps/app.xml',g('docProps/app.xml').replace('<Slides>22</Slides>','<Slides>23</Slides>'))

# ========== 나머지 스토리보드 : 항목마다 적용 기술 ==========
def legend(k,techs,pos,w,foot=None,fix=None,capx=None):
    s=S(f'ppt/slides/slide{k}.xml'); e=s.els; i=0; n=0
    while i<len(e):
        if s.name(e[i]).startswith('marker '):
            x,y,h=pos(n); d=html.unescape(s.text(e[i+3])); d=(fix or {}).get(n,d)
            s.put(e[i],x,y+1); s.put(e[i+1],x,y+1); s.put(e[i+2],x+29,y-1,w,16,sz=12.5)
            s.txt(f'설명 {n+1}',x+29,y+16,w,h,([[(d,10,'accent5')]] if d else [])+[[('▸ '+techs[n],9.5,'accent1',1)]]); i+=4; n+=1
        else:
            t=html.unescape(s.text(e[i])); s.put(e[i],t=foot if foot and t.startswith('* ') else None); i+=1
    assert n==len(techs),(k,n)
    s.txt('적용 기술 안내',717,134,200,12,[[('▸ 배운 기술을 적용한 부분',9,'accent1',1)]],'ctr','r'); s.save()
legend(15,['Django {% url %} 태그로 주소 연결','컨텍스트 프로세서 + {% for %} 반복문','CSS :hover 효과 · SVG 아이콘','{% if user.is_authenticated %} 조건문','JavaScript 클릭 이벤트 · classList','CSS transition · transform: scale','GET 방식 ?q=동네 → request.GET','CSS position으로 사진 위에 겹치기'],lambda n:(630,150+44*n,27),259)
s=None
F_=g('ppt/slides/slide17.xml')
legend(17,['Kakao Maps API · 키는 .env로 숨김','change 이벤트 · async / await','AJAX(fetch)로 주변 시설을 JSON 조회','CustomOverlay · 배열 map 반복'],lambda n:(43.2+222*n,449,40),190,'* 카카오 지도는 지도 키(.env) 연결 후 표시 · 매물은 현재 예시 데이터이고, AJAX는 Django JsonResponse로 받음')
legend(18,['템플릿 상속 · {% for %} 반복문으로 탭 생성','change 이벤트 · history.replaceState로 주소 유지','이벤트 위임 (closest) · data-* 속성','배열 map · 조건문으로 앞선 테마 수 세기','배열 filter · 템플릿 문자열로 문장 만들기','배열 map으로 표를 만들어 innerHTML로 넣기'],lambda n:(541,151+51.5*n,30),347)
legend(19,['Django 템플릿 상속','배열 · 조건문','onclick 이벤트 · innerHTML','URLSearchParams','filter → sort → slice'],lambda n:(756,151+69*n,52),134)
legend(20,['템플릿 상속 {% extends \'sub_base.html\' %}','컨텍스트 프로세서 + {% for %} 반복문','Model · ORM 조회 + JavaScript classList.toggle','{% url \'board:qwrite\' %} 로 주소 연결','ModelForm · POST · csrf_token · @login_required','Django 관리자 (admin) · @property is_answered'],lambda n:(511,152+57*n,34),374)
legend(21,['Django LoginView','세션 · next 값으로 이동','{% url \'member:join\' %}','clean_email() 중복 검사','비밀번호 검증기 설정','form.save() · login()'],lambda n:(759,152+58*n,40),131)

# ========== 기술스택 : 그림 -> 편집되는 표 ==========
T=[[('화면',[('HTML','모든 화면의 뼈대 (앱별 templates 폴더)',1),('CSS','배치 · 마우스 효과 · 반응형 화면 (@media)',1),('JavaScript','배너 슬라이드 · 전체 메뉴 · 점수 비교 계산',1),('jQuery','AJAX를 짧게 쓰는 용도 (지금은 순수 JS)',0),('AJAX','지도에서 고른 위치의 주변 시설 조회',1)]),
    ('지도·차트',[('Kakao Maps API','맞춤매물 지도 · 반경 원 · 매물 가격 핀',1),('Chart.js','분석 결과 · 점수 그래프',0)]),
    ('서버',[('Python 3','뷰 함수 · 거리 계산 · CSV를 DB에 넣는 명령',1),('Django','URL · 뷰 · 템플릿 · ORM · 관리자 · 로그인',1)]),
    ('회원',[('OAuth 2.0','카카오 · 네이버 · Google 계정 인증',0),('django-allauth','Django에 간편 로그인 연결',0)]),
    ('DB',[('Oracle','동 · 시설 · 시세 · 회원 저장 (지금은 SQLite)',0),('oracledb','Python · Django에서 Oracle 접속',0)])],
   [('수집',[('requests','서울 열린데이터 · 공공데이터 API 호출',0),('BeautifulSoup','받아온 HTML에서 필요한 값만 추출',0),('Selenium','클릭 · 스크롤이 필요한 페이지 수집',0)]),
    ('분석',[('pandas','CSV 정리 · 빈 값 처리 · 동 단위 집계',0),('NumPy','점수 표준화 · 가중 평균 계산',0),('Matplotlib','월세 · 점수 분포 그래프',0),('Seaborn','상관관계 히트맵',0)]),
    ('머신러닝',[('scikit-learn','적정 월세 회귀 · 비슷한 동네 KNN',0),('joblib','학습한 모델 저장 · Django에서 불러오기',0)]),
    ('AI',[('OpenAI API','동네 추천 이유를 문장으로 생성',0)]),
    ('협업',[('Git','코드 변경 기록 · 버전 관리',1),('GitHub','원격 저장소에 코드 공유',1)])]]
flat=[r for c in T for _,v in c for r in v]; ok=sum(r[2] for r in flat); assert len(flat)==25
def cell(t,sz,col,b=0,al='l',fill=None,attr='',top=None,ml=6):
    ln=lambda tag,c,w:f'<a:{tag} w="{w}"><a:solidFill><a:schemeClr val="{c}"/></a:solidFill></a:{tag}>' if c else f'<a:{tag} w="0"><a:noFill/></a:{tag}>'
    return f'<a:tc{attr}><a:txBody><a:bodyPr/><a:lstStyle/>'+(paras([[(t,sz,col,b)]],al) if t else '<a:p><a:endParaRPr lang="ko-KR" sz="900"/></a:p>')+f'</a:txBody><a:tcPr marL="{E(ml)}" marR="{E(3)}" marT="{E(2)}" marB="{E(2)}" anchor="ctr">'+ln('lnL',None,0)+ln('lnR',None,0)+ln('lnT',top or 'accent2',19050 if top else 9525)+ln('lnB','accent2',9525)+(f'<a:solidFill><a:schemeClr val="{fill}"/></a:solidFill>' if fill else '<a:noFill/>')+'</a:tcPr></a:tc>'
def table(i,cats,x):
    W=(62,92,236,40); H=24.4; rows=f'<a:tr h="{E(H)}">'+''.join(cell(t,10,'tx2',1,a,'accent2',top='accent1') for t,a in (('구분','l'),('기술','l'),('어디에 쓰는지','l'),('상태','ctr')))+'</a:tr>'
    for cat,items in cats:
        for j,(n,d,s_) in enumerate(items):
            span=f' rowSpan="{len(items)}"' if len(items)>1 and j==0 else ' vMerge="1"' if j else ''
            rows+=f'<a:tr h="{E(H)}">'+cell(cat if j==0 else '',10.5,'tx1',1,'l','bg2',span)+cell(n,10,'accent1',1)+cell(d,9.5,'tx1')+cell('적용' if s_ else '예정',9.5,'bg1' if s_ else 'accent5',1,'ctr','accent1' if s_ else None,ml=3)+'</a:tr>'
    k=1+sum(len(v) for _,v in cats)
    return f'<p:graphicFrame><p:nvGraphicFramePr><p:cNvPr id="{800+i}" name="기술스택 표 {i}"/><p:cNvGraphicFramePr><a:graphicFrameLocks noGrp="1"/></p:cNvGraphicFramePr><p:nvPr/></p:nvGraphicFramePr><p:xfrm><a:off x="{E(x)}" y="{E(147)}"/><a:ext cx="{E(sum(W))}" cy="{E(H*k)}"/></p:xfrm><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/table"><a:tbl><a:tblPr firstRow="1"/><a:tblGrid>'+''.join(f'<a:gridCol w="{E(w)}"/>' for w in W)+f'</a:tblGrid>{rows}</a:tbl></a:graphicData></a:graphic></p:graphicFrame>'
s=S('ppt/slides/slide12.xml')
for e in s.els:
    if e.startswith('<p:pic>'): s.out+= [table(1,T[0],43.2),table(2,T[1],487)]
    elif '10개 영역' in e: s.put(e,t=f'10개 영역 · 25개 기술을 어디에 쓰는지 정리함 (적용 {ok}개 · 예정 {25-ok}개)')
    else: s.put(e)
s.txt('상태 설명',43.2,496,700,16,[[('* 적용 = 지금 사이트 코드에 들어간 기술 · 예정 = 앞으로 넣을 기술 (2026.12.11 코드 기준)',9,'accent6')]],'ctr'); s.save()
q='ppt/slides/_rels/slide12.xml.rels'; rr=g(q); img=re.search(r'<Relationship [^>]*Target="\.\./media/([^"]+)"[^>]*/>',rr); put(q,rr.replace(img[0],''))
if not any(img[1].encode() in v for n,v in F.items() if n.endswith('.rels')): del F['ppt/media/'+img[1]]

for k in range(17,24):   # 저장된 쪽번호 +1
    q=f'ppt/slides/slide{k}.xml'; put(q,re.sub(r'(type="slidenum".*?<a:t>)(\d+)(</a:t>)',lambda m:f'{m[1]}{int(m[2])+1}{m[3]}',g(q),flags=re.S))
put(NEW,re.sub(r'(type="slidenum".*?<a:t>)\d+(</a:t>)',r'\g<1>16\2',g(NEW),flags=re.S))
with zipfile.ZipFile(dst,'w',zipfile.ZIP_DEFLATED) as o:
    for n,b in F.items(): o.writestr(n,b)
print('ok',zipfile.ZipFile(dst).testzip(),'적용',ok)
