import bpy,re,pickle,numpy as np,collections
bpy.ops.wm.open_mainfile(filepath='/home/claude/z-anatomy/x/Z-Anatomy/Startup.blend',use_scripts=False,load_ui=False)
out={};mats=collections.Counter()
def grab(o,sysn):
    me=o.data
    if o.modifiers and any(m.type in('SUBSURF','MIRROR','SOLIDIFY') for m in o.modifiers):
        me=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    if len(me.polygons)<20:return
    v=np.empty(len(me.vertices)*3,np.float32);me.vertices.foreach_get('co',v);v=v.reshape(-1,3);M=np.array(o.matrix_world);v=v@M[:3,:3].T+M[:3,3]
    me.calc_loop_triangles();n=len(me.loop_triangles);t=np.empty(n*3,np.int32);me.loop_triangles.foreach_get('vertices',t);t=t.reshape(-1,3);mi=np.empty(n,np.int32);me.loop_triangles.foreach_get('material_index',mi)
    if np.linalg.det(M[:3,:3])<0:t=t[:,::-1].copy()
    ms=[s.material.name if s.material else '-' for s in o.material_slots] or ['-']
    for i,c in zip(*np.unique(mi,return_counts=True)):mats[(sysn,ms[min(i,len(ms)-1)])]+=int(c)
    out[o.name]=(v,t,mi,ms,sysn)
for c in bpy.data.collections:
    s={'4: M':'M','1: S':'K','3: J':'J'}.get(c.name[:4])
    if s:
        for o in c.all_objects:
            if o.type=='MESH' and o.name not in out:grab(o,s)
for o in bpy.data.objects:
    if o.type=='MESH' and o.name not in out and re.search('eyeball|sclera|cornea|auric|helix|concha|tragus|lobule of|nasal cart|alar cart|septal|scapha|cartilage of|^nail|lip',o.name,re.I) and not re.search('nerve|artery|vein|branch',o.name,re.I):grab(o,'X')
pickle.dump(out,open('za4.pkl','wb'))
for k,v in mats.most_common(60):print(k,v)
print([n for n in out if out[n][4]=='X' and n.endswith(('.l','.g')) or out[n][4]=='X' and '.' not in n][:90])
for n in ('External abdominal oblique muscle.l','Rectus abdominis muscle.l','Lateral head of gastrocnemius.l','Iliotibial tract.l','Epicranial aponeurosis.l'):print(n,out[n][3],np.unique(out[n][2],return_counts=True))
