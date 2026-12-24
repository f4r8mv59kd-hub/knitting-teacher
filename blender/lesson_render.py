"""Renders one moment of a lesson in Blender with every fibre modelled. This is the look the website copies.

  python lesson_render.py OUTPUT.png [width] [samples] [lesson step moment stitches]      (needs node, for geometry.js)
"""
import sys, os, json, subprocess
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import bpy, numpy as np
from mathutils import Matrix, Vector
import wool, needle_materials as nm

a = sys.argv[1:] + [None] * 7
OUT, W, SPP = os.path.abspath(a[0]), int(a[1] or 1600), int(a[2] or 96)
lesson, step, u, k = a[3] or 'knit', int(a[4] or 0), float(a[5] or .8), int(a[6] or 3)
RY = .1
js = f"require({json.dumps(os.path.join(HERE, '..', 'geometry.js'))}); const p = Knit.pose({json.dumps(lesson)}, {k}, {step}, {u}); console.log(JSON.stringify({{ L: p.L, R: p.Rn, s: p.strands.map(s => ({{ kind: s.kind, mark: s.mark, P: [...s.P] }})) }}))"
pose = json.loads(subprocess.run(['node', '-e', js], capture_output=True, text=True, check=True).stdout)

bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; rng = np.random.default_rng(5)
lin = lambda h: tuple((lambda v: v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4)(int(h[i:i + 2], 16) / 255) for i in (1, 3, 5))
BLUE, RED, WHITE, PAGE = (.085, .245, .50), (.60, .030, .060), (.86, .83, .76), lin('#f3b72f')

def material(name, build):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); o = nt.nodes.new('ShaderNodeOutputMaterial')
    def node(t, **kw):
        n = nt.nodes.new(t)
        for x, y in kw.items(): setattr(n, x, y)
        return n
    nt.links.new(build(nt, node), o.inputs[0]); return m

def wool_material(name, dye, core=False):
    def build(nt, node):
        white = node('ShaderNodeAttribute', attribute_name='white'); shade = node('ShaderNodeAttribute', attribute_name='shade')
        mix = node('ShaderNodeMix', data_type='RGBA'); nt.links.new(white.outputs['Fac'], mix.inputs[0]); mix.inputs[6].default_value = (*dye, 1); mix.inputs[7].default_value = (*WHITE, 1)
        tone = node('ShaderNodeMapRange'); nt.links.new(shade.outputs['Fac'], tone.inputs[0]); tone.inputs[3].default_value, tone.inputs[4].default_value = (.35, .35) if core else (.70, 1.30)
        mul = node('ShaderNodeVectorMath', operation='SCALE'); nt.links.new(mix.outputs[2], mul.inputs[0]); nt.links.new(tone.outputs[0], mul.inputs[3])
        p, t, m = node('ShaderNodeBsdfPrincipled'), node('ShaderNodeBsdfTranslucent'), node('ShaderNodeMixShader')
        for n, s in ((p, 'Base Color'), (t, 'Color')): nt.links.new(mul.outputs[0], n.inputs[s])
        p.inputs['Roughness'].default_value = .62; p.inputs['Specular IOR Level'].default_value = .28; m.inputs[0].default_value = 0 if core else .30
        nt.links.new(p.outputs[0], m.inputs[1]); nt.links.new(t.outputs[0], m.inputs[2]); return m.outputs[0]
    return material(name, build)

# ---- yarn: straight fibres from wool.py, bent along each strand
def frames(P):
    T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); N = np.empty_like(P); n = np.array([0, 0, 1.])
    for i, t in enumerate(T):
        n = n - t * n.dot(t); l = np.linalg.norm(n); n = n / l if l > 1e-4 else np.cross(t, [1, 0, 0]); N[i] = n
    return T, N, np.cross(T, N)

BOX = ((-3.4, 3.6), (-3.0, 1.2))
def strand(s, dye):
    P = np.array(s['P']).reshape(-1, 3); T, N, B = frames(P)
    d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))] / RY; idx = np.arange(len(P))
    lo, hi = s['mark'] or (0, 0); show = s['mark'] and (s['kind'] == 'old')
    white = np.clip(np.minimum(idx - lo, hi - idx) / 5, 0, 1) if show else idx * 0.
    seen = (P[:, 0] > BOX[0][0]) & (P[:, 0] < BOX[0][1]) & (P[:, 1] > BOX[1][0]) & (P[:, 1] < BOX[1][1])
    edges = np.flatnonzero(np.diff(np.r_[0, seen.astype(int), 0])); fibres, fuzz = [], []
    def bend(p, base):
        at = np.clip(p[..., 0] + base, 0, d[-1]); f = lambda A: np.stack([np.interp(at, d, A[:, q]) for q in range(3)], -1)
        return f(P) + (f(N) * p[..., 1:2] + f(B) * p[..., 2:3]) * RY, np.interp(at, d, white)
    for i, j in zip(edges[::2], edges[1::2] - 1):
        L = d[j] - d[i]
        if L < 3: continue
        q, sh = wool.plied(rng, 165, L, .12); w, v = bend(q, d[i]); fibres.append((w, .0225 * RY, sh, v))
        q, sh = wool.stray(rng, int(L * 85), L, .20, 2.2); w, v = bend(q, d[i]); fuzz.append((w, 0.0135 * RY, sh, v))
    for name, g in (('fibres', fibres), ('fuzz', fuzz)):
        ob = wool.add_fibres(s['kind'] + ' ' + name, [x[:3] for x in g], wool_material(s['kind'] + name, dye))
        ob.data.attributes.new('white', 'FLOAT', 'POINT').data.foreach_set('value', np.concatenate([x[3].ravel() for x in g]).astype(np.float32))
    # a plain thread down the middle, so no light leaks between the fibres
    c = wool.add_fibres('core', [(P[None], .70 * RY, np.array([.5]))], wool_material('core', dye, True))
    c.data.attributes.new('white', 'FLOAT', 'POINT').data.foreach_set('value', white.astype(np.float32))

for s in pose['s']: strand(s, BLUE if s['kind'] == 'old' else RED)

# ---- needles
GROUP = nm.walnut()
def wood(shift):
    def build(nt, node):
        co, m = node('ShaderNodeTexCoord'), node('ShaderNodeMapping'); m.inputs['Location'].default_value = (0, 0, shift); nt.links.new(co.outputs['Object'], m.inputs[0])
        g = node('ShaderNodeGroup'); g.node_tree = GROUP; nt.links.new(m.outputs[0], g.inputs[0])
        p, b = node('ShaderNodeBsdfPrincipled'), node('ShaderNodeBump'); b.inputs['Strength'].default_value = .5; b.inputs['Distance'].default_value = .004
        nt.links.new(g.outputs['Height'], b.inputs['Height']); nt.links.new(g.outputs['Color'], p.inputs['Base Color']); nt.links.new(g.outputs['Roughness'], p.inputs['Roughness']); nt.links.new(b.outputs[0], p.inputs['Normal'])
        p.inputs['Coat Weight'].default_value = .35; p.inputs['Coat Roughness'].default_value = .16; return p.outputs[0]
    return material('walnut', build)
for q, n in enumerate((pose['L'], pose['R'])):
    if not n: continue
    s = np.r_[0, np.linspace(.0, .85, 40), np.linspace(.9, 9.5, 30)]; r = nm.thickness(s); s[0] = -.03; r[0] = 0; s[1] = -.02; r[1] = .028
    A = np.linspace(0, 2 * np.pi, 65)[:-1]; v = np.stack([np.outer(r, np.cos(A)), np.outer(r, np.sin(A)), np.repeat(s[:, None], 64, 1)], -1).reshape(-1, 3)
    I = np.arange(len(s) * 64).reshape(-1, 64); J = np.roll(I, -1, 1); f = np.stack([I[:-1], J[:-1], J[1:], I[1:]], -1).reshape(-1, 4)
    me = bpy.data.meshes.new('needle'); me.from_pydata(v.tolist(), [], f.tolist()); me.shade_smooth(); me.materials.append(wood(q * 13.))
    o = bpy.data.objects.new('needle', me); sc.collection.objects.link(o); o.matrix_world = Matrix.Translation(n['T']) @ (-Vector(n['D'])).to_track_quat('Z', 'Y').to_matrix().to_4x4()

# ---- a yellow sheet behind, soft window light, a close lens
bpy.ops.mesh.primitive_plane_add(size=80, location=(0, 0, -2.7))
def paper(nt, node):
    p = node('ShaderNodeBsdfPrincipled'); p.inputs['Base Color'].default_value = (*PAGE, 1); p.inputs['Roughness'].default_value = .85; return p.outputs[0]
bpy.context.object.data.materials.append(material('paper', paper))
def lamp(size, power, at, tint=(1, 1, 1)):
    l = bpy.data.lights.new('softbox', 'AREA'); l.size = size; l.energy = power; l.color = tint; o = bpy.data.objects.new('softbox', l); sc.collection.objects.link(o); o.location = at; o.rotation_euler = (-Vector(at)).to_track_quat('-Z', 'Y').to_euler()
lamp(4, 1050, (-6, 7, 7), (1, .95, .87)); lamp(7, 330, (8, 1, 7), (.93, .96, 1)); lamp(3, 520, (2, 8, -1.5)); lamp(2, 240, (-7, -2, -1.2))
sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True; bg = next(n for n in sc.world.node_tree.nodes if n.type == 'BACKGROUND'); bg.inputs[0].default_value = (1, .96, .9, 1); bg.inputs[1].default_value = .32
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
aim, at = Vector((.05, -.42, .1)), Vector((-1.0, 3.2, 9.4)); 
back = (at - aim).normalized(); side = Vector((0, 1, 0)).cross(back).normalized()       # y is up here, as on the website
cam.matrix_world = Matrix((side, back.cross(side), back)).transposed().to_4x4(); cam.matrix_world.translation = at
cam.data.angle = np.radians(27); cam.data.dof.use_dof = True; cam.data.dof.focus_distance = (aim + Vector((0, 0, .25)) - at).length; cam.data.dof.aperture_fstop = .9; cam.data.clip_end = 100

r = sc.render; r.engine = 'CYCLES'; r.resolution_x, r.resolution_y = W, W * 5 // 8; r.image_settings.file_format = 'PNG'; r.filepath = OUT
sc.cycles.samples = SPP; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 6; sc.cycles.diffuse_bounces = 4; sc.cycles.transmission_bounces = 3; sc.cycles_curves.shape = 'RIBBONS'
sc.view_settings.view_transform = 'Khronos PBR Neutral'; sc.view_settings.exposure = .45
if os.environ.get('SAVE_BLEND'): bpy.ops.wm.save_as_mainfile(filepath=os.environ['SAVE_BLEND'], compress=True)
bpy.ops.render.render(write_still=True)
