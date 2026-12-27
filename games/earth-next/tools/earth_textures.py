# Makes earth-land.jpg (land colours, spread out under the sea) and earth-aux.jpg (red: city lights, green: water, blue: clouds)
# from NASA's Blue Marble and Black Marble (public domain, as shipped in the npm package three-globe). The clouds are noise.
import sys
from PIL import Image
import numpy as np
from scipy import ndimage as nd
src,out=sys.argv[1:3]
A=np.asarray(Image.open(src+'/earth-blue-marble.jpg').convert('RGB')).astype(np.float32)
W0=np.asarray(Image.open(src+'/earth-water.png').convert('L').resize((4096,2048),Image.BICUBIC)).astype(np.float32)
r,g,b=A[...,0],A[...,1],A[...,2]
print('water map mean',W0.mean(),W0[1024,2048+100],W0[800,2300])
w=((b>r*1.35+6)&(b>g*1.12)&(r<95))|((A.max(-1)<26)&(b>=r))
w=nd.binary_opening(w)|(W0>128)&(r<110)
land=~nd.binary_dilation(w,iterations=3)
idx=nd.distance_transform_edt(~land,return_distances=False,return_indices=True)
L=A[idx[0],idx[1]]
bl=np.stack([nd.gaussian_filter(L[...,i],14) for i in range(3)],-1)
m=nd.gaussian_filter((~land).astype(np.float32),2)[...,None]
Image.fromarray((L*(1-m)+bl*m).clip(0,255).astype(np.uint8)).save(out+'/earth-land.jpg',quality=80)
n=np.asarray(Image.open(src+'/earth-night.jpg').convert('RGB')).astype(np.float32)
li=nd.zoom(np.clip((n[...,0]-np.maximum(18,n[...,2]*.55))*5,0,255),.5,order=1)
wm=nd.zoom(w.astype(np.float32)*255,.5,order=1)
rng=np.random.default_rng(4);H,W=1024,2048
La,Lo=np.meshgrid(np.pi/2-(np.arange(H)+.5)/H*np.pi,(np.arange(W)+.5)/W*2*np.pi-np.pi,indexing='ij')
P=np.stack([np.cos(La)*np.cos(Lo),np.sin(La),np.cos(La)*np.sin(Lo)])
V=rng.random((64,64,64)).astype(np.float32)
def fb(p,f,o,g=.55):
    s=0;a=1;t=0
    for i in range(o): s=s+a*nd.map_coordinates(V,(p+i*1.37)*f+31.7,order=1,mode='grid-wrap');t+=a;a*=g;f*=2.03
    return s/t
q=np.stack([fb(P,2.2,4),fb(P+5,2.2,4),fb(P+9,2.2,4)])-.5
p2=(P+q*.9)*np.array([1,1.9,1])[:,None,None]
c=fb(p2,3.1,8,.6);d=np.degrees(La)
band=.05*np.exp(-(d/9)**2)+.07*np.exp(-((np.abs(d)-55)/16)**2)-.07*np.exp(-((np.abs(d)-24)/10)**2)
c=np.clip((c+band-np.quantile(c+band,.56))/.15,0,1);c=c*c*(3-2*c)
aux=np.stack([li,wm,c*255],-1).clip(0,255).astype(np.uint8)
Image.fromarray(aux).save(out+'/earth-aux.jpg',quality=82,subsampling=0)
v=Image.new('RGB',(1400,2100));v.paste(Image.open(out+'/earth-land.jpg').resize((1400,700)),(0,0));v.paste(Image.fromarray(aux[...,0]).resize((1400,700)),(0,700));v.paste(Image.fromarray(aux[...,2]).resize((1400,700)),(0,1400));v.save('/tmp/c.jpg')
