"""The sheet of large details: hand, shoulder, hips and boot; original beside model"""
import sheets as S
from PIL import Image, ImageDraw
T=[('Кисть',[('front',(0,310,72,408)),('front-left',(172,310,244,408)),('left',(76,310,164,410))]),('Плечо',[('front',(12,262,112,346)),('left',(82,262,176,346)),('back-right',(164,262,250,346))]),('Бёдра',[('front',(60,350,220,430))]),('Ботинок',[('front',(45,398,137,466)),('left',(35,392,170,470))])]
R=[]
for t,L in T:
    I=[]
    for v,b in L: im=Image.open(S.crop('stage1',v,b,8,f'{S.R}/renders/stage1/_t.png')); I.append((v,im.resize((round(im.width*400/im.height),400),Image.LANCZOS)))
    R.append((t,I))
W=max(sum(i.width+20 for _,i in I) for _,I in R)+20; o=Image.new('RGB',(W,460*len(R)),(255,255,255)); d=ImageDraw.Draw(o)
for r,(t,I) in enumerate(R):
    x=20
    for v,i in I: o.paste(i,(x,r*460+48)); d.text((x,r*460+8),f'{t} · {v}: оригинал | модель',font=S.font(24),fill=(20,20,30)); x+=i.width+20
p=S.R+'/renders/stage1/details.png'; o.save(p); print(p)
