import sys;sys.path.insert(0,'/home/claude/postac')
import pickle,numpy as np,trimesh
from scipy.interpolate import RBFInterpolator
import scipy.sparse as sp
from wybor import *
P=pickle.load(open('za4.pkl','rb'))
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
G2=[('kg','clavicular head of pect'),('kd','pectoralis major'),('mw','pectoralis minor'),('zb','serratus anterior'),
('bp','clavicular part of deltoid'),('bb','acromial part of deltoid'),('bt','scapular spinal part of deltoid'),
('bi','biceps brachii'),('ra','^brachialis muscle'),('kr','coracobrachialis'),('tl','long head of triceps'),('tb','head of triceps|anconeus'),('rr','brachioradialis'),
('nw','pronator (teres|quad)|supinator'),('zn','flexor carpi|palmaris longus|flexor digitorum (superf|prof)|flexor pollicis longus'),('pn','extensor carpi|extensor digitorum\\.|extensor digiti minimi|abductor pollicis longus|extensor pollicis|extensor indicis'),
('bz','^rectus abdominis'),('sk','external abdominal oblique'),('sw','internal abdominal oblique'),('po','transversus abdominis'),
('cg','ascending part of trap'),('cs','transverse part of trap'),('cd','descending part of trap'),('ro','rhomboid'),('dz','levator scapulae'),('ns','latissimus'),('ow','teres major'),('rt','infraspinatus muscle|teres minor'),('nd','supraspinatus muscle'),('pd','subscapularis'),
('pg','iliocostalis (lumb|thor)|longissimus thor|spinalis thor|semispinalis thor|multifidus'),('cl','quadratus lumborum'),
('pw','gluteus maximus'),('ps','gluteus medius'),('pm','gluteus minimus'),('gr','piriformis|gemellus|obturator (int|ext)ernus|quadratus femoris'),
('ob','vastus'),('pu','rectus femoris'),('bd','iliacus|psoas'),('kw','sartorius'),('tf','tensor fasciae latae'),
('aw','adductor magnus|adductor minimus'),('pr','adductor (longus|brevis)|gracilis|pectineus'),
('dk','short head of biceps femoris'),('td','biceps femoris|semitendinosus|semimembranosus'),
('ach','calcaneal tendon'),('br','gastrocnemius'),('pl','soleus'),('pt','tibialis posterior'),('zp','flexor digitorum longus|flexor hallucis longus'),('pi','tibialis anterior'),('pp','extensor digitorum longus|extensor hallucis longus|fibularis tertius'),('st','fibularis (longus|brevis)'),('mo','sternocleidomastoid|scalenus'),('kk','splenius|semispinalis (capitis|colli)|longissimus (capitis|colli)|^spinalis (capitis|colli)|^rectus posterior|obliquus (inferior|superior) capitis'),('wrz','patellar ligament'),('itb','iliotibial tract'),('apo','plantar aponeurosis'),('tlf','posterior layer of thoracolumbar')]
def grp(n):
    l=n.lower()
    for g,p in G2:
        if re.search(p,l):return g
JR=re.compile('^articular capsule of (glenohumeral|hip|elbow|knee)|iliofemoral|pubofemoral|ischiofemoral|coracohumeral|collateral ligament|meniscus\\.|supraspinous|interspinous|nuchal lig|intervertebral disc|anterior longitudinal|iliolumbar|sacro-iliac|sacrotuberous|sacrospinous|interosseous membrane|tibiofibular ligament|talocalc|tibiotalar|calcaneonav|tibiocalc|tibionav|long plantar|conoid|trapezoid lig|acromioclavicular lig',re.I)
OFFS=[(1,'trapezius|latissimus|gluteus maximus|posterior layer of thoracolumbar'),(2,'deltoid|pectoralis major|external abdominal oblique|gluteus medius|gastrocnemius|calcaneal tendon|soleus|plantaris|biceps brachii|iliocostalis|longissimus|spinalis|multifidus|rotatores|splenius|iliotibial tract|tensor fasciae|inguinal lig|thoracolumbar'),
(3,'internal abdominal oblique|^rectus abdominis|pectoralis minor|serratus anterior|sartorius|rectus femoris|flexor carpi|palmaris longus|flexor digitorum superf|brachioradialis|extensor carpi|extensor digitorum\\.|extensor digiti minimi'),(4,'transversus abdominis')]
def off_(n):
    l=n.lower()
    for k,p in OFFS:
        if re.search(p,l) and 'bursa' not in l:return k
    return 5
od_=lambda n:2 if JR.search(n) else 2 if 'internal abdominal oblique' in n.lower() else 3 if 'transversus abdominis' in n.lower() else 0
order=[g for g,_ in G2]+['inne']
def adj(t,n):
    e=np.r_[t[:,[0,1]],t[:,[1,2]],t[:,[2,0]]];A=sp.coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),(n,n)).tocsr();A.data[:]=1;return sp.diags(1/np.maximum(np.asarray(A.sum(1)).ravel(),1))@A
# szerokosc miesnia prostego
rv=np.vstack([P[f'Rectus abdominis muscle.{s}'][0] for s in 'lr']);zb=np.linspace(rv[:,2].min(),rv[:,2].max(),26);wm=np.array([np.abs(rv[np.abs(rv[:,2]-z)<.012,0]).max() for z in zb]);wm=np.convolve(np.pad(wm,2,'edge'),np.ones(5)/5,'valid')
zt=zb[-1];wid=lambda z:np.interp(z,zb,wm)*np.sqrt(np.clip((zt-.004-z)/.035,0,1))
print('prosty',zb[0],zt,wm.round(3)[::5])
def clip(v,t,f):
    # zachowaj f>=0, z dokladnym cieciem
    V=v.tolist();F=list(f);out=[];c={}
    def cut(a,b):
        k=(min(a,b),max(a,b))
        if k not in c:
            s=F[a]/(F[a]-F[b]);V.append((np.array(V[a])*(1-s)+np.array(V[b])*s).tolist());F.append(0.);c[k]=len(V)-1
        return c[k]
    for x in t.tolist():
        i=[F[a]>=0 for a in x];k=sum(i)
        if k==3:out.append(x)
        elif k==2:
            j=i.index(False);a,b,o=x[(j+1)%3],x[(j+2)%3],x[j];p,q=cut(b,o),cut(a,o);out+=[[a,b,p],[a,p,q]]
        elif k==1:
            j=i.index(True);o,a,b=x[j],x[(j+1)%3],x[(j+2)%3];out.append([o,cut(o,a),cut(o,b)])
    return np.array(V,np.float32),np.array(out,np.int32),np.array(F)
parts=[]
for n,(v,t,mi,ms,s) in P.items():
    if not (wez(n,s) or (s=='J' and JR.search(n)) or re.match('internal abdominal oblique|transversus abdominis',n.lower())) or 'serratus posterior' in n.lower():continue
    v=v.astype(np.float64);A=adj(t,len(v))
    if s=='M':
        for _ in range(3):
            for l in(.5,-.52):v=v+l*(A@v-v)
    ten=np.array([m in('Tendon','Ligament','Fascia') for m in ms])[np.minimum(mi,len(ms)-1)].astype(float)
    if s!='M' or 'aponeur' in n.lower():ten[:]=1
    if re.match('frontalis',n.lower()):pass
    tv=np.zeros(len(v));cn=np.zeros(len(v))
    for i in range(3):np.add.at(tv,t[:,i],ten);np.add.at(cn,t[:,i],1)
    tv/=np.maximum(cn,1)
    if s=='M':
        for _ in range(5):tv=.4*tv+.6*(A@tv)
    kind=0
    if s=='X':kind=2 if re.search('sclera|cornea',n.lower()) else 0; tv[:]=.55 if kind==0 else 1
    if re.match('(ex|in)ternal abdominal oblique',n.lower()):
        f=np.where(v[:,1]<.0,np.abs(v[:,0])-wid(v[:,2]),.2);v,t,f=clip(v,t,f);tv=1-ss(.004,.026,np.where(v[:,2]<zt+.01,f,.2))
        low=1-ss(.905,.955,v[:,2]+.25*np.abs(v[:,0]));tv=np.maximum(tv,low*(v[:,1]<.02))
    if n.lower().startswith('transversus abdominis'):
        # tylko powierzchnia zewnętrzna; przód to rozcięgno
        fn=np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]]);c=v[t].mean(1);out=np.c_[c[:,0],c[:,1]-.02,0*c[:,0]];out/=np.linalg.norm(out,axis=1)[:,None]+1e-9;t=t[(fn*out).sum(1)>0]
        f=np.abs(v[:,0])-wid(np.minimum(v[:,2],zt-.05))*.95;tv=np.maximum(tv,(1-ss(-.006,.012,f))*(v[:,1]<.02))
    g=grp(n) if s=='M' or n.lower().startswith('patellar lig') else None;parts.append([n,v,t,tv,order.index(g) if g in order else len(order)-1,kind])
# --- kobiece proporcje: jedno gladkie przeksztalcenie calosci
allv=np.vstack([p[1] for p in parts]);S,D=[],[]
def ring(c,a,b,sx,sy,shift=(0,0,0),k=12):
    for q in np.linspace(0,2*np.pi,k,endpoint=False):
        d=np.array([a*np.cos(q),b*np.sin(q),0]);S.append(np.array(c)+d);D.append(np.array([d[0]*(sx-1),d[1]*(sy-1),0])+shift)
def ext(z,mx):
    m=(np.abs(allv[:,2]-z)<.008)&(np.abs(allv[:,0])<mx);y=allv[m];return np.abs(y[:,0]).max(),y[:,1].min(),y[:,1].max()
for z,sx,sy,mx in((1.38,.90,.92,.20),(1.30,.89,.92,.165),(1.22,.89,.92,.16),(1.13,.87,.92,.16),(1.05,.88,.94,.17),(.98,.99,.98,.17),(.91,1.05,1.02,.18),(.85,1.06,1.05,.19)):
    a,y0,y1=ext(z,mx);ring((0,(y0+y1)/2,z),a,(y1-y0)/2,sx,sy)
for z,s in((1.46,.90),(1.53,.94),(1.60,.965),(1.70,.965)):
    a,y0,y1=ext(z,.12);ring((0,(y0+y1)/2,z),a,(y1-y0)/2,s,s)
axl=lambda z:np.interp(z,[.05,.43,.87],[.075,.08,.088])
for z,s,dx in((.70,1.01,.002),(.58,.98,-.002),(.45,.92,-.006),(.33,.95,-.007),(.20,.92,-.006),(.09,.92,-.005),(.02,.93,-.005)):
    for g in(1,-1):
        m=(np.abs(allv[:,2]-z)<.01)&(allv[:,0]*g>.0)&(np.abs(allv[:,0])<.2);y=allv[m];ring((g*(y[:,0].min()+y[:,0].max())/2,(y[:,1].min()+y[:,1].max())/2,z),np.ptp(y[:,0])/2,np.ptp(y[:,1])/2,s,s,(g*dx,0,0),8)
for (x,y,z),r,s,dx in(((.185,.03,1.36),.045,.90,-.021),((.205,.03,1.24),.045,.86,-.021),((.23,.03,1.11),.042,.90,-.021),((.25,.01,1.00),.042,.88,-.021),((.265,-.012,.86),.028,.92,-.021),((.275,-.04,.78),.042,.92,-.021),((.285,-.08,.70),.03,.94,-.021)):
    for g in(1,-1):ring((g*x,y,z),r,r,s,s,(g*dx,0,0),8)
S=np.array(S);D=np.array(D);R=RBFInterpolator(S,D,kernel='thin_plate_spline',smoothing=1e-5,neighbors=70)
# usta
oo=np.vstack([p[1] for p in parts if p[0].lower().startswith('orbicularis oris')]);front=oo[oo[:,1]<np.percentile(oo[:,1],35)]
c=front[np.abs(front[:,0])<.004];zs=np.sort(c[:,2]);gaps=np.diff(zs);j=gaps.argmax();z0=(zs[j]+zs[j+1])/2;h0=gaps[j]/2+.0006;yf=c[:,1].min();print('usta',z0,h0,yf)
for p in parts:
    v=p[1];dz=v[:,2]-z0;hx=h0*np.sqrt(np.clip(1-(v[:,0]/.026)**2,0,1));near=(np.abs(v[:,0])<.03)&(np.abs(dz)<.045)&(v[:,1]<yf+.03)
    if near.any() and p[5]==0 and (p[4]==len(order)-1):
        q=-np.sign(dz)*np.minimum(np.abs(dz),hx*np.exp(-np.clip(np.abs(dz)-hx,0,1)/.016));v[near,2]+=q[near]
    p[1]=v+R(v)
off=np.cumsum([0]+[len(p[1]) for p in parts]);V=np.vstack([p[1] for p in parts]);T=np.vstack([p[2]+off[i] for i,p in enumerate(parts)])
F=np.concatenate([np.full(len(p[2]),i) for i,p in enumerate(parts)])
Lo=np.array([od_(p[0]) for p in parts])[F];Hi=np.array([off_(p[0]) for p in parts])[F]
from trimesh.ray.ray_pyembree import RayMeshIntersector
c=V[T].mean(1);N=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]]);N/=np.maximum(np.linalg.norm(N,axis=1),1e-14)[:,None]
def widac(sel):
    I=RayMeshIntersector(trimesh.Trimesh(V,T[sel],process=False));rng=np.random.default_rng(5);see=np.zeros(len(T),bool)
    for r in range(14):
        d=rng.normal(size=c.shape);d/=np.linalg.norm(d,axis=1)[:,None];q=(d*N).sum(1);todo=sel&~see&(np.abs(q)>.12)
        if r%2==0:todo&=q>0
        o=c+N*np.sign(q)[:,None]*.0004;ix=np.where(todo)[0];see[ix]|=~I.intersects_any(o[ix],d[ix])
    vm=np.zeros(len(V),bool);vm[T[see].ravel()]=True;vm[T[vm[T].any(1)&sel].ravel()]=True
    return vm[T].all(1)&sel
lay=np.full(len(T),9)
for k in range(5):
    sel=(Lo<=k)&(k<Hi);A=widac(sel);lay=np.where(A&(lay==9),k,lay);print(k,sel.sum(),A.sum(),flush=True)
keep=lay<9;print([(lay==i).sum() for i in range(5)])
from collections import Counter
print('grupy',sorted(Counter(parts[i][4] for i in range(len(parts))).items())[:60])
pickle.dump(dict(parts=parts,V=V,T=T[keep],F=F[keep],off=off,lay=lay[keep],hi=Hi[keep],order=order),open('anat5.pkl','wb'))
