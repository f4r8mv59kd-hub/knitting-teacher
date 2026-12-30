"""Carves the crochet hook in Blender, then peels its wood off as flat maps for the website.

  python hook_maps.py OUTPUT_FOLDER      hook-color.png, hook-surface.png, and hook.js with the shape"""
import sys, os, base64
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, numpy as np
from PIL import Image
import needle_materials as nm, hook_shape as hs

OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
W, H, SEG = 4096, 512, 56
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene

def mesh(name, v, nx, ny, attrs={}):
    I = np.arange(nx * ny).reshape(ny, nx); f = np.stack([I[:-1, :-1], I[:-1, 1:], I[1:, 1:], I[1:, :-1]], -1).reshape(-1, 4)
    me = bpy.data.meshes.new(name); me.from_pydata(v.reshape(-1, 3).tolist(), [], f.tolist())
    for k, q in attrs.items(): me.attributes.new(k, 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', q.astype(np.float32).ravel())
    ob = bpy.data.objects.new(name, me); sc.collection.objects.link(ob); return ob

# ---- the shape for the website, with how closed in each point is (light baked by Cycles)
s = hs.rows(); s, a = np.meshgrid(s, np.linspace(0, 2 * np.pi, SEG + 1) + np.pi * 1.5); P = hs.surface(s, a); ny, nx = s.shape
solid = mesh('hook', P, nx, ny); solid.data.shade_smooth()
rd = sc.render; rd.engine = 'CYCLES'; sc.cycles.samples = 256; sc.world = bpy.data.worlds.new('w'); sc.world.light_settings.distance = .5
solid.data.color_attributes.new('shut', 'FLOAT_COLOR', 'POINT'); solid.data.color_attributes.active_color_index = 0
m = bpy.data.materials.new('m'); m.use_nodes = True; solid.data.materials.append(m)
bpy.context.view_layer.objects.active = solid; solid.select_set(True)
# make sure the outside is out
import bmesh; bm = bmesh.new(); bm.from_mesh(solid.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(solid.data); bm.free()
bpy.ops.object.bake(type='AO', target='VERTEX_COLORS')
c = np.empty(nx * ny * 4, np.float32); solid.data.color_attributes['shut'].data.foreach_get('color', c); ao = c.reshape(ny, nx, 4)[..., 0]; ao[0] = ao[-1] = (ao[0] + ao[-1]) / 2; ao[:, 0] = 1; ao[:, -1] = 1
print('openness', ao.min(), ao.max())
q = np.empty((ny, nx, 4), np.int16); q[..., 0] = np.round(P[..., 0] * 6e4); q[..., 1] = np.round(P[..., 1] * 6e4); q[..., 2] = np.round(P[..., 2] * 3500); q[..., 3] = np.round(np.clip(ao, 0, 1) * 3e4)
u = np.interp(s[0], hs.MAP_S, hs.MAP_U)
open(os.path.join(OUT, 'hook.js'), 'w').write('// The crochet hook\'s shape, made by blender/hook_maps.py. Don\'t edit by hand.\nwindow.HOOK_SHAPE = { rows: %d, sides: %d, u: [%s], data: "%s" };\n' % (nx, SEG, ','.join('%.4f' % x for x in u), base64.b64encode(q.transpose(1, 0, 2).tobytes()).decode()))
bpy.data.objects.remove(solid)

# ---- a flat sheet, x along the hook and y once round it, that remembers where each point sat on the carved wood
nx, ny = 1201, 161; uu, aa = np.meshgrid(np.linspace(0, 1, nx), np.linspace(0, 1, ny)); s = np.interp(uu, hs.MAP_U, hs.MAP_S); P = hs.surface(s, aa * 2 * np.pi + np.pi * 1.5)
# grain opens on the carved faces because the wood is solid all the way through
raw = hs.radius(s); cut = np.clip((raw - np.hypot(P[..., 0], P[..., 1])) / .03, 0, 1) * (s < 5)
sheet = mesh('sheet', np.stack([uu * 8, aa * 1, uu * 0], -1), nx, ny, {'place': P * [1, 1, 1], 'cut': np.stack([cut, cut, cut], -1)})
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
cam.data.type = 'ORTHO'; cam.data.ortho_scale = 8; cam.location = (4, .5, 5); rd.resolution_x, rd.resolution_y = W, H
sc.cycles.samples = 12; sc.cycles.max_bounces = 0; sc.cycles.use_denoising = False
rd.image_settings.file_format = 'OPEN_EXR'; rd.image_settings.color_mode = 'RGB'; rd.image_settings.color_depth = '16'
mat = bpy.data.materials.new('walnut'); mat.use_nodes = True; nt = mat.node_tree; nt.nodes.clear(); sheet.data.materials.append(mat)
at = nt.nodes.new('ShaderNodeAttribute'); at.attribute_name = 'place'; g = nt.nodes.new('ShaderNodeGroup'); g.node_tree = nm.walnut(); nt.links.new(at.outputs['Vector'], g.inputs[0])
e, o = nt.nodes.new('ShaderNodeEmission'), nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(e.outputs[0], o.inputs[0])
both = nt.nodes.new('ShaderNodeCombineXYZ'); nt.links.new(g.outputs['Roughness'], both.inputs[0]); nt.links.new(g.outputs['Height'], both.inputs[1])
def shoot(source):
    nt.links.new(source, e.inputs[0]); rd.filepath = '/tmp/hook_pass.exr'; bpy.ops.render.render(write_still=True)
    im = bpy.data.images.load(rd.filepath, check_existing=False); px = np.empty(W * H * 4, np.float32); im.pixels.foreach_get(px); bpy.data.images.remove(im); return px.reshape(H, W, 4)[..., :3].copy()
col, rh = shoot(g.outputs['Color']), shoot(both.outputs[0])

# ---- years of use: knife marks in the notch, edges rubbed pale, grooves and corners gone dark
rng = np.random.default_rng(3); U, A = np.meshgrid((np.arange(W) + .5) / W, (np.arange(H) + .5) / H); S = np.interp(U, hs.MAP_U, hs.MAP_S); ang = A * 2 * np.pi + np.pi * 1.5
Q = hs.surface(S, ang); r = np.maximum(hs.radius(S), .02)
def slope(f, ax): return np.gradient(f, axis=ax)
du = np.linalg.norm(slope(Q, 1), axis=-1) + 1e-6; dv = np.linalg.norm(np.roll(Q, -1, 0) - np.roll(Q, 1, 0), axis=-1) / 2 + 2e-4
n = np.cross(slope(Q, 1), (np.roll(Q, -1, 0) - np.roll(Q, 1, 0)) / 2); n /= np.linalg.norm(n, axis=-1, keepdims=True) + 1e-12
turn = lambda ax, d: np.sum((np.roll(n, -3, ax) - np.roll(n, 3, ax)) * (np.roll(Q, -3, ax) - np.roll(Q, 3, ax)), -1) / (np.linalg.norm(np.roll(Q, -3, ax) - np.roll(Q, 3, ax), axis=-1) ** 2 + 1e-6)
sign = np.sign(np.sum(n[:, W // 2] * np.stack([Q[:, W // 2, 0], Q[:, W // 2, 1], Q[:, W // 2, 0] * 0], -1), -1).mean()); bend = (turn(0, 1) + turn(1, 1)) * sign; bend[:, :60] = 0; bend[:, -90:] = 0
edge, nook = hs.smooth((bend - 14) / 40), hs.smooth((-bend - 4) / 26)
dirt = np.clip(np.interp(S, [3.0, 3.02, 3.04, 3.07, 3.09, 3.11], [0, 1, 0, 0, 1, 0]), 0, 1) * .75
grain = rh[..., 1]
wear = edge * (.35 + .5 * grain); dark = np.clip(nook * .45 + dirt, 0, .85)
col = col * (1 + wear[..., None] * [.75, .70, .62]) * (1 - dark[..., None] * [.80, .86, .90])
cutS = np.clip((hs.radius(S) - np.hypot(Q[..., 0], Q[..., 1])) / .02, 0, 1) * (S < 5)
height = rh[..., 1] * .0030                                                                # in stitch widths
phase = S * 95 + 3 * np.sin(Q[..., 0] * 9) + 2.2 * np.sin(S * 13); height = height + cutS * (S < 1) * .00045 * np.abs(np.sin(phase)) + (S > 2) * cutS * .0002 * np.abs(np.sin(S * 42 + 7 * Q[..., 0]))
# a few hair-thin scratches along the shaft
for _ in range(150):
    x0, y0, l, t = rng.random() * W, rng.random() * H, rng.integers(20, 130), rng.normal(0, .10); i = np.arange(l); xs = (x0 + i).astype(int) % W; ys = (y0 + i * t).astype(int) % H
    height[ys, xs] -= .0004 * np.sin(np.pi * i / l)
along = np.gradient(height, axis=1) / np.maximum(du, .0006); round_ = (np.roll(height, -1, 0) - np.roll(height, 1, 0)) / 2 / np.maximum(dv, .0007)
rough = np.clip(rh[..., 0] - .06 * edge + .22 * dark + .05 * cutS, .12, 1)
srgb = np.where(col < .0031308, col * 12.92, 1.055 * np.maximum(col, 1e-6) ** (1 / 2.4) - .055)
save = lambda q, name: Image.fromarray((np.clip(q, 0, 1)[::-1] * 255 + .5).astype(np.uint8)).save(os.path.join(OUT, name))
print('slopes', np.percentile(np.abs(along), [50, 90, 99]), np.percentile(np.abs(round_), [50, 90, 99]))
save(srgb, 'hook-color.png'); save(np.stack([.5 - along * .5, .5 - round_ * .5, rough], -1), 'hook-surface.png')
