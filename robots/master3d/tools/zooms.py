"""Close-ups of all important places, original beside model: python zooms.py <tag>"""
import sys, sheets as S
from PIL import Image, ImageDraw
Z={'hands':[('front',(0,310,70,410)),('front-left',(175,310,245,410)),('left',(75,310,165,412)),('back',(0,310,70,410)),('back-right',(195,310,273,412)),('front',(212,310,297,410))],
'shoulders':[('front',(10,262,130,350)),('front-left',(150,262,240,350)),('left',(80,262,180,350)),('back',(10,262,130,350)),('back-right',(160,262,250,350)),('right',(75,262,165,350))],
'legs':[('front',(45,360,235,468)),('front-left',(25,360,215,472)),('left',(35,360,170,472)),('back',(45,360,235,468)),('back-right',(60,360,240,472)),('right',(80,360,210,472))],
'head':[('front',(0,60,297,262)),('front-left',(0,60,275,262)),('left',(0,60,240,262)),('back',(0,60,279,262)),('back-right',(20,60,273,262)),('front',(105,0,180,80))]}
def sheet(tag,k):
    C=[]
    for v,b in Z[k]:
        z=420/(b[3]-b[1]); im=Image.open(S.crop(tag,v,b,8,f'{S.R}/renders/{tag}/_t.png')); C.append(im.resize((round(im.width*420/im.height),420),Image.LANCZOS))
    w=max(sum(c.width+14 for c in C[i:i+(2 if k in('head','legs') else 3)]) for i in range(0,6,2 if k in('head','legs') else 3)); n=2 if k in('head','legs') else 3
    o=Image.new('RGB',(w,434*(-(-6//n))),(255,255,255))
    for r in range(0,6,n):
        x=0
        for c in C[r:r+n]: o.paste(c,(x,r//n*434)); x+=c.width+14
    p=f'{S.R}/renders/{tag}/zoom_{k}.png'; o.save(p); print(p)
if __name__=='__main__':
    for k in Z: sheet(sys.argv[1],k)
