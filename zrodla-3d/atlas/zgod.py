import json,subprocess,re
A=json.load(open('act.json'));out=subprocess.run(['python3','mech.py'],capture_output=True,text=True).stdout
MAP={'bark':{'zg':('b.zg','b.wy'),'odw':('b.od','b.pr'),'rz':('b.rz','b.rw')},'lokiec':{'zg':('k.zg','k.wy')},'biodro':{'zg':('h.zg','h.wy'),'odw':('h.od','h.pr'),'rz':('h.rz','h.rw')},'kolano':{'zg':('g.zg','g.wy')},'skok':{'grzb':('s.grz','s.pod')},'stepD':{'inw':('s.inw','s.ew')},'tulow':{'zg':('t.zg','t.wy')}}
j=None;ok=bl=0;non=[]
for l in out.split('\n'):
    if l.startswith('== '):j=l[3:].split(':')[0].strip();continue
    m=re.match(r'  (\w\w) (.{45})\s*(\{.*\})',l)
    if not m or j not in MAP:continue
    k,n,d=m[1],m[2].strip(),eval(m[3])
    for a,(p,q) in MAP[j].items():
        for c,s in((p,1),(q,-1)):
            if c in A[k]:
                v=d[a]*s
                if v>=5:ok+=1
                elif v>-5:bl+=1;non.append((n,c,v))
                else:non.append(('!!! '+n,c,v))
print('zgodne',ok,'za małe ramię, by rozstrzygnąć',bl);[print(x) for x in non]
