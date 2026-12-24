import sys, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
def bloom(src,dst,k=.4,vig=.34):
    a=np.asarray(Image.open(src).convert('RGB')).astype(np.float32)/255; h,w,_=a.shape; u=min(h,w)
    hot=np.clip(a-.62,0,None)*2.2
    g=sum(gaussian_filter(hot,(u*r,u*r,0))*m for r,m in ((.006,.5),(.022,.6),(.07,.8)))
    a=1-(1-a)*(1-np.clip(g*k,0,1))
    y,x=np.mgrid[0:h,0:w]; d=np.hypot((x/w-.5)*1.05,(y/h-.48)*1.05); a*=(1-vig*np.clip((d-.32)/.42,0,1)**1.6)[...,None]
    Image.fromarray((np.clip(a,0,1)*255+np.random.default_rng(1).random(a.shape)).clip(0,255).astype(np.uint8)).save(dst)
for p in sys.argv[1:]: bloom(p,p.replace('.png','_p.png'))
