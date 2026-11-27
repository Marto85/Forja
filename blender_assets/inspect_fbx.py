import bpy
import os

bpy.ops.wm.read_factory_settings(use_empty=True)
fbx_path = os.path.abspath(r"c:\Users\marto\Desktop\Martin\Desarrollo de Aplicaciones\Kinetix\blender_assets\human_base.fbx")
bpy.ops.import_scene.fbx(filepath=fbx_path)

print("=== OBJECTS ===")
for obj in bpy.data.objects:
    print(f"{obj.type}: {obj.name} | loc={tuple(round(v,3) for v in obj.location)} | dim={tuple(round(v,3) for v in obj.dimensions)}")
    if obj.type == 'ARMATURE':
        print("  Bones:", [b.name for b in obj.data.bones])
    if obj.type == 'MESH':
        print("  Verts:", len(obj.data.vertices), "Polys:", len(obj.data.polygons))
        print("  Materials:", [m.name if m else None for m in obj.data.materials])
        print("  VertexGroups:", [g.name for g in obj.vertex_groups[:30]])
