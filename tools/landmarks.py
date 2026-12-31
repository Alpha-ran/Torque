"""Editable Shibuya street blocks. All UV coordinates point to public/art/tokyo.webp."""
import bpy,math,os,json
from math import pi,sin,cos
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
tiles=json.load(open(root+'/src/tiles.json'))
bpy.ops.wm.read_factory_settings(use_empty=True)
materials={}
def material(k):
    if k in materials:return materials[k]
    m=bpy.data.materials.new('Atlas' if k=='atlas' else 'C'+k)
    if k=='atlas':
        m.use_nodes=True
        n=m.node_tree.nodes.new('ShaderNodeTexImage')
        n.image=bpy.data.images.load(root+'/public/art/tokyo.webp')
        m.node_tree.links.new(n.outputs['Color'],m.node_tree.nodes.get('Principled BSDF').inputs['Base Color'])
    else:m.diffuse_color=tuple((int(k[i:i+2],16)/255)**2.2 for i in [0,2,4])+(1,)
    materials[k]=m;return m
def start():
    global verts,faces,slots,uvs
    verts=[];faces=[];slots=[];uvs=[]
def finish(name):
    m=bpy.data.meshes.new(name)
    m.from_pydata([(x,-z,y) for x,y,z in verts],[],faces)
    keys=list(dict.fromkeys(slots))
    for k in keys:m.materials.append(material(k))
    l=m.uv_layers.new()
    for f,u,k in zip(m.polygons,uvs,slots):
        f.material_index=keys.index(k)
        for j,uv in zip(f.loop_indices,u):l.data[j].uv=uv
    m.update()
    o=bpy.data.objects.new(name,m)
    bpy.context.collection.objects.link(o)
    return o
def face(v,key,u=0,U=1):
    n=len(verts);verts.extend(v);faces.append(list(range(n,n+len(v))))
    slots.append('atlas' if key in tiles else key)
    x,y,w,h=tiles.get(key,[0,0,1,1])
    uvs.append([(x+a*w,1-y-b*h) for a,b in [(u,1),(U,1),(U,0),(u,0)]])
def box(x,y,z,w,h,d,k):
    l=x-w/2;r=x+w/2;t=y+h/2;b=y-h/2;f=z+d/2;g=z-d/2
    v=[(l,b,f),(r,b,f),(r,t,f),(l,t,f),(l,b,g),(r,b,g),(r,t,g),(l,t,g)]
    for ids in [(0,1,2,3),(5,4,7,6),(3,2,6,7),(4,5,1,0),(1,5,6,2),(4,0,3,7)]:
        face([v[i] for i in ids],k)
def arc(r,y,t,a,b,k,n=24,repeat=1,c=0):
    for i in range(n):
        l=a+(b-a)*i/n;h=a+(b-a)*(i+1)/n
        p=i%(n//repeat)
        face([(r*sin(j),Y,r*cos(j)+c) for j,Y in [(l,y),(h,y),(h,t),(l,t)]],k,p*repeat/n,(p+1)*repeat/n)
blue='213352';metal='aec1d2';white='eef3fa';crim='e72742'
for name,r,h,front,accent,span in [('QFront',21,38,'f-glass-grid',metal,.76),('Vibe',9,29,'f-red-awning',crim,1.035),('109',6,41,'f-silver-bays',metal,pi)]:
    start()
    cyl=name=='109';red=name=='Vibe'
    w=2*r*sin(span) if not cyl else 25
    z=r*cos(span) if not cyl else -4
    box(0,h*.44,z-9,w,h*.88,18,white)
    for s in [-1,1]:
        x=s*(w/2+.025)
        for b in range(3):
            for j in range(2):
                face([(x,Y,Z) for Y,Z in [(b*h*.29,z-j*9-9),(b*h*.29,z-j*9),((b+1)*h*.29,z-j*9),((b+1)*h*.29,z-j*9-9)]],'f-glass-grid' if not cyl else 'f-mall-panels')
    for j in range(4):
        box((j-1.5)*w/5,h*.88+1,z-7-j%2*6,w/6,2+(j%3),5,metal)
        box((j-1.5)*w/5,h*.88+3,z-7-j%2*6,.14,7,.13,blue)
    arc(r-.36,-.3,7,-span,span,'f-book-lobby' if not red else 'f-red-awning',36,3 if not red else 2)
    for j in range(13):
        a=-span+2*span*j/12
        box(r*sin(a),3.5,r*cos(a),.22,7,.21,metal)
    arc(r+.15,6.9,7.6,-span,span,blue)
    arc(r,7.6,h,-span,span,front,48,3 if not red else 2)
    if cyl:
        for i in range(7):arc(r+.025,8+i*4.5,8.09+i*4.5,-span,span,blue)
        arc(r+.12,32,38,-1.01,1.01,'s-cylinder-number')
        arc(r+.15,12,25,-.65,.65,'s-play')
    else:
        for j in range(23):
            a=-span+2*span*j/22
            box(r*sin(a),h*.5+4.8,r*cos(a),.123,h-4,.125,accent)
        for j in range(1,8):
            y=7+j*(h-7)/8
            arc(r+.13,y-.2,y+(.64 if red else .06),-span,span,accent)
        arc(r+.16,h-.45,h,-span,span,blue)
        arc(r+.18,h+2.1,h+2.32,-span,span,metal)
        b,t=(14,23) if red else (13,28)
        a=.94 if red else .62
        arc(r+.24,b-.36,t+.36,-a-.018,a+.018,blue)
        arc(r+.29,b,t,-a,a,'d-helmet' if red else 'd-tiger')
        if not red:arc(r+.18,30.5,34.3,-.48,.48,'s-glass-crown')
        if red:
            box(0,32,0,8,7,.7,blue)
            face([(-3.78,28.8,.38),(3.78,28.8,.38),(3.78,35.2,.38),(-3.78,35.2,.38)],'d-vinyl')
    finish(name)
bpy.data.images.get('tokyo.webp').filepath='//../public/art/tokyo.webp'
# Keep shared atlas external in game (attached by material name).
for i,name in enumerate(['QFront','Vibe','109']):bpy.data.objects[name].location.x=i*36
bpy.ops.wm.save_as_mainfile(filepath=root+'/tools/Shibuya.blend',compress=True,relative_remap=False)
materials['atlas'].use_nodes=False
for i,name in enumerate(['QFront','Vibe','109']):bpy.data.objects[name].location.x=0
bpy.ops.export_scene.gltf(filepath=root+'/public/art/crossing.glb',export_format='GLB',export_image_format='NONE')
