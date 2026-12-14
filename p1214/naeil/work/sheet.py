import sys,glob
from PIL import Image
f=sorted(glob.glob(sys.argv[1]+'/[0-9][0-9].png'))
for k in range(0,len(f),8):
    W=Image.new('RGB',(1640,4*461+10),'#888')
    for i,p in enumerate(f[k:k+8]): W.paste(Image.open(p).convert('RGB').resize((810,456)),(i%2*820+5,i//2*461+5))
    W.save(f'{sys.argv[1]}/sheet{k//8+1}.png')
