#!/usr/bin/env python3
"""render.py plan.json outdir [-j 4]  -> outdir/clips/NNN.mp4 + outdir/video.mp4 (sin audio)
Planos de imagen: cámara 2.5D con mapa de profundidad (parallax), partículas, golpe de zoom, sello/reloj/rótulo.
Planos con gráfico: los hace rgraf.js (Chromium) con la imagen del plano de fondo."""
import json, sys, os, subprocess, math, random, argparse, numpy as np, cv2
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont, ImageFilter
K=os.path.dirname(os.path.abspath(__file__));W,H,FPS=1920,1080,24
FA=os.path.join(K,'fonts','Anton-Regular.ttf')
def ease(x):x=min(1,max(0,x));return x*x*(3-2*x)
def cover(img,w,h):
    ih,iw=img.shape[:2];s=max(w/iw,h/ih);r=cv2.resize(img,(int(iw*s+.5),int(ih*s+.5)),interpolation=cv2.INTER_CUBIC if s>1 else cv2.INTER_AREA)
    y0=(r.shape[0]-h)//2;x0=(r.shape[1]-w)//2;return r[y0:y0+h,x0:x0+w]
def overlay_png(kind,txt):
    """devuelve (RGBA numpy, x, y) del rótulo"""
    if kind=='sello':
        f=ImageFont.truetype(FA,86);tw=f.getbbox(txt)[2];w,h=tw+70,140;im=Image.new('RGBA',(w+40,h+40),(0,0,0,0));d=ImageDraw.Draw(im)
        d.rectangle([20,20,20+w,20+h],outline=(255,42,42,235),width=9);d.text((20+w/2,20+h/2+4),txt,font=f,fill=(255,42,42,240),anchor='mm')
        im=im.rotate(7,expand=True,resample=Image.BICUBIC);return np.array(im),W-im.width-110,90
    if kind=='reloj':
        f=ImageFont.truetype(FA,100);tw=f.getbbox(txt)[2];w,h=tw+60,150;im=Image.new('RGBA',(w+60,h+60),(0,0,0,0));d=ImageDraw.Draw(im)
        d.rounded_rectangle([30,30,30+w,30+h],radius=22,fill=(10,10,10,235),outline=(255,42,42,255),width=8)
        g=Image.new('RGBA',im.size,(0,0,0,0));dg=ImageDraw.Draw(g);dg.text((30+w/2,30+h/2+6),txt,font=f,fill=(255,40,40,200),anchor='mm');g=g.filter(ImageFilter.GaussianBlur(10))
        im=Image.alpha_composite(im,g);d=ImageDraw.Draw(im);d.text((30+w/2,30+h/2+6),txt,font=f,fill=(255,60,60,255),anchor='mm');return np.array(im),W-im.width-90,80
    f=ImageFont.truetype(FA,92);tw=f.getbbox(txt)[2];im=Image.new('RGBA',(tw+80,160),(0,0,0,0));d=ImageDraw.Draw(im)
    d.text((40,80),txt,font=f,fill=(255,212,0,255),anchor='lm',stroke_width=8,stroke_fill=(0,0,0,230));return np.array(im),(W-im.width)//2,700
def blend(fr,ov,x,y,a,sc=1.0):
    if a<=0:return
    o=ov
    if sc!=1:o=cv2.resize(ov,None,fx=sc,fy=sc,interpolation=cv2.INTER_LINEAR);x=int(x-(o.shape[1]-ov.shape[1])/2);y=int(y-(o.shape[0]-ov.shape[0])/2)
    h,w=o.shape[:2];x0,y0=max(0,x),max(0,y);x1,y1=min(W,x+w),min(H,y+h)
    if x1<=x0 or y1<=y0:return
    sub=o[y0-y:y1-y,x0-x:x1-x].astype(np.float32);al=sub[...,3:4]/255*a
    fr[y0:y1,x0:x1]=(fr[y0:y1,x0:x1]*(1-al)+sub[...,2::-1]*al).astype(np.uint8)
def shot(args):
    i,s,out,parts=args;fn=os.path.join(out,'clips',f'{i:03d}.mp4')
    if os.path.exists(fn):return fn
    n=max(2,round(s['t1']*FPS)-round(s['t0']*FPS));M=1.12  # margen para mover la cámara
    img=cv2.imread(s['src']);
    if img is None: img=np.full((H,W,3),20,np.uint8)
    big=cover(img,int(W*M),int(H*M));dp_f=os.path.join(os.path.dirname(s['src']),'depth',os.path.basename(s['src']))
    dp=cv2.imread(dp_f,cv2.IMREAD_UNCHANGED);dp=(cover(dp,int(W*M),int(H*M)).astype(np.float32)/65535) if dp is not None else np.tile(np.linspace(0,1,int(H*M))[:,None],(1,int(W*M))).astype(np.float32)
    gx,gy=np.meshgrid(np.arange(W,dtype=np.float32),np.arange(H,dtype=np.float32));cx,cy=W/2,H/2;bw,bh=big.shape[1],big.shape[0]
    cam=s.get('cam','in');rnd=random.Random(i);dust=[[rnd.random()*W,rnd.random()*H,rnd.uniform(1,3.2),rnd.uniform(-.4,.4),rnd.uniform(-.6,-.1),rnd.uniform(.15,.5)] for _ in range(50)]
    ovs=[(o['k'],)+overlay_png(o['k'],o['txt']) for o in s.get('over',[])]
    p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-c:v','libx264','-preset','veryfast','-crf','17','-pix_fmt','yuv420p',fn],stdin=subprocess.PIPE)
    hit=s.get('hit')
    for f in range(n):
        u=ease(f/(n-1));t=f/FPS
        z={'in':1+.07*u,'in2':1.04+.06*u,'out':1.09-.07*u}.get(cam,1.05)
        dx={'panR':-40+80*u,'panL':40-80*u}.get(cam,0);dy={'crane':30-60*u}.get(cam,0)
        if cam in('in','in2','out'):dx=12*math.sin(u*math.pi*.5)
        if hit and t>=hit: z*=1.15
        # mapeo: coordenadas de salida -> fuente con parallax según profundidad muestreada sin desplazar
        sx=(gx-cx)/z+bw/2;sy=(gy-cy)/z+bh/2
        d=cv2.remap(dp,sx,sy,cv2.INTER_LINEAR);pp=.35+.9*d
        fr=cv2.remap(big,sx+dx*pp,sy+dy*pp,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT)
        # partículas
        lay=np.zeros_like(fr)
        for q in dust:
            x=(q[0]+q[3]*f*2)%W;y=(q[1]+q[4]*f*2)%H;cv2.circle(lay,(int(x),int(y)),int(q[2]),(int(200*q[5]),int(215*q[5]),int(230*q[5])),-1,cv2.LINE_AA)
        fr=cv2.add(fr,cv2.GaussianBlur(lay,(0,0),1.2))
        for k,ov,ox,oy in ovs:
            a0=.35 if k!='rotulo' else .2;a=min(1,max(0,(t-a0)/.18))
            sc=1+max(0,1-(t-a0)/.2)*.6 if k=='sello' else 1
            blend(fr,ov,ox,oy,a,sc)
        p.stdin.write(fr.tobytes())
    p.stdin.close();p.wait();return fn
def main():
    ap=argparse.ArgumentParser();ap.add_argument('plan');ap.add_argument('out');ap.add_argument('-j',type=int,default=4);a=ap.parse_args()
    P=json.load(open(a.plan));S=P['shots'];os.makedirs(os.path.join(a.out,'clips'),exist_ok=True)
    jobs=[(i,s,a.out,None) for i,s in enumerate(S) if 'graf' not in s]
    with Pool(a.j) as pool:
        for k,_ in enumerate(pool.imap_unordered(shot,jobs)):
            if k%10==0:print(f'imagen {k}/{len(jobs)}',flush=True)
    g=[{'i':i,'src':s['src'],'type':s['graf'].get('type'),'p':s['graf'].get('p',{}),'d':(round(s['t1']*FPS)-round(s['t0']*FPS))/FPS,'t0':s['t0']} for i,s in enumerate(S) if 'graf' in s]
    if g:
        json.dump(g,open(os.path.join(a.out,'grafjobs.json'),'w'),ensure_ascii=False)
        env=dict(os.environ,NODE_PATH=os.path.join(K,'node_modules')+':/usr/local/lib/node_modules');subprocess.run(['node',os.path.join(K,'rgraf.js'),os.path.join(a.out,'grafjobs.json'),os.path.join(a.out,'clips')],check=True,env=env)
    with open(os.path.join(a.out,'clips.txt'),'w') as f:
        for i in range(len(S)):f.write(f"file 'clips/{i:03d}.mp4'\n")
    subprocess.run(['ffmpeg','-y','-loglevel','error','-f','concat','-safe','0','-i',os.path.join(a.out,'clips.txt'),'-c','copy',os.path.join(a.out,'video.mp4')],check=True)
    print('video.mp4 listo')
if __name__=='__main__':main()
