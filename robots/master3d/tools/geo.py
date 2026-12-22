"""Geometry of the base robot, numpy only. Units: h (helmet height). Face looks to -Y, floor z=0, +X side is modelled and mirrored.
Every part is a closed mesh: dict(v, n, f) with exact smooth normals. Run: python geo.py [hi|web] -> data/parts_<res>.npz"""
import os, sys, numpy as np
HERE=os.path.dirname(os.path.abspath(__file__)); OUT=os.path.join(os.path.dirname(HERE),'data')
nrm=lambda a:a/np.maximum(np.linalg.norm(a,axis=-1,keepdims=True),1e-12)
A=lambda *a:np.array(a,float)

# ---------- numbers (h) ----------
P=dict(
 helmet_z=1.55, helmet_front=[(0,2.177),(.10,2.172),(.188,2.158),(.299,2.128),(.375,2.095),(.43,2.063),(.476,2.03),(.51,1.997),(.54,1.965),(.565,1.93),(.587,1.90),(.606,1.867),(.618,1.834),(.629,1.80),(.638,1.70),(.640,1.55),(.636,1.42),(.614,1.323),(.576,1.28),(.52,1.236),(.437,1.190),(.32,1.163),(.18,1.151),(0,1.148)],
 helmet_side=[(0,2.177),(.10,2.170),(.15,2.158),(.257,2.128),(.326,2.095),(.38,2.063),(.4225,2.03),(.46,1.997),(.489,1.965),(.515,1.93),(.535,1.90),(.556,1.867),(.571,1.834),(.582,1.80),(.612,1.70),(.622,1.55),(.606,1.42),(.55,1.31),(.519,1.27),(.467,1.225),(.41,1.190),(.30,1.163),(.18,1.151),(0,1.148)],
 helmet_shear=.036, helmet_n=2.22,
 visor=dict(c=(0,1.508),hx=.512,hz=.236,n=3.3,gap=.005,rim=.005,out=.004,edge=.022),
 eye=dict(x=.251,z=1.490,r=.082),
 ear=dict(c=(.0,.085,1.55),x0=.626,x1=.758,r=.228,tilt=6.),
 ant=dict(base=(0,.030,2.168),ball=(0,.060,2.433),r=.085),
 torso_z=.70, torso_y=-.037, torso_n=2.6,
 torso_front=[(0,.391),(.10,.397),(.20,.422),(.287,.462),(.335,.497),(.357,.524),(.374,.552),(.385,.579),(.390,.606),(.392,.65),(.391,.70),(.383,.76),(.369,.82),(.352,.88),(.336,.94),(.303,1.005),(.228,1.06),(.115,1.092),(0,1.10)],
 torso_side=[(0,.391),(.10,.397),(.18,.421),(.245,.458),(.292,.497),(.318,.524),(.336,.552),(.345,.579),(.353,.606),(.358,.65),(.359,.70),(.354,.76),(.345,.82),(.330,.88),(.306,.94),(.265,1.005),(.19,1.06),(.095,1.09),(0,1.098)],
 groove_z=.472, groove_w=.0048, groove_d=.0115,
 neck=dict(r=.185,z0=1.03,z1=1.22),
 shoulder=dict(c=(.350,.0,.880),n=(.97,0,.18),r=.166,t0=-.13,t1=.052),
 arm=dict(top=(.4535,.000,.872),elb=(.557,-.024,.686),a=.107,b=.137,cap=.150),
 ring=dict(h=.078,k=1.03,back=8.),
 hip=dict(c=(.218,-.037,.407),tilt=20.5,a=.127,b=.163,n=2.5,t0=-.030,t1=.050),
)

# ---------- tools ----------
def grid_faces(nu,nv,wrap=True):
    i=np.arange(nu if wrap else nu-1); j=np.arange(nv-1); I,J=np.meshgrid(i,j,indexing='ij'); K=(I+1)%nu
    return np.stack([I*nv+J,K*nv+J,K*nv+J+1,I*nv+J+1],-1).reshape(-1,4)
def vnormals(v,f):
    n=np.zeros_like(v); a=np.cross(v[f[:,2]]-v[f[:,0]],v[f[:,3]]-v[f[:,1]])
    for k in range(4): np.add.at(n,f[:,k],a)
    return nrm(n)
def closed_strip(S,p0,p1):
    """S: (nu, nv, 3) wrapped in u; caps the two ends with the points p0, p1"""
    nu,nv,_=S.shape; v=np.concatenate([S.reshape(-1,3),[p0],[p1]]); f=grid_faces(nu,nv)
    i=np.arange(nu); k=(i+1)%nu; a=nu*nv; b=a+1
    f=np.concatenate([f,np.stack([i*nv,np.full(nu,a),np.full(nu,a),k*nv],-1),np.stack([i*nv+nv-1,k*nv+nv-1,np.full(nu,b),np.full(nu,b)],-1)])
    c=v.mean(0); vol=np.einsum('ij,ij->i',v[f].mean(1)-c,np.cross(v[f[:,2]]-v[f[:,0]],v[f[:,3]]-v[f[:,1]])).sum()
    if vol<0: f=f[:,::-1]
    return dict(v=v,n=vnormals(v,f),f=f)
def polar_fit(pts,z0,order=9,lam=3e-6):
    p=np.array(pts); phi=np.arctan2(p[:,0],p[:,1]-z0); r=np.hypot(p[:,0],p[:,1]-z0)
    # even spacing in angle, so that the dense places do not outweigh the others
    g=np.linspace(0,np.pi,90); r=np.interp(g,*map(np.array,zip(*sorted(zip(phi,r))))); n=np.arange(order)
    M=np.cos(np.outer(g,n)); c=np.linalg.solve(M.T@M+lam*np.diag(n**6.)*len(g),M.T@r)
    return c
def polar_eval(c,phi): return np.cos(phi[...,None]*np.arange(len(c)))@c
class Polar:
    """A star-shaped body: front and side profiles in polar form about (0,y0,z0), blended round the vertical axis"""
    def __init__(s,front,side,z0,y0=0,n=2.,shear=0,k=2.):
        s.cf=polar_fit(front,z0); s.cs=polar_fit(side,z0); s.z0=z0; s.y0=y0; s.n=n; s.sh=shear
    def rho(s,d):
        """radius in the direction d (unit)"""
        h=np.hypot(d[...,0],d[...,1]); phi=np.arctan2(h,d[...,2])
        x=np.where(h>1e-9,np.abs(d[...,0]),1)/np.maximum(h,1e-9)*np.where(h>1e-9,1,1e-9); y=np.abs(d[...,1])/np.maximum(h,1e-9)
        a=polar_eval(s.cf,phi); b=polar_eval(s.cs,phi); w=np.sin(phi)**2
        n=2+(s.n-2)*w
        return ((x/a)**n+(y/b)**n)**(-1/n)
    def pt(s,d,off=0):
        r=s.rho(d)[...,None]*d; r=r+0; r[...,1]+=s.y0-s.sh*(np.maximum(-r[...,2],0)/.39)**2; r[...,2]+=s.z0
        return r
    def surf(s,d,off):
        """point of the surface moved along its normal by off"""
        e=1e-4; t1=nrm(np.cross(d,np.where(np.abs(d[...,2:3])>.9,A(1,0,0),A(0,0,1)))); t2=np.cross(d,t1)
        p=s.pt(d); n=nrm(np.cross(s.pt(nrm(d+e*t1))-s.pt(nrm(d-e*t1)),s.pt(nrm(d+e*t2))-s.pt(nrm(d-e*t2))))
        n*=np.sign((n*d).sum(-1,keepdims=True)); return p+n*np.asarray(off)[...,None]
    def dir_at(s,x,z):
        """direction whose front surface point projects to (x,z)"""
        d=nrm(np.stack([x,-np.sqrt(np.maximum(.36-x*x*.85,.02)),z-s.z0],-1))
        for _ in range(60):
            p=s.pt(d); q=np.stack([x-p[...,0],0*x,z-p[...,2]],-1); d=nrm(d+q*1.0)
        return d
    def f(s,p):
        q=p-A(0,s.y0,s.z0); r=np.linalg.norm(q,axis=-1)
        return r-s.rho(q/np.maximum(r,1e-9)[...,None])
def frame(ax):
    ax=nrm(A(*ax)); y=nrm(A(0,1,0)-ax*ax[1]); return np.cross(y,ax),y,ax   # x', y', axis
def lathe(prof,c,ax,a=1.,b=1.,nu=96,n=2.):
    """prof: (r,t) along the axis; a, b: scales of the two half-axes"""
    x,y,z=frame(ax); t=np.linspace(0,2*np.pi,nu,endpoint=False); p=np.array(prof); k=(np.abs(np.cos(t))**n+np.abs(np.sin(t))**n)**(-1/n); a,b=a*k,b*k
    S=A(*c)+(a*np.cos(t))[:,None,None]*p[None,:,0:1]*x+(b*np.sin(t))[:,None,None]*p[None,:,0:1]*y+p[None,:,1:2]*z
    return closed_strip(S,A(*c)+p[0,1]*z,A(*c)+p[-1,1]*z)
def fillet(pts,rad,n=7):
    """polyline with its inner corners rounded"""
    p=[A(*q) for q in pts]; o=[p[0]]
    for i in range(1,len(p)-1):
        r=rad[i] if np.ndim(rad) else rad; a,b,c=p[i-1],p[i],p[i+1]
        u,w=nrm(a-b),nrm(c-b); th=np.arccos(np.clip(u@w,-1,1)); d=min(r/np.tan(th/2),.49*np.linalg.norm(a-b),.49*np.linalg.norm(c-b)); r=d*np.tan(th/2)
        o0=b+nrm(u+w)*r/np.sin(th/2); s,e=b+u*d-o0,b+w*d-o0; om=np.pi-th
        for k in np.linspace(0,1,n): o.append(o0+(np.sin((1-k)*om)*s+np.sin(k*om)*e)/np.sin(om))
    return np.array(o+[p[-1]])
def dens(p,step):
    o=[p[0]]
    for a,b in zip(p[:-1],p[1:]):
        k=max(1,int(np.ceil(np.linalg.norm(b-a)/step))); o+=[a+(b-a)*t for t in np.linspace(0,1,k+1)[1:]]
    return np.array(o)

# implicit surfaces
smin=lambda a,b,k:np.minimum(a,b)-np.maximum(k-np.abs(a-b),0)**3/(6*k*k)
smax=lambda a,b,k:-smin(-a,-b,k)
def ell(p,c,r,R=None):
    q=p-A(*c); q=q if R is None else q@R; r=A(*r); k0=np.linalg.norm(q/r,axis=-1); k1=np.linalg.norm(q/r/r,axis=-1)
    return k0*(k0-1)/np.maximum(k1,1e-6)
def rcone(p,a,b,r1,r2):
    a,b=A(*a),A(*b); ba=b-a; l=ba@ba; h=np.clip(((p-a)@ba)/l,0,1); h=h
    return np.linalg.norm(p-a-h[...,None]*ba,axis=-1)-(r1+(r2-r1)*h)
def bez(a,b,c,n=9):
    t=np.linspace(0,1,n)[:,None]; return (1-t)**2*A(*a)+2*t*(1-t)*A(*b)+t*t*A(*c)
def tube(p,pts,rs):
    d=np.full(p.shape[:-1],9.)
    for a,b,r,s in zip(pts[:-1],pts[1:],rs[:-1],rs[1:]): d=np.minimum(d,rcone(p,a,b,r,s))
    return d
def grad(f,p,e=2e-4):
    return np.stack([(f(p+e*u)-f(p-e*u))/(2*e) for u in np.eye(3)],-1)
def mesh(f,lo,hi,h,relax=12,F=None):      # F: f on the grid already (wardrobe.py's mesh)
    lo,hi=A(*lo),A(*hi); N=np.ceil((hi-lo)/h).astype(int)+1
    ax=[lo[i]+h*np.arange(N[i]) for i in range(3)]
    if F is None: G=np.stack(np.meshgrid(*ax,indexing='ij'),-1); F=np.concatenate([f(g) for g in np.array_split(G,max(1,G.size//900000))])
    ins=F<0
    # surface nets: one vertex per cell with a change of sign
    s=sum(ins[i:N[0]-1+i,j:N[1]-1+j,k:N[2]-1+k].astype(int) for i in(0,1) for j in(0,1) for k in(0,1)); act=(s>0)&(s<8)
    idx=-np.ones(act.shape,int); idx[act]=np.arange(act.sum()); I=np.argwhere(act)
    acc=np.zeros((len(I),3)); cnt=np.zeros(len(I))
    C=[(i,j,k) for i in(0,1) for j in(0,1) for k in(0,1)]
    for a in C:
        for b in C:
            if sum(b)-sum(a)==1 and all(y>=x for x,y in zip(a,b)):
                fa=F[tuple((I+a).T)]; fb=F[tuple((I+b).T)]; m=(fa<0)!=(fb<0); t=np.where(m,fa/np.where(m,fa-fb,1),0)
                acc[m]+=(np.array(a)+t[:,None]*(np.array(b)-np.array(a)))[m]; cnt+=m
    v=lo+h*(I+acc/cnt[:,None]); Q=[]
    for d in range(3):
        u,w=(d+1)%3,(d+2)%3; e=np.eye(3,dtype=int)
        a=ins; b=np.roll(ins,-1,d); m=a!=b; sl=[slice(None)]*3; sl[d]=slice(0,N[d]-1); m2=np.zeros_like(m); m2[tuple(sl)]=m[tuple(sl)]
        E=np.argwhere(m2); E=E[(E[:,u]>0)&(E[:,w]>0)&(E[:,u]<N[u]-1)&(E[:,w]<N[w]-1)]
        q=np.stack([idx[tuple((E-e[u]-e[w]).T)],idx[tuple((E-e[w]).T)],idx[tuple(E.T)],idx[tuple((E-e[u]).T)]],-1)
        fl=~a[tuple(E.T)]; q[fl]=q[fl][:,::-1]; Q.append(q)
    q=np.concatenate(Q)
    def pr(v,k):
        for _ in range(k):
            g=grad(f,v); d=f(v); v=v-np.clip(d/np.maximum((g*g).sum(-1),.05),-h,h)[:,None]*g
        return v
    v=pr(v,3); ed=np.concatenate([q[:,[i,(i+1)%4]] for i in range(4)])
    for i in range(relax):
        s=np.zeros_like(v);c=np.zeros(len(v)); np.add.at(s,ed[:,0],v[ed[:,1]]);np.add.at(c,ed[:,0],1)
        n=nrm(grad(f,v)); d=s/np.maximum(c,1)[:,None]-v; v=pr(v+.5*(d-n*(d*n).sum(-1,keepdims=True)),1)
    v=pr(v,3); return dict(v=v,n=nrm(grad(f,v)),f=q)

# ---------- parts ----------
def head(res):
    H=Polar(P['helmet_front'],P['helmet_side'],P['helmet_z'],0,P['helmet_n'],P['helmet_shear']); V=P['visor']; o={}
    nu=dict(hi=256,web=112)[res]; t=np.linspace(0,2*np.pi,nu,endpoint=False)
    def outline(g):
        c,s=np.cos(t),np.sin(t); n=V['n']; r=(np.abs(c/(V['hx']+g))**n+np.abs(s/(V['hz']+g))**n)**(-1/n)
        x,z=r*c,r*s
        # even spacing along the outline
        q=np.r_[0,np.cumsum(np.hypot(np.diff(np.r_[x,x[0]]),np.diff(np.r_[z,z[0]])))]; u=np.linspace(0,q[-1],nu,endpoint=False)
        return np.interp(u,q,np.r_[x,x[0]]),np.interp(u,q,np.r_[z,z[0]])+V['c'][1]
    # helmet: rings from the visor's edge to the back, the edge rolled in
    d0=H.dir_at(*outline(V['gap'])); ax=nrm(A(0,-1,-.05)); b0=np.arccos(np.clip(d0@ax,-1,1)); side=nrm(d0-ax*(d0@ax)[:,None])
    nb=dict(hi=150,web=44)[res]; ek=np.linspace(0,1,nb)
    ro=V['rim']; ph=np.linspace(0,np.pi/2,dict(hi=9,web=4)[res]); rows=[]
    rows.append(H.surf(d0,np.full(nu,-.075)))
    for q in ph:   # rolled edge: moves away from the edge while it rises to the surface
        b=b0+ro*(1-np.cos(q))/.62; rows.append(H.surf(nrm(ax*np.cos(b)[:,None]+side*np.sin(b)[:,None]),np.full(nu,-ro*(1-np.sin(q)))))
    b1=b0+ro/.62; mean=np.pi-.02
    for k in (ek**1.25)[1:]:
        b=b1+(mean-b1)*k; m=min(1,k*1.0); rows.append(H.surf(nrm(ax*np.cos(b)[:,None]+side*np.sin(b)[:,None]),np.zeros(nu)))
    S=np.stack(rows,1)
    o['Helmet']=closed_strip(S,H.surf(ax[None],A(-.12))[0],H.pt(-ax[None])[0])
    # visor: a glossy lens which goes on with the helmet's curve, its edge turned in
    d1=H.dir_at(*outline(0.)); b0=np.arccos(np.clip(d1@ax,-1,1)); side=nrm(d1-ax*(d1@ax)[:,None]); rows=[]
    e=V['edge']; ks=np.concatenate([np.linspace(.02,.9,dict(hi=50,web=16)[res]),1-(1-.9)*np.linspace(1,0,dict(hi=26,web=9)[res])[1:]**1.6])
    for k in ks:
        b=b0*k; u=np.clip((b0*(1-k)*.62)/e,0,1); off=V['out']-e*.62*(1-np.sqrt(np.clip(1-(1-u)**2,0,1))); rows.append(H.surf(nrm(ax*np.cos(b)[:,None]+side*np.sin(b)[:,None]),off))
    rows.append(H.surf(d1,np.full(nu,-.07)))
    S=np.stack(rows,1); o['Visor']=closed_strip(S,H.surf(ax[None],A(V['out']))[0],H.surf(ax[None],A(-.09))[0])
    # eyes: thin round lights on the visor
    E=P['eye']; de=H.dir_at(A(E['x']),A(E['z'])); c=H.surf(de,A(V['out']))[0]; tg=[nrm(np.cross(de[0],A(0,0,1)))]; tg.append(np.cross(tg[0],de[0]))
    nt=dict(hi=96,web=32)[res]; te=np.linspace(0,2*np.pi,nt,endpoint=False); rows=[]
    n0=nrm(H.surf(de,A(.01))[0]-H.surf(de,A(0.))[0]); tx=nrm(np.cross(A(0,0,1),n0)); tz=np.cross(n0,tx)
    for r,of in [(.05,.0022),(.35,.0022),(.7,.0022),(.93,.0022),(.98,.0016),(1.,.0002),(1.,-.004)]:
        p=c+E['r']*r*(np.cos(te)[:,None]*tx+np.sin(te)[:,None]*tz); d=nrm(p-A(0,0,P['helmet_z']));
        for _ in range(12):   # the same point, put on the visor's surface along the eye's axis
            q=H.surf(d,np.full(nt,V['out']+of)); w=p-q; w-=n0*(w@n0)[:,None]; d=nrm(d+w)
        rows.append(H.surf(d,np.full(nt,V['out']+of)))
    S=np.stack(rows,1); o['Eye']=closed_strip(S,H.surf(de,A(V['out']+.0022))[0],c-n0*.004)
    # ear: a soft round pad; its black gasket
    R=P['ear']; w=R['x1']-R['x0']; r=R['r']; nu2=dict(hi=128,web=48)[res]; m=dict(hi=1,web=3)[res]
    g=np.linspace(0,np.pi/2,40//m+1)
    prof=[(.03,0),(r*.55,0),(r-.012,0)]+[(r-.012+.012*np.sin(q),.012-.012*np.cos(q)) for q in g[1::3]]
    for q in g[1:]: prof.append((r*(.70+.30*np.cos(q)**.92),.012+(w-.030)*np.sin(q)**.92))
    # the face: nearly flat, with a soft step at its edge
    for k in np.linspace(1,0.03,22//m+1)[1:]: prof.append((r*.70*k,w-.018+.018*(1-k**2)**1.0))
    ec,en=(R['x0'],R['c'][1],R['c'][2]),(np.cos(np.radians(R['tilt'])),np.sin(np.radians(R['tilt'])),0)
    o['Ear']=lathe(prof,ec,en,nu=nu2); o['EarBase']=lathe(fillet([(.02,-.09),(r-.002,-.09),(r-.002,-.011),(.02,-.011)],.003,5),ec,en,nu=nu2)
    o['EarGap']=lathe(fillet([(.02,-.0125),(r+.005,-.0125),(r+.005,.002),(.02,.002)],.004,5),ec,en,nu=nu2)
    # antenna
    B=P['ant']; b,c=A(*B['base']),A(*B['ball']); r=B['r']
    o['AntennaBase']=lathe(dens(fillet([(.004,-.03),(.071,-.03),(.0735,.020),(.050,.026),(.040,.041),(.021,.046),(.02,.09),(.002,.09)],[0,.004,.008,.006,.008,.006,.004,0],6),.02),b,(0,.05,1),nu=nu2)
    pth=bez(b+A(0,0,.02),b+A(0,.004,.16),c,14); rows=[]
    for i,q in enumerate(pth):
        d=pth[min(i+1,13)]-pth[max(i-1,0)]; x,y,z=frame(d); tt=np.linspace(0,2*np.pi,nu2//2,endpoint=False); rows.append(q+.0225*(np.cos(tt)[:,None]*x+np.sin(tt)[:,None]*y))
    o['AntennaStalk']=closed_strip(np.stack(rows,1),pth[0],pth[-1]); dz=nrm(pth[-1]-pth[-3])
    g=np.linspace(.03,np.pi-.03,dict(hi=48,web=16)[res]); o['AntennaBall']=lathe([(r*np.sin(q),-r*np.cos(q)) for q in g],c,(0,0,1),nu=nu2)
    cup=[(.040*np.sin(q),-.081-.040*np.cos(q)) for q in np.linspace(.04,np.pi-.04,dict(hi=36,web=12)[res])]
    o['AntennaCup']=lathe(cup,c,dz,nu=nu2)
    return o,H

def slope(m,e,ax,ramp=0):
    """the elbow ring's plane leans: lower at the back; ramp: over what length of the arm above it this grows"""
    y=frame(ax)[1]; q=m['v']-e; w=np.clip(1+(q@ax)/ramp,0,1)**2 if ramp else 1.
    v=m['v']+(np.tan(np.radians(P['ring']['back']))*w*(q@y))[:,None]*ax; return dict(m,v=v,n=vnormals(v,m['f']))
def body(res):
    o={}; T=Polar(P['torso_front'],P['torso_side'],P['torso_z'],P['torso_y'],P['torso_n']); nu=dict(hi=256,web=96)[res]
    a=np.linspace(0,2*np.pi,nu,endpoint=False)
    # rows by height angle, crowded at the groove
    gz=P['groove_z']; g=np.linspace(.012,np.pi-.012,dict(hi=170,web=44)[res])
    def zof(ph): return T.pt(np.stack([np.sin(ph)[None]*np.cos(a)[:,None],np.sin(ph)[None]*np.sin(a)[:,None],np.broadcast_to(np.cos(ph),(nu,len(ph)))],-1))
    # each column has its own rows, so that the groove stays level
    fine=np.linspace(.012,np.pi-.012,900); Z=zof(fine)[...,2]; rows=[]
    phg=np.array([np.interp(-gz,-z[450:],fine[450:]) for z in Z])
    w=P['groove_w']; loc=np.linspace(-1,1,dict(hi=17,web=7)[res])*w*2.6
    up=np.linspace(0,1,dict(hi=130,web=34)[res]); dn=np.linspace(0,1,dict(hi=36,web=9)[res])
    ph=np.concatenate([.012+(phg[:,None]-w*2.6/.36-.012)*up[None],phg[:,None]+loc[None,1:-1]/.36,phg[:,None]+w*2.6/.36+(np.pi-.012-phg[:,None]-w*2.6/.36)*dn[None]],1)
    d=np.stack([np.sin(ph)*np.cos(a)[:,None],np.sin(ph)*np.sin(a)[:,None],np.cos(ph)],-1); s=(ph-phg[:,None])*.36/w
    gl=np.exp(-(s*1.15)**2); S=T.surf(d,-P['groove_d']*gl); o['Torso']=closed_strip(S,T.pt(A(0,0,1)[None])[0],T.pt(A(0,0,-1)[None])[0])
    o['Torso']['c']=np.r_[gl.ravel(),0,0]
    m=dict(hi=128,web=48)[res]; st=dict(hi=.012,web=.05)[res]; nf=dict(hi=9,web=4)[res]
    N=P['neck']; o['Neck']=lathe(dens(fillet([(.01,N['z0']),(N['r'],N['z0']),(N['r']*.94,1.13),(N['r'],N['z1']),(.01,N['z1'])],[0,.01,.05,.01,0],nf),st),(0,0,0),(0,0,1),nu=m)
    q=P['shoulder']; o['ShoulderJoint']=lathe(dens(fillet([(.01,q['t0']),(q['r']*.96,q['t0']),(q['r'],q['t1']),(.01,q['t1'])],[0,.02,.075,0],nf),st),q['c'],q['n'],nu=m)
    # upper arm: an oval tube with a round shoulder, cut level with the ring
    U=P['arm']; e=A(*U['elb']); tp=A(*U['top']); ax=nrm(e-tp); L=np.linalg.norm(e-tp); rh=P['ring']['h']; cap=U['cap']
    pr=[(np.sin(k)**.97,-cap*np.cos(k)) for k in np.linspace(.03,np.pi/2,dict(hi=36,web=10)[res])]
    body_=dens(np.array([pr[-1],(1.,L-rh/2-.012)]),st); end=[(1-.012/.12*(1-np.cos(k)),L-rh/2-.012+.012*np.sin(k)) for k in np.linspace(0,np.pi/2,nf)][1:]
    prof=pr+[tuple(x) for x in body_[1:]]+end+[(.02,L-rh/2)]
    prof=[(r*(1.04+.015*np.clip((t+cap)/(L-rh/2+cap),0,1)) if r>.03 else r,t) for r,t in prof]
    o['UpperArm']=slope(lathe(prof,tp,ax,U['a'],U['b'],nu=m),e,ax,L*.75)
    k=P['ring']['k']; o['ElbowRing']=lathe(dens(fillet([(.02,-rh/2-.03),(k*.84,-rh/2-.03),(k*.84,-rh/2+.001),(k,-rh/2+.003),(k,rh/2-.003),(k*.84,rh/2-.001),(k*.84,rh/2+.03),(.02,rh/2+.03)],[0,.01,.0,.008,.008,.0,.01,0],nf),st),e,ax,U['a'],U['b'],nu=m); o['ElbowRing']=slope(o['ElbowRing'],e,ax)
    h=P['hip']; t=np.radians(h['tilt']); o['HipRing']=lathe(dens(fillet([(.02,h['t0']),(1,h['t0']),(1,h['t1']),(.02,h['t1'])],.03,nf),st),h['c'],(-np.sin(t),0,np.cos(t)),h['a'],h['b'],nu=m,n=h['n'])
    return o,T

def hand_f():
    U=P['arm']; e=A(*U['elb']); ax=nrm(e-A(*U['top'])); xa,ya,_=frame(ax); rh=P['ring']['h']
    R=np.stack([xa,ya,ax],-1); w=e+ax*(rh/2)
    zcut=lambda p:p[...,2]-(.424-.27*(p[...,0]-.66)-.25*(p[...,1]+.10))
    cut=lambda p:-zcut(p)/1.07
    ta,tb,tc=(.584,-.122,.602),(.541,-.210,.496),(.535,-.222,.454)
    tax=nrm(A(*tc)-A(*tb)); tm=A(*tb)+tax*.012
    pal=lambda p:ell(p,(.623,-.056,.535),(.118,.150,.158))
    def white(p):
        d=smin(pal(p),ell(p,w+ax*.045,(U['a']*1.07,U['b']*1.04,.095),R),.10)
        u=np.clip((-.02-p[...,1])/.11,0,1); d=smax(d,-smax(p[...,0]-.606-.016*u,p[...,2]-.500-.046*u+.35*(1-u)*np.maximum(.60-p[...,0],0),.045),.026)     # the slit between the thumb and the palm: the black inside shows
        d=smin(d,tube(p,[ta,tb,A(*tb)+tax*.05],[.055,.0405,.0395]),.026)
        d=smax(d,-((p-w)@(ax-np.tan(np.radians(P['ring']['back']))*ya))+.001,.016)                 # flat top under the ring
        d=np.where(((p-A(*tb))**2).sum(-1)<.075**2,smax(d,(p-tm)@tax,.007),d)   # the thumb's end
        return smax(d,cut(p),.008)
    def fingers(p):
        o=np.full(p.shape[:-1],9.); h=zcut(p)
        for y,z,k in((-.158,.004,1.),(-.090,-.010,1.03),(-.024,-.002,.96)):
            c=np.vstack([[(.652,y+.004,.475)],bez((.648,y,.440),(.636,y-.010,.352+z),(.565,y-.013,.374+z),9)])
            o=smin(o,tube(p,c,np.r_[.040,np.linspace(.0455,.0405,9)]*k),.007)
        q=np.stack([p[...,0],p[...,1],p[...,2]-np.minimum(h,0)],-1)     # by the white the fingers keep to its outline
        o=smax(o,pal(q)+.0015-.42*np.maximum(-h,0),.022)
        return smax(o,h-.010,.008)
    def tip(p): return smax(rcone(p,tb,tc,.0405,.0405),-((p-tm)@tax)-.004,.008)
    def palm(p): return smin(ell(p,(.588,-.060,.500),(.055,.105,.090)),ell(p,(.541,-.058,.583),(.062,.100,.098)),.02)
    return white,fingers,tip,palm
def leg_f():
    zs=A(0,.05,.10,.20,.30,.40,.50); al=lambda y:np.polyfit(zs,y,4)
    cx=al(A(.276,.275,.2715,.2625,.253,.240,.225)); hw=al(A(.196,.198,.195,.1825,.167,.150,.130))
    yf=al(A(-.205,-.207,-.207,-.207,-.206,-.200,-.19)); yb=al(A(.182,.190,.188,.156,.138,.128,.115)); pv=np.polyval
    pl=nrm(A(-np.tan(np.radians(16.6)),0,1)); p0=A(.2425,0,.391); n=2.35
    def tube_(p):
        z=np.clip(p[...,2],0,.5); a=pv(hw,z); b=(pv(yb,z)-pv(yf,z))/2; c=(pv(yb,z)+pv(yf,z))/2
        r=(np.abs((p[...,0]-pv(cx,z))/a)**n+np.abs((p[...,1]-c)/b)**n)**(1/n); return (r-1)*np.minimum(a,b)
    def dome(p):
        q=p-A(.300,-.158,.035); r=A(.180,.196,.188); q=np.stack([q[...,0]+.10*q[...,1],q[...,1],q[...,2]],-1); u=np.abs(q/r); m=2.12
        return ((u**m).sum(-1)**(1/m)-1)*.18
    def line(p,a=None,b=None,k=None):
        """1 on the toe's line, 0 away from it: by the true distance to the curve where the toe meets the leg"""
        if a is None:
            a,b=tube_(p),dome(p); u=np.clip((p[...,2]-.025)/.11,0,1); k=.07-.064*u*u*(3-2*u)
        o=np.zeros(a.shape); m=(np.abs(a)<.045)&(np.abs(b)<.045); q=p[m]
        if len(q):
            x,y=(a-k/6)[m],(b-k/6)[m]; ga,gb=grad(tube_,q),grad(dome,q); x=x/np.linalg.norm(ga,axis=-1); y=y/np.linalg.norm(gb,axis=-1)
            c=np.clip((nrm(ga)*nrm(gb)).sum(-1),-.99999,.99999); d2=(x*x+y*y-2*x*y*c)/(1-c*c); z=np.clip((q[:,2]-.02)/.05,0,1)
            o[m]=np.exp(-d2/.0040**2)*z*np.clip((1-c)/.02,0,1)
        return o
    def white(p):
        a,b=tube_(p),dome(p); u=np.clip((p[...,2]-.025)/.11,0,1); u=u*u*(3-2*u); k=.07-.064*u; d=smin(a,b,k)+.010*line(p,a,b,k)
        d=smax(d,(p-p0)@pl,.045); return smax(d,.010-p[...,2],.065)
    def sole(p):
        q=np.stack([p[...,0],p[...,1],0*p[...,2]+.06],-1); d=smin(tube_(q),dome(q),.16)+.016
        return smax(d,np.abs(p[...,2]-.0125)-.0125,.008)
    return white,sole,line
def build(name,res):
    h=dict(hi=1.,web=2.3)[res]
    if name=='head': return head(res)[0]
    if name=='body': return body(res)[0]
    if name in('hand','fingers'):
        w,f,t,p=hand_f(); lo,hi=(.44,-.30,.28),(.78,.14,.74)
        if name=='hand': return {'Hand':mesh(w,lo,hi,.0040*h)}
        return {'Fingers':mesh(f,lo,hi,.0036*h),'ThumbTip':mesh(t,lo,hi,.0040*h),'Palm':mesh(p,lo,hi,.0055*h)}
    w,s,ln=leg_f(); lo,hi=(.04,-.39,-.02),(.52,.22,.50)
    if name=='leg': m=mesh(w,lo,hi,.0030*h); m['c']=ln(m['v']); return {'Leg':m}
    return {'Sole':mesh(s,lo,(.52,.22,.06),.0050*h)}
def job(a): return build(*a)
if __name__=='__main__':
    from concurrent.futures import ProcessPoolExecutor
    res=(sys.argv+['hi'])[1]; os.makedirs(OUT,exist_ok=True); o={}
    with ProcessPoolExecutor(6) as ex:
        for r in ex.map(job,[(n,res) for n in('head','body','hand','fingers','leg','sole')]): o.update(r)
    np.savez(os.path.join(OUT,f'parts_{res}.npz'),**{f'{k}.{q}':(v[q].astype(np.float32) if q!='f' else v[q].astype(np.int32)) for k,v in o.items() for q in v})
    for k,v in o.items(): print(f"{k:14s} v {len(v['v']):6d} f {len(v['f']):6d}  min {v['v'].min(0).round(3)} max {v['v'].max(0).round(3)} nan {np.isnan(v['v']).any()}")
