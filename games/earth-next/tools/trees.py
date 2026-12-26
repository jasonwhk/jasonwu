# Makes trees/ (leaves.webp, leaves-n.webp, bark.webp, bark-n.webp, trees.bin, trees.json): run trees.cjs first, it writes the raw pictures to the folder given here.
# python3 trees.py <raw folder> <bark_diff.jpg> <bark_nor_gl.jpg>   (bark: bark_brown_02 from Poly Haven, CC0)
import sys,json,os,numpy as np
from PIL import Image
raw,bd,bn=sys.argv[1:4];out=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','trees');os.makedirs(out,exist_ok=True)
j=json.load(open(raw+'/trees.json'));W=j['W']
a=Image.frombytes('RGBA',(W,W),open(raw+'/a.raw','rb').read());b=Image.frombytes('RGB',(W,W),open(raw+'/b.raw','rb').read())
a.save(out+'/leaves.webp',quality=82,alpha_quality=90,exact=True,method=6)
b.resize((W//2,W//2),Image.LANCZOS).save(out+'/leaves-n.webp',quality=80,method=6)
c=np.asarray(Image.open(bd).convert('RGB').resize((512,512),Image.LANCZOS),float);g=c.mean(2,keepdims=True);c=(c*.45+g*.55);c=np.clip(c/c.mean()*140,0,255)
Image.fromarray(c.astype('uint8')).save(out+'/bark.webp',quality=78,method=6);Image.open(bn).convert('RGB').resize((512,512),Image.LANCZOS).save(out+'/bark-n.webp',quality=78,method=6)
open(out+'/trees.bin','wb').write(open(raw+'/trees.bin','rb').read());json.dump(j['head'],open(out+'/trees.json','w'),separators=(',',':'))
for f in sorted(os.listdir(out)):print(f,os.path.getsize(out+'/'+f)//1024,'KB')
