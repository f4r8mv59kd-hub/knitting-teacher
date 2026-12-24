"""Peels the needle's wood off as flat texture maps for the website.

  python needle_maps.py OUTPUT_FOLDER"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, numpy as np
from PIL import Image
import needle_materials as nm

OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
LONG, W, H = 10.0, 4096, 512
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene

# a flat sheet, x along the needle and y once round it, that remembers where each point sat on the needle
nx, ny = 401, 97
s, a = np.meshgrid(np.linspace(0, LONG, nx), np.linspace(0, 2 * np.pi, ny))
verts = np.stack([s, a, s * 0], -1).reshape(-1, 3); r = nm.thickness(s)
place = np.stack([np.cos(a) * r, np.sin(a) * r, s], -1).reshape(-1, 3).astype(np.float32)
idx = np.arange(nx * ny).reshape(ny, nx); faces = np.stack([idx[:-1, :-1], idx[:-1, 1:], idx[1:, 1:], idx[1:, :-1]], -1).reshape(-1, 4)
me = bpy.data.meshes.new('sheet'); me.from_pydata(verts.tolist(), [], faces.tolist())
me.attributes.new('place', 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', place.ravel())
ob = bpy.data.objects.new('sheet', me); sc.collection.objects.link(ob)

cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
cam.data.type = 'ORTHO'; cam.data.ortho_scale = LONG; cam.location = (LONG / 2, np.pi, 5)
rd = sc.render; rd.engine = 'CYCLES'; rd.resolution_x, rd.resolution_y = W, H
rd.pixel_aspect_x, rd.pixel_aspect_y = 1, (2 * np.pi / H) / (LONG / W)
sc.cycles.samples = 16; sc.cycles.max_bounces = 0; sc.cycles.use_denoising = False
rd.image_settings.file_format = 'OPEN_EXR'; rd.image_settings.color_mode = 'RGB'; rd.image_settings.color_depth = '16'

def shoot(source, emit, nt):
    nt.links.new(source, emit.inputs[0]); rd.filepath = '/tmp/needle_pass.exr'; bpy.ops.render.render(write_still=True)
    im = bpy.data.images.load(rd.filepath, check_existing=False); px = np.empty(W * H * 4, np.float32); im.pixels.foreach_get(px); bpy.data.images.remove(im)
    return px.reshape(H, W, 4)[..., :3]

for name, group in (('walnut', nm.walnut()),):
    mat = bpy.data.materials.new(name); mat.use_nodes = True; nt = mat.node_tree; nt.nodes.clear()
    me.materials.clear(); me.materials.append(mat)
    at = nt.nodes.new('ShaderNodeAttribute'); at.attribute_name = 'place'
    g = nt.nodes.new('ShaderNodeGroup'); g.node_tree = group; nt.links.new(at.outputs['Vector'], g.inputs[0])
    e, o = nt.nodes.new('ShaderNodeEmission'), nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(e.outputs[0], o.inputs[0])
    both = nt.nodes.new('ShaderNodeCombineXYZ'); nt.links.new(g.outputs['Roughness'], both.inputs[0]); nt.links.new(g.outputs['Height'], both.inputs[1])
    col, rh = shoot(g.outputs['Color'], e, nt), shoot(both.outputs[0], e, nt)
    # height to slopes: x along the needle, y round it
    h = rh[..., 1]; dx = np.zeros_like(h); dx[:, 1:-1] = h[:, 2:] - h[:, :-2]; dy = np.roll(h, -1, 0) - np.roll(h, 1, 0)
    srgb = np.where(col < .0031308, col * 12.92, 1.055 * np.maximum(col, 1e-6) ** (1 / 2.4) - .055)
    save = lambda q, n: Image.fromarray((np.clip(q, 0, 1)[::-1] * 255 + .5).astype(np.uint8)).save(os.path.join(OUT, n))
    save(srgb, f'{name}-color.png'); save(np.stack([.5 - dx * .9, .5 - dy * .9, rh[..., 0]], -1), f'{name}-surface.png')
    print(name, 'mean', col.mean((0, 1)), 'rough', rh[..., 0].min(), rh[..., 0].max())
