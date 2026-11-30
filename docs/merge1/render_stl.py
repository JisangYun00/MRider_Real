# STL → PNG, for the Merge 1 slides. Blender 4.x, Workbench engine, transparent background.
#   /Applications/Blender.app/Contents/MacOS/Blender -b -P docs/merge1/render_stl.py -- <out_dir> <view> <RRGGBB> <stl>...
#   view = iso | top | front | side | low;  RRGGBB = part colour as on the slide (sRGB hex, e.g. 005195)
#   The slides colour parts by function group: render_all.sh holds the group -> colour map.
import math
import os
import sys

import bpy  # pyright: ignore[reportMissingImports]  -- Blender's bundled Python only
from mathutils import Vector  # pyright: ignore[reportMissingImports]

args = sys.argv[sys.argv.index('--') + 1:]
out_dir, view, hexcol, stls = args[0], args[1], args[2], args[3:]
# Workbench takes linear RGB; convert so the render matches the slide's caption bar hex
srgb = [int(hexcol[i:i + 2], 16) / 255 for i in (0, 2, 4)]
colour = tuple(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in srgb)
try:
    os.makedirs(out_dir, exist_ok=True)
except OSError as e:
    sys.exit(f'cannot create {out_dir}: {e}')

DIRS = {'iso': (1, -1.2, 0.9), 'top': (0, -0.0001, 1), 'front': (0, -1, 0.0001), 'side': (1, 0, 0.0001), 'low': (1, -1.2, -0.7)}

for path in stls:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    try:
        bpy.ops.wm.stl_import(filepath=path)
    except AttributeError:
        bpy.ops.import_mesh.stl(filepath=path)
    ob = bpy.context.selected_objects[0]
    # The importer smooths every normal, which rounds off the CAD's sharp edges. Keep edges sharper than
    # 30° hard and only curved surfaces (ring, cylinders) smooth.
    if bpy.app.version >= (4, 1, 0):                              # bpy.ops hasattr is always True
        bpy.ops.object.shade_smooth_by_angle(angle=math.radians(30))
    else:                                                         # 4.0
        bpy.ops.object.shade_smooth()
        ob.data.use_auto_smooth, ob.data.auto_smooth_angle = True, math.radians(30)
    bpy.ops.object.origin_set(type='ORIGIN_GEOMETRY', center='BOUNDS')
    ob.location = (0, 0, 0)
    size = max(ob.dimensions)

    sc = bpy.context.scene
    sc.render.engine = 'BLENDER_WORKBENCH'
    sh = sc.display.shading
    sh.light, sh.color_type = 'STUDIO', 'SINGLE'
    sh.single_color = colour
    sh.show_cavity, sh.cavity_type = True, 'WORLD'
    sh.cavity_ridge_factor, sh.cavity_valley_factor = 0.5, 0.6
    sh.show_object_outline, sh.object_outline_color = True, (0.1, 0.1, 0.1)
    sh.show_specular_highlight = True
    sc.render.film_transparent = True
    sc.view_settings.view_transform = 'Standard'   # Filmic greys the colour out
    sc.render.resolution_x, sc.render.resolution_y = 1200, 1000
    sc.display.render_aa = '16'

    d = Vector(DIRS[view]).normalized()
    cam_data = bpy.data.cameras.new('cam')
    cam_data.type, cam_data.ortho_scale = 'ORTHO', size * 1.25
    cam = bpy.data.objects.new('cam', cam_data)
    sc.collection.objects.link(cam)
    cam.location = d * size * 4
    cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
    cam_data.clip_end = size * 20
    sc.camera = cam

    name = os.path.splitext(os.path.basename(path))[0].replace('Part Studio 1 - ', '').replace(' ', '_')
    sc.render.filepath = os.path.join(out_dir, f'{name}_{view}.png')
    bpy.ops.render.render(write_still=True)
    print('wrote', sc.render.filepath, 'dims mm', tuple(round(x, 1) for x in ob.dimensions))
