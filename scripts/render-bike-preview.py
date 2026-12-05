import bpy
from mathutils import Vector
from pathlib import Path

project = Path(__file__).resolve().parents[1]
model_path = project / 'assets/3d/exhibits/002-bike/exports/002-bike-exhibit-v002.glb'
output_path = project / 'assets/3d/exhibits/002-bike/previews/002-bike-exhibit-v002.png'

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(model_path))
scene = bpy.context.scene
scene.render.engine = 'BLENDER_EEVEE'
scene.render.resolution_x = 1440
scene.render.resolution_y = 1000
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'PNG'
scene.render.filepath = str(output_path)
scene.render.film_transparent = False
scene.world = bpy.data.worlds.new('Preview World')
scene.world.color = (0.035, 0.055, 0.08)
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Medium High Contrast'
scene.view_settings.exposure = -0.8

mesh_objects = [obj for obj in scene.objects if obj.type == 'MESH']
corners = [obj.matrix_world @ Vector(corner) for obj in mesh_objects for corner in obj.bound_box]
minimum = Vector(tuple(min(v[i] for v in corners) for i in range(3)))
maximum = Vector(tuple(max(v[i] for v in corners) for i in range(3)))
center = (minimum + maximum) * 0.5
size = maximum - minimum
largest = max(size)

camera_data = bpy.data.cameras.new('Preview Camera')
camera = bpy.data.objects.new('Preview Camera', camera_data)
scene.collection.objects.link(camera)
camera.location = center + Vector((0.25, 0.7, 2.7)).normalized() * largest * 3.0
camera.rotation_euler = (center - camera.location).to_track_quat('-Z', 'Y').to_euler()
camera_data.lens = 48
scene.camera = camera

def add_area(name, position, energy, color, size):
    light_data = bpy.data.lights.new(name, 'AREA')
    light_data.energy = energy
    light_data.color = color
    light_data.shape = 'DISK'
    light_data.size = size
    light = bpy.data.objects.new(name, light_data)
    scene.collection.objects.link(light)
    light.location = center + Vector(position) * largest
    light.rotation_euler = (center - light.location).to_track_quat('-Z', 'Y').to_euler()

add_area('Key', (-0.5, 2.2, 2.8), 85, (1.0, 0.91, 0.78), largest * 2.2)
add_area('Fill', (0.0, 1.0, -3.0), 55, (0.60, 0.76, 1.0), largest * 2.8)
add_area('Rim', (0.3, 2.4, -2.4), 75, (0.72, 0.86, 1.0), largest * 1.8)

scene.render.image_settings.color_mode = 'RGBA'
bpy.ops.render.render(write_still=True)
