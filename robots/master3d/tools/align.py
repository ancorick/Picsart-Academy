"""Moves the six cameras (azimuth, height, scale, position) to the best meeting of the outlines; the scarf's place is left out."""
import json, os, sys, numpy as np, cv2
from scipy.optimize import minimize
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE); sys.path.insert(0,os.path.dirname(HERE)+'/tools')
import fit_cameras as F, sheets as S
from geo import OUT
K=2
def load(res='web'):
    D=np.load(os.path.join(OUT,f'parts_{res}.npz')); one={'Helmet','Visor','AntennaBase','AntennaStalk','AntennaBall','AntennaCup','Torso','Neck'}; V=[];Q=[];k=0
    for n in sorted({f.split('.')[0] for f in D.files}):
        for s in (1,) if n in one else (1,-1):
            v=D[n+'.v']*np.array([s,1,1]); V.append(v);Q.append(D[n+'.f']+k);k+=len(v)
    return np.concatenate(V),np.concatenate(Q)
def mask(c,V,Q,shape):
    p=((F.proj(c,V)+S.PAD)*K*16).round().astype(np.int32); m=np.zeros((shape[0]*K,shape[1]*K),np.uint8)
    q=p[Q]; a=np.cross(q[:,2]-q[:,0],q[:,3]-q[:,1]) if 0 else (q[:,2,0]-q[:,0,0])*(q[:,3,1]-q[:,1,1])-(q[:,2,1]-q[:,0,1])*(q[:,3,0]-q[:,1,0])
    for t in q[a<0]: cv2.fillConvexPoly(m,t,1,shift=4)
    return m.astype(bool)
def one(v):
    V,Q=load(); J=json.load(open(os.path.join(HERE,'cameras.json')))[v]
    a=np.array(S.orig(v,K))[...,3]>127; sh=(a.shape[0]//K,a.shape[1]//K); s=cv2.resize(S.scarf(v).astype(np.uint8),(a.shape[1],a.shape[0]),interpolation=0)>0
    s=cv2.dilate(s.astype(np.uint8),np.ones((5,5)))>0; ok=~s
    def cost(x,full=False):
        c=F.cam((x[0],x[1],F.DIST,x[2]*F.DIST,x[3],x[4])); m=mask(c,V,Q,sh); iou=(m&a&ok).sum()/((m|a)&ok).sum()
        e=[]
        for (n,sd),o in F.PT[v].items():
            if n=='eye': e.append(np.linalg.norm(F.proj(c,F.geo(F.M,n,sd))[0]-o))
        if full: return iou
        return 100*(1-iou)+.10*sum(np.minimum(e,12))+.02*(x[1]-3)**2+.03*(x[2]-183)**2
    x0=np.array([J['az'],J['el'],J['f']/J['D'],J['cx'],J['cy']]); sim=np.vstack([x0]+[x0+d for d in np.diag([5,1.5,2,3,3])])
    r=minimize(cost,x0,method='Nelder-Mead',options=dict(initial_simplex=sim,maxfev=170,xatol=.02,fatol=.004)); x=r.x
    return v,dict(az=x[0],el=x[1],D=F.DIST,f=x[2]*F.DIST,cx=x[3],cy=x[4]),cost(x0,True),cost(x,True)
if __name__=='__main__':
    from concurrent.futures import ProcessPoolExecutor
    J={}
    with ProcessPoolExecutor(6) as ex:
        for v,c,a,b in ex.map(one,F.V): J[v]={k:float(q) for k,q in c.items()}; print(v,'az %.1f el %.1f px/h %.1f'%(c['az'],c['el'],c['f']/c['D']),'IoU %.1f -> %.1f'%(a*100,b*100))
    json.dump(J,open(os.path.join(HERE,'cameras.json'),'w'),indent=1)
