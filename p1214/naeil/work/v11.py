import zipfile,re
from xml.dom import minidom
src='../내일의_집_기획안_최종_수정_v10.pptx'; dst='../내일의_집_기획안_최종_수정_v11.pptx'
z=zipfile.ZipFile(src); F={n:z.read(n) for n in z.namelist()}
E=lambda v:round(v*12700)
class S:
    def __init__(s,k):
        s.n=f'ppt/slides/slide{k}.xml'; s.x=F[s.n].decode('utf-8'); ms=list(re.finditer(r'<p:(sp|cxnSp)>.*?</p:\1>',s.x,re.S))
        s.a,s.b=ms[0].start(),ms[-1].end(); s.el={int(re.search(r'cNvPr id="(\d+)"',m[0])[1]):m[0] for m in ms}; s.out=[]; s.nid=300
    def geo(s,i):
        o=re.search(r'<a:off x="(-?\d+)" y="(-?\d+)"/><a:ext cx="(\d+)" cy="(\d+)"',s.el[i]); return [int(v)/12700 for v in o.groups()]
    def c(s,i,x=None,y=None,w=None,h=None,t=None,sz=None,al=None,b=None,fill=None,name=None):
        e=s.el[i]; X,Y,W,H=s.geo(i); s.nid+=1
        x,y,w,h=[d if v is None else v for v,d in zip((x,y,w,h),(X,Y,W,H))]
        e=re.sub(r'<a:off x="-?\d+" y="-?\d+"/><a:ext cx="\d+" cy="\d+"',f'<a:off x="{E(x)}" y="{E(y)}"/><a:ext cx="{E(w)}" cy="{E(h)}"',e,1)
        e=re.sub(r'cNvPr id="\d+"',f'cNvPr id="{s.nid}"',e,1)
        if t is not None: assert e.count('<a:t>')==1,(i,e.count('<a:t>')); e=re.sub(r'<a:t>.*?</a:t>',lambda m:f'<a:t>{t}</a:t>',e)
        if sz: e=re.sub(r' sz="\d+"',f' sz="{round(sz*100)}"',e)
        if al: e=re.sub(r' algn="\w+"',f' algn="{al}"',e)
        if b is not None: e=re.sub(r'(<a:rPr[^>]*) b="\d"',rf'\1 b="{b}"',e)
        if fill: e=re.sub(r'(</a:prstGeom>)<a:solidFill>.*?</a:solidFill>',rf'\1<a:solidFill><a:schemeClr val="{fill}"/></a:solidFill>',e,1,re.S)
        s.out.append(e)
    def keep(s,*ids): s.out+= [s.el[i] for i in ids]
    def tf(s,ids,f,fs=1):   # move/scale existing shapes, scaling their font size by fs
        for i in ids:
            sizes=[int(v)/100 for v in re.findall(r' sz="(\d+)"',s.el[i])]; s.c(i,*f(*s.geo(i)),sz=sizes[0]*fs if sizes else None)
    def legend(s,m,n,x,y,w,title,desc):  # m = id of the first shape of an existing legend item
        s.c(m,x,y); s.c(m+1,x,y,t=str(n)); s.c(m+2,x+29,y-2,w,19,t=title); s.c(m+3,x+29,y+18,w,24,t=desc)
    def save(s):
        x=s.x[:s.a]+''.join(s.out)+s.x[s.b:]; minidom.parseString(x.encode('utf-8')); ids=re.findall(r'cNvPr id="(\d+)"',x); assert len(ids)==len(set(ids)); F[s.n]=x.encode('utf-8')

# ===== 메인 섹션 · 전체 메뉴 : 6 7 8 9 -> 1 2 3 4
s=S(16); num=next(i for i in s.el if 'type="slidenum"' in s.el[i]); s.keep(2,3)
s.c(4,t='메인 아래쪽에서 공지 · 자주묻는질문을 바로 보고, ☰ 를 누르면 오른쪽에 전체 메뉴가 열림')
s.c(5,43.2,148,480,250); s.c(103,52,157,462,232)
s.c(142,52,157,462,20); s.c(143,64,165.5,90,3)
s.c(130,70,194,100,16,t='공지사항',sz=11); s.c(131,222,194,110,16,t='자주묻는질문',sz=11)
for x0 in (70,222):
    for k,w in enumerate((128,116,122)):
        y=222+k*34; s.c(132,x0,y,w,5); s.c(132,x0,y+11,w*.55,4); 
        if k<2: s.c(161,x0,y+24.5,132,0)
s.c(138,374,192,124,130); s.c(139,374,204,124,14,sz=11); s.c(140,374,228,124,12,sz=8.5)
s.c(132,396,252,80,4); s.c(132,406,262,60,4); s.c(141,392,284,88,24,sz=9)
s.c(142,52,353,462,36); s.c(143,70,365,130,4); s.c(143,70,375,90,4)
s.c(179,353,180,20,20,t='1',sz=10)
k=250/177; ox,oy=533.5,148
s.c(20,ox,oy,383,250)
s.tf(range(144,174),lambda x,y,w,h:(ox+(x-437)*k+1,oy+(y-148)*k,w*k,h*k),k)
for i,n in ((180,2),(181,3),(182,4)):
    x,y,w,h=s.geo(i); s.c(i,ox+(x+8.5-437)*k+1-10,oy+(y+8.5-148)*k-10,20,20,t=str(n),sz=10)
for n,(m,t,d) in enumerate(((60,'소통창구','공지 · FAQ 최신 3개 · 고객센터'),(28,'전체 메뉴 (☰)','오른쪽에서 열림 · 로그인 · 회원가입'),(32,'카테고리 펼침','지금 보는 카테고리는 자동으로'),(36,'5개 카테고리','누르면 하위 메뉴가 펼쳐짐'))): s.legend(m,n+1,43.2+222*n,424,186,t,d)
s.keep(num); s.save()

# ===== 맞춤매물 : 전체화면 지도 + 매물만
s=S(17); num=next(i for i in s.el if 'type="slidenum"' in s.el[i]); s.keep(2,3)
s.c(4,t='지도를 전체화면으로 펼치고, 고른 동네의 매물만 가격 핀과 목록으로 보여줌')
s.c(5,43.2,148,874,292); L,T,W,H=52,157,856,274; MY=T+26
s.c(56,L,T,W,H)
R=L+W; B=T+H
s.c(117,L,MY,W,H-26)
for x in range(1,12): s.c(118,L+x*W/12,MY,0,H-26)
for y in range(1,5): s.c(123,L,MY+y*(H-26)/5,W,0)
for x,y,w,h in ((322,268,62,50),(505,200,76,40),(618,330,84,58),(790,262,70,60),(408,362,60,44)): s.c(128,x,y,w,h)
s.c(57,L,T,W,26); s.c(58,L,MY,W,0)
s.c(59,64,164,12,12); s.c(60,80,162,60,16,sz=8)
s.c(61,158,162,50,16,sz=8); s.c(62,158,181,34,0); s.c(63,212,162,50,16,sz=8); s.c(64,266,162,80,16,sz=8)
s.c(69,742,162,14,16,sz=9); s.c(68,762,165,10,10); s.c(67,780,162,90,16,sz=7.5); s.c(65,882,161,18,18); s.c(66,882,161,18,18,sz=9)
s.c(130,322,193,270,20,sz=8)
# 매물 목록 (지도 위 카드)
s.c(147,64,193,210,228); s.c(100,78,201,150,16,sz=10)
rows=(('원룸','900 / 54만원'),('오피스텔','1,200 / 61만원'),('원룸','800 / 50만원'),('빌라','2,800 / 66만원'))
for k,(a,b) in enumerate(rows):
    y=224+k*48
    if k==0: s.c(157,70,y-1,198,44)
    else: s.c(58,78,y-3,182,0)
    s.c(101,78,y+5,46,14,t=a,sz=8); s.c(102,126,y+4,90,15,t=b,sz=9.5); s.c(103,126,y+26,84,3.5); s.c(103,126,y+33,56,3.5); s.c(104,216,y+13,46,14,t='지도 보기 ›',sz=7)
for t,x,y in (('900/54',440,258),('1,200/61',640,236),('800/50',536,346),('2,800/66',742,322),('500/45',352,330),('1,000/58',800,222),('700/48',655,398),('3,000/70',836,384)):
    s.c(142,x,y,56,18,t=t,sz=8,fill='accent1' if t=='900/54' else None)
for n,x,y in ((1,592,375),(2,600,193),(3,262,186),(4,490,249)): s.c(178,x,y,19,19,t=str(n),sz=10)
for n,(m,t,d) in enumerate(((43,'카카오 지도','헤더 아래 전체화면'),(27,'지역 선택','서울 › 구 › 동 · 매물 종류'),(39,'매물 목록','고르면 지도에서 그 집 표시'),(23,'매물 가격 핀','보증금 / 월세 (만원)'))): s.legend(m,n+1,43.2+222*n,456,186,t,d)
s.c(55,y=506,w=500,t='* 카카오 지도는 지도 키(.env) 연결 후 표시'); s.keep(num); s.save()

# ===== 구별 · 동별비교 : 테마별 점수 삭제
s=S(18); num=next(i for i in s.el if 'type="slidenum"' in s.el[i]); s.keep(2,3,4,5)
s.keep(*range(50,56))
s.tf(range(56,59),lambda x,y,w,h:(x,y+4,w,h+3),1.1); s.tf(range(59,66),lambda x,y,w,h:(x,y+16,w,h+3),1.1)
cy=lambda y:276+(y-247)*1.5
for i in range(66,79):
    x,y,w,h=s.geo(i); f=1.35
    if i in (66,74): s.c(i,x,cy(y),w,h*1.5)
    elif i in (69,77): s.c(i,x-4,cy(y),w+8,h*1.4,sz=11)
    elif i==73: s.c(i,x-6,cy(y),w+12,h*1.5,sz=7)
    else: s.tf([i],lambda x,y,w,h:(x,cy(y),w,h*1.5),f)
s.c(79,y=400,h=28,sz=7)
s.c(121,y=451,sz=7,h=14)
for i in range(122,126): s.c(i,y=444,h=28,sz=7)
for i,y in ((126,160),(127,203),(128,240),(129,280),(130,405.5)): s.c(i,y=y)
s.c(132,y=449.5,t='6')
for n,(m,t,d) in enumerate(((21,'카테고리 탭','매물비교 · 구별비교 · 동별비교'),(25,'비교 대상 고르기','구 · 동 선택 · ⇄ 바꾸기'),(29,'인기 비교','자주 고민하는 조합 바로 선택'),(33,'결과 요약','등급 · 종합 점수 · 앞선 테마 수'),(37,'한 줄 요약','어느 쪽이 어떤 점에서 나은지'),(45,'시설 수 · 시세','CCTV · 편의점 · 월세 · 전세 중간값'))): s.legend(m,n+1,541,153+50*n,347,t,d)
s.keep(49,num); s.save()

# ===== 동네궁합테스트 : MBTI 16유형 삭제
s=S(19); num=next(i for i in s.el if 'type="slidenum"' in s.el[i]); s.keep(2,3,4,5,17,45)
s.c(46,194,176,77,16,sz=7.5); s.c(47,88,200,289,50,sz=15); s.c(48,131,260,202,3.5); s.c(49,146,268,173,3.5)
for k,i in enumerate((50,55,60)):
    y=288+k*46; s.c(i,92,y,281,38); s.c(i+1,104,y+9,20,20); s.c(i+2,104,y+9,20,20,sz=9); s.c(i+3,136,y+5,220,14,sz=9.5); s.c(i+4,136,y+20,220,12,sz=8)
s.c(65,92,438,152,28,sz=9.5); s.c(66,252,438,121,28,sz=8)
for i,x,y in ((179,66,216),(180,66,344),(181,84,429),(182,364,429)): s.c(i,x,y)
s.keep(*range(116,179)); s.c(184,t='5')
for n,(m,t,d) in enumerate(((21,'소개','질문 몇 개로 나한테 맞는 동네'),(25,'진행 단계','성향 8 → 싫어요 7 → 결과'),(29,'테스트 시작','약 2분'),(33,'거르기만 하기','‘이건 싫어요’만 바로'),(41,'결과','내 유형 · 남은 동네 · TOP 5, 비교 버튼'))):
    y=153+62*n; s.c(m,756,y); s.c(m+1,756,y,t=str(n+1)); s.c(m+2,785,y-2,t=t); s.c(m+3,785,y+18,t=d)
s.keep(num); s.save()
with zipfile.ZipFile(dst,'w',zipfile.ZIP_DEFLATED) as o:
    for n,b in F.items(): o.writestr(n,b)
a,b=zipfile.ZipFile(src),zipfile.ZipFile(dst); print('changed:',[n for n in a.namelist() if a.read(n)!=b.read(n)],b.testzip())
