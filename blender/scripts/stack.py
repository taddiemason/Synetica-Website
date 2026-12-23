"""From the repository root: blender -b -t 6 -P blender/scripts/stack.py"""
import sys
import bpy as b
from math import sin, cos, pi, atan2, hypot
from pathlib import Path
b.ops.wm.read_factory_settings(use_empty=True)
scene=b.context.scene
def material(name,color,metal=.72,rough=.28,emission=0):
    m=b.data.materials.new(name)
    m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF')
    for key,value in [('Base Color',(*color,1)),('Metallic',metal),('Roughness',rough),
                      ('Emission Color',(*color,1)),('Emission Strength',emission)]:
        p.inputs[key].default_value=value
    return m
titanium=material('Titanium',(.10,.16,.24))
edge=material('Polished edge',(.42,.59,.72),.88,.19)
dark=material('Graphite',(.012,.026,.047))
blue=material('Sapphire',(.008,.1,.22),.5,.15)
mint=material('Signal',(.01,.84,.69),.25,.2,1.9)
glow=material('Edge light',(.002,.54,.95),.24,.2,2.4)
ice=material('Porcelain',(.68,.98,1),.1,.16,1.45)
def plate(m,z,w,d,r=.28,x=0,y=0,h=None,angle=0):
    h=h or w
    r=min(r,w/2-.0001,h/2-.0001)
    verts=[]
    n=10 if r>.1 else 2
    for i in range(4):
        a=i*pi/2
        u=(1 if i in (0,3) else -1)*(w/2-r)
        v=(1 if i<2 else -1)*(h/2-r)
        for j in range(n+1):
            t=a+j*pi/2/n
            X,Y=u+r*cos(t),v+r*sin(t)
            verts.append((x+X*cos(angle)-Y*sin(angle),y+X*sin(angle)+Y*cos(angle),z-d/2))
    N=len(verts)
    verts+=[(a,c,z+d/2) for a,c,_ in verts]
    faces=[tuple(reversed(range(N))),tuple(range(N,2*N))]
    faces.extend((i,(i+1)%N,(i+1)%N+N,i+N) for i in range(N))
    mesh=b.data.meshes.new(m.name)
    mesh.from_pydata(verts,[],faces)
    mesh.materials.append(m)
    obj=b.data.objects.new(layer+'_'+m.name,mesh)
    scene.collection.objects.link(obj)
    if w>1 and d>.02:
        mod=obj.modifiers.new('Microbevel','BEVEL')
        mod.width=min(.035,d*.25)
        mod.segments=3
        mod.harden_normals=True
layer='Base'
plate(dark,-1.29,3.94,.24)
plate(edge,-1.15,4,.055)
plate(blue,-1,3.92,.28)
for i in range(-20,21):
    for s in [-1,1]:
        plate(titanium,-1,.048,.245,.008,i*.084,s*1.96,.074)
        plate(titanium,-1,.074,.245,.008,s*1.96,i*.084,.048)
plate(glow,-.84,3.97,.045)
plate(titanium,-.75,4,.14)
plate(dark,-.67,3.88,.03)
plate(blue,-.64,3.68,.03)
for i in range(10):
    plate(mint,-.615,.035,.02,.004,i*.12-.54,-1.69,.09)
layer='Board'
plate(titanium,-.18,3.74,.095)
plate(mint,-.119,3.71,.025)
plate(dark,-.025,3.76,.16)
plate(edge,.065,3.74,.028)
plate(blue,.09,3.66,.025)
plate(titanium,.14,2.05,.08,.16)
plate(dark,.21,1.95,.065,.16)
for i in range(-10,11):
    for s in (-1,1):
        m=glow if i%6==0 else edge
        plate(m,.11,.019,.012,.004,i*.123,s*1.41,.59)
        plate(m,.11,.59,.012,.004,s*1.41,i*.123,.019)
for s in (-1,1):
    for i in range(-7,8):
        plate(mint if i%3 else glow,-.03,.13,.026,.004,.21*i,s*1.884,.01)
        plate(edge,-.03,.01,.036,.004,s*1.884,.21*i,.14)
layer='Crown'
plate(dark,.83,3.98,.19)
plate(mint,.94,4,.045)
plate(blue,1.045,4.025,.165)
plate(edge,1.14,4,.055)
plate(dark,1.18,3.96,.055)
plate(titanium,1.211,3.8,.015)
plate(dark,1.224,3.78,.013)
for i in range(3):
    plate(mint,1.24,.07,.02,.01,1.12+i*.14,-1.62,.035)
# Orient the three terminals toward the viewer.
a=atan2(5.6,8)
def point(x,y):return x*cos(a)-y*sin(a),x*sin(a)+y*cos(a)
for side in (-1,1):
    x,y=point(.12,side*.51)
    plate(ice,1.26,hypot(1.62,1.02),.044,.08,x,y,.16,a-atan2(side*1.02,1.62))
for x,y in [(-.69,1.02),(-.69,-1.02),(.93,0)]:
    x,y=point(x,y)
    plate(mint,1.30,.69,.105,.345,x,y)
    plate(ice,1.36,.57,.03,.285,x,y)
# Merge by layer and material to bound browser draw calls.
for obj in list(scene.objects):
    b.context.view_layer.objects.active=obj
    for mod in list(obj.modifiers): b.ops.object.modifier_apply(modifier=mod.name)
for layer in ['Base','Board','Crown']:
    for mat in b.data.materials:
        parts=[o for o in scene.objects if o.name.startswith(layer) and o.active_material==mat]
        if len(parts)<2:continue
        b.ops.object.select_all(action='DESELECT')
        for o in parts:o.select_set(True)
        b.context.view_layer.objects.active=parts[0]
        b.ops.object.join()
if '--angles' not in sys.argv:
    b.ops.export_scene.gltf(filepath=str(Path('models/stack.glb').resolve()),export_format='GLB',export_animations=False)
def aim(o):o.rotation_euler=(-o.location).to_track_quat('-Z','Y').to_euler()
for loc,c,power in [((-4,-4,7),(.8,1,1),1000),((4,3,5),(.12,.48,1),1450),((-4,4,2),(.02,1,.82),750),((2,-5,1),(.24,.42,.8),300)]:
    b.ops.object.light_add(type='AREA',location=loc)
    lamp=b.context.object
    lamp.data.energy=power
    lamp.data.color=c
    lamp.data.size=5
    aim(lamp)
b.ops.object.camera_add(location=(5.6,-8,6.9))
scene.camera=b.context.object
aim(scene.camera)
scene.camera.data.type='ORTHO'
scene.camera.data.ortho_scale=6.3
scene.render.engine='CYCLES'
scene.cycles.samples=10
scene.cycles.use_denoising=True
scene.render.film_transparent=True
scene.render.resolution_x=scene.render.resolution_y=1250
scene.render.resolution_percentage=100
scene.render.image_settings.file_format='WEBP'
scene.render.image_settings.quality=94
if '--angles' in sys.argv:
    scene.render.resolution_x=scene.render.resolution_y=448
    scene.cycles.samples=3
    scene.render.image_settings.quality=84
    scene.render.use_persistent_data=True
    out=Path('images/angles')
    out.mkdir(exist_ok=True)
    for i in range(24):
        t=atan2(5.6,8)+i*pi/12
        r=hypot(5.6,8)
        scene.camera.location=(r*sin(t),-r*cos(t),6.9)
        aim(scene.camera)
        scene.render.filepath=str((out/f'{i}.webp').resolve())
        b.ops.render.render(write_still=True)
else:
    scene.render.filepath=str(Path('images/stack.webp').resolve())
    b.ops.render.render(write_still=True)
