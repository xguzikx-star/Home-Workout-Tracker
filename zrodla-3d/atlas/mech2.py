import io,contextlib
with contextlib.redirect_stdout(io.StringIO()):exec(open('mech.py').read())
def lin(o,i,J,a):t=(o-i)/np.linalg.norm(o-i);m=np.cross(i-J,t);return round(float(m@a)*1000)
pe=cKDTree(np.vstack([B('Hip bone.l'),B('Sacrum','Coccyx')]));fk=cKDTree(fe)
def ends(n):
    v=P[n][0];d=pe.query(v)[0];e=fk.query(v)[0];return v[d<.004],v[e<.004]
def rot(p,deg):
    a=np.radians(deg);y=p-HP;R=np.array([[1,0,0],[0,np.cos(-a),-np.sin(-a)],[0,np.sin(-a),np.cos(-a)]]);return y@R.T+HP
o,i=ends('Adductor magnus.l')
print('przyczepy miednica/udo',len(o),len(i))
post=o[o[:,1]>np.percentile(o[:,1],60)];low=i[i[:,2]<np.percentile(i[:,2],35)]
for g in(0,30,60,90):print('przywodziciel wielki, biodro',g,'st.: całość',lin(o.mean(0),rot(i.mean(0),g),HP,X),' włókna tylne',lin(post.mean(0),rot(low.mean(0),g),HP,X),'(+ = prostuje)')
v=P['Gluteus maximus muscle.l'][0];z=v[:,2]
for a,b,nm in((60,100,'górna część'),(0,40,'dolna część')):
    # paski włókien: równoległe do osi mięśnia
    c=v.mean(0);d=np.linalg.svd((v-c)[::20],full_matrices=False)[2][0];s=(v-c)@d;w=v-c-np.outer(s,d);h=w[:,2];m=(h>=np.percentile(h,a))&(h<=np.percentile(h,b));q=v[m]
    print('pośladkowy wielki',nm,arm(q,HP,dict(odw=-Y,wypr=X),dist=KD['fe'],prox=KD['pe']))
s=P['Sartorius muscle.l'][0];q=s[np.abs(s[:,2]-KN[2]-.0)<.02];print('krawiecki na wysokości kolana: za osią o',round((q[:,1].mean()-KN[1])*1000),'mm; smukły',round((lambda g:g[np.abs(g[:,2]-KN[2])<.02][:,1].mean()-KN[1])(P['Gracilis muscle.l'][0])*1000))
