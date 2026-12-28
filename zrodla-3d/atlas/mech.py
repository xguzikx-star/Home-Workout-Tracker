import pickle,re,numpy as np
from scipy.spatial import cKDTree
from scipy.optimize import least_squares
P=pickle.load(open('za4.pkl','rb'));src=open('anat3.py').read();exec(src[src.index('G2=['):src.index('OFFS=')].replace('SUP',"S_"))
B=lambda *n:np.vstack([P[x][0] for x in n])
def sph(v,c0,r0):
    s=least_squares(lambda q:np.linalg.norm(v-q[:3],axis=1)-q[3],[*c0,r0],loss='soft_l1',f_scale=.002).x;return s[:3],s[3]
hu=B('Humerus.l');fe=B('Femur.l')
def head(b,med):
    t=b[b[:,2]>b[:,2].max()-.05];m=t[t[:,0]<t[:,0].min()+med];c=m.mean(0);return sph(m,c,.024)
SH,r1=head(hu,.025);HP,r2=head(fe,.025);print('bark',SH.round(3),r1.round(3),'biodro',HP.round(3),r2.round(3))
low=hu[hu[:,2]<hu[:,2].min()+.018];EL=low.mean(0);u=np.linalg.svd(low-EL,full_matrices=False)[2][0];u*=-np.sign(u[0]);EA=u
kn=fe[fe[:,2]<fe[:,2].min()+.035];KN=(kn.min(0)+kn.max(0))/2
AN=B('Talus.l');AN=np.array([*(AN.min(0)+AN.max(0))[:2]/2,AN[:,2].max()-.008]);ca=B('Calcaneus.l');ST=np.array([ca[:,0].mean(),B('Talus.l')[:,1].mean(),B('Talus.l')[:,2].min()+.008])
L3=B('Vertebra L3');L3=L3[L3[:,1]<np.percentile(L3[:,1],50)].mean(0)
ra,ul=B('Radius.l'),B('Ulna.l');W=ra[ra[:,2]<ra[:,2].min()+.012].mean(0)
sc=B('Scapula.l');SC=sc.mean(0);print('łokieć',EL.round(3),EA.round(2),'kolano',KN.round(3),'skok',AN.round(3),'L3',L3.round(3),'nadgarstek',W.round(3))
X,Y,Z=np.eye(3)
sub=np.array([.3,.7,-.65]);sub/=np.linalg.norm(sub)
MED=lambda b:b
J={'bark':(SH,dict(zg=-X,odw=-Y,rz=Z)),'lokiec':(EL,dict(zg=EA)),'biodro':(HP,dict(zg=-X,odw=-Y,rz=Z)),'kolano':(KN,dict(zg=X)),'skok':(AN,dict(grzb=-X)),'stepD':(ST,dict(inw=sub)),'tulow':(L3,dict(zg=X,bok=Y,rot=Z))}
def line(v,n=26):
    c=v.mean(0);d=np.linalg.svd((v-c)[::max(1,len(v)//4000)],full_matrices=False)[2][0];d*=np.sign(d[2]) or 1;s=(v-c)@d;q=np.linspace(s.min(),s.max(),n+1)
    pts=[ (lambda w:(w.mean(0) if len(w) else None))(v[(s>=a)&(s<=b)]) for a,b in zip(q[:-1],q[1:])];return np.array([p for p in pts if p is not None])
def arm(v,JC,ax,down=False,dist=None,prox=None):
    L=line(v)
    if dist is not None:
        q=lambda p:dist.query(p)[0]-prox.query(p)[0]
        if q(L[:3]).mean()>q(L[-3:]).mean():L=L[::-1]
    L=np.array([L[max(0,i-1):i+2].mean(0) for i in range(len(L))]);i=np.linalg.norm(L-JC,axis=1).argmin();i=min(max(i,1),len(L)-2)
    t=L[min(i+2,len(L)-1)]-L[max(i-2,0)];t/=np.linalg.norm(t);t=-t if down else t;m=np.cross(L[i]-JC,t);return {k:round(float(m@a)*1000) for k,a in ax.items()}
KD={k:cKDTree(v) for k,v in dict(hu=hu,sc=np.vstack([sc,B('Clavicle.l'),np.vstack([P[x][0] for x in P if re.search('rib|ternum|Vertebra|acrum',x) and P[x][4]=='K'])]),fe=np.vstack([fe,B('Tibia.l','Fibula.l')]),pe=np.vstack([B('Hip bone.l'),np.vstack([P[x][0] for x in P if re.search('Vertebra|acrum|occyx',x) and P[x][4]=='K'])]),le=np.vstack([ra,ul]),ss=np.vstack([hu,sc]),ti=B('Tibia.l','Fibula.l'),fp=np.vstack([fe,B('Hip bone.l')]),ft=np.vstack([P[x][0] for x in P if x.endswith('.l') and P[x][4]=='K' and P[x][0][:,2].max()<.1])).items()}
DP={'bark':('hu','sc'),'lokiec':('le','ss'),'biodro':('fe','pe'),'kolano':('ti','fp'),'skok':('ft','ti'),'stepD':('ft','ti'),'tulow':(None,None)}
WH={'bark':'kg kd bp bb bt bi kr tl ns ow rt nd pd','lokiec':'bi ra tl tb rr','biodro':'pw ps pm gr bd kw tf pr aw td pu','kolano':'ob pu td dk kw br pr','skok':'br pl pt zp pi pp st','stepD':'pt zp pi pp st','tulow':'bz sk sw po pg cl bd'}
for j,ks in WH.items():
    print('==',j)
    for k in ks.split():
        for n in P:
            if n.endswith('.l') and P[n][4]=='M' and grp(n)==k and not re.search('fascia(?!e latae)|bursa|sheath|Bursa',n):
                if k=='pr' and j=='kolano' and 'Gracilis' not in n:continue
                v=P[n][0];print(' ',k,n[:44].ljust(45),arm(v,*J[j],down=j=='tulow',dist=KD.get(DP[j][0]),prox=KD.get(DP[j][1])))
print('== łopatka: kierunek ciągu (w mm na 100): bok+, przód+, góra+')
for k in 'cg cs cd ro dz zb mw'.split():
    for n in P:
        if n.endswith('.l') and P[n][4]=='M' and grp(n)==k and not re.search('fascia|bursa|sheath',n):
            v=P[n][0];d=cKDTree(np.vstack([sc,B('Clavicle.l')])).query(v)[0];axb=np.vstack([P[x][0] for x in P if re.search('Vertebra|rib\\.l|Occipital|Atlas|Axis',x)]);e=cKDTree(axb).query(v)[0]
            a=v[d<np.percentile(d,6)].mean(0);b=v[e<np.percentile(e,6)].mean(0);q=(b-a)/np.linalg.norm(b-a)*100;print(' ',k,n[:40].ljust(41),(q*[1,-1,1]).round())
