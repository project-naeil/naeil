import zipfile,re,sys
def deck(f):
    z=zipfile.ZipFile(f); r=z.read('ppt/_rels/presentation.xml.rels').decode(); m={}
    for e in re.findall(r'<Relationship [^>]*>',r): m[re.search(r' Id="(.*?)"',e)[1]]='ppt/'+re.search(r'Target="(.*?)"',e)[1]
    out=[]
    for i in re.findall(r'<p:sldId [^>]*r:id="(\w+)"',z.read('ppt/presentation.xml').decode()):
        x=z.read(m[i]).decode(); L=[]
        for s in re.finditer(r'<p:(sp|pic|cxnSp|graphicFrame)>.*?</p:\1>',x,re.S):
            s=s[0]; o=re.search(r'<a:off x="(-?\d+)" y="(-?\d+)"/><a:ext cx="(\d+)" cy="(\d+)"',s)
            L.append((re.search(r'name="(.*?)"',s)[1],o and tuple(round(int(v)/12700,1) for v in o.groups()),''.join(re.findall('<a:t>(.*?)</a:t>',s)),tuple(re.findall(r' sz="(\d+)"',s))[:1],tuple(re.findall(r'(?:srgb|scheme)Clr val="(\w+)"',s))[:3]))
        out.append((m[i],L))
    return out
a,b=deck(sys.argv[1]),deck(sys.argv[2]); print(len(a),len(b))
for k,(p,q) in enumerate(zip(a,b),1):
    if p[1]!=q[1]: print('page',k,q[0],'\n - ',[s for s in p[1] if s not in q[1]][:6],'\n + ',[s for s in q[1] if s not in p[1]][:6])
