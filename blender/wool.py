"""A wool yarn described fibre by fibre. Everything is measured in yarn radii.

Four plies wind round each other one way, and the fibres inside each ply wind the other
way, so on the surface the fibres end up lying almost along the yarn, as in real knitting wool.
"""
import numpy as np

PLIES = 4
RC, RP = .55, .47          # where a ply sits, and how thick it is
TWIST = 9.0                # length of one full turn of the plies
TILE = 2 * TWIST           # the pattern repeats after this length
TURNS = 5                  # turns of a fibre round its ply, the other way, in one tile


def wave(rng, n, s, low, high, tile=TILE):
    """Smooth noise about -1..1 for n fibres at places s (n, m), repeating every tile."""
    out = np.zeros_like(s)
    ks = np.unique(np.round(np.geomspace(low, high, 6)).astype(int))
    for k in ks:
        a = rng.normal(size=(n, 1)) / np.sqrt(len(ks)) * .9
        out += a * np.sin(2 * np.pi * k * s / tile + rng.uniform(0, 2 * np.pi, (n, 1)))
    return out


def plied(rng, per_ply, length, step=.09):
    """Fibres that stay in their ply. Returns places (n, m, 3) as along, x, y and a shade per fibre."""
    n, m = per_ply * PLIES, int(round(length / step)) + 1
    s = np.repeat(np.linspace(0, length, m)[None], n, 0)
    ply = np.repeat(np.arange(PLIES), per_ply)[:, None]
    # most fibres near the skin of the ply, since the ones deeper in are never seen
    rho = RP * np.sqrt(rng.uniform(.42, 1, (n, 1)))
    psi0 = rng.uniform(0, 2 * np.pi, (n, 1))
    # fibres gather in little locks: pull each angle towards one of a few centres
    locks = 13
    psi0 += .32 * np.sin(psi0 * locks + ply * 1.7) / locks * 2.2
    rho = rho * (1 + .05 * wave(rng, n, s, 1, 6)) + .012 * wave(rng, n, s, 16, 60)
    psi = psi0 - 2 * np.pi * TURNS * s / TILE + .16 * wave(rng, n, s, 1, 7) + .03 * wave(rng, n, s, 18, 60)
    phi = 2 * np.pi * (ply / PLIES + s / TWIST)
    # a ply is pressed flat a little where it meets its neighbours
    rad, tan = rho * np.cos(psi), rho * np.sin(psi) * .94
    x = (RC + rad) * np.cos(phi) - tan * np.sin(phi)
    y = (RC + rad) * np.sin(phi) + tan * np.cos(phi)
    lock = np.round((psi0 % (2 * np.pi)) / (2 * np.pi) * locks) + ply * locks
    shade = np.clip(.5 + .16 * rng.normal(size=(n, 1)) + .16 * np.sin(lock * 12.9898), 0, 1)
    return np.stack([s, x, y], -1), shade[:, 0]


def stray(rng, count, length, lift, reach, m=44, along=(0, 1)):
    """Loose fibres that leave the yarn: some arch over and tuck back in, some just end in the air."""
    t = np.linspace(0, 1, m)[None]
    s0 = rng.uniform(along[0] * length, along[1] * length, (count, 1))
    span = rng.uniform(.35, 1, (count, 1)) * reach * rng.choice([-1, 1], (count, 1), p=[.45, .55])
    th0, turn = rng.uniform(0, 2 * np.pi, (count, 1)), rng.normal(0, .8, (count, 1))
    top = lift * rng.gamma(1.6, .5, (count, 1))
    arch = np.sin(np.pi * np.minimum(t, 1)) ** .8
    free = (rng.uniform(size=(count, 1)) < .45)
    up = np.where(free, t ** 1.25, arch) * top
    curl = rng.uniform(0, 2 * np.pi, (count, 1))
    wob = np.sin(t * rng.uniform(3, 9, (count, 1)) + curl) * t * (1 - .4 * t)
    # wool is crimped: every loose fibre has its own small waves
    bend = lambda: .045 * np.sin(t * np.abs(span) * rng.uniform(7, 13, (count, 1)) + rng.uniform(0, 6.3, (count, 1))) * np.minimum(1, t * 5)
    big = lambda: .16 * np.sin(t * rng.uniform(2, 5, (count, 1)) + rng.uniform(0, 6.3, (count, 1))) * t
    r = .93 + up - .10 * (1 - np.minimum(1, t * 6)) - np.where(free, 0, .10 * np.maximum(0, t * 6 - 5))
    th = th0 + turn * t + .22 * wob * np.minimum(1, top * 4) + bend() + big()
    s = s0 + span * (t + .10 * wob * np.minimum(1, top * 3)) + bend()
    return np.stack([s, r * np.cos(th), r * np.sin(th)], -1), np.clip(rng.normal(.62, .14, count), 0, 1)


def add_fibres(name, groups, material):
    """groups: list of (places (n, m, 3), radius, shade (n,)). Makes one Blender hair object."""
    import bpy
    data = bpy.data.hair_curves.new(name)
    data.add_curves([m for p, _, _ in groups for m in [p.shape[1]] * p.shape[0]])
    pos = np.concatenate([p.reshape(-1, 3) for p, _, _ in groups]).astype(np.float32)
    data.attributes['position'].data.foreach_set('vector', pos.ravel())
    rad, tang = [], []
    for p, r, _ in groups:
        w = np.ones(p.shape[:2]) * r
        if p.shape[1] < 60:                       # loose fibres thin out to a point
            w *= np.clip(np.linspace(8, .6, p.shape[1]), 0, 1)[None]
        rad.append(w.ravel())
        d = np.gradient(p, axis=1); d = d * np.where(d[..., :1] < 0, -1, 1)      # always pointing along the yarn
        tang.append((d / np.maximum(np.linalg.norm(d, axis=-1, keepdims=True), 1e-9)).reshape(-1, 3))
    a = data.attributes.get('radius') or data.attributes.new('radius', 'FLOAT', 'POINT')
    a.data.foreach_set('value', np.concatenate(rad).astype(np.float32))
    a = data.attributes.new('lie', 'FLOAT_VECTOR', 'POINT')
    a.data.foreach_set('vector', np.concatenate(tang).astype(np.float32).ravel())
    a = data.attributes.new('shade', 'FLOAT', 'CURVE')
    a.data.foreach_set('value', np.concatenate([s for _, _, s in groups]).astype(np.float32))
    ob = bpy.data.objects.new(name, data)
    bpy.context.scene.collection.objects.link(ob)
    data.materials.append(material)
    return ob
