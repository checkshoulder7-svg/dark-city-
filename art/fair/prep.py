import os; os.chdir(os.path.dirname(os.path.abspath(__file__)))
import base64, io
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from PIL import Image
R='../../node_modules/@fontsource-variable/'
def face(path, wght, fam, css):
    f=TTFont(R+path); f=instancer.instantiateVariableFont(f,{'wght':wght}); n=f['name']; names={1:fam+' '+str(css),2:'Regular',4:fam+' '+str(css),6:(fam+str(css)).replace(' ',''),16:None,17:None}
    for i,v in names.items():
        n.removeNames(nameID=i)
        if v: n.setName(v,i,3,1,0x409); n.setName(v,i,1,0,0)
    f.flavor=None; b=io.BytesIO(); f.save(b); return "@font-face{font-family:'%s';font-weight:%d;src:url(data:font/ttf;base64,%s) format('truetype')}"%(fam,css,base64.b64encode(b.getvalue()).decode())
css=''.join([face('overpass/files/overpass-latin-wght-normal.woff2',400,'Overpass',400),face('overpass/files/overpass-latin-wght-normal.woff2',620,'Overpass',600),face('big-shoulders/files/big-shoulders-latin-wght-normal.woff2',600,'Shoulders',600)])
open('fonts.css','w').write(css); print(len(css)//1024,'KB of fonts')
if not os.path.exists('/tmp/sky0.png'): raise SystemExit # sky.jpg is kept here; the big picture comes from skyline.html?528,230,230,0,0,0
im=Image.open('/tmp/sky0.png').convert('RGB'); W,H=im.size; im=im.crop((0,int(H*.045),W,int(H*.80))); W,H=im.size; m=Image.new('L',(1,H))
for y in range(H):
    t=y/H; k=1 if t<.44 else max(0,1-((t-.44)/.50)); m.putpixel((0,y),int(255*(k*k*(3-2*k))))
im=Image.composite(im,Image.new('RGB',(W,H),(10,11,17)),m.resize((W,H))); im.save('sky.jpg',quality=92,subsampling=0); print(im.size)
