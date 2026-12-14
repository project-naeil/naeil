import zipfile,re
from xml.dom import minidom
from xml.sax.saxutils import escape
z=zipfile.ZipFile('s4_v21.pptx'); E=lambda v:round(v*12700); new={}
G=re.compile(r'<a:off x="(-?\d+)" y="(-?\d+)"/><a:ext cx="(\d+)" cy="(\d+)"')
TOP=re.compile(r'<p:(sp|pic|cxnSp|graphicFrame)>.*?</p:\1>',re.S)
def run(t,sz,c,b=0,mono=0): return f'<a:r><a:rPr lang="ko-KR" altLang="en-US" sz="{round(sz*100)}" b="{int(b)}" dirty="0"><a:solidFill><a:schemeClr val="{c}"/></a:solidFill>'+('<a:latin typeface="Consolas"/>' if mono else '')+f'</a:rPr><a:t>{escape(t)}</a:t></a:r>'
class S:
    def __init__(s,n):
        s.P=f'ppt/slides/slide{n}.xml'; s.x=z.read(s.P).decode(); s.nid=max(int(v) for v in re.findall(r'cNvPr id="(\d+)"',s.x)); s.out=[]
        s.e={int(re.search(r'cNvPr id="(\d+)"',m[0])[1]):m[0] for m in TOP.finditer(s.x)}; s.o=dict(s.e)
    def geo(s,i): return [int(v)/12700 for v in G.search(s.e[i]).groups()]
    def mv(s,i,x=None,y=None,w=None,h=None,dx=0,dy=0,t=None,sz=None):
        a=s.geo(i); a=[p if q is None else q for p,q in zip(a,(x,y,w,h))]; a[0]+=dx; a[1]+=dy
        e=G.sub('<a:off x="%d" y="%d"/><a:ext cx="%d" cy="%d"'%tuple(E(v) for v in a),s.e[i],count=1)
        if t is not None:
            k=iter([escape(t)]); e=re.sub(r'<a:t>.*?</a:t>',lambda m:f'<a:t>{next(k,"")}</a:t>',e)
        if sz: e=re.sub(r' sz="\d+"',f' sz="{round(sz*100)}"',e)
        s.e[i]=e
    def rm(s,*ids):
        for i in ids: s.e[i]=''
    def cp(s,i,*a,**k):      # 기존 도형 모양 그대로 복제
        s.nid+=1; keep=s.e[i]; s.e[i]=s.o[i]; s.mv(i,*a,**k); n=s.e[i].replace(f'cNvPr id="{i}"',f'cNvPr id="{s.nid}"',1); s.e[i]=keep; s.out.append(n)
    def sh(s,name,x,y,w,h,ps=None,fill=None,line=None,r=0,al='l',anc='ctr',ins=0,geom=None,lw=.75):
        s.nid+=1; g=geom or ('roundRect' if r else 'rect'); av=f'<a:gd name="adj" fmla="val {min(50000,round(r/min(w,h)*100000))}"/>' if r and not geom else ''
        f=f'<a:solidFill><a:schemeClr val="{fill}"/></a:solidFill>' if fill else '<a:noFill/>'
        l=f'<a:ln w="{E(lw)}"><a:solidFill><a:schemeClr val="{line}"/></a:solidFill></a:ln>' if line else '<a:ln><a:noFill/></a:ln>'
        b=''.join(f'<a:p><a:pPr marL="0" indent="0" algn="{al}"><a:buNone/></a:pPr>{"".join(run(*q) for q in p)}</a:p>' for p in (ps or [])) or '<a:p><a:endParaRPr lang="ko-KR"/></a:p>'
        s.out.append(f'<p:sp><p:nvSpPr><p:cNvPr id="{s.nid}" name="{name}"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="{E(x)}" y="{E(y)}"/><a:ext cx="{E(w)}" cy="{E(h)}"/></a:xfrm><a:prstGeom prst="{g}"><a:avLst>{av}</a:avLst></a:prstGeom>{f}{l}</p:spPr><p:txBody><a:bodyPr wrap="square" lIns="{E(ins)}" tIns="0" rIns="{E(ins)}" bIns="0" anchor="{anc}"/><a:lstStyle/>{b}</p:txBody></p:sp>')
    def mark(s,t,x,y,d=17,sz=9): s.sh(f'번호 {t}',x,y,d,d,[[(t,sz,'bg1',1)]],'accent1','bg1',al='ctr',geom='ellipse')
    def save(s):
        x=TOP.sub(lambda m:s.e[int(re.search(r'cNvPr id="(\d+)"',m[0])[1])],s.x).replace('</p:spTree>',''.join(s.out)+'</p:spTree>')
        ids=re.findall(r'cNvPr id="(\d+)"',x); assert len(ids)==len(set(ids)); minidom.parseString(x.encode()); new[s.P]=x.encode()
def cap(s,n,x,y,t,d,tech,w,ts=12,ds=9,ks=9.5,m=18,g=25):
    s.mark(str(n),x,y+1,m,9); s.sh(f'설명 {n}',x+g,y,w,28,[[(t,ts,'tx1',1),('  '+d,ds,'accent5')],[('▸ '+tech,ks,'accent1',1)]],anc='t')

# ================= 맞춤매물 =================
s=S(17)
s.mv(603,t='매물을 지도 핀과 목록으로 보여주고, 하나를 누르면 점수와 주변 시설을 상세로 보여줌')
IN=444
s.mv(604,w=461,h=264); s.mv(605,w=IN,h=246); s.mv(606,w=IN,h=220)
for i in range(607,618):
    if s.geo(i)[0]>490: s.rm(i)
    else: s.mv(i,h=220)
for i in (618,619,620,621,627,628): s.mv(i,w=IN)
s.rm(624,625,626); s.mv(622,x=284,y=292,w=50,h=34); s.mv(623,x=284,y=384,w=50,h=16)
s.mv(631,x=140); s.mv(632,x=140); s.mv(633,x=188); s.mv(634,x=236); s.rm(635,636); s.mv(637,x=392,w=72); s.mv(638,x=470); s.mv(639,x=470)
s.mv(640,x=284,w=186,sz=6.3); s.mv(676,x=473)
s.mv(641,h=178); s.rm(*range(661,667)); s.mv(675,x=470,y=378)
for i,(x,y) in {667:(374,284),668:(434,222),669:(300,346),670:(434,346),671:(290,234),673:(356,376)}.items(): s.mv(i,x=x,y=y)
s.rm(672,674); s.mv(678,x=424,y=274)
s.sh('반경 원',352,243,100,100,line='accent1',geom='ellipse',lw=1)
s.rm(*range(679,696))
# 화살표
s.sh('상세 화살표',506,266,19,22,fill='accent1',geom='rightArrow')
# 상세 화면
X=536
s.sh('상세 frame',527,148,390.2,264,fill='bg2',r=6); s.sh('상세 화면',X,157,372,246,fill='bg1',line='accent6')
s.sh('상세 제목',X+12,163,250,24,[[('원룸 900 / 54만원',12,'tx1',1),('   신림동 · 2층 · 21㎡',8,'accent5')]])
s.sh('등급',X+318,166,42,17,[[('좋음',8,'bg1',1)]],'accent1',r=8.5,al='ctr')
s.sh('구분선',X+12,190,348,.75,fill='accent2')
s.sh('점수 탭 1',X+12,197,78,17,[[('내 기준 점수',7.5,'bg1',1)]],'tx2',r=5,al='ctr'); s.sh('점수 탭 2',X+92,197,78,17,[[('종합 안심점수',7.5,'accent5')]],'bg2',r=5,al='ctr')
s.sh('점수 원',X+56,222,70,70,[[('82',20,'tx1',1)],[('내 기준 점수',6.5,'accent5')]],line='accent1',al='ctr',geom='ellipse',lw=6)
s.sh('점수 이유',X+12,304,158,56,[[('왜 82점일까요?',9,'tx1',1)],[('편의 89점 · 편의점 11곳',8,'accent5')],[('안전 74점 · CCTV 10대',8,'accent5')],[('서울 평균보다 4점 높아요',8,'accent1',1)]],anc='t')
for k,(n,v,c) in enumerate((('이 매물',82,'accent1'),('서울 평균',78,'accent6'))):
    y=370+14*k; s.sh('비교 이름',X+12,y,40,10,[[(n,7.5,'accent5')]]); s.sh('비교 바탕',X+54,y+2.5,96,5,fill='accent2',r=2.5); s.sh('비교 막대',X+54,y+2.5,96*v/100,5,fill=c,r=2.5); s.sh('비교 값',X+153,y,18,10,[[(str(v),8,'tx1',1)]])
R=X+190
s.sh('항목 제목',R,197,120,14,[[('항목별 점수',9,'tx1',1)]])
for k,(n,d,v) in enumerate((('안전','CCTV · 가로등 · 지구대','74'),('편의','편의점 · 카페 · 세탁 · 약국','89'),('실용','월세 · 전세 · 역 거리','83'))):
    y=213+23*k; s.sh('항목 칸',R,y,170,20,fill='bg2',r=4); s.sh('체크',R+6,y+5.5,9,9,[[('✓',6,'bg1',1)]],'accent1',r=2,al='ctr'); s.sh('항목',R+20,y,126,20,[[(n,8.5,'tx1',1),('  '+d,7,'accent5')]]); s.sh('항목 점수',R+142,y,22,20,[[(v,10,'accent1',1)]],al='r')
s.sh('시설 제목',R,289,80,14,[[('주변 시설',9,'tx1',1)]])
for k,t in enumerate(('300m','500m','1km')): s.sh('반경 '+t,R+80+30.5*k,289.5,29,13,[[(t,7,'bg1' if k==1 else 'accent5',k==1)]],'tx2' if k==1 else 'bg2',r=4,al='ctr')
for k,(n,d,v) in enumerate((('CCTV','반경 안 대수','00대'),('가로등 · 보안등','반경 안 개수','00개'),('경찰서 · 지구대','가장 가까운 곳','00m'))):
    y=306+23*k; s.sh('시설 칸',R,y,170,20,fill='bg1',line='accent2',r=4); s.sh('시설',R+8,y,126,20,[[(n,8.5,'tx1',1),('  '+d,7,'accent5')]]); s.sh('시설 값',R+124,y,40,20,[[(v,9,'tx1',1)]],al='r')
s.sh('성적표 버튼',R,379,170,16,[[('동네 성적표 보기 ›',8,'bg1',1)]],'tx1',r=4,al='ctr')
s.mark('5',X+34,230); s.mark('6',X+98,301); s.mark('7',R+60,195.5); s.mark('8',R+50,287.5)
C=[('카카오 지도','헤더 아래 펼침','Kakao Maps API · 키는 .env로 숨김'),('지역 선택','서울 › 구 › 동 · 종류','change 이벤트 · async / await'),('매물 목록','누르면 상세가 열림','AJAX(fetch)로 시설을 JSON 조회'),('매물 가격 핀','보증금 / 월세 (만원)','CustomOverlay · 배열 map 반복'),
('맞춤 점수','고른 매물의 점수','JavaScript로 체크한 항목만 평균'),('점수 이유','서울 평균과 비교','조건문으로 많음 · 적음 문장 생성'),('항목별 점수','안전 · 편의 · 실용','체크박스를 바꾸면 바로 재계산'),('주변 시설','300m · 500m · 1km','Facility ORM 조회 → JsonResponse')]
for k,(t,d,q) in enumerate(C): cap(s,k+1,43.2+221*(k%4),422+38*(k//4),t,d,q,192)
s.sh('안내',43.2,501,800,13,[[('* 상세는 새 페이지가 아니라 같은 화면 안에서 열림 · 매물과 점수는 예시 데이터 · 시설 개수는 DB에서 계산',9,'accent6')]])
s.save()

# ================= 로그인 · 회원가입 · LLM 채팅 =================
s=S(21)
s.mv(602,w=800,t='스토리보드 — 로그인 · 회원가입 · LLM 채팅'); s.mv(603,t='아이디 로그인과 이메일 회원가입을 구현했고, 간편 로그인과 LLM 채팅을 추가할 예정')
s.mv(604,w=200,h=146); s.mv(633,x=50,y=155,w=186.4,h=132); s.mv(605,x=251,w=204,h=264); s.mv(656,x=257.5,y=155,w=191,h=250)
s.rm(*range(634,648),649,*range(657,671),672)
s.mv(648,x=62,y=161); s.mv(671,x=269,y=160)
for i in range(650,656): s.mv(i,dx=-52,dy=-41)
for i in (689,690,691): s.mv(i,dx=-54,dy=-41)
for i in range(673,689): s.mv(i,dx=-190,dy=-57)
for i in (692,693,694): s.mv(i,dx=-188,dy=-57)
s.mv(606,x=43.2,y=302,w=200,h=110); s.rm(607,*range(608,632))
s.sh('간편 로그인',56,312,176,90,[[('간편 로그인 (예정)',11,'tx2',1)],[('카카오 · 네이버 · Google',10.5,'tx1',1)],[('django-allauth로 추가하고,',9.5,'accent5')],[('처음 로그인하면 자동 가입',9.5,'accent5')]])
C=[('아이디 · 비밀번호','Django 기본 기능','Django LoginView'),('로그인','메인 · 보던 페이지로','세션 · next 값으로 이동'),('회원가입 링크','가입 화면으로',"{% url 'member:join' %}"),('이메일','이미 가입됐으면 안내','clean_email() 중복 검사'),('비밀번호 규칙','짧거나 흔하면 막기','비밀번호 검증기 설정'),('가입하기','가입 후 바로 로그인','form.save() · login()')]
for k,(t,d,q) in enumerate(C): cap(s,k+1,43.2+208*(k//3),420+27.5*(k%3),t,d,q,184,10.5,8.5,9,16,21)
# LLM 패널
X=467
s.sh('LLM frame',X,148,450,352,fill='accent2',r=8)
s.sh('LLM 제목',X+13,154,420,22,[[('무엇이든 물어보세요',14,'tx2',1),('   LLM 채팅 (예정)',10.5,'accent1',1)]])
c=X+13; s.sh('채팅창',c,181,160,245,fill='bg1',line='accent6',r=7); s.sh('채팅 머리',c,181,160,22,[[('무엇이든 물어보세요',8.5,'bg1',1)]],'tx2',r=7,ins=10); s.sh('닫기',c+138,181,16,22,[[('✕',8,'bg1')]],al='ctr')
s.sh('봇 1',c+9,211,118,30,[[('안녕하세요! 동네 · 집 · 계약,',7.5,'tx1')],[('무엇이든 물어보세요.',7.5,'tx1')]],'bg2',r=6,ins=7)
s.sh('질문',c+55,248,96,20,[[('신림동 밤길 안전해?',7.5,'bg1',1)]],'accent1',r=6,ins=7,al='ctr')
s.sh('봇 2',c+9,275,130,54,[[('신림동 안전 점수는 74점이에요.',7.5,'tx1',1)],[('지구대가 가까운 매물부터',7.5,'tx1')],[('보는 걸 추천해요.',7.5,'tx1')],[('맞춤매물에서 보기 ›',7.5,'accent1',1)]],'bg2',r=6,ins=7)
s.sh('추천 질문 제목',c+10,338,120,11,[[('추천 질문',7,'accent5')]])
for k,t in enumerate(('이 월세 적당해?','약국 가까운 동네')): s.sh('추천 질문',c+9+72*k,351,69,16,[[(t,6.8,'tx2')]],'bg1','accent1',r=8,al='ctr')
s.sh('입력칸',c+9,398,104,19,[[('질문을 입력하세요',7.5,'accent6')]],'bg1','accent6',r=5,ins=7); s.sh('보내기',c+117,398,34,19,[[('보내기',7.5,'bg1',1)]],'tx1',r=5,al='ctr')
K=X+184; W=253
s.sh('모델 카드',K,181,W,77,[[('어떤 LLM?',9.5,'accent2',1)],[('OpenAI GPT-6 Luna',15,'bg1',1)],[('모델 ID  ',9,'accent2'),('gpt-6-luna',9.5,'bg1',1,1)],[('100만 토큰당 입력 $0.1 · 출력 $0.5 (2026.12 기준)',8.5,'accent2')]],'tx2',r=6,ins=11)
def card(t,y,ls,h=80): s.sh(t,K,y,W,h,[[(t,11,'tx2',1)]]+[[(f'{i}  ',9,'accent1',1),(q,9,'tx1')] for i,q in enumerate(ls,1)],'bg1',r=6,ins=11)
card('어떻게 넣나?',264,['base.html에 채팅 버튼 → 모든 페이지에 표시','JavaScript fetch로 질문을 서버에 전송 (POST)','Django 뷰가 DB의 동네 점수 · 시설을 함께 준비','OpenAI API 호출 → 답변을 JSON으로 돌려줌'])
card('어떻게 사용하나?',350-0,['로그인하면 오른쪽 아래 채팅 버튼이 보임','질문을 입력하거나 추천 질문을 누름','우리 데이터를 근거로 짧게 답변','답변의 링크로 해당 화면에 바로 이동'],76)
for k,t in enumerate(('질문 입력','fetch','Django 뷰','DB 조회','GPT-6 Luna','답변')):
    s.sh('흐름 '+t,c+71.2*k,434,62,20,[[(t,8.5,'bg1',1)]],'accent1' if t!='GPT-6 Luna' else 'tx2',r=5,al='ctr')
    if k<5: s.sh('흐름 화살표',c+71.2*k+62,434,9.2,20,[[('›',10,'tx2',1)]],al='ctr')
s.sh('LLM 안내',c,460,424,34,[[('고른 이유  ',9,'tx2',1),('짧은 질문 · 답변을 많이 처리하는 데 맞고, OpenAI 최신 범용 모델 중 가장 저렴함',9,'tx2')],[('지킬 점  ',9,'tx2',1),('API 키는 .env에 보관 · 개인정보는 보내지 않음 · 계약 관련 답변은 참고용으로 표시',9,'tx2')]])
s.save()
with zipfile.ZipFile('../내일의_집_기획안_최종_수정_v22.pptx','w',zipfile.ZIP_DEFLATED) as o:
    for n in z.namelist(): o.writestr(n,new.get(n) or z.read(n))
