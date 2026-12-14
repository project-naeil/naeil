import zipfile,io,shutil
from PIL import Image,ImageChops
N=512
D='C:/Users/mbc/Downloads/'
ref=zipfile.ZipFile(D+'내일의 집 기획안 (발표용) 수정본 (2).pptx')
def orig(i): return Image.open(io.BytesIO(ref.read(f'ppt/media/image{i}.png'))).convert('RGBA')
def cur(i): return Image.open(f'x/ppt/media/image{i}.png').convert('RGBA')
def square(im):
    w=Image.new('RGBA',im.size,'white'); w.alpha_composite(im)
    box=ImageChops.difference(w.convert('RGB'),Image.new('RGB',im.size,'white')).convert('L').point(lambda v:255 if v>12 else 0).getbbox()
    im=im.crop(box); k=N/max(im.size); im=im.resize((round(im.width*k),round(im.height*k)),Image.LANCZOS)
    bg=(255,255,255,0); o=Image.new('RGBA',(N,N),bg); o.paste(im,((N-im.width)//2,(N-im.height)//2)); return o
def tint(im,c):
    o=Image.new('RGBA',im.size,c+(0,)); o.putalpha(im.getchannel('A')); return o
def python(im):
    # upper snake blue, lower snake yellow: split the two separate shapes
    from PIL import ImageDraw
    a=im.getchannel('A'); m=a.point(lambda v:255 if v>60 else 0); W,H=im.size
    s=next((x,y) for y in range(H) for x in range(W) if m.getpixel((x,y)))
    ImageDraw.floodfill(m,s,128); top=m.point(lambda v:255 if v==128 else 0)
    from PIL import ImageFilter
    top=top.filter(ImageFilter.MaxFilter(3))
    rgb=Image.composite(Image.new('RGB',im.size,(55,118,171)),Image.new('RGB',im.size,(255,212,59)),top)
    o=rgb.convert('RGBA'); o.putalpha(a); return o
def env(im):
    o=Image.new('RGBA',im.size,(0,0,0,255)); o.alpha_composite(tint(im,(234,209,78))); return o
out={11:square(Image.open('vs.png').convert('RGBA')),12:square(python(cur(12))),13:square(tint(cur(13),(9,46,32))),
 14:square(orig(4)),15:square(orig(7)),16:square(orig(5)),17:square(env(cur(17))),18:square(orig(6))}
S=Image.new('RGB',(4*300,600),'white')
new={}
for k,(i,im) in enumerate(out.items()):
    b=io.BytesIO(); im.save(b,'PNG'); new[f'ppt/media/image{i}.png']=b.getvalue()
    t=im.resize((260,260)); S.paste(t,(k%4*300+20,k//4*300+20),t)
S.save('new.png')
with zipfile.ZipFile('src.pptx') as a, zipfile.ZipFile('../내일의_집_기획안_최종_수정_v6.pptx','w',zipfile.ZIP_DEFLATED) as b:
    for it in a.infolist(): b.writestr(it,new.get(it.filename,a.read(it.filename)))
a=zipfile.ZipFile('src.pptx'); b=zipfile.ZipFile('../내일의_집_기획안_최종_수정_v6.pptx')
print(a.namelist()==b.namelist(),[n for n in a.namelist() if a.read(n)!=b.read(n)])
