"""Restores the six cameras of 1_master from landmarks, the model's joints known. Units: h; front is -Y."""
import json, os, numpy as np
from scipy.optimize import least_squares
HERE=os.path.dirname(os.path.abspath(__file__))
V=['front','front-left','left','right','back','back-right']
AZ=dict(zip(V,[0,35,80,-80,180,-145]))   # camera azimuth: 0 = in front of the face, + = towards the robot's +X side
T=np.array([0,0,1.1])
def cam(p):
    az,el,D,f,cx,cy=p
    a,e=np.radians(az),np.radians(el)
    d=np.array([np.sin(a)*np.cos(e),-np.cos(a)*np.cos(e),np.sin(e)])
    r=np.array([np.cos(a),np.sin(a),0]); u=np.cross(d,r)*1.0
    if u[2]<0:u=-u
    return T+d*D,r,u,d,D,f,cx,cy
def proj(c,P):
    C,r,u,d,D,f,cx,cy=c
    q=np.atleast_2d(P)-C; z=-(q@d)
    return np.stack([cx+f*(q@r)/z, cy-f*(q@u)/z],-1)
# points: name, side(+1/-1/0) -> (x,y); None: not measured
PT={
'front':{('ball',0):(143,15.5),('eye',-1):(90.6,190.8),('eye',1):(188,190.8),('hip',-1):(100.5,385.5),('hip',1):(178.7,385),('elb',-1):(37.5,337.5),('elb',1):(241,339)},
'front-left':{('ball',0):(144.5,15.5),('eye',-1):(40.3,184.5),('eye',1):(123.7,191.2),('hip',-1):(90.4,386),('hip',1):(158.5,385),('elb',-1):(34.5,336.5),('elb',1):(210,340)},
'left':{('ball',0):(128.5,15.5),('eye',1):(26.5,186.5),('elb',1):(128,337)},
'right':{('ball',0):(125.5,15.5),('eye',-1):(222,186.5),('elb',-1):(115.5,337.5)},
'back':{('ball',0):(140.7,15.5),('hip',1):(100.6,385.5),('hip',-1):(177,386),('elb',1):(39.5,337),('elb',-1):(240,336.5)},
'back-right':{('ball',0):(145.5,15.5),('hip',1):(118.5,384),('hip',-1):(175,385),('elb',-1):(226.5,339)}}
# extents: name, side, which -> value  (seam circle, boot outline, sole)
EX={
'front':[('seam',-1,'y0',142),('seam',-1,'y1',215),('seam',1,'y0',141),('seam',1,'y1',215),('seam',-1,'xm',23),('seam',1,'xm',258.5),('boot',-1,'x0',52.5),('boot',-1,'x1',126.5),('boot',1,'x0',153.5),('boot',1,'x1',225),('sole',-1,'y1',463),('sole',1,'y1',464.5)],
'front-left':[('seam',1,'x0',214),('seam',1,'y0',137.5),('seam',1,'y1',224),('boot',-1,'x0',34),('boot',-1,'x1',121),('boot',1,'x0',126),('boot',1,'x1',204),('sole',-1,'y1',461),('sole',1,'y1',468)],
'left':[('seam',1,'x0',105.5),('seam',1,'x1',192.5),('seam',1,'y0',138.5),('seam',1,'y1',227.5),('boot',1,'x0',59),('boot',1,'x1',158.5),('boot',-1,'x0',44),('sole',1,'y1',467),('sole',-1,'y1',453)],
'right':[('seam',-1,'x0',52.5),('seam',-1,'x1',140.5),('seam',-1,'y0',138.5),('seam',-1,'y1',227.5),('boot',-1,'x0',87.5),('boot',-1,'x1',188.5),('boot',1,'x1',203),('sole',-1,'y1',467),('sole',1,'y1',453)],
'back':[('seam',1,'y0',141),('seam',1,'y1',215),('seam',-1,'y0',140),('seam',-1,'y1',215),('seam',1,'xm',24.5),('seam',-1,'xm',255),('boot',1,'x0',53),('boot',1,'x1',127.5),('boot',-1,'x0',150.5),('boot',-1,'x1',224),('sole',1,'y1',466),('sole',-1,'y1',466)],
'back-right':[('seam',-1,'x0',192.5),('seam',-1,'y0',136.5),('seam',-1,'y1',226.5),('boot',-1,'x0',138),('boot',-1,'x1',233),('boot',1,'x0',71.5),('sole',-1,'y1',469),('sole',1,'y1',461)]}
from geo import P as G
E_=G['eye'];EA=G['ear'];U_=G['arm']['elb'];H_=G['hip']['c'];B_=G['ant']['ball']
M=dict(ball_y=B_[1],eye_x=E_['x'],eye_y=-.565,eye_z=E_['z'],hip_x=H_[0],hip_y=H_[1],hip_z=H_[2],elb_x=U_[0],elb_y=U_[1],elb_z=U_[2],
 seam_x=.632,seam_y=EA['c'][1],seam_z=EA['c'][2],seam_r=EA['r'],boot_x=.278,boot_y=-.082,boot_w=.405,boot_l=.54)
DIST=9.
t=np.linspace(0,2*np.pi,49)
def geo(m,n,s):
    if n=='ball':return np.array([[0,m['ball_y'],B_[2]]])
    if n in('eye','hip','elb'):return np.array([[s*m[n+'_x'],m[n+'_y'],m[n+'_z']]])
    if n=='seam':return np.stack([s*m['seam_x']+0*t,m['seam_y']+m['seam_r']*np.cos(t),m['seam_z']+m['seam_r']*np.sin(t)],-1)
    c,q=np.cos(t),np.sin(t);e=.8
    k,z=(1,.1) if n=='boot' else (.93,0)
    return np.stack([s*m['boot_x']+k*m['boot_w']/2*np.sign(c)*abs(c)**e,m['boot_y']+k*m['boot_l']/2*np.sign(q)*abs(q)**e,0*t+z],-1)
def res(x,v,out=None):
    c=cam((x[0],x[1],DIST,x[2]*DIST,x[3],x[4]));R=[]
    for (n,s),o in PT[v].items():
        p=proj(c,geo(M,n,s))[0]; R+=list(p-o)
        if out is not None: out.append((n,s,(p-o).round(1).tolist()))
    for n,s,w,o in EX[v]:
        p=proj(c,geo(M,n,s)); q={'x0':p[:,0].min(),'x1':p[:,0].max(),'y0':p[:,1].min(),'y1':p[:,1].max(),'xm':p[:,0].mean()}[w]
        R.append((q-o)*.7)
        if out is not None: out.append((n,s,w,round(float(q-o),1)))
    return np.r_[R,(x[1]-3.5)*.6,(x[2]-184)*.3]
if __name__=='__main__':
    J={}
    for v in V:
        s=least_squares(res,[AZ[v],3.5,184,140,262],args=(v,),x_scale='jac',loss='soft_l1',f_scale=2.); x=s.x; o=[]; res(x,v,o)
        J[v]=dict(az=float(x[0]),el=float(x[1]),D=DIST,f=float(x[2]*DIST),cx=float(x[3]),cy=float(x[4]))
        print(v,'az %.1f el %.1f px/h %.1f c %.1f %.1f'%tuple(x),'| worst',sorted(o,key=lambda z:-np.max(np.abs(z[-1])))[:6])
    json.dump(J,open(os.path.join(HERE,'cameras.json'),'w'),indent=1)
