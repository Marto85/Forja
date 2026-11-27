import bpy
import math
import os
from mathutils import Vector, Euler

bpy.ops.wm.read_factory_settings(use_empty=True)
fbx_path = os.path.abspath(r"c:\Users\marto\Desktop\Martin\Desarrollo de Aplicaciones\Kinetix\blender_assets\human_base.fbx")
out_dir = os.path.abspath(r"c:\Users\marto\Desktop\Martin\Desarrollo de Aplicaciones\Kinetix\public\exercises\Romanian_Deadlift")
os.makedirs(out_dir, exist_ok=True)

bpy.ops.import_scene.fbx(filepath=fbx_path)

armature = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
body_mesh = next(o for o in bpy.data.objects if o.type == 'MESH' and 'human_base' in o.name)

for o in list(bpy.data.objects):
    if o.type == 'MESH' and o != body_mesh:
        bpy.data.objects.remove(o, do_unlink=True)

armature.scale = (0.01, 0.01, 0.01)
bpy.context.view_layer.update()

subsurf = body_mesh.modifiers.new(name="Subsurf", type='SUBSURF')
subsurf.levels = 1
subsurf.render_levels = 2
bpy.ops.object.select_all(action='DESELECT')
body_mesh.select_set(True)
bpy.context.view_layer.objects.active = body_mesh
bpy.ops.object.shade_smooth()

def make_anatomical_mat(name, base_color, roughness=0.45, bump_strength=0.18):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Roughness"].default_value = roughness

    # Ambient Occlusion para resaltar surcos musculares estilo Hevy
    ao = nt.nodes.new("ShaderNodeAmbientOcclusion")
    ao.inputs["Distance"].default_value = 0.08
    ao.inputs["Color"].default_value = (*base_color, 1.0)

    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type = 'RGBA'
    mix.blend_type = 'MULTIPLY'
    mix.inputs["Factor"].default_value = 0.45
    mix.inputs[6].default_value = (*base_color, 1.0)
    nt.links.new(ao.outputs["AO"], mix.inputs[7])
    nt.links.new(mix.outputs[2], bsdf.inputs["Base Color"])

    # Textura sutil de estriado/fibra muscular
    tex_coord = nt.nodes.new("ShaderNodeTexCoord")
    wave = nt.nodes.new("ShaderNodeTexWave")
    wave.wave_type = 'BANDS'
    wave.bands_direction = 'Y'
    wave.inputs["Scale"].default_value = 28.0
    wave.inputs["Distortion"].default_value = 4.5
    wave.inputs["Detail"].default_value = 3.0

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = bump_strength
    bump.inputs["Distance"].default_value = 0.004

    nt.links.new(tex_coord.outputs["Object"], wave.inputs["Vector"])
    nt.links.new(wave.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat

mat_skin = make_anatomical_mat("MannequinGrey", (0.52, 0.54, 0.58), 0.44, 0.14)
mat_shorts = make_anatomical_mat("AthleticShorts", (0.07, 0.07, 0.09), 0.78, 0.03)
mat_muscle = make_anatomical_mat("ActiveMuscleRed", (0.88, 0.10, 0.22), 0.36, 0.28)

def make_simple_mat(name, color, roughness=0.35):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    return mat

mat_bar = make_simple_mat("BarbellMetal", (0.24, 0.26, 0.30), 0.20)
mat_plate = make_simple_mat("WeightPlate", (0.09, 0.09, 0.11), 0.45)

body_mesh.data.materials.clear()
body_mesh.data.materials.append(mat_skin)    # 0
body_mesh.data.materials.append(mat_shorts)  # 1
body_mesh.data.materials.append(mat_muscle)  # 2

vg_index = {g.name: g.index for g in body_mesh.vertex_groups}

def vert_weight(v, group_name):
    idx = vg_index.get(group_name)
    if idx is None:
        return 0.0
    for g in v.groups:
        if g.group == idx:
            return g.weight
    return 0.0

for poly in body_mesh.data.polygons:
    verts = [body_mesh.data.vertices[vi] for vi in poly.vertices]
    avg_y = sum(v.co.y for v in verts) / len(verts)
    avg_z = sum(v.co.z for v in verts) / len(verts)

    w_pelvis = max(vert_weight(v, 'pelvis') for v in verts)
    w_thigh = max(max(vert_weight(v, 'thigh_l'), vert_weight(v, 'thigh_r')) for v in verts)
    w_spine1 = max(vert_weight(v, 'spine_01') for v in verts)

    # Short deportivo limpio
    if (w_pelvis > 0.25 or w_thigh > 0.25) and 73.0 <= avg_y <= 101.0:
        poly.material_index = 1
    # Isquiotibiales en rojo (forma fusiforme siguiendo la parte trasera del muslo)
    elif w_thigh > 0.35 and 48.0 <= avg_y < 73.0 and avg_z < -1.5:
        poly.material_index = 2
    # Lumbares en rojo (espalda baja)
    elif w_spine1 > 0.30 and 101.0 < avg_y <= 120.0 and avg_z < -2.0:
        poly.material_index = 2
    else:
        poly.material_index = 0

# Barra Olímpica
bar_root = bpy.data.objects.new("BarbellRoot", None)
bpy.context.collection.objects.link(bar_root)

bpy.ops.mesh.primitive_cylinder_add(radius=0.016, depth=1.9, location=(0, 0, 0), rotation=(0, math.radians(90), 0))
bar = bpy.context.active_object
bar.data.materials.append(mat_bar)
bar.parent = bar_root

for side in (-1, 1):
    bpy.ops.mesh.primitive_cylinder_add(radius=0.20, depth=0.045, location=(side * 0.74, 0, 0), rotation=(0, math.radians(90), 0))
    plate = bpy.context.active_object
    plate.data.materials.append(mat_plate)
    plate.parent = bar_root

scene = bpy.context.scene
scene.frame_start = 1
scene.frame_end = 60
scene.render.fps = 30

bpy.context.view_layer.objects.active = armature
bpy.ops.object.mode_set(mode='POSE')

base_quats = {pb.name: pb.rotation_quaternion.copy() for pb in armature.pose.bones}

def rotate_bone_rel(bone_name, deg_xyz):
    pb = armature.pose.bones.get(bone_name)
    if not pb:
        return
    pb.rotation_mode = 'QUATERNION'
    delta = Euler(tuple(math.radians(a) for a in deg_xyz), 'XYZ').to_quaternion()
    pb.rotation_quaternion = base_quats[bone_name] @ delta

# Altura inicial del pie para anclar los pies al piso (Z = 0)
bpy.context.view_layer.update()
rest_foot_z = (armature.matrix_world @ armature.pose.bones['foot_l'].head).z

def keyframe_deadlift(frame, bend):
    scene.frame_set(frame)
    # Reset location antes de medir pies
    armature.location = (0, 0, 0)

    # Bisagra de cadera biomecánica:
    # - Pelvis se inclina adelante (38°), rodillas flexionan suave (12°), tobillos compensan
    # - Columna se mantiene neutra/firme, brazos cuelgan verticales por gravedad
    hip_pitch = 42.0 * bend
    knee_flex = 14.0 * bend
    thigh_pitch = -knee_flex  # muslo inclina levemente atrás/arriba relativo a pelvis?
    # Al inclinar pelvis +42° adelante, para que el muslo quede casi vertical (-12°), compensamos -30° en cadera
    rotate_bone_rel('pelvis', (hip_pitch, 0, 0))
    rotate_bone_rel('spine_01', (6 * bend, 0, 0))
    rotate_bone_rel('spine_02', (4 * bend, 0, 0))
    rotate_bone_rel('neck_01', (-18 * bend, 0, 0))  # Mirada neutra hacia adelante/abajo

    rotate_bone_rel('thigh_l', (-(hip_pitch - knee_flex), 0, 0))
    rotate_bone_rel('thigh_r', (-(hip_pitch - knee_flex), 0, 0))
    rotate_bone_rel('calf_l', (-knee_flex * 1.4, 0, 0))
    rotate_bone_rel('calf_r', (-knee_flex * 1.4, 0, 0))
    rotate_bone_rel('foot_l', (knee_flex * 0.4, 0, 0))
    rotate_bone_rel('foot_r', (knee_flex * 0.4, 0, 0))

    # Brazos colgando verticales hacia la barra pegada a los muslos (compensando inclinación del torso)
    arm_forward = 8.0 - (hip_pitch + 10 * bend) * 0.55
    rotate_bone_rel('upperarm_l', (arm_forward, 0, -70))
    rotate_bone_rel('upperarm_r', (arm_forward, 0, 70))
    rotate_bone_rel('lowerarm_l', (4, 0, -4))
    rotate_bone_rel('lowerarm_r', (4, 0, 4))

    for side in ('l', 'r'):
        for finger in ('index', 'middle', 'ring', 'pinky'):
            for seg in ('01', '02', '03'):
                b = f"{finger}_{seg}_{side}"
                rotate_bone_rel(b, (0, 0, -65 if side == 'l' else 65))
                pb = armature.pose.bones.get(b)
                if pb:
                    pb.keyframe_insert(data_path='rotation_quaternion', frame=frame)

    bpy.context.view_layer.update()
    # Anclar pies al suelo y llevar cadera hacia atrás (bisagra real)
    cur_foot = (armature.matrix_world @ armature.pose.bones['foot_l'].head)
    dz = rest_foot_z - cur_foot.z
    armature.location = (0, 0.14 * bend, dz)
    armature.keyframe_insert(data_path='location', frame=frame)

    for bname in ['pelvis', 'spine_01', 'spine_02', 'neck_01', 'thigh_l', 'thigh_r', 'calf_l', 'calf_r', 'foot_l', 'foot_r', 'upperarm_l', 'upperarm_r', 'lowerarm_l', 'lowerarm_r']:
        pb = armature.pose.bones.get(bname)
        if pb:
            pb.keyframe_insert(data_path='rotation_quaternion', frame=frame)

    bpy.context.view_layer.update()
    hl = armature.matrix_world @ armature.pose.bones['hand_l'].tail
    hr = armature.matrix_world @ armature.pose.bones['hand_r'].tail
    mid = (hl + hr) * 0.5
    bar_root.location = (mid.x, mid.y, mid.z)
    bar_root.keyframe_insert(data_path='location', frame=frame)

keyframe_deadlift(1, 0.0)
keyframe_deadlift(30, 1.0)
keyframe_deadlift(60, 0.0)
bpy.ops.object.mode_set(mode='OBJECT')

# Cámara 3/4 lateral-trasera encuadrando cuerpo completo
bpy.ops.object.camera_add(location=(2.85, 0.95, 1.10))
cam = bpy.context.active_object
direction = Vector((0.0, -0.02, 0.85)) - cam.location
cam.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
scene.camera = cam

world = bpy.data.worlds.new("StudioLight")
scene.world = world
world.use_nodes = True
bg = world.node_tree.nodes.get("Background")
bg.inputs["Color"].default_value = (1.0, 1.0, 1.0, 1.0)
bg.inputs["Strength"].default_value = 0.65

bpy.ops.object.light_add(type='AREA', location=(2.2, -2.2, 2.8))
l1 = bpy.context.active_object
l1.data.energy = 120
l1.data.size = 2.5

bpy.ops.object.light_add(type='AREA', location=(-2.0, 1.5, 2.2))
l2 = bpy.context.active_object
l2.data.energy = 80
l2.data.size = 2.5

scene.render.engine = 'BLENDER_EEVEE_NEXT' if 'BLENDER_EEVEE_NEXT' in [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items] else 'BLENDER_EEVEE'
scene.render.resolution_x = 480
scene.render.resolution_y = 480

# 1. Foto fija (thumb.png)
scene.render.film_transparent = True
scene.render.image_settings.media_type = 'IMAGE'
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGBA'
scene.frame_set(24)
scene.render.filepath = os.path.join(out_dir, "thumb.png")
bpy.ops.render.render(write_still=True)

# 2. Video fluido 30fps (anim.mp4)
scene.render.film_transparent = False
scene.render.image_settings.media_type = 'VIDEO'
scene.render.ffmpeg.format = 'MPEG4'
scene.render.ffmpeg.codec = 'H264'
scene.render.ffmpeg.constant_rate_factor = 'MEDIUM'
scene.render.filepath = os.path.join(out_dir, "anim.mp4")
bpy.ops.render.render(animation=True)

print("RENDER_V2_DONE")
