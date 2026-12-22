"""Comparison sheets. python sheets.py views <tag> | overlay <tag> | crop <tag> <view> x0 y0 x1 y1 [zoom] (pixels of the original)"""
import os, sys
from PIL import Image, ImageDraw, ImageFont, ImageChops
import numpy as np
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); O=os.path.join(os.path.dirname(R),'robot_originals','1_master')
V=['front','front-left','left','right','back','back-right']; BG=(148,169,189)
def font(s): return ImageFont.truetype('C:/Windows/Fonts/segoeui.ttf',s)
def on(im,bg=BG):
    b=Image.new('RGBA',im.size,bg+(255,)); b.alpha_composite(im); return b.convert('RGB')
PAD=8
def orig(v,k,q=None):
    a=Image.open(f'{q or O+"/original"}/{v}.png').convert('RGBA'); im=Image.new('RGBA',(a.width+2*PAD,a.height+2*PAD)); im.paste(a,(PAD,PAD)); return im.resize((im.width*k,im.height*k),Image.LANCZOS)
def ren(tag,v,k):
    im=Image.open(f'{R}/renders/{tag}/{v}.png').convert('RGBA'); w,h=(q+2*PAD for q in Image.open(f'{O}/original/{v}.png').size); return im.resize((w*k,h*k),Image.LANCZOS)
def views(tag,k=2,vs=V,cols=3,name='views'):
    W,H=316*k,486*k; rows=-(-len(vs)//cols); S=Image.new('RGB',(W*2*cols,(H+40)*rows),BG); d=ImageDraw.Draw(S)
    for i,v in enumerate(vs):
        x,y=(i%cols)*2*W,(i//cols)*(H+40)
        for j,im in enumerate((on(orig(v,k)),on(ren(tag,v,k)))): S.paste(im,(x+j*W+(W-im.width)//2,y+40))
        d.text((x+10,y+6),v+' · оригинал',font=font(22),fill=(20,20,30)); d.text((x+W+10,y+6),'модель',font=font(22),fill=(20,20,30))
        if i%cols: d.line((x,y,x,y+H+40),fill=(110,130,150),width=2)
    p=f'{R}/renders/{tag}/{name}.png'; S.save(p); return p
def scarf(v):
    return np.array(orig(v,1,O+'/scarf_layer'))[...,3]>40
def overlay(tag,k=3):
    W,H=316*k,486*k; S=Image.new('RGB',(W*3,H*2+80),(255,255,255)); d=ImageDraw.Draw(S)
    for i,v in enumerate(V):
        a=np.array(orig(v,k))[...,3]>127; b=np.array(ren(tag,v,k))[...,3]>127
        s=np.array(Image.fromarray(scarf(v)).resize((a.shape[1],a.shape[0]))); c=np.full(a.shape+(3,),255,np.uint8)
        c[a&b]=(205,210,216); c[a&~b]=(228,60,60); c[b&~a]=(50,110,230); c[s&~b]=(240,225,190)
        m=~s; iou=(a&b&m).sum()/((a|b)&m).sum(); x,y=(i%3)*W,(i//3)*(H+40); S.paste(Image.fromarray(c),(x+(W-a.shape[1])//2,y+40)); d.text((x+10,y+4),f'{v}: совпадение {iou*100:.1f}%',font=font(24),fill=(20,20,30)); print(v,round(iou*100,1))
    p=f'{R}/renders/{tag}/overlay.png'; S.save(p); return p
def crop(tag,v,b,z=8,out=None):
    b=[q+PAD for q in b]; x0,y0,x1,y1=b; A=on(orig(v,4)).crop([q*4 for q in b]); im=Image.open(f'{R}/renders/{tag}/{v}.png').convert('RGBA'); w=Image.open(f'{O}/original/{v}.png').width+2*PAD; s=im.width/w
    B=on(im).crop([round(q*s) for q in b]); w,h=(x1-x0)*z,(y1-y0)*z; S=Image.new('RGB',(w*2+10,h),(255,255,255)); S.paste(A.resize((w,h),Image.LANCZOS),(0,0)); S.paste(B.resize((w,h),Image.LANCZOS),(w+10,0))
    p=out or f'{R}/renders/{tag}/crop_{v}_{x0-PAD}_{y0-PAD}.png'; S.save(p); return p
if __name__=='__main__':
    a=sys.argv
    if a[1]=='views': print(views(a[2],2,a[3].split(',') if len(a)>3 else V))
    if a[1]=='overlay': print(overlay(a[2]))
    if a[1]=='crop': print(crop(a[2],a[3],[int(q) for q in a[4:8]],int(a[8]) if len(a)>8 else 8))
