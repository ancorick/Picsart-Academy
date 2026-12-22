"""The two heads to choose from, on one sheet"""
import os, sheets as S
from PIL import Image, ImageDraw
D=S.R+'/renders/heads/'; W,H=560,867; o=Image.new('RGB',(W*3,(H+44)*2+440),S.BG); d=ImageDraw.Draw(o)
for r,(t,s) in enumerate((('A','A · голова по master'),('B','B · голова из 4_liked_head на том же теле, в белом'))):
    y=r*(H+44); d.text((14,y+8),s,font=S.font(26),fill=(15,20,30))
    for i,v in enumerate(('front','34','side')): o.paste(S.on(Image.open(f'{D}{t}_{v}.png').convert('RGBA')).resize((W,H),Image.LANCZOS),(i*W,y+44))
y=(H+44)*2; d.text((14,y+6),'Сами картинки из 4_liked_head',font=S.font(26),fill=(15,20,30))
for i,v in enumerate(('front','34','side')):
    im=Image.open(f'{os.path.dirname(S.R)}/robot_originals/4_liked_head/{v}.png').convert('RGB'); im.thumbnail((W-10,395)); o.paste(im,(i*W+(W-im.width)//2,y+44))
o.save(D+'heads.png')
