"""Models a short length of wool in Blender, unrolls it flat, and renders the texture maps the website uses.

  python yarn_maps.py OUTPUT_FOLDER      (needs: pip install bpy numpy pillow)
"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, numpy as np
from PIL import Image
import wool

OUT = sys.argv[1]; W, Hh = 2048, 1024
os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(11)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene

fib, shade = wool.plied(rng, 430, wool.TILE, .07)
fuzz, fshade = wool.stray(rng, 520, wool.TILE, .055, 2.6)

def unroll(p):
    """along, x, y  ->  along, distance round the yarn, height above its middle"""
    r = np.hypot(p[..., 1], p[..., 2]); th = np.unwrap(np.arctan2(p[..., 2], p[..., 1]), axis=1)
    return np.stack([p[..., 0], th, r], -1)

groups = []
for p, r, s in ((fib, .0165, shade), (fuzz, .0115, fshade)):
    q = unroll(p); turns = np.floor(q[:, :1, 1:2] / (2 * np.pi)); q[..., 1:2] -= turns * 2 * np.pi
    # the tile has to meet itself on every side
    lo, hi = q[..., 1].min(), q[..., 1].max()
    for a in range(-int(np.ceil(hi / (2 * np.pi))), int(np.ceil(-lo / (2 * np.pi))) + 2):
        for b in (-1, 0, 1):
            v = q + np.array([b * wool.TILE, a * 2 * np.pi, 0])
            keep = (v[..., 1].max(1) > -.4) & (v[..., 1].min(1) < 6.7) & (v[..., 0].max(1) > -.4) & (v[..., 0].min(1) < wool.TILE + .4)
            if keep.any(): groups.append((v[keep], r, s[keep]))

mat = bpy.data.materials.new('maps'); mat.use_nodes = True; nt = mat.node_tree; nt.nodes.clear()
node = lambda t, **k: (lambda n: ([setattr(n, a, b) for a, b in k.items()], n)[1])(nt.nodes.new(t))
out, emit = node('ShaderNodeOutputMaterial'), node('ShaderNodeEmission'); nt.links.new(emit.outputs[0], out.inputs[0])
geo = node('ShaderNodeNewGeometry')
half = node('ShaderNodeVectorMath', operation='MULTIPLY_ADD'); half.inputs[1].default_value = half.inputs[2].default_value = (.5, .5, .5); nt.links.new(geo.outputs['Normal'], half.inputs[0])
pos = node('ShaderNodeSeparateXYZ'); nt.links.new(geo.outputs['Position'], pos.inputs[0])
sh, lie = node('ShaderNodeAttribute', attribute_name='shade'), node('ShaderNodeAttribute', attribute_name='lie')
lx = node('ShaderNodeSeparateXYZ'); nt.links.new(lie.outputs['Vector'], lx.inputs[0])
slope = node('ShaderNodeMath', operation='MULTIPLY_ADD'); slope.inputs[1].default_value = slope.inputs[2].default_value = .5; nt.links.new(lx.outputs[1], slope.inputs[0])
data = node('ShaderNodeCombineXYZ'); nt.links.new(pos.outputs[2], data.inputs[0]); nt.links.new(sh.outputs['Fac'], data.inputs[1]); nt.links.new(slope.outputs[0], data.inputs[2])
ao = node('ShaderNodeAmbientOcclusion', samples=1); ao.inputs['Distance'].default_value = .9

wool.add_fibres('wool', groups, mat)
bpy.ops.mesh.primitive_plane_add(size=60, location=(wool.TILE / 2, np.pi, .35)); bpy.context.object.data.materials.append(mat)

cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
cam.data.type = 'ORTHO'; cam.data.ortho_scale = wool.TILE; cam.location = (wool.TILE / 2, np.pi, 5); cam.data.clip_end = 20
r = sc.render; r.engine = 'CYCLES'; r.resolution_x, r.resolution_y = W, Hh
r.pixel_aspect_x, r.pixel_aspect_y = (wool.TILE / W) / (2 * np.pi / Hh), 1
if r.pixel_aspect_x < 1: r.pixel_aspect_x, r.pixel_aspect_y = 1, 1 / r.pixel_aspect_x
sc.cycles.max_bounces = 0; sc.cycles.use_denoising = False; sc.cycles.pixel_filter_type = 'BLACKMAN_HARRIS'
sc.cycles_curves.shape = 'THICK'
r.image_settings.file_format = 'OPEN_EXR'; r.image_settings.color_mode = 'RGB'; r.image_settings.color_depth = '16'

def shoot(source, samples, clean=False):
    sc.cycles.use_denoising = clean; nt.links.new(source, emit.inputs[0]); sc.cycles.samples = samples
    r.filepath = '/tmp/wool_pass.exr'; bpy.ops.render.render(write_still=True)
    im = bpy.data.images.load(r.filepath, check_existing=False); a = np.empty(W * Hh * 4, np.float32); im.pixels.foreach_get(a); bpy.data.images.remove(im)
    return a.reshape(Hh, W, 4)[..., :3]          # bottom row first, the way WebGL counts

nrm, dat, occ = shoot(half.outputs[0], 24), shoot(data.outputs[0], 24), shoot(ao.outputs['AO'], 48, True)
np.savez_compressed('/tmp/wool_maps.npz', nrm=nrm, dat=dat, occ=occ)
height = np.clip((dat[..., 0] - .35) / .85, 0, 1)
print('height', dat[..., 0].min(), np.percentile(dat[..., 0], [1, 25, 50, 75, 99]), 'ao', np.percentile(occ, [1, 25, 50, 75, 99]))
save = lambda a, n: Image.fromarray((np.clip(a, 0, 1)[::-1] * 255 + .5).astype(np.uint8)).save(os.path.join(OUT, n))
save(np.stack([nrm[..., 0], nrm[..., 1], occ[..., 0]], -1), 'wool-normal.png')
save(np.stack([height, dat[..., 1], dat[..., 2]], -1), 'wool-data.png')
save(occ, 'wool-ao.png')
