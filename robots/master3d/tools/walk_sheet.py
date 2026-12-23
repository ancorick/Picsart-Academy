"""The sheet of the site's own pictures: a row for each direction, standing and the 8 frames, each on its anchor -> renders/walk/sheet.png"""
import os, re
from PIL import Image, ImageDraw, ImageFont
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); F=os.path.join(os.path.dirname(os.path.dirname(R)),'frontend')
# the anchors: robotFrames.ts, UPRIGHT, a line a side: [[walk and standing: ax, ay, w, h], [with a cup]]
s=open(os.path.join(F,'src','config','robotFrames.ts'),encoding='utf8').read()
N=re.findall(r'"([\w-]+)"',re.search(r'ROBOT_SIDES = \[([^\]]*)\]',s)[1])
A=dict(zip(N,[(float(x),float(y)) for x,y in re.findall(r'^\s*\[\[([\d.]+), ([\d.]+),',s[s.index('const UPRIGHT'):s.index('const SEATED')],re.M)],strict=True))
D=[('front','Вперёд'),('front-left','Вперёд-влево'),('left','Влево'),('back-left','Назад-влево'),('back','Назад'),('back-right','Назад-вправо'),('right','Вправо'),('front-right','Вперёд-вправо')]
W,H,X,Y=330,530,250,60; o=Image.new('RGB',(X+9*W,Y+8*H),(223,229,236)); g=ImageDraw.Draw(o); f=ImageFont.truetype('segoeui.ttf',30)
for k in range(9): g.text((X+k*W+W/2,30),'стойка' if not k else f'кадр {k}',font=f,fill=(90,104,131),anchor='mm')
for r,(d,t) in enumerate(D):
    y=Y+r*H+H-35; g.line((X,y,X+9*W,y),fill=(195,204,216),width=2); g.text((20,y-H/2),t,font=f,fill=(29,42,68),anchor='lm')
    for k in range(9):
        n=f'master3d-{d}-'+('stand' if not k else f'walk{k-1}'); i=Image.open(os.path.join(F,'public','piecesV2',n+'.webp')).convert('RGBA'); a=A[d]
        o.paste(i,(round(X+k*W+W/2-a[0]),round(y-a[1])),i)
o.resize((o.width//2,o.height//2),3).save(os.path.join(R,'renders','walk','sheet.png')); print(o.size)
