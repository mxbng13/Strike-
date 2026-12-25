"""Etape 4 : systeme pileux en vraies courbes (Hair Curves), accroche a la surface du corps."""
import bpy, os, numpy as np
from scipy.spatial import cKDTree
W=os.environ['WORK']; rng=np.random.default_rng(7)
bpy.ops.wm.open_mainfile(filepath=W+'/02.blend'); sc=bpy.context.scene; body=bpy.data.objects['Corps']
for m in list(body.modifiers):
    if m.type=='MASK' and m.name!='Hide helpers': body.modifiers.remove(m)
ss=body.modifiers.new('Lissage','SUBSURF'); ss.levels=ss.render_levels=2
me=body.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); me.calc_loop_triangles()
n=len(me.vertices); V=np.empty(n*3); me.vertices.foreach_get('co',V); V=V.reshape(-1,3); NV=np.empty(n*3); me.vertices.foreach_get('normal',NV); NV=NV.reshape(-1,3)
# ecart entre surface lissee et lineaire, compense a l'enregistrement (le noeud de suivi l'ajoute)
ss.subdivision_type='SIMPLE'; m2=bpy.data.meshes.new_from_object(body.evaluated_get(bpy.context.evaluated_depsgraph_get())); VL=np.empty(n*3); m2.vertices.foreach_get('co',VL); DV=V-VL.reshape(-1,3); bpy.data.meshes.remove(m2)
ss.subdivision_type='CATMULL_CLARK'; me=body.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); me.calc_loop_triangles(); kd_all=cKDTree(V)
nt=len(me.loop_triangles); F=np.empty(nt*3,int); me.loop_triangles.foreach_get('vertices',F); F=F.reshape(-1,3); FL=np.empty(nt*3,int); me.loop_triangles.foreach_get('loops',FL); FL=FL.reshape(-1,3)
UV=np.empty(len(me.loops)*2); me.uv_layers[0].data.foreach_get('uv',UV); UV=UV.reshape(-1,2)
C=V[F].mean(1); hd=np.where(C[:,2]>1.52)[0]; F=F[hd]; FL=FL[hd]; ar=np.linalg.norm(np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]),axis=1)/2
hv=V[:,2]>1.50; tree=cKDTree(V[hv]); TV=V[hv]; TN=NV[hv]
nrm=lambda a: a/(np.linalg.norm(a,axis=-1,keepdims=True)+1e-12)
def sample(N,dens):
    k=0; out=[]
    w=ar*dens(V[F].mean(1),nrm(NV[F].mean(1))); t=rng.choice(len(F),N,p=w/w.sum()); r1=np.sqrt(rng.random(N)); r2=rng.random(N); b=np.stack([1-r1,r1*(1-r2),r1*r2],1)
    f=lambda A: (A*b[...,None]).sum(1)
    return f(V[F[t]]),nrm(f(NV[F[t]])),f(UV[FL[t]])
def push(p,off):
    d,i=tree.query(p,k=3,workers=4); w=1/(d+1e-5); w/=w.sum(1,keepdims=True); q=(TV[i]*w[...,None]).sum(1); nn=nrm((TN[i]*w[...,None]).sum(1)); h=((p-q)*nn).sum(1); return p+nn*np.maximum(off-h,0)[:,None],nn
def sm(x,a,b): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def make(name,Pt,uv,r0,r1,mat):
    dd,ii=kd_all.query(Pt[:,0],k=3); ww=1/(dd+1e-6); ww/=ww.sum(1,keepdims=True); Pt=Pt-(DV[ii]*ww[...,None]).sum(1)[:,None]
    N,K,_=Pt.shape; c=bpy.data.hair_curves.new(name); c.add_curves([K]*N); c.position_data.foreach_set('vector',Pt.astype(np.float32).ravel())
    t=np.linspace(0,1,K); rad=np.broadcast_to(np.array(r0).reshape(-1,1)*(1-t**1.6)+r1*t**1.6,(N,K)); a=c.attributes.get('radius') or c.attributes.new('radius','FLOAT','POINT'); a.data.foreach_set('value',rad.astype(np.float32).ravel())
    a=c.attributes.new('surface_uv_coordinate','FLOAT2','CURVE'); a.data.foreach_set('vector',uv.astype(np.float32).ravel())
    a=c.attributes.new('alea','FLOAT','CURVE'); a.data.foreach_set('value',rng.random(N).astype(np.float32))
    c.surface=body; c.surface_uv_map='UVMap'; o=bpy.data.objects.new(name,c); sc.collection.objects.link(o)
    m=bpy.data.materials.get(mat) or bpy.data.materials.new(mat); c.materials.append(m); print(name,N,'courbes'); return o
# ---------- cheveux : coupe courte texturee, cotes degrades
ztop=V[:,2].max(); 
def hairmask(p,soft=.004):
    x,y,z=np.abs(p[:,0]),p[:,1],p[:,2]; wob=.003*np.sin(p[:,0]*170)+.002*np.sin(p[:,0]*390+1)
    # limite avant (y maximal du front) en fonction de la hauteur
    yl=np.interp(z,[1.635,1.650,1.672,1.690,1.704,1.714,1.722,1.732,1.742],[-.074,-.078,-.080,-.084,-.092,-.099,-.108,-.128,-.16])
    f=sm(y-yl+wob,-soft,soft); ear=(np.hypot((y+.050)/.021,(z-1.645)/.031)<1)&(x>.055); low=np.interp(y,[-.08,-.066,-.030,-.018,.0,.05],[1.640,1.645,1.668,1.625,1.602,1.598])
    return f*sm(z-low+wob,-.003,.006)*(~ear)
EPI=np.array([-.010,.085,ztop-.036]); hd_=lambda p,nn: hairmask(p)*(.55+.45*sm(p[:,2],1.62,1.70)+.75*np.exp(-(np.linalg.norm(p-EPI,axis=1)/.04)**2))
N=88000; K=12; R,NN,uv=sample(N,hd_)
crown=np.array([.012,.012,ztop-.006]); top=sm(R[:,2],1.700,1.738); frontn=sm(-R[:,1],.03,.115)
rad=R-crown; swirl=np.cross(NN,nrm(rad)); d0=nrm(nrm(rad)+.35*swirl*np.exp(-np.linalg.norm(rad,axis=1)/.03)[:,None])
fwd=np.array([.38,-1,-.10]); down=np.stack([np.sign(R[:,0])*.0,np.full(N,.30)*sm(R[:,1],-.09,-.02)-.1,np.full(N,-1.)],1)
T=d0*.35+top[:,None]*fwd*.9+(1-top)[:,None]*down
# epi : les cheveux rayonnent en spirale autour du sommet arriere, sans raie ni zone nue
_b=TV[TV[:,1]>.0]; ep=_b[np.argmin(np.hypot(_b[:,0]+.010,_b[:,2]-(ztop-.036)))]; re_=R-ep; de_=np.linalg.norm(re_,axis=1); ge_=np.exp(-(de_/.042)**2)
T=nrm(T)*(1-ge_)[:,None]+(nrm(re_)*.75+np.cross(NN,nrm(re_))*.65)*ge_[:,None]
flow=lambda p,f,s: np.stack([np.sin(p@np.array([f,f*.6,-f*.4])+s+1.7*np.sin(p@np.array([-f*.5,f*.8,f*.3]))),np.sin(p@np.array([-f*.7,f,f*.5])+2.1*s),np.sin(p@np.array([f*.4,-f*.8,f])+3.3*s)],1)
T=nrm(T+.42*top[:,None]*flow(R,95,1.)+.16*flow(R,240,2.)+rng.normal(0,.10,(N,3)))
L=(.0065+.014*sm(R[:,2],1.640,1.700))*(1-top)+top*(.040+.016*frontn); L=np.maximum(L,.031*ge_)
L*=np.clip(rng.normal(1,.17,N),.5,1.45)*(1+.15*np.sin(R@np.array([130,90,60]))); edge=np.clip(hairmask(R,.010),0,1); L*=.45+.55*edge
Pt=np.zeros((N,K,3)); Pt[:,0]=R-NN*.0006; step=(L/(K-1))[:,None]; lift=.40+.70*top+.35*top*frontn; d=nrm(NN*lift[:,None]+T*.55); p=R.copy()
for k in range(1,K):
    t=k/(K-1); p=p+d*step; p,nn=push(p,.0009+.004*top*t*(1-t)); Pt[:,k]=p
    tn=nrm(T-(T*nn).sum(1)[:,None]*nn*.8); tn=tn+.14*flow(p,150,4.)*(top*(1-.8*ge_))[:,None]; d=nrm(d*.70+tn*.36+np.array([0,0,-1])*(.10+.10*t)*np.clip(L/.03,0,1.2)[:,None])
# meches : trois niveaux
s=np.linspace(0,1,K)
for nc,am,pw in ((1500,.62,1.3),(6000,.45,1.1)):
    ci=rng.choice(N,nc,replace=False); _,j=cKDTree(R[ci]).query(R+rng.normal(0,.0012,R.shape)); G=Pt[ci[j]]; dl=G-Pt; ok=(np.abs(L-L[ci[j]])<.02)[:,None,None]*(L>.012)[:,None,None]; w=(am*s**pw)[None,:,None]*rng.uniform(.3,1.15,(N,1,1)); Pt+=dl*w*ok
fr=rng.random(N)<.05; Pt[fr]+=(rng.normal(0,.0045,(fr.sum(),1,3))*(s**2)[None,:,None])*np.clip(L[fr]/.04,.1,1)[:,None,None]
q=Pt[:,1:].reshape(-1,3); q,_=push(q,.0006); Pt[:,1:]=q.reshape(N,K-1,3)
make('Cheveux',Pt,uv,rng.uniform(.000038,.000052,N),.000014,'Cheveux')
# ---------- sourcils
def surf_front(x,z):
    m=V[:,1]<-.09; tr=cKDTree(V[m][:,[0,2]]); d,i=tr.query(np.stack([x,z],1),k=4); w=1/(d+1e-5); w/=w.sum(1,keepdims=True); return (V[m][i]*w[...,None]).sum(1),nrm((NV[m][i]*w[...,None]).sum(1))
from mathutils.bvhtree import BVHTree; from mathutils import Vector
bvh=BVHTree.FromPolygons([Vector(v) for v in V],F.tolist())
def touv(Q):
    out=np.zeros((len(Q),2)); 
    for a,q in enumerate(Q):
        loc,nn,i,dd=bvh.find_nearest(Vector(q)); A,B,Cc=V[F[i]]; v0,v1,v2=B-A,Cc-A,np.array(loc)-A; d00,d01,d11,d20,d21=v0@v0,v0@v1,v1@v1,v2@v0,v2@v1; de=d00*d11-d01*d01; b=(d11*d20-d01*d21)/de; c=(d00*d21-d01*d20)/de; out[a]=UV[FL[i]].T@np.array([1-b-c,b,c])
    return out
EYE=1.6646; PP=[];UU=[]
for sg in (1,-1):
    n_=900; u=rng.beta(1.35,1.30,n_); wd=np.interp(u,[0,.12,.5,.8,1],[.0034,.0050,.0046,.0030,.0010]); v=rng.uniform(-1,1,n_)
    x=.0125+u*.0400+rng.normal(0,.0004,n_); z=EYE+np.interp(u,[0,.3,.62,.8,1],[.0118,.0136,.0166,.0158,.0112])+v*wd*(1 if sg>0 else .96)+(0 if sg>0 else .0005)
    q,nn=surf_front(sg*x,z); ang=np.interp(u,[0,.1,.3,.6,1],[1.35,1.0,.55,.12,-.42])-v*.38+rng.normal(0,.13,n_); dr=np.stack([sg*np.cos(ang),np.zeros(n_),np.sin(ang)],1); dr=nrm(dr-(dr*nn).sum(1)[:,None]*nn); ln=np.interp(u,[0,.2,.7,1],[.0055,.0082,.0078,.005])*rng.uniform(.7,1.15,n_)
    t=np.linspace(0,1,7)[None,:,None]; P_=q[:,None]-nn[:,None]*.0003+ln[:,None,None]*(dr[:,None]*t+nn[:,None]*(.30*t-.24*t*t)-np.array([0,0,1])*.12*t*t); PP.append(P_); UU.append(touv(q))
make('Sourcils',np.concatenate(PP),np.concatenate(UU),.000033,.000008,'Poils_Visage')
# ---------- cils : implantes sur le bord des paupieres (rangee interne des guides MakeHuman)
kb=body.data.shape_keys.key_blocks; m_=len(body.data.vertices); a=np.empty(m_*3); kb[0].data.foreach_get('co',a); b0=a.copy(); co=a.copy()
for k in kb[1:]:
    if k.value: k.data.foreach_get('co',a); co+=k.value*(a-b0)
co=co.reshape(-1,3); PP=[];UU=[]
for sd,sg in (('l',1),('r',-1)):
    ec=np.array([sg*.0292285,-.132169,1.664604])
    for r_,num,ln0,up in ((2,190,.0098,1),(1,95,.0058,-1)):
        gi=body.vertex_groups[f'helper-{sd}-eyelashes-{r_}'].index; ids=[v.index for v in body.data.vertices if any(g.group==gi for g in v.groups)]; g=co[ids]
        o=np.argsort(np.abs(g[:,0])); g=g[o]; bins=np.array_split(g,13); root=np.array([b[np.argmin(np.linalg.norm(b-ec,axis=1))] for b in bins]); 
        u=np.sort(rng.random(num))*.97+.015; s_=np.linspace(0,1,13); root=np.stack([np.convolve(np.pad(root[:,i],1,mode='edge'),[.25,.5,.25],'valid') for i in range(3)],1); q=np.stack([np.interp(u,s_,root[:,i]) for i in range(3)],1)
        q=np.array([bvh.find_nearest(Vector(z))[0] for z in q])+rng.normal(0,.00015,q.shape); w=np.stack([sg*(.10+.75*u**1.3-.25*(1-u)),-np.ones(num),np.full(num,.10*up)],1); w=nrm(w+rng.normal(0,.07,w.shape))
        ln=ln0*np.interp(u,[0,.2,.7,1],[.55,.85,1.05,.8])*rng.uniform(.7,1.1,num); t=np.linspace(0,1,8)[None,:,None]; PP.append(q[:,None]+ln[:,None,None]*(w[:,None]*t*(1-.18*t)+np.array([0,0,up])*(.62*t**2-.10*t))); UU.append(touv(q)); print('cils',sd,r_,root[0].round(4),root[6].round(4),root[-1].round(4))
make('Cils',np.concatenate(PP),np.concatenate(UU),.000052,.000008,'Cils')
# ---------- barbe naissante et duvet
def short(name,num,dens,ln,tilt,r0,mat,k=4):
    q,nn,uv=sample(num,dens); dn=np.array([0,-.15,-1.])+rng.normal(0,.28,(num,3)); dn=nrm(dn-(dn*nn).sum(1)[:,None]*nn); L_=ln*rng.uniform(.5,1.3,num); t=np.linspace(0,1,k)[None,:,None]
    return make(name,q[:,None]-nn[:,None]*.0002+L_[:,None,None]*(nn[:,None]*tilt*t*(1-.35*t)+dn[:,None]*t),uv,r0,r0*.3,mat)
def E(p,c,s): return np.exp(-(((np.abs(p*np.array([1,1,1]))*np.array([1,0,0])+p*np.array([0,1,1])-np.array(c))/np.array(s))**2).sum(1))
gl=body.vertex_groups['lips'].index; lv=co[[v.index for v in body.data.vertices if any(g.group==gl and g.weight>.3 for g in v.groups)]]; lt=cKDTree(lv)
nol=lambda p: sm(lt.query(p)[0],.0022,.0045)
def bd(p,nn): return nol(p)*(1.0*E(p,(0,-.158,1.557),(.020,.03,.013))+.8*E(p,(0,-.165,1.6085),(.024,.02,.0050))+.45*E(p,(.040,-.115,1.560),(.028,.04,.014))+.25*E(p,(.066,-.080,1.600),(.012,.02,.03))+.0)*(p[:,2]>1.535)
short('Barbe_naissante',5200,bd,.0011,.55,.000030,'Poils_Visage')
def vd(p,nn): return nol(p)*(p[:,1]<-.05)*(p[:,2]>1.55)*(p[:,2]<1.735)*(np.hypot(np.abs(p[:,0])-.031,p[:,2]-EYE)>.019)*(nn[:,2]>-.7)
short('Duvet',15000,vd,.0021,.42,.0000075,'Duvet')
bpy.ops.wm.save_as_mainfile(filepath=W+'/04.blend')
