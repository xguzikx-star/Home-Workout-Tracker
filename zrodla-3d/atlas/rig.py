# powiązanie wierzchołków z odcinkami szkieletu
from scipy.spatial import cKDTree
SEG=['miednica','ledzwie','klatka','szyja','glowa']+[s+x for s in('bark','ramie','lokiec','promien','dlon','palce1','palce2','kciuk','udo','golen','rzepka','stopa','palceS') for x in('.l','.r')]
SX={s:i for i,s in enumerate(SEG)}
PAR={'ledzwie':'miednica','klatka':'ledzwie','szyja':'klatka','glowa':'szyja'}
for x in('.l','.r'):
    for c,p in dict(ramie='bark',lokiec='ramie',promien='lokiec',dlon='promien',palce1='dlon',palce2='palce1',kciuk='dlon',golen='udo',rzepka='udo',stopa='golen',palceS='stopa').items():PAR[c+x]=p+x
    PAR['bark'+x]='klatka';PAR['udo'+x]='miednica'
def segk(n):
    l=n.lower();x=n[-2:] if n[-2:] in('.l','.r') else ''
    if re.search('hip bone|sacrum|coccyx',l):return 'miednica'
    if re.search(r'vertebra l\d',l):return 'ledzwie'
    if re.search(r'vertebra t\d|rib\.|ribs|sternum|xiphoid|costal cart',l):return 'klatka'
    if re.search(r'vertebra c[3-7]|hyoid',l):return 'szyja'
    if re.search('atlas|axis|parietal|frontal|occipital|sphenoid|temporal|ethmoid|nasal|lacrimal|maxilla|palatine|zygomatic|mandible|incisor|canine|molar|vomer|malleus|incus|stapes|alar|cartilage',l) and 'finger' not in l:return 'glowa' if 'thyroid' not in l and 'cricoid' not in l and 'aryt' not in l and 'cornic' not in l else 'szyja'
    if not x:return None
    for p,s in(('clavicle|scapula','bark'),('humerus','ramie'),('ulna','lokiec'),('radius','promien'),('femur','udo'),('tibia|fibula','golen'),('patella','rzepka'),('phalanx.*foot','palceS'),('talus|calcaneus|navicular|cuboid|cuneiform|metatarsal|sesamoid bones of foot','stopa'),('phalanx of first finger of hand','kciuk'),('proximal phalanx.*hand','palce1'),('phalanx.*hand','palce2'),('metacarpal|capitate|hamate|lunate|pisiform|scaphoid|trapez|triquetr|sesamoid','dlon')):
        if re.search(p,l):return s+x
bones={}
KIND={}
for p in parts:
    s=segk(p[0]) if not re.search('muscle|ligament|tendon|capsule|membrane|disc|head of|tract|aponeur|part of|rectus|oblique|levator|meniscus|sheath|fascia',p[0].lower()) else None
    KIND[p[0]]=s
    if s:bones.setdefault(s,[]).append(p[1])
print('bez kości:',[s for s in SEG if s not in bones]);
for s in SEG:
    if s not in bones:raise SystemExit('brak '+s)
TR={s:cKDTree(np.vstack(v)) for s,v in bones.items()}
def anc(s):
    r=[s]
    while s in PAR:s=PAR[s];r.append(s)
    return r
def path(a,b):
    A,B=anc(a),anc(b);c=next(x for x in A if x in B);return A[:A.index(c)+1]+B[:B.index(c)]
LINR=re.compile('latissimus|teres major|pectoralis|abdominal part of pect|tensor fasciae|iliotibial|sartorius|calcaneal|gastrocnemius|posterior layer|deltoid muscle|long head of triceps',re.I);PI=np.concatenate(pi_);nV=len(a);WW=np.zeros((nV,len(SEG)),np.float32)
for i in np.unique(PI):
    ix=np.where(PI==i)[0];n=parts[i][0];s=KIND[n];v=a[ix]
    if s:WW[ix,SX[s]]=1;continue
    d=np.stack([TR[q].query(v)[0] for q in SEG],1);side=n[-2:]
    if side in('.l','.r'):
        ot='.r' if side=='.l' else '.l'
        for q in SEG:
            if q.endswith(ot):d[:,SX[q]]=9
    fv=parts[i][1];fv=fv[::max(1,len(fv)//3000)];mn=np.array([TR[q].query(fv)[0].min() if d[0,SX[q]]<9 else 9 for q in SEG])
    near=[q for q in SEG if mn[SX[q]]<.007] or [SEG[mn.argmin()]]
    al=set(near)
    for x in near:
        for y in near:al|=set(path(x,y))
    l=n.lower()
    if re.search('rectus abdominis|abdominal oblique|transversus abd',l):al={'miednica','ledzwie','klatka'}
    if re.search('latissimus|pectoralis|serratus ant',l):al-={'lokiec'+side,'promien'+side,'dlon'+side}
    if re.search('orbicul|front|occipitalis|zygom|masseter|tempor|auric|helix|sclera|cornea|concha|tragus|scapha|lobule|cymba|eminentia|epicran|nasal|levator (ang|lab|pal)|depressor|mentalis|risor|procer|corrug|pterygoid|bucinator|rectus muscle|oblique muscle\\.|superior oblique|inferior oblique',l) and 'abdom' not in l:al={'glowa'}
    if re.search('calcaneal tendon|gastrocnemius|soleus|plantaris',l):al={'golen'+side,'stopa'+side}|({'udo'+side} if 'gastro' in l or 'plantaris' in l else set())
    m=np.array([q in al for q in SEG]);w=np.where(m,1/(d+.005)**3.2,0);w/=w.sum(1)[:,None]
    if len(ix)>12:
        k=min(10,len(ix));nb=cKDTree(v).query(v,k=k)[1]
        for _ in range(10):w=.35*w+.65*w[nb].mean(1)
    WW[ix]=w
o4=np.argsort(-WW,axis=1)[:,:4];SI=o4.copy();LN=np.array([bool(LINR.search(p[0])) for p in parts])[PI];SI[:,0]+=LN*64;sw=np.take_along_axis(WW,o4,1);sw/=sw.sum(1)[:,None];SW=np.floor(sw*255+.5);SW[:,0]+=255-SW.sum(1);print('wpływy',(sw[:,0]>.95).mean().round(2))
c1=lambda n:((BN[n].min(0)+BN[n].max(0))/2)
def top(n,h):
    v=BN[n];t=v[v[:,2]>v[:,2].max()-h];return t.mean(0)
bot=lambda n:BN[n][BN[n][:,2]<BN[n][:,2].min()+.006].mean(0)
P0={'miednica':(np.array(JT['biodro'][0][0])*[0,1,1]),'ledzwie':(c1('Vertebra L5')+c1('Sacrum')*0)*[0,1,1]-[0,.0,.012],'klatka':(c1('Vertebra T12')+c1('Vertebra L1'))/2*[0,1,1],'szyja':(c1('Vertebra T1')+c1('Vertebra C7'))/2*[0,1,1],'glowa':c1('Atlas (C1)')*[0,1,1]}
cl=BN['Clavicle.l'];sc_=cl[cl[:,0]<cl[:,0].min()+.012].mean(0)
mcp=np.mean([top(f'Proximal phalanx of {o} finger of hand.l',.006) for o in('second','third','fourth','fifth')],0);pip=np.mean([top(f'Middle phalanx of {o} finger of hand.l',.005) for o in('second','third','fourth','fifth')],0)
L=dict(bark=sc_,ramie=np.array(JT['bark'][0][0]),lokiec=np.array(JT['lokiec'][0][0]),promien=top('Radius.l',.01),dlon=np.array(JT['nadgarstek'][0][0]),palce1=mcp,palce2=pip,kciuk=c1('Trapezium bone.l'),udo=np.array(JT['biodro'][0][0]),golen=np.array(JT['kolano'][0][0]),rzepka=np.array(JT['kolano'][0][0]),stopa=np.array(JT['skok'][0][0]),palceS=np.mean([p_ for p_ in JT['paluch'][0]],0))
tip=BN['Distal phalanx of third finger of hand.l'];ft=BN['Distal phalanx of first finger of foot.l'];h_=BN['Humerus.l'];lw=h_[h_[:,2]<h_[:,2].min()+.018];ax_=np.linalg.svd(lw-lw.mean(0),full_matrices=False)[2][0];ax_*=np.sign(ax_[0])
RIG=dict(seg=SEG,par=PAR,c={**{k:np.round(v,4).tolist() for k,v in P0.items()},**{k+x:np.round(v*[1 if x=='.l' else -1,1,1],4).tolist() for k,v in L.items() for x in('.l','.r')}},ax=ax_.round(3).tolist(),pal=tip.mean(0).round(4).tolist(),kc=c1('Distal phalanx of first finger of hand.l').round(4).tolist(),mc5=bot('Fifth metacarpal bone.l').round(4).tolist(),mc2=bot('Second metacarpal bone.l').round(4).tolist(),ps=ft.mean(0).round(4).tolist())
print(RIG)
