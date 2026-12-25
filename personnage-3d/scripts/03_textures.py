"""Etape 3 : cartes de peau 4K (albedo, rugosite, relief, masques) calculees a partir de la position 3D
de chaque texel : aucune couture visible entre les ilots UV."""
import bpy, os, numpy as np
from scipy.ndimage import map_coordinates, gaussian_filter, distance_transform_edt
from scipy.spatial import cKDTree
from PIL import Image
W=os.environ['WORK']; T=os.environ['TEX']; SKIN=os.environ['SKIN']; N=4096; rng=np.random.default_rng(20)
bpy.ops.wm.open_mainfile(filepath=W+'/02.blend'); o=bpy.data.objects['Corps']; me=o.data
n=len(me.vertices); a=np.empty(n*3,np.float32); kb=me.shape_keys.key_blocks; kb[0].data.foreach_get('co',a); b0=a.copy(); V=a.copy()
for k in kb[1:]:
    if k.value: k.data.foreach_get('co',a); V+=k.value*(a-b0)
V=V.reshape(-1,3); ig=o.vertex_groups['body'].index; inb=np.array([any(g.group==ig for g in v.groups) for v in me.vertices])
uv=np.empty(len(me.loops)*2,np.float32); me.uv_layers[0].data.foreach_get('uv',uv); uv=uv.reshape(-1,2); me.calc_loop_triangles()
P=np.zeros((N,N,3),np.float32); M=np.zeros((N,N),bool)
for t in me.loop_triangles:
    if not inb[list(t.vertices)].all(): continue
    q=uv[list(t.loops)]*N; w=V[list(t.vertices)]; lo=np.maximum(np.floor(q.min(0)-1).astype(int),0); hi=np.minimum(np.ceil(q.max(0)+1).astype(int),N)
    x,y=np.meshgrid(np.arange(lo[0],hi[0])+.5,np.arange(lo[1],hi[1])+.5); d=(q[1,1]-q[2,1])*(q[0,0]-q[2,0])+(q[2,0]-q[1,0])*(q[0,1]-q[2,1])
    if abs(d)<1e-9: continue
    l0=((q[1,1]-q[2,1])*(x-q[2,0])+(q[2,0]-q[1,0])*(y-q[2,1]))/d; l1=((q[2,1]-q[0,1])*(x-q[2,0])+(q[0,0]-q[2,0])*(y-q[2,1]))/d; l2=1-l0-l1
    m=(l0>-.02)&(l1>-.02)&(l2>-.02); yi=y[m].astype(int); xi=x[m].astype(int)
    P[yi,xi]=l0[m][:,None]*w[0]+l1[m][:,None]*w[1]+l2[m][:,None]*w[2]; M[yi,xi]=True
P=P[::-1]; M=M[::-1]; p=P[M]; X,Y,Z=p.T; print('texels',len(p))
vol=rng.random((64,64,64)).astype(np.float32); vol=(vol-vol.mean())/vol.std()
def noise(s,oct=3):
    r=0
    for i in range(oct): r=r+map_coordinates(vol,(p*s*2**i+17.3*i+40).T,order=1,mode='grid-wrap')/1.7**i
    return r/1.4
G=lambda c,s: np.exp(-(((p-np.array(c))/np.array(s))**2).sum(1))
front=1/(1+np.exp((Y+.095)/.006)); head=1/(1+np.exp(-(Z-1.545)/.008))
im=np.asarray(Image.open(SKIN).convert('RGB').resize((N,N),Image.LANCZOS),np.float32)/255; A=(im[M]**2.2)
xa=np.abs(X); n1=noise(45); n2=noise(220); n3=noise(900,2)
cheek=G((.047,-.125,1.625),(.026,.05,.022))+G((-.047,-.125,1.625),(.026,.05,.022)); nose=G((0,-.175,1.622),(.016,.025,.014)); ear=np.clip((xa-.074)/.006,0,1)*head*(Z>1.61)
nz=1.585; lips=np.zeros(n,np.float32); il=o.vertex_groups['lips'].index
for v in me.vertices:
    for g in v.groups:
        if g.group==il: lips[v.index]=g.weight
tr=cKDTree(V[inb]); dd,ii=tr.query(p[head>.5],k=3); wl=1/(dd+1e-5); L=np.zeros(len(p)); L[head>.5]=(lips[inb][ii]*wl).sum(1)/wl.sum(1)
under=G((.030,-.14,1.648),(.014,.03,.006))+G((-.030,-.14,1.648),(.014,.03,.006)); fore=G((0,-.15,1.715),(.045,.05,.02))
beard=np.clip(1-np.abs(Z-1.565)/.035,0,1)*np.clip((-Y-.07)/.03,0,1)*(1-np.clip(L*1.5,0,1))*np.clip(1-G((.045,-.12,1.61),(.03,.04,.02))-G((-.045,-.12,1.61),(.03,.04,.02)),0,1)*(Z>1.535)
beard=np.maximum(beard*(1-nose),G((0,-.165,1.608),(.024,.02,.0055))*(1-np.clip(L*1.5,0,1)))
def tint(m,c,k):
    global A; m=np.clip(m*k,0,1)[:,None]; A=A*(1-m)+A*np.array(c,np.float32)*m
lum=A.mean(1,keepdims=True); A=lum+(A-lum)*.92
tint(cheek*(.75+.25*n1),(1.08,.78,.74),.45); tint(G((0,-.165,1.628),(.022,.04,.022)),(.94,1.10,1.13),.75); tint(ear,(1.12,.70,.64),.55); tint(np.clip(.5+.35*n2,0,1)*front*head,(1.06,.86,.82),.40)
tint(under,(.86,.74,.80),.45); tint(L,(.86,.66,.64),.62); A*=(1-.12*L)[:,None]; tint(beard,(.72,.74,.80),.40+0*0); tint(fore,(1.0,.97,.90),.4)
A*=(1+.045*n1+.035*n2+.03*n3)[:,None]
yl=np.interp(Z,[1.635,1.650,1.672,1.690,1.704,1.714,1.722,1.732,1.742],[-.074,-.078,-.080,-.084,-.092,-.099,-.108,-.128,-.16]); sca=1/(1+np.exp(-np.clip((Y-yl-.003)/.0022,-30,30)))*np.clip((Z-np.interp(Y,[-.08,-.066,-.030,-.018,.0,.05],[1.640,1.645,1.668,1.625,1.602,1.598]))/.012,0,1)*(1-ear)
lm=A.mean(1,keepdims=True); A=A*(1-sca[:,None]*.75)+lm*np.array([.52,.44,.38])*sca[:,None]*.75
# grains de beaute + quelques taches discretes
F=np.where(head*front>.6)[0]; 
for c,r,k in [((.036,-.15,1.606),.0010,.62),((-.052,-.12,1.640),.0008,.55),((-.021,-.15,1.557),.0007,.5),((.060,-.09,1.598),.0009,.6),((.012,-.1,1.500),.0013,.6)]:
    d=((p-np.array(c))**2).sum(1)**.5 if c[1]!=0 else 0; j=np.hypot(X-c[0],Z-c[2])+(Y>-.05)*1; e=np.exp(-(j/r)**4)*k; A*=(1-e[:,None]*np.array([.55,.75,.85]))
sp=p[rng.choice(F,260)]; d,i=cKDTree(sp).query(p,distance_upper_bound=.002); s=rng.uniform(.0003,.0007,261); k=rng.uniform(.03,.14,261); e=np.where(np.isfinite(d),np.exp(-(d/s[i])**2)*k[i],0); A*=(1-e[:,None]*np.array([.5,.8,1]))
# pores (nuage de points 3D sur le visage) et relief
hi=np.where((head>.3)&(Y<-.03))[0]; q=p[hi]; pts=q[rng.choice(len(hi),85000)]; pts+=rng.normal(0,.0001,pts.shape); d,i=cKDTree(pts).query(q,k=2,workers=4)
rad=rng.uniform(.00010,.00022,len(pts)); mask=np.clip(.35+.9*nose[hi]+.8*cheek[hi]+.35*fore[hi]-1.5*L[hi]-under[hi]*.6,0,1.3)
hgt=np.full(len(p),.5,np.float32)+.035*n3+.02*n2; hgt[hi]-=.30*mask*np.exp(-(d[:,0]/rad[i[:,0]])**2); hgt[hi]+=.06*np.clip((d[:,1]-d[:,0])/.0003,0,1)
lipl=np.sin(X*5200+4*n2+1.5*np.sin(X*900)); hgt+=.055*L**2*lipl
A[hi]*=(1-.10*mask*np.exp(-(d[:,0]/rad[i[:,0]])**2))[:,None]
R=.50-.10*nose-.07*fore-.13*L+.04*cheek-.05*under+.035*n1+.03*n2-.03*np.clip(G((0,-.16,1.555),(.02,.03,.012)),0,1); R=np.clip(R,.25,.75)
idx=distance_transform_edt(~M,return_distances=False,return_indices=True)
def save(name,v,mode):
    c=np.zeros((N,N)+v.shape[1:],np.float32); c[M]=v; c=c[idx[0],idx[1]]; Image.fromarray((np.clip(c,0,1)*255+.5).astype(np.uint8),mode).save(f'{T}/{name}.png',compress_level=6)
save('Peau_Albedo_4K',np.clip(A,0,1)**(1/2.2),'RGB'); save('Peau_Rugosite_4K',R,'L'); save('Peau_Relief_4K',hgt,'L')
save('Peau_Masques_4K',np.stack([np.clip(L,0,1),np.clip(cheek+nose,0,1),np.clip(beard,0,1)],1),'RGB')
# iris + sclere (projection frontale)
K=2048; y,x=np.mgrid[0:K,0:K]; x=(x+.5)/K*2-1; y=(y+.5)/K*2-1; r=np.hypot(x,y)*1.01; th=np.arctan2(y,x); ri=.0061/.0145256; t=r/ri
def pn(f,g,s): 
    v=np.random.default_rng(s).random((256,256)); v=gaussian_filter(v,.6,mode='wrap'); v=(v-v.mean())/v.std(); return map_coordinates(v,[(np.clip(t,0,3)*g),((th/(2*np.pi)+.5)*f)%256],order=1,mode='grid-wrap')
fib=.5*pn(256,5,1)+.35*pn(512,9,2)+.3*pn(1024,14,3); rag=pn(64,1,4)*.03
c1=np.array([.30,.17,.065]); c2=np.array([.125,.105,.055]); c3=np.array([.36,.22,.08]); wv=1/(1+np.exp((t-.58-rag*2)/.05)); ir=(c1*wv[...,None]+c2*(1-wv[...,None])); ir=.80*ir*np.clip(1+.52*fib[...,None],.15,2.4); col=np.exp(-((t-.56-rag*2)/.05)**2)[...,None]; ir=ir*(1-.35*col)+c3*.35*col
ir*=(1-.75/(1+np.exp((.93-t)/.03)))[...,None]; ir*=(.55+.45*np.clip((t-.33)/.12,0,1))[...,None]
sc=np.array([.52,.475,.445])*np.ones((K,K,1)); vn=gaussian_filter(rng.random((K,K)),(16,9)); vn=(vn-vn.mean())/vn.std(); wx=pn(40,3,7); ve=np.exp(-(np.abs(vn+.6*wx)/.05)**2)*np.clip((r-.46)/.22,0,1)*.62; sc=sc*(1-ve[...,None]*np.array([.12,.6,.6])); sc*=(1-np.clip((r-.6)/.4,0,1)[...,None]*np.array([.12,.27,.30]))
m=(1/(1+np.exp((t-1.0)/.022)))[...,None]; e=ir*m+sc*(1-m); e*=np.where(t<.31,.02,1)[...,None]
Image.fromarray((np.clip(e,0,1)**(1/2.2)*255).astype(np.uint8)[::-1]).save(T+'/Oeil_Albedo_2K.png')
