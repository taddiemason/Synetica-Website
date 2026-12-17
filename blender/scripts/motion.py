"""Add editable rotor tracks to the generated master at 24 fps."""
import bpy as b
scene=b.context.scene
scene.render.fps=24
scene.frame_end=360
for frame,label in ((1,'Dormant'),(16,'Initialization'),(42,'Power up'),(72,'Operational'),(100,'Transmission'),(136,'Security'),(190,'Explode'),(255,'Reassemble'),(300,'Idle')):
    scene.timeline_markers.new(label,frame=frame)
for obj in scene.objects:
    if not obj.name.startswith('Rotor'):
        continue
    ring=int(obj.name[5])
    rate=(.12,-.075,.04)[ring]
    for frame,turn,spread in ((1,0,0),(16,0,0),(72,2,0),(136,5,0),(190,7,1),(230,8,1),(255,9,0),(360,13,0)):
        obj.rotation_euler.z=rate*turn
        obj.location.z=(.4-ring*.78)*spread
        obj.keyframe_insert(data_path='rotation_euler',frame=frame)
        obj.keyframe_insert(data_path='location',frame=frame)
    obj.animation_data.action.name=obj.name+' motion'
for name in ('Optical cyan','Violet','Ice'):
    node=b.data.materials[name].node_tree.nodes.get('Principled BSDF')
    power=node.inputs['Emission Strength']
    base=power.default_value
    for frame,factor in ((1,.1),(16,.25),(42,.65),(72,1),(100,1.3),(125,1),(136,1.35 if name=='Violet' else .8),(176,1),(360,1)):
        power.default_value=base*factor
        power.keyframe_insert(data_path='default_value',frame=frame)
scene.frame_set(72)
b.ops.wm.save_as_mainfile(filepath=b.data.filepath)
