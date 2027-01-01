"""Create the three editable cars. blender -b -t 4 -P tools/coachwork.py"""
import bpy, os, json, math
from math import pi,cos,sin,sqrt
from mathutils import Vector
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
uv=json.load(open(root+'/tools/uv.json'))
def mat(name,color,metal=0,rough=.48):
    m=bpy.data.materials.new(name)
    m.diffuse_color=tuple((int(color[i:i+2],16)/255)**2.2 for i in [0,2,4])+(1,)
    m.metallic=metal
    m.roughness=rough
    return m

def obj(name,origin=(0,0,0)):
    global v,f,ms,uvs,org,id
    v=[];f=[];ms=[];uvs=[];org=origin;id=name

def finish():
    m=bpy.data.meshes.new(id)
    def swept(x,d,z):
        # Recess the outside of each bumper. Trim, optics and paint share the
        # same profile and the warp is zero behind the bumper and on the axles.
        if id=='Chassis':
            t=max(0,min(1,1-d/.55))
            d+=nose*(abs(x)/half)**2*t*t*(3-2*t)
            t=max(0,min(1,1-(L-d)/.48))
            d-=.09*max(0,(abs(x)/half-.34)/.66)**2*t*t*(3-2*t)
        return (x-org[0],org[1]-d,z-org[2])
    m.from_pydata([swept(*pt) for pt in v],[],f)
    keys=list(dict.fromkeys(ms))
    for k in keys:m.materials.append(k)
    layer=m.uv_layers.new()
    for face,slot,coords in zip(m.polygons,ms,uvs):
        face.material_index=keys.index(slot)
        face.use_smooth=slot in [paint,skin,glass,rubber]
        for i,co in zip(face.loop_indices,coords): layer.data[i].uv=co
    m.update()
    o=bpy.data.objects.new(id,m)
    o.location=(org[0],L/2-org[1],org[2])
    bpy.context.collection.objects.link(o)
    return o

def face(idx,ma,tex=None):
    f.append(idx);ms.append(ma)
    uvs.append(tex if tex else [(0,0)]*len(idx))

def poly(pts,ma,tex=None):
    a=len(v);v.extend(pts);face(list(range(a,len(v))),ma,tex)

def loft(rows,ma,closed=False,proj=None):
    n=len(rows[0]);a=len(v)
    for row in rows:v.extend(row)
    for i in range(len(rows)-1):
        for j in range(n if closed else n-1):
            k=(j+1)%n;o=a+i*n;idx=[o+j,o+k,o+k+n,o+j+n]
            face(idx,ma,[proj(*v[h]) for h in idx] if proj else None)
def beam(p,q,r,ma,steps=8,r2=None):
    a,b=Vector(p),Vector(q);n=(b-a).normalized();u=n.orthogonal().normalized();w=n.cross(u)
    rows=[[tuple(m+(u*cos(i*2*pi/steps)+w*sin(i*2*pi/steps))*rad) for i in range(steps)] for m,rad in [(a,r),(b,r2 if r2!=None else r)]]
    loft(rows,ma,True);poly(rows[0][::-1],ma);poly(rows[1],ma)
def line(ps,r,ma):
    for a,b in zip(ps,ps[1:]):beam(a,b,r,ma,6)
def box(x,y,z,w,d,h,ma):
    rows=[[(x+i*w*.5,Y,z+k*h*.5) for i,k in [(-1,-1),(1,-1),(1,1),(-1,1)]] for Y in (y-d*.5,y+d*.5)]
    loft(rows,ma,True);poly(rows[0][::-1],ma);poly(rows[1],ma)
def mix(a,b,t): return a*(1-t)+b*t
def interp(vals,t):
    for (a,b),(x,y) in zip(vals,vals[1:]):
        if t<=x:return mix(b,y,max(0,(t-a)/(x-a)))
    return vals[-1][1]
def uvpart(key,u,w):
    x,y,a,b=uv['uvBlender'][key]
    return (mix(x,a,max(0,min(1,u))),mix(y,b,max(0,min(1,w))))
def build(i,pars):
    global paint,skin,glass,rubber,L,nose,half
    bpy.ops.wm.read_factory_settings(use_empty=True)
    L,W,H,F,B,R,RR,A,P,Q,D=pars
    wc=W*.5; cfg=uv['cars'][i];key=cfg['id']
    nose=[.162,.106,.254][i];half=wc
    paint=mat('Livery','ffffff',.21,.26);skin=mat('Enamel',cfg['color'][1:],.29,.23)
    rubber=mat('Tyre','141525');dark=mat('Carbon','10121f',.28,.43)
    glass=mat('Glass','183452',.37,.19);rim=mat('Rim',cfg['rim'][1:],.64,.26)
    chrome=mat('Metal','9eacc0',.66,.23);red=mat('Tail','ff143c');white=mat('LED','ecfaff')
    caliper=mat('Brake','ca1713');grille=mat('Mesh','292c38',.22)
    obj('Chassis',(0,L/2,0))
    def width(d):
        return wc*interp([(0,[.86,.91,.78][i]),(.14,.945),(F,.996),(F+.49,.972),(L*.515,[.935,.97,.87][i]),(B-.46,.975),(B,1),(L-.14,.974),(L,.933)],d)
    waist = [[.61,.70,.82,.83,.88,.86],[.85,.91,.96,.97,1.02,.98],[.43,.59,.77,.73,.84,.83]][i]
    def hood(d):return interp(list(zip([0,.28,F,A,B,L],waist)),d)
    def arch(d):
        vals=[.145]
        for y,r in [(F,R),(B,RR)]:
            dist=abs(y-d);rout=r+.069
            if dist<rout:vals.append(r+sqrt(max(0,rout**2-dist**2)))
            elif dist<rout+.029:vals.append(mix(r,.145,(dist-rout)/.029))
        return max(vals)
    def shoulder(d):return max(arch(d)+.049,hood(d)+.02+.052*max(0,1-min(abs(d-F),abs(d-B))/.68))
    cuts=[0,L,A,D,F,B,P,Q]+[L*j/46 for j in range(47)]
    for y,r in [(F,R),(B,RR)]:
        cuts += [y+(r+.069)*cos(j*pi/28) for j in range(29)]+[y+r+.098,y-r-.098]
    ds=sorted(set(round(d,6) for d in cuts))
    for side in [-1,1]:
        rows=[];rims=[]
        for d in ds:
            x=width(d)*side;z=shoulder(d);h=arch(d)
            rows.append([(x*u,d,mix(h,z,t)) for u,t in [(.955,0),(.994,.10),(1,.59),(1.001,.8),(.981,.95),(.935,1)]])
            rims.append([(x*.955,d,h),(x*.78,d,h+.012)])
        loft(rows,paint,False,lambda x,d,z:uvpart('left' if side<0 else 'right',d/L if side<0 else 1-d/L,(z-.14)/(.82 if i==1 else .72)))
        loft(rims,dark)
        for y,r in [(F,R),(B,RR)]:
            pts=[(width(d)*side*.957,d,arch(d)) for d in ds if abs(y-d)<r+.1]
            line(pts,.012,dark)
        # Tapered sill connecting the actual wheel openings.
        a,b=F+R+.096,B-RR-.096
        loft([[(side*width(d)*u,d,z) for u,z in [(.78,.12),(1.028,.105),(1.012,.162),(.938,.205)]] for d in [a,(a+b)/2,b]],dark,True)
        line([(side*width(d)*1.013,d,.16) for d in [a,(a+b)/2,b]],.011,skin)
    for a,b,part in [(0,A,'hood'),(A,D,'roof'),(D,L,'trunk')]:
        rows=[]
        for d in sorted(set([a,b]+[u for u in ds if a<u<b])):
            rows.append([(u*width(d),d,mix(hood(d),shoulder(d),t)) for u,t in [(-.935,1),(-.82,.9),(-.65,.33),(-.60,.17),(-.36,.22),(0,.27),(.36,.22),(.60,.17),(.65,.33),(.82,.9),(.935,1)]])
        loft(rows,paint,False,lambda x,d,z:uvpart(part,.5+x/W,1-(d-a)/(b-a)))
    # Undertray, recessed wheel wells and bulbous nose / rear valance
    box(0,L/2,.188,W*.71,L-.47,.17,dark)
    for side in [-1,1]:
        for y,r in [(F,R),(B,RR)]:
            beam((side*.63,y,r),(side*(wc-.205),y,r),r+.035,dark,36)
    for d in [0,L]:
        x=width(d);z=hood(d)
        rows=[]
        for n in range(41):
            j=(n-20)/20
            q=interp([(0,.27),(.36,.22),(.60,.17),(.65,.33),(.82,.9),(.935,1)],abs(j)*.935)
            rows.append([(x*j*m,d,h) for m,h in [(.955,.145),(.994,.34),(.979,z-.075),(.935,mix(z,shoulder(d),q))]])
        loft(rows,skin)
    # Canopy: arced screens, roof, rails and inset quarter glass
    def canopy(d):
        t=interp([(A,0),(P,1),(Q,1),(D,0)],d)
        w=wc*interp([(A,.815),(P,[.625,.69,.655][i]),(Q,.673),(D,.85)],d)
        z=mix(hood(d)+.047,H-.023,t)
        return w,z
    for a,b,k in [(A,P,glass),(P,Q,paint),(Q,D,glass)]:
        rows=[]
        for j in range(11):
            d=mix(a,b,j/10);w,z=canopy(d)
            rows.append([(u*w,d,z+.028*(1-u*u)+.013*sin(pi*j/10)) for u in [-1,-.94,-.8,-.55,-.3,0,.3,.55,.8,.94,1]])
        loft(rows,k,False,(lambda x,d,z:uvpart('roof',.5+x/W,1-(d-P)/(Q-P))) if k==paint else None)
        for n in [0,-1]:line([row[n] for row in rows],.021,skin)
        for row in [rows[0],rows[-1]]:line(row,.012,dark)
    for s in [-1,1]:
        def up(d):return (s*canopy(d)[0],d,canopy(d)[1])
        def low(d):return (s*width(d)*.881,d,shoulder(d)-.009)
        dd=[A,P,(P+Q)*.5,Q,Q+.05,D]
        loft([[up(d),low(d)] for d in dd],glass)
        for a,b in [(A,P),(Q,D)]:
            u=up(b if a==A else a)
            poly([up(a),up(b),low(b if a==Q else a)],skin)
            beam(u,low(b if a==Q else a),.024 if a==A else .07,skin)
        line([low(d) for d in dd],.017,dark)
        beam(up(Q-.1),low(Q-.13),.026,dark)
        beam(low(A+.24),(s*wc*1.044,A+.24,shoulder(A+.24)+.11),.029,dark)
        mx=s*wc*1.04;my=A+.27;mz=shoulder(A+.24)+.13
        def shell(d,rx,rz,shift):
            return [(mx+shift*s+rx*cos(j*pi/8),my+d,mz+rz*sin(j*pi/8)) for j in range(16)]
        loft([shell(-.07,.02,.013,-.016),shell(-.031,.087,.049,0),shell(.018,.111,.057,.012),shell(.057,.105,.05,.012)],skin,True)
        poly(shell(.058,.105,.05,.012),dark)
        poly(shell(.061,.087,.039,.012),chrome)
        beam((mx+s*.091,my+.003,mz),(mx+s*.047,my-.05,mz),.007,white)
        a=F+.5;b=B-.53
        line([(s*width(d)*m,d,z) for d,m,z in [(a+.08,.977,.78),(a,1,.47),(a+.05,.991,.21),(b-.05,.991,.21),(b,1.004,.57),(b,.978,.78)]],.006,grille)
        box(s*width(b-.18)*1.002,b-.18,shoulder(b-.18)-.132,.028,.147,.035,dark)
        if i==2:
            poly([(s*width(d)*1.008,d,h) for d,h in [(2.35,.25),(3.32,.61),(3.22,.25)]],dark)
            line([(s*width(d)*1.02,d,h) for d,h in [(2.35,.25),(3.28,.65),(3.21,.24)]],.022,skin)
    # Lower front intake, recessed fins and independent LED signatures
    def panel(coords,y,s,m):poly([(s*x,y,z) for x,z in coords],m)
    for back in [False,True]:
        xs=[wc*j/20 for j in range(-19,20)]
        if back:loft([[(x,L+d,h) for d,h in [(-.13,.12),(.015,.12),(.015,.277),(-.13,.277)]] for x in xs],dark,True)
        else:
            loft([[(x,d,h+.035*(x/wc)**8) for d,h in [(-.083,.109),(-.074,.15),(.21,.18),(.21,.115)]] for x in xs],dark,True)
            line([(x,-.075,.143+.035*(x/wc)**8) for x in xs],.005,chrome)
    zf=hood(0);zb=hood(L)
    for s in [-1,1]:
        loft([[(s*x*j/16,-.013,z) for x,z in [(.61,.17),(.48,zf*.69)]] for j in range(17)],dark)
        for j in range(5):
            z=.18+j*(zf*.69-.184)*.21
            loft([[(s*k*(.58-.026*j)/10,-.028,h) for h in (z,z+.009)] for k in range(11)],grille)
        for j in range(7):
            beam((s*(.024+j*.077),-.023,.182),(s*(.024+j*.07),-.021,zf*.67),.004,grille)
        panel([(.59,.18),(.77,.18),(.764,zf*.76),(.68,zf*.67)],-.014,s,dark)
        beam((s*.53,-.035,.16),(s*.485,-.025,zf*.64),.027,skin)
        if i==1:
            loft([[(s*j*.043,-.017,h) for h in [.571,.805]] for j in range(21)],dark)
            line([(s*j*.043,-.022,.806) for j in range(21)],.006,chrome)
            for x in [.537,.751]:
                beam((x*s,-.033,.69),(x*s,-.048,.69),.094,chrome,24)
                beam((x*s,-.048,.69),(x*s,-.054,.69),.075,dark,24)
                line([(s*x+.081*cos(j*pi/14),-.061,.69+.081*sin(j*pi/14)) for j in range(29)],.01,white)
            for j in range(5):line([(s*j0*.039,-.023,.604+j*.04) for j0 in range(12)],.005,grille)
            box(s*.819,-.018,.467,.084,.03,.032,red)
        else:
            panel([(.335,zf-.119),(.732,zf-.16),(.78,zf-.005),(.51,zf-.012)],-.021,s,dark)
            line([(s*x,-.03,zf+z) for x,z in [(.39,-.097),(.694,-.11),(.754,-.028)]],.015,white)
            line([(s*x,-.032,zf+z) for x,z in [(.55,-.086),(.61,-.044),(.71,-.066)]],.01,white)
            def head(u,d):
                return (s*width(d)*u,d,mix(hood(d),shoulder(d),interp([(.36,.22),(.60,.17),(.65,.33),(.82,.9),(.935,1)],u))+.009)
            lamp=[0,.05,.12,.195,.275,.36] if i==0 else [0,.09,.18,.285,.38,.46]
            loft([[head(mix(.52,.874,j/5),d),head(.905,d)] for j,d in enumerate(lamp)],dark)
            line([head(.88,d) for d in lamp[:-1]],.011,white)
            line([head(u,.023) for u in [.56,.65,.73,.89]],.012,white)
            line([head(u,d) for u,d in [(.64,.062),(.789,.13),(.846,.111)]],.009,white)
            if i==2:
                line([head(u,d) for u,d in [(.734,.195),(.805,.21),(.882,.38)]],.01,white)
        # Tail lamp fascia
        loft([[(s*j*.043,L+.019,h) for h in [zb-.247,zb-.036]] for j in range(21)],dark)
        line([(s*j*.043,L+.026,zb-.042) for j in range(21)],.007,grille)
        line([(s*j*.043,L+.017,zb-.276) for j in range(20)],.009,skin)
        if i==2:
            for pts in [[(.2,-.16),(.65,-.135),(.81,-.045)],[(.65,-.135),(.77,-.227)]]:
                line([(s*x,L+.032,zb+h) for x,h in pts],.022,red)
        else:
            a=.12 if i==1 else .34
            pts=[(a,-.17),(a+.045,-.106),(.77,-.086),(.791,-.114),(.773,-.187),(a+.076,-.188),(a,-.17)]
            line([(s*x,L+.036,zb+h) for x,h in pts],.017,red)
            beam((s*(a+.1),L+.036,zb-.147),(s*.73,L+.036,zb-.139),.01,red)
        box(s*.62,L+.003,.325,.468,.024,.182,grille)
        for u in range(5):
            x=s*(.42+.068*u)
            beam((x,L+.025,.27),(x+.032*s,L+.025,.4),.011,dark)
        box(s*.782,L+.024,.331,.106,.016,.021,red)
        for x in ([[.58],[.602,.74],[.1]][i]):
            beam((s*x,L-.055,.24),(s*x,L+.086,.24),.075,chrome,24)
            beam((s*x,L+.086,.24),(s*x,L+.091,.24),.061,dark,24)
        for x in [.162,.296,.43]:box(s*x,L-.01,.15,.023,.196,.175,grille)
    box(0,L+.013,.433,.493,.037,.168,dark)
    box(0,L+.035,.433,.438,.02,.124,white)
    if i!=1:
        z=zb+[.41,0,.307][i]
        for s in [-1,1]:
            beam((s*.57,L-.25,zb),(s*.56,L-.16,z),.032,dark)
            box(s*.958,L-.14,z,.024,.262,.144,dark)
        loft([[(s,L-.14+d,z+h+.033*abs(s)**2) for d,h in [(-.107,0),(-.095,.021),(.09,.044),(.103,.011),(-.09,-.013)]] for s in [-.96,-.54,0,.54,.96]],dark,True)
        if i==2:
            for j in range(6):
                d=D+.088+j*.135;box(0,d,hood(d)+.048,.98,.11,.039,dark)
        if i==0:
            for s in [-1,1]:
                beam((s*.483,Q+.11,canopy(Q+.11)[1]+.013),(-s*.462,D-.09,canopy(D-.09)[1]+.013),.014,caliper)
    else:
        box(0,L-.07,zb+.052,1.86,.227,.084,dark)
        box(0,.91,hood(.91)+.088,.556,.575,.131,skin);box(0,.614,hood(.91)+.084,.476,.016,.069,dark)
    finish()
    for y,r,tag in [(F,R,'F'),(B,RR,'B')]:
        for s in [-1,1]:
            X=(wc-.158)*s
            obj('Wheel'+tag+('L' if s<0 else 'R'),(X,y,r))
            def vert(ax,rr,a):return (X+s*ax,y+rr*cos(a),r+rr*sin(a))
            def lathe(profile,m):
                loft([[vert(ax,q*r,j*pi/22) for j in range(44)] for ax,q in profile],m,True)
            lathe([(-.135,.66),(-.145,.87),(-.115,.987),(-.076,1),(.083,1),(.124,.98),(.145,.91),(.15,.81),(.144,.70)],rubber)
            lathe([(.141,.704),(.15,.745),(.158,.73),(.158,.674),(.131,.643),(.07,.64)],rim)
            lathe([(.123,.978),(.128,.973)],grille)
            lathe([(.155,.692),(.159,.721)],chrome if not i else rim)
            beam((X,y,r),(X+s*.092,y,r),r*.609,grille,32)
            beam((X+s*.092,y,r),(X+s*.1,y,r),r*.493,chrome,32)
            box(X+s*.109,y+.143,r,.036,.077,.232,caliper)
            n=[6,10,10][i]
            for j in range(n):
                a=j*pi*2/n
                loft([[vert(ax,rr*r,a+shift+margin) for rr,shift,margin in [(.11,0,-.34),(.704,.073,-.076),(.71,.073,.07),(.11,0,.34)]] for ax in [.116,.149]],rim,True)
                poly([vert(ax,rr*r,a+shift) for ax,rr,shift in [(.13,.11,-.34),(.15,.704,-.003),(.15,.71,.143),(.13,.11,.34)]],rim)
            beam((X+s*.114,y,r),(X+s*.164,y,r),.059,rim,20)
            beam((X+s*.164,y,r),(X+s*.17,y,r),.029,dark,16)
            for j in range(5):
                a=j*2*pi/5
                beam(vert(.163,.044,a),vert(.169,.044,a),.009,chrome,6)
            finish()
    paint.use_nodes=True
    img=paint.node_tree.nodes.new('ShaderNodeTexImage')
    img.image=bpy.data.images.load(root+'/public/art/'+key+'.webp')
    img.image.filepath='//../public/art/'+key+'.webp'
    paint.node_tree.links.new(img.outputs['Color'],paint.node_tree.nodes.get('Principled BSDF').inputs['Base Color'])
    bpy.ops.wm.save_as_mainfile(filepath=root+'/tools/'+key+'.blend',compress=True,relative_remap=False)
    paint.use_nodes=False
    bpy.ops.export_scene.gltf(filepath=root+'/public/cars/'+key+'.glb',export_format='GLB',export_yup=True)
for num,params in enumerate([(4.265,1.91,1.28,.86,3.435,.325,.325,1.235,1.985,2.68,3.53),(5.02,2.01,1.44,.97,3.92,.362,.362,1.68,2.32,3.33,4.08),(4.94,2.10,1.135,1.08,3.78,.335,.36,1.01,2.09,2.767,3.64)]):
    build(num,params)
