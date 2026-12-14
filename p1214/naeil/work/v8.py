import zipfile,re,io
from PIL import Image
src='../내일의_집_기획안_최종_수정_v7.pptx'; dst='../내일의_집_기획안_최종_수정_v8.pptx'
MAIN='0F5F3E'; DARK='073E27'; PALE='DDECE4'
z=zipfile.ZipFile(src); F={n:z.read(n) for n in z.namelist()}
g=lambda n:F[n].decode('utf-8')
def put(n,s): F[n]=s.encode('utf-8')
def rep(s,a,b,n=None):
    c=s.count(a); assert c and (n is None or c==n),(a[:60],c); return s.replace(a,b)
S=lambda i:f'ppt/slides/slide{i}.xml'; R=lambda i:f'ppt/slides/_rels/slide{i}.xml.rels'
# theme
t=g('ppt/theme/theme1.xml'); t=rep(t,'1FAE66',MAIN,1); t=rep(t,'0F7F49',DARK,3); t=rep(t,'E8F6EE',PALE,1); put('ppt/theme/theme1.xml',t)
# hard-coded lime text on 4, 5
for i in (4,5): put(S(i),rep(g(S(i)),'<a:srgbClr val="92D050"/>','<a:schemeClr val="accent1"/>',1))
# slide 5 card: its outline was almost the fill color; keep it invisible
x=g(S(5)); A='<a:solidFill><a:schemeClr val="bg2"/></a:solidFill><a:ln w="12700"><a:solidFill><a:schemeClr val="accent2"/>'
print('card outline:',x.count(A)); put(S(5),x.replace(A,A.replace('accent2','bg2')))
# green icon pictures: remap green->new green, keep white parts and alpha
new=tuple(int(MAIN[k:k+2],16) for k in (0,2,4))
def remap(b,lo,hi=(255,255,255)):
    im=Image.open(io.BytesIO(b)).convert('RGBA'); r,_,_,a=im.split()
    ch=[r.point([max(0,min(255,round(lo[k]+(hi[k]-lo[k])*max(0,(v-33))/222))) for v in range(256)]) for k in range(3)]
    o=io.BytesIO(); Image.merge('RGBA',ch+[a]).save(o,'PNG'); return o.getvalue()
old_logo=F['ppt/media/image1.png']
for k in (1,8,9,10,22,23,24,25,26): F[f'ppt/media/image{k}.png']=remap(F[f'ppt/media/image{k}.png'],new)
F['ppt/media/image30.png']=remap(old_logo,(255,255,255),new)      # white house for dark backgrounds
for i in (8,23): put(R(i),rep(g(R(i)),'media/image1.png','media/image30.png',1))
# slide 12 table is one picture: recolor only its green pixels
im=Image.open(io.BytesIO(F['ppt/media/image27.png'])).convert('RGBA'); h=lambda c:tuple(int(c[k:k+2],16) for k in (0,2,4))
stops=[(15,h(MAIN)),(232,h(PALE)),(255,(255,255,255))]; cache={}
def gp(p):
    r,gg,b,a=p
    if gg-r<4 or gg<b: return p
    if p not in cache:
        v=max(15,r); (u,c),(w,d)=next((stops[k],stops[k+1]) for k in (0,1) if v<=stops[k+1][0]); t=(v-u)/(w-u)
        cache[p]=tuple(round(c[k]+(d[k]-c[k])*t) for k in range(3))+(a,)
    return cache[p]
q=Image.new('RGBA',im.size); q.putdata([gp(p) for p in im.getdata()]); o=io.BytesIO(); q.save(o,'PNG'); F['ppt/media/image27.png']=o.getvalue()
# ERD: "green header" must stay distinct from the black one
put(S(11),g(S(11)).replace('schemeClr val="tx2"','schemeClr val="accent1"'))
# slide 8: green text sitting on the black header bar -> pale green
x=g(S(8)); bar=None
def f8(m):
    s=m[0]; o=re.search(r'<a:off x="(\d+)" y="(\d+)"/><a:ext cx="(\d+)" cy="(\d+)"',s)
    if o and 1850000<int(o[2])<2320000 and '<a:t>' in s and 'accent1' in s:
        print('s8 bar text:',re.findall('<a:t>(.*?)</a:t>',s)); s=re.sub(r'(<a:rPr.*?)accent1',r'\1accent2',s)
    return s
put(S(8),re.sub(r'<p:sp>.*?</p:sp>',f8,x,flags=re.S))
# closing slide: deep green veil instead of black, pale green highlights
x=g(S(23)); x=rep(x,'accent1','accent2',2); x=rep(x,'schemeClr val="tx1"','schemeClr val="tx2"',4); put(S(23),x)
# ---------- cover ----------
im=Image.open('../naeil_backup/jamsil.webp').convert('RGB'); o=io.BytesIO(); im.save(o,'JPEG',quality=93); F['ppt/media/image29.jpg']=o.getvalue()
put(R(1),rep(g(R(1)),'media/image2.jpg','media/image29.jpg',1))
x=g(S(1)); W,H=im.size; keep=H*(12192000-8305800)/6858000/W
x=rep(x,'<a:srcRect l="66500" r="5146"/>',f'<a:srcRect l="{round((1-keep)*100000)}"/>',1)
x=rep(x,'밤 골목 주택가 사진','석촌호수와 잠실 풍경 사진',1)
sps=re.findall(r'<p:sp>.*?</p:sp>',x,re.S); by={int(re.search(r'cNvPr id="(\d+)"',s)[1]):s for s in sps}
assert 'photo dim' in by[3]; x=x.replace(by[3],'')             # no dimming
def style(s):                                                     # readable on a bright photo
    if 'glass card' in s: return s.replace('<a:alpha val="18000"/>','<a:alpha val="90000"/>')
    if 'name="Text' in s and '>89<' not in s and '>4.2만<' not in s:
        return s.replace('schemeClr val="bg1"','schemeClr val="tx1"' if 'sz="1200"' in s else 'schemeClr val="accent5"')
    return s
nid=28
def clone(s,dy,texts):
    global nid
    s=re.sub(r'cNvPr id="\d+"',f'cNvPr id="{nid}"',s,count=1); nid+=1
    s=re.sub(r'(<a:off x="\d+" y=")(\d+)',lambda m:m[1]+str(int(m[2])+dy),s,count=1)
    for a,b in texts.items(): s=s.replace(f'<a:t>{a}</a:t>',f'<a:t>{b}</a:t>')
    return s
extra=''
up=-2*(5257800-4160520)
for ids,tx in ((range(10,15),{'89':'39.9%','서교동 안심점수':'서울 1인 가구 비율','서울 상위 12%':'국가데이터처 (2024)'}),(range(15,20),{'4.2만':'TOP 5','편의시설 데이터':'맞춤 동네 추천','DB 적재 완료':'동네궁합테스트'})):
    for i in ids:
        s=style(by[i]); x=x.replace(by[i],s); c=clone(s,up,tx)
        if '39.9%' in c: c=c.replace('sz="1600"','sz="1100"')
        extra+=c
x=rep(x,'</p:spTree>',extra+'</p:spTree>',1); put(S(1),x)
with zipfile.ZipFile(dst,'w',zipfile.ZIP_DEFLATED) as out:
    for n,b in F.items(): out.writestr(n,b)
from xml.dom import minidom
for n in F:
    if n.endswith(('.xml','.rels')): minidom.parseString(F[n])
ct=g('[Content_Types].xml'); print('jpg' in ct,'png' in ct,'ids unique:',len(set(re.findall('cNvPr id="(\\d+)"',x)))==len(re.findall('cNvPr id="(\\d+)"',x)))
T=lambda s:re.findall('<a:t>(.*?)</a:t>',s)
a=zipfile.ZipFile(src)
for i in range(1,24):
    o,n=T(a.read(S(i)).decode()),T(g(S(i)))
    if o!=n: print('text differs on slide',i,[q for q in n if q not in o],[q for q in o if q not in n])
