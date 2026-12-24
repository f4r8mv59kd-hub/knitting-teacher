"""The needle's wood as a Blender node group. It is a solid 3D texture, so the grain runs through the
needle and curves open where the point is cut, the way it does on turned wood.

Input 'Place': x and y across the needle, z along it from the point, in stitch widths.
Outputs: 'Color', 'Roughness', 'Height' (0..1)."""
import bpy


class Net:
    def __init__(self, name, outputs):
        self.g = bpy.data.node_groups.new(name, 'ShaderNodeTree')
        self.g.interface.new_socket('Place', in_out='INPUT', socket_type='NodeSocketVector')
        for n, t in outputs: self.g.interface.new_socket(n, in_out='OUTPUT', socket_type=t)
        self.i, self.o = self.g.nodes.new('NodeGroupInput'), self.g.nodes.new('NodeGroupOutput')
    def put(self, sock, v):
        if v is None: return
        if hasattr(v, 'is_output'): self.g.links.new(v, sock)
        else: sock.default_value = v
    def math(self, op, a, b=None, c=None, clamp=False):
        n = self.g.nodes.new('ShaderNodeMath'); n.operation = op; n.use_clamp = clamp
        for s, v in zip(n.inputs, (a, b, c)): self.put(s, v)
        return n.outputs[0]
    def vec(self, op, a, b=None, out=0):
        n = self.g.nodes.new('ShaderNodeVectorMath'); n.operation = op; self.put(n.inputs[0], a); self.put(n.inputs[1], b); return n.outputs[out]
    def noise(self, place, scale, detail=2, rough=.5, distort=0):
        n = self.g.nodes.new('ShaderNodeTexNoise'); self.put(n.inputs['Vector'], place)
        for k, v in (('Scale', scale), ('Detail', detail), ('Roughness', rough), ('Distortion', distort)): n.inputs[k].default_value = v
        return n.outputs[0]
    def cells(self, place, scale):
        n = self.g.nodes.new('ShaderNodeTexVoronoi'); self.put(n.inputs['Vector'], place); n.inputs['Scale'].default_value = scale
        return n.outputs['Distance'], n.outputs['Color']
    def remap(self, v, a, b, c=0., d=1., smooth=True):
        n = self.g.nodes.new('ShaderNodeMapRange'); n.interpolation_type = 'SMOOTHSTEP' if smooth else 'LINEAR'
        for s, x in zip(n.inputs, (v, a, b, c, d)): self.put(s, x)
        return n.outputs[0]
    def ramp(self, v, stops):
        n = self.g.nodes.new('ShaderNodeValToRGB'); e = n.color_ramp.elements
        while len(e) < len(stops): e.new(.5)
        for q, (p, c) in zip(e, stops): q.position, q.color = p, (*c, 1)
        self.put(n.inputs[0], v); return n.outputs[0]
    def mix(self, f, a, b, mode='MIX'):
        n = self.g.nodes.new('ShaderNodeMix'); n.data_type = 'RGBA'; n.blend_type = mode
        self.put(n.inputs[0], f); self.put(n.inputs[6], a if hasattr(a, 'is_output') else (*a, 1)); self.put(n.inputs[7], b if hasattr(b, 'is_output') else (*b, 1)); return n.outputs[2]
    def split(self, v):
        n = self.g.nodes.new('ShaderNodeSeparateXYZ'); self.put(n.inputs[0], v); return n.outputs
    def join(self, x, y, z):
        n = self.g.nodes.new('ShaderNodeCombineXYZ')
        for s, v in zip(n.inputs, (x, y, z)): self.put(s, v)
        return n.outputs[0]


OUTS = (('Color', 'NodeSocketColor'), ('Roughness', 'NodeSocketFloat'), ('Height', 'NodeSocketFloat'))


def walnut():
    n = Net('Oiled walnut', OUTS); p = n.i.outputs[0]; x, y, z = n.split(p)
    m = n.math
    # growth rings round a heart well outside the needle, wandering slowly along its length
    drift = n.noise(n.vec('MULTIPLY', p, (1.2, 1.2, .35)), 1.0, 2)
    drift2 = n.noise(n.vec('ADD', n.vec('MULTIPLY', p, (1.2, 1.2, .35)), (7, 3, 1)), 1.0, 2)
    cx = m('ADD', m('ADD', x, .34), m('MULTIPLY', m('SUBTRACT', drift, .5), .34))
    cy = m('ADD', m('ADD', y, m('MULTIPLY', z, .03)), m('MULTIPLY', m('SUBTRACT', drift2, .5), .30))
    far = m('SQRT', m('ADD', m('MULTIPLY', cx, cx), m('MULTIPLY', cy, cy)))
    grain = n.noise(n.vec('MULTIPLY', p, (26, 26, .9)), 1.0, 4, .6)
    ring = m('FRACT', m('ADD', m('MULTIPLY', far, 12.5), m('MULTIPLY', m('SUBTRACT', grain, .5), .55)))
    # each ring darkens gently, then stops sharply
    late = m('MULTIPLY', m('POWER', ring, 2.2), m('SUBTRACT', 1., n.remap(ring, .93, 1.)))
    fine = n.noise(n.vec('MULTIPLY', p, (95, 95, 2.2)), 1.0, 3, .65)
    streak = n.noise(n.vec('MULTIPLY', p, (9, 9, .28)), 1.0, 2)
    # open pores: thin dark dashes, more of them early in each ring
    d, _ = n.cells(n.vec('MULTIPLY', p, (1, 1, .055)), 62)
    few = n.noise(n.vec('MULTIPLY', p, (30, 30, 1.6)), 1.0, 1)
    pore = m('MULTIPLY', m('SUBTRACT', 1., n.remap(d, .13, .27)), n.remap(m('SUBTRACT', few, m('MULTIPLY', ring, .16)), .40, .52))
    # rays: small pale flecks across the grain
    d2, _ = n.cells(n.vec('MULTIPLY', p, (1, 1, .22)), 34)
    fleck = m('MULTIPLY', m('SUBTRACT', 1., n.remap(d2, .05, .20)), .35)
    tone = m('ADD', m('ADD', m('MULTIPLY', late, .50), m('MULTIPLY', m('SUBTRACT', fine, .5), .75)), m('ADD', m('MULTIPLY', m('SUBTRACT', streak, .5), .9), .24), clamp=True)
    col = n.ramp(tone, [(0, (.430, .215, .092)), (.35, (.275, .122, .048)), (.7, (.135, .055, .022)), (1, (.055, .022, .010))])
    col = n.mix(fleck, col, (.50, .27, .125)); col = n.mix(m('MULTIPLY', pore, .82), col, (.022, .009, .005))
    n.put(n.o.inputs['Color'], col)
    n.put(n.o.inputs['Roughness'], m('ADD', m('ADD', .30, m('MULTIPLY', pore, .40)), m('MULTIPLY', fine, .22), clamp=True))
    n.put(n.o.inputs['Height'], m('SUBTRACT', m('ADD', .72, m('MULTIPLY', m('SUBTRACT', fine, .5), .38)), m('MULTIPLY', pore, .62), clamp=True))
    return n.g


def thickness(s):
    """The website's own needle profile (geometry.js)."""
    import numpy as np
    return np.where(s < .8, .045 + .135 * np.sin(np.pi / 2 * np.clip(s, 0, .8) / .8), .18)
