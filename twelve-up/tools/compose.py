# python tools/compose.py take/ out/   Blends the motion blur and builds the phone reveal. Needs Pillow.
import sys,glob,os
from multiprocessing import Pool
from PIL import Image,ImageFilter,ImageDraw,ImageEnhance,ImageChops
W,H=1080,1920; T,O=sys.argv[1:3]; os.makedirs(f'{O}/full',exist_ok=True); os.makedirs(f'{O}/cut',exist_ok=True)
def ss(a,b,x):
    t=min(1,max(0,(x-a)/(b-a))); return t*t*t*(t*(t*6-15)+10)
def rr(w,h,r):
    m=Image.new('L',(w*2,h*2)); ImageDraw.Draw(m).rounded_rectangle((0,0,w*2-1,h*2-1),r*2,fill=255); return m.resize((w,h),Image.BILINEAR)
def one(f):
    fs=sorted(glob.glob(f'{T}/{f:05d}-*.jpg')); im=Image.open(fs[0]).convert('RGB')
    for i,p in enumerate(fs[1:],2): im=Image.blend(im,Image.open(p).convert('RGB'),1/i)
    w,h=im.size; im=im.crop((0,0,w,h//2*2)); h=im.size[1]; im.save(f'{O}/full/{f:05d}.jpg',quality=95)
    t=f/30; z=ss(5.5,6.05,t)*(1-ss(8.8,9.5,t))
    if z<=0.0005: im.crop((0,(h-H)//2,W,(h-H)//2+H)).save(f'{O}/cut/{f:05d}.jpg',quality=96); return
    s=1-.3*z; pw,ph=round(W*s),round(h*s); r=round(105*s*min(1,z*4)); b=round(17*min(1,z*3))
    x,y=(W-pw)//2,round((H-ph)/2)
    bg=im.crop((0,(h-H)//2,W,(h-H)//2+H)).resize((135,240),Image.BILINEAR).filter(ImageFilter.GaussianBlur(9)).resize((W,H),Image.BICUBIC); bg=ImageEnhance.Brightness(bg).enhance(.62)
    sh=Image.new('L',(135,240)); ImageDraw.Draw(sh).rounded_rectangle(((x-b)/8,(y-b)/8+4,(x+pw+b)/8,(y+ph+b)/8+4),(r+b)/8,fill=150); sh=sh.filter(ImageFilter.GaussianBlur(5)).resize((W,H),Image.BICUBIC)
    bg.paste((4,14,18),(0,0),sh)
    if b>0:
        for e,c in ((b,(196,143,96)),(b-4,(9,14,16))):
            if e>0: bg.paste(Image.new('RGB',(pw+2*e,ph+2*e),c),(x-e,y-e),rr(pw+2*e,ph+2*e,r+e))
    bg.paste(im.resize((pw,ph),Image.LANCZOS),(x,y),rr(pw,ph,max(r,1)) if r else None)
    bg.save(f'{O}/cut/{f:05d}.jpg',quality=96)
if __name__=='__main__':
    with Pool(4) as p: p.map(one,range(315),chunksize=8)
