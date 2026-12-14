import zipfile,re
src='../내일의_집_기획안_최종_수정_v6.pptx'; dst='../내일의_집_기획안_최종_수정_v7.pptx'
P='ppt/slides/slide1.xml'
z=zipfile.ZipFile(src); x=z.read(P).decode('utf-8'); old=x
L=731520; PX=8305800; R=7680960      # left margin, photo edge, right text edge
def edit(i,f):
    global x
    m=next(m for m in re.finditer(r'<p:(sp|pic)>.*?</p:\1>',x,re.S) if f'<p:cNvPr id="{i}" ' in m[0])
    x=x[:m.start()]+f(m[0])+x[m.end():]
def box(s,X,Y,W,H): return re.sub(r'<a:off [^>]*/><a:ext cx[^>]*/>',f'<a:off x="{X}" y="{Y}"/><a:ext cx="{W}" cy="{H}"/>',s,count=1)
def mv(i,*b,**k):
    def f(s):
        s=box(s,*b)
        for a,c in k.get('rep',[]): assert a in s,(i,a); s=s.replace(a,c)
        return s
    edit(i,f)
W2T=('schemeClr val="bg1"','schemeClr val="tx1"')
# photo on the right, cropped instead of stretched; light dim so the glass cards stay readable
mv(2,PX,0,12192000-PX,6858000,rep=[('<a:stretch>','<a:srcRect l="66500" r="5146"/><a:stretch>')])
mv(3,PX,0,12192000-PX,6858000,rep=[('<a:alpha val="65000"/>','<a:alpha val="25000"/>'),('<a:ln w="12700"><a:solidFill><a:schemeClr val="tx1"/></a:solidFill><a:prstDash val="solid"/></a:ln>','<a:ln><a:noFill/></a:ln>')])
# old left dim becomes the light lower panel
mv(4,0,4907280,PX,6858000-4907280,rep=[('name="text side dim"','name="lower panel"'),('<a:schemeClr val="tx1"><a:alpha val="70000"/></a:schemeClr>','<a:schemeClr val="bg2"/>'),('<a:ln w="12700"><a:solidFill><a:schemeClr val="tx1"/></a:solidFill><a:prstDash val="solid"/></a:ln>','<a:ln><a:noFill/></a:ln>')])
# header row
mv(5,L,205740,274320,274320)
mv(6,L+347472,205740,1600200,274320,rep=[W2T])
mv(20,3108960,205740,2286000,274320,rep=[W2T])
mv(23,R-2286000,205740,2286000,274320,rep=[W2T,('<a:pPr marL="0" indent="0">','<a:pPr marL="0" indent="0" algn="r">')])
# title block
mv(7,L,2148840,6217920,320040)
mv(8,L,2606040,6217920,1965960,rep=[W2T])
# lower panel: team pill, description, period
mv(21,L,5212080,3291840,420624,rep=[('prst="rect"><a:avLst/>','prst="roundRect"><a:avLst><a:gd name="adj" fmla="val 50000"/></a:avLst>'),('<a:noFill/><a:ln/>','<a:solidFill><a:schemeClr val="accent1"/></a:solidFill><a:ln><a:noFill/></a:ln>'),
  ('<a:solidFill><a:schemeClr val="accent1"/></a:solidFill></a:rPr>','<a:solidFill><a:schemeClr val="bg1"/></a:solidFill></a:rPr>'),
  ('<a:pPr marL="0" indent="0">','<a:pPr marL="0" indent="0" algn="ctr">'),('sz="1200" dirty','sz="1400" b="1" dirty'),('sz="1200" b="1"','sz="1400" b="1"'),('txBox="1"','')])
mv(9,L,5824728,R-L,320040,rep=[W2T])
mv(22,L,6190488,R-L,283464,rep=[W2T,('sz="1200"','sz="1400"')])
# glass cards: move each with its contents
def card(ids,dx,dy):
    for i in ids:
        edit(i,lambda s:re.sub(r'<a:off x="(\d+)" y="(\d+)"/>',lambda m:f'<a:off x="{int(m[1])+dx}" y="{int(m[2])+dy}"/>',s,count=1))
card(range(10,15),9372600-8778240,4160520-1920240)
card(range(15,20),8610600-7863840,5257800-3246120)
def line(i,name,x1,y1,w): return f'<p:cxnSp><p:nvCxnSpPr><p:cNvPr id="{i}" name="{name}"/><p:cNvCxnSpPr/><p:nvPr/></p:nvCxnSpPr><p:spPr><a:xfrm><a:off x="{x1}" y="{y1}"/><a:ext cx="{w}" cy="0"/></a:xfrm><a:prstGeom prst="line"><a:avLst/></a:prstGeom><a:ln w="9525"><a:solidFill><a:schemeClr val="accent6"/></a:solidFill></a:ln></p:spPr></p:cxnSp>'
def shp(i,name,g,X,Y,W,H,fill,adj=''): return f'<p:sp><p:nvSpPr><p:cNvPr id="{i}" name="{name}"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="{X}" y="{Y}"/><a:ext cx="{W}" cy="{H}"/></a:xfrm><a:prstGeom prst="{g}"><a:avLst>{adj}</a:avLst></a:prstGeom><a:solidFill><a:schemeClr val="{fill}"/></a:solidFill><a:ln><a:noFill/></a:ln></p:spPr><p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:endParaRPr lang="ko-KR" altLang="en-US"/></a:p></p:txBody></p:sp>'
D=530352; ax=R-D; ay=3913632
x=x.replace('</p:spTree>',line(24,'header line',0,685800,PX)+line(25,'lower line',0,4907280,PX)+shp(26,'arrow circle','ellipse',ax,ay,D,D,'accent1')+shp(27,'arrow','chevron',ax+187452,ay+146304,164592,237744,'bg1','<a:gd name="adj" fmla="val 76000"/>')+'</p:spTree>')
x=x.replace('<p:cSld name="Slide 1"><p:spTree>','<p:cSld name="Slide 1"><p:bg><p:bgPr><a:solidFill><a:schemeClr val="bg1"/></a:solidFill><a:effectLst/></p:bgPr></p:bg><p:spTree>')
with zipfile.ZipFile(dst,'w',zipfile.ZIP_DEFLATED) as o:
    for it in z.infolist(): o.writestr(it,x.encode('utf-8') if it.filename==P else z.read(it.filename))
n=zipfile.ZipFile(dst); z=zipfile.ZipFile(src)
print('changed:',[f for f in z.namelist() if z.read(f)!=n.read(f)], 'same parts:',z.namelist()==n.namelist())
T=lambda s:sorted(re.findall(r'<a:t>(.*?)</a:t>',s)); print('text identical:',T(old)==T(x))
print('notes:',re.findall(r'<a:t>(.*?)</a:t>',z.read('ppt/notesSlides/notesSlide1.xml').decode()))
