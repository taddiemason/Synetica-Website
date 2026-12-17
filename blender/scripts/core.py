"""Run from repository root with Blender in background mode."""
import bpy as b, os, sys
from math import sin,cos,pi
from mathutils import Vector
b.ops.wm.read_factory_settings(use_empty=True)
scene=b.context.scene
def finish(name,color,metal=.8,rough=.29,power=0):
    m=b.data.materials.new(name)
    p=m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value=(*color,1)
    p.inputs['Metallic'].default_value=metal
    p.inputs['Roughness'].default_value=rough
    if power:
        p.inputs['Emission Color'].default_value=(*color,1)
        p.inputs['Emission Strength'].default_value=power
    return m
black=finish('Black titanium',(.021,.034,.059))
steel=finish('Machined steel',(.20,.27,.36))
silver=finish('Aluminium',(.57,.67,.76))
pcb=finish('Circuit laminate',(.005,.034,.04),.35)
cyan=finish('Optical cyan',(0,.71,1),0,.2,4)
ice=finish('Ice',(.62,.92,1),0,.19,3)
uv=finish('Violet',(.34,.07,1),0,.24,3)
glass=finish('Smoked quartz',(.012,.06,.095),.6,.11)
def group(name):
    global batches,collection
    collection=b.data.collections.new(name)
    scene.collection.children.link(collection)
    batches={}
def mesh(mat,v,f):
    vs,fs=batches.setdefault(mat,([],[]))
    i=len(vs)
    vs.extend(v)
    fs.extend(tuple(j+i for j in face) for face in f)
def seal(bevel=.014):
    for m,(v,f) in batches.items():
        name=collection.name+'_'+m.name
        geo=b.data.meshes.new(name)
        geo.from_pydata(v,[],f)
        geo.materials.append(m)
        o=b.data.objects.new(name,geo)
        collection.objects.link(o)
        if m not in (ice,cyan,uv):
            mod=o.modifiers.new('Machined edges','BEVEL')
            mod.width=bevel
            mod.segments=2
            mod.harden_normals=True
def box(m,x,y,z,w,h,d,a=0):
    mesh(m,[(x+u*w*cos(a)/2-v*h*sin(a)/2,y+u*w*sin(a)/2+v*h*cos(a)/2,z+t*d/2)
        for t in (-1,1) for u,v in ((-1,-1),(1,-1),(1,1),(-1,1))],
        [(3,2,1,0),(4,5,6,7)]+[(i,(i+1)%4,(i+1)%4+4,i+4) for i in range(4)])
tau=2*pi
def arc(m,r,R,z,d,a=0,end=tau,n=96,x=0,y=0):
    v=[];f=[]
    for i in range(n+1):
        t=a+(end-a)*i/n
        v.extend((x+q*cos(t),y+q*sin(t),z+k*d/2) for q,k in ((r,-1),(R,-1),(R,1),(r,1)))
        if i<n:
            for j in range(4):
                k=4*i+j;l=4*i+(j+1)%4
                f.append((k,l,l+4,k+4))
    mesh(m,v,[(0,1,2,3),(4*n+3,4*n+2,4*n+1,4*n)]+f)
def radial(m,r,t,z,w,h,d):
    box(m,r*cos(t),r*sin(t),z,w,h,d,t)
group('Processor')
arc(black,.01,1.12,0,.82)
arc(pcb,.01,1.44,.25,.13)
arc(glass,.001,.867,.5,.23)
for r,m in ((.89,ice),(.95,steel),(1.04,cyan),(1.38,silver)):
    arc(m,r,r+.038,.49,.18)
for i in range(80):
    t=tau*i/80
    radial(steel if i%5 else cyan,1.23,t,.405,.24,.045,.17)
    radial(silver,1.49,t,.21,.24,.025,.06)
for x,y,m in [(.34,.43,cyan),(.34,-.43,cyan),(-.27,0,ice)]:
    arc(m,.0001,.14,.68,.09,n=36,x=x,y=y)
for s in (-1,1):
    box(ice,.035,s*.215,.665,.74,.057,.04,s*.614)
seal()
for j,(r,count,z) in enumerate(((1.54,12,.08),(2.16,9,-.2),(2.78,6,-.48))):
    group('Rotor'+str(j))
    arc(black,r,r+.35,z,.37)
    arc(cyan if j!=1 else uv,r-.048,r-.016,z,.25)
    arc(steel,r+.39,r+.42,z,.32)
    for i in range(count):
        t=tau*i/count+j*.36
        end=t+tau/count
        arc(steel if i%3==0 else black,r,r+.44,z,.7,t+.033,end-.033,16)
        arc(silver,r+.018,r+.046,z+.351,.02,t+.055,end-.055,16)
        arc(cyan if (i+j)%4 else uv,r+.45,r+.47,z,.075,t+.055,end-.055,16)
        arc(cyan if i%3 else ice,r+.28,r+.32,z+.358,.02,t+.082,t+.21,8)
        for a in (t+.057,end-.06):
            x=(r+.17)*cos(a);y=(r+.17)*sin(a)
            arc(silver,.024,.049,z+.36,.035,n=6,x=x,y=y)
        for k in range(6):
            radial(steel if k else cyan,r+.22,end-.094-k*.026,z+.365,.2,.025,.046)
        radial(black,r+.21,t,z,.25,.11,.47)
    for i in range(120):
        radial(steel if i%6 else cyan,r+.51,tau*i/120,z,.155,.047,.23)
    seal()
group('Chamber')
box(black,0,0,-6,40,28,.4)
for i in range(-6,7):
    x=i*2.6
    box(black,x,0,-5,2.43,19,1)
    for s in (-1,1):
        box(steel,x+s*1.17,0,-4.38,.075,19,.21)
        box(cyan if i%3 else uv,x+s*1.08,0,-4.32,.015,18,.04)
    for k in range(-14,15):
        y=k*.57
        box(steel,x,y,-4.48,2,.51,.25)
        box(black,x,y,-4.31,1.94,.43,.11)
        for l in range(9):
            box(pcb,x-.84+l*.16,y,-4.235,.125,.23,.05)
            if (k*i+l)%4==0: box(cyan,x-.84+l*.16,y-.14,-4.2,.042,.02,.02)
        box(uv if k%3 else ice,x+.81,y,-4.24,.19,.025,.04)
for i in range(8):
    t=tau*i/8+.32
    radial(black,6.3,t,-2.1,5.3,.64,.65)
    for k in range(4):
        a=t+(k-1.5)*.016
        radial(uv if i%3==0 else cyan,6.3,a,-1.76,5.2,.018,.03)
    radial(steel,3.9,t,-1.45,.48,.84,.9)
arc(black,3.36,4.2,-2,.82)
arc(cyan,3.46,3.49,-1.56,.05)
seal(.025)
def aim(o):
    o.rotation_euler=(-o.location).to_track_quat('-Z','Y').to_euler()
for name,pos,c,w in [('Key',(-4,5,6),(.72,.87,1),1050),('Rim',(5,-1,2),(.32,.09,1),850),('Bounce',(-3,-4,1),(0,.63,1),550)]:
    b.ops.object.light_add(type='AREA',location=pos)
    o=b.context.object;o.name=name;o.data.energy=w*.66;o.data.color=c;o.data.shape='DISK';o.data.size=4;aim(o)
b.ops.object.camera_add(location=(3.8,2.1,12))
scene.camera=b.context.object
aim(scene.camera)
scene.camera.rotation_euler.rotate_axis("Z",1.066)
scene.camera.data.lens=49
scene.render.engine='CYCLES'
scene.cycles.samples=12
scene.cycles.use_denoising=True
scene.render.resolution_x=scene.render.resolution_y=1100
scene.render.resolution_percentage=100
scene.view_settings.view_transform='AgX'
scene.render.filepath=os.path.abspath('blender/renders/core.png')
b.ops.wm.save_as_mainfile(filepath=os.path.abspath('blender/source/Synetica.blend'))
b.ops.render.render(write_still=True)
for obj in scene.objects:
    if obj.type=="MESH": obj.hide_render=not obj.name.startswith("Chamber")
scene.render.filepath=os.path.abspath("blender/renders/chamber.png")
b.ops.render.render(write_still=True)
# Strip bevel modifiers for the interactive mesh. The master retains them.
for o in scene.objects:
    if o.type=="MESH" and not o.name.startswith("Chamber"):
        o.modifiers.clear()
        o.select_set(True)
    else:
        o.select_set(False)
b.ops.export_scene.gltf(filepath=os.path.abspath('models/core.glb'),use_selection=True,export_format='GLB',export_yup=True,export_animations=False)
