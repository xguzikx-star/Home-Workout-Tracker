import bpy,pickle,numpy as np,json,gzip,struct,trimesh
from scipy.spatial import cKDTree
from trimesh.ray.ray_pyembree import RayMeshIntersector
bpy.ops.wm.read_factory_settings(use_empty=True)
D=pickle.load(open('anat5.pkl','rb'));V,T,F,off,parts=D['V'],D['T'],D['F'],D['off'],D['parts']
def norm(v,t):
    N=np.zeros_like(v);c=np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]])
    for i in range(3):np.add.at(N,t[:,i],c)
    return N/np.maximum(np.linalg.norm(N,axis=1),1e-14)[:,None]
def area(v,t):return np.linalg.norm(np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]]),axis=1).sum()/2
LY=D['lay'];OR=D['order'];jobs=[(i,l) for i in range(len(parts)) for l in range(5)];HI=D['hi'];idx=[np.where((F==i)&(LY==l))[0] for i,l in jobs]
# budzet wg powierzchni i zlozonosci
wg=np.array([ (area(V,T[k])**.5*len(k)**.5 if len(k) else 0)*(1.5 if V[off[i]:off[i+1],2].mean()>1.47 else 1)*(.75 if l else 1) for (i,l),k in zip(jobs,idx)]);BUD=315000;wg=wg/wg.sum()*BUD
a_,b_,n_,te_,id_,tl_,lo_,hi_=[],[],[],[],[],[],[],[];pi_=[];m=0
for jn,((i,l),k) in enumerate(zip(jobs,idx)):
    if len(k)<12:continue
    p=parts[i];t=T[k];u,inv=np.unique(t,return_inverse=True);v=V[u];t2=inv.reshape(-1,3)
    full=norm(p[1],p[2]);
    tar=int(max(wg[jn],24))
    if len(t2)>tar*1.05:
        me=bpy.data.meshes.new('a');me.from_pydata(v.tolist(),[],t2.tolist());o=bpy.data.objects.new('a',me);bpy.context.scene.collection.objects.link(o)
        q=o.modifiers.new('d','DECIMATE');q.ratio=tar/len(t2);e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh();e.calc_loop_triangles()
        v=np.array([x.co for x in e.vertices]).reshape(-1,3);t2=np.array([x.vertices for x in e.loop_triangles]).reshape(-1,3);bpy.data.objects.remove(o)
        if len(t2)<4:continue
    src=u-off[i];d,ix=cKDTree(p[1][src]).query(v,k=3);w=1/(d+1e-5);w/=w.sum(1)[:,None]
    nn=(full[src][ix]*w[...,None]).sum(1);nn/=np.maximum(np.linalg.norm(nn,axis=1),1e-9)[:,None];tv=(p[3][src][ix]*w).sum(1);gid=p[4]
    if p[5]==2:
        gid=len(OR);c=(p[1].min(0)+p[1].max(0))/2;r=v-c;r/=np.linalg.norm(r,axis=1)[:,None];tv=np.clip((-r[:,1]-.80)/.20,0,1)
    a_.append(v);pi_.append(np.full(len(v),i));b_.append(t2+m);tl_.append(np.full(len(t2),l));n_.append(nn);te_.append(tv);id_.append(np.full(len(v),gid));lo_.append(np.full(len(v),l));hi_.append(np.full(len(v),HI[k[0]]));m+=len(v)
a=np.vstack(a_);b=np.vstack(b_);vl=np.concatenate(lo_);vh=np.concatenate(hi_);tl=vl[b[:,0]];th=vh[b[:,0]];N=np.vstack(n_);te=np.concatenate(te_);gi=np.concatenate(id_);n=len(a);print(n,len(b))
AO=np.zeros((5,n))
for L in range(5):
    sel=(tl<=L)&(L<th);who=np.where((vl<=L)&(L<vh))[0]
    I=RayMeshIntersector(trimesh.Trimesh(a,b[sel],process=False));rng=np.random.default_rng(3);A=a[who];M=N[who];f=np.zeros(len(who));s=np.zeros(len(who))
    for r in range(64):
        d=rng.normal(size=A.shape);d/=np.linalg.norm(d,axis=1)[:,None];k=(d*M).sum(1);d*=np.sign(k)[:,None];k=np.abs(k)
        loc,ir,_=I.intersects_location(A+M*.0016,d,multiple_hits=False);dist=np.full(len(who),9.);dist[ir]=np.linalg.norm(loc-A[ir],axis=1);f+=k*np.clip(dist/.06,0,1);s+=k
    AO[L,who]=np.nan_to_num(f/np.maximum(s,1e-9),nan=.6)
N=np.nan_to_num(N);ao=AO;print('ao',[np.percentile(AO[L][AO[L]>0],[5,50]).round(2) for L in range(5)])
lo,hi=a.min(0),a.max(0)
BN={p[0]:p[1] for p in parts};import re
bx=lambda n:(BN[n].min(0)+BN[n].max(0))/2
def head(n,zt,med):
    v=BN[n];t=v[v[:,2]>v[:,2].max()-zt];return t[t[:,0]<t[:,0].min()+med].mean(0)
def dol(n,h):
    v=BN[n];t=v[v[:,2]<v[:,2].min()+h];return (t.min(0)+t.max(0))/2
vb=lambda pat:[bx(n).tolist() for n in BN if re.match(pat,n)]
JT=dict(szyja=[vb(r'Vertebra C\d|Atlas|Axis'),.036],piersiowy=[vb(r'Vertebra T\d+'),.042],ledzwie=[vb(r'Vertebra L\d'),.046],bark=[[head('Humerus.l',.045,.03).tolist()],.052],lokiec=[[dol('Humerus.l',.02).tolist()],.045],nadgarstek=[[dol('Radius.l',.012).tolist()],.036],biodro=[[head('Femur.l',.045,.03).tolist()],.06],kolano=[[dol('Femur.l',.03).tolist()],.062],skok=[[bx('Talus.l').tolist()],.046],paluch=[[dol(n,9).tolist() for n in ['Proximal phalanx of first finger of foot.l','Proximal phalanx of second finger of foot.l','Proximal phalanx of third finger of foot.l','Proximal phalanx of fourth finger of foot.l','Proximal phalanx of fifth finger of foot.l']],.024])
print({k:(len(v[0]),np.round(v[0][0],3)) for k,v in JT.items()})
exec(open('rig.py').read())
n=len(a);lo,hi=a.min(0),a.max(0)
X=[np.round((a-lo)/(hi-lo)*65535).astype('<u2')];X.append(np.zeros((n%2)*2,'u1'));X+= [b.astype('<u4'),np.round(N*127).astype('i1'),np.round(ao*255).astype('u1'),gi.astype('u1'),np.round(np.clip(te,0,1)*255).astype('u1'),vl.astype('u1'),vh.astype('u1'),SI.astype('u1'),SW.astype('u1')]
blob=b''.join(x.tobytes() for x in X);j=json.dumps(dict(lo=lo.tolist(),hi=hi.tolist(),v=n,t=len(b),c=[int((tl==i).sum()) for i in range(5)],ord=OR+['oko'],jt=JT,rig=RIG)).encode();j+=b' '*(-len(j)%4)
open('cialo7.bin','wb').write(struct.pack('<I',len(j))+j+blob);print(len(blob),len(gzip.compress(blob,9)))
