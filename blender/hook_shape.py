"""The crochet hook's shape: turned walnut, then carved. Shared by hook_maps.py and hook_render.py.

Places are x (sideways), z (the way the notch faces) and s (back from the tip), in stitch widths."""
import numpy as np

LONG = 9.1                      # tip to end
FERRULE = (2.60, 2.90)          # the brass band sits here
smooth = lambda t: (lambda c: c * c * (3 - 2 * c))(np.clip(t, 0, 1))
# how the length is shared out along the texture: most of it goes to the carved end
MAP_S, MAP_U = np.array([0, .8, 2.7, LONG]), np.array([0, .27, .50, 1.])


def radius(s):
    """How thick it was on the lathe, before carving."""
    nose = .138 * np.power(np.clip(1 - np.power(np.clip(1 - s / .23, 0, 1), 2.15), 0, 1), .54)
    neck = np.interp(s, [.23, .30, .50, .85, 2.3, 2.6], [.138, .136, .138, .150, .150, .158])
    # soft curve through the handle
    ks, kr = np.array([2.6, 2.9, 3.05, 3.45, 4.1, 5.0, 6.3, 7.6, 8.4, 9.1]), np.array([.17, .188, .215, .250, .262, .262, .232, .238, .252, .235])
    a = np.clip(np.searchsorted(ks, s, 'right') - 1, 0, len(ks) - 2); t = np.clip((s - ks[a]) / (ks[a + 1] - ks[a]), 0, 1); m = np.gradient(kr, ks); w = ks[a + 1] - ks[a]
    grip = kr[a] * (1 + 2 * t) * (1 - t) ** 2 + m[a] * w * t * (1 - t) ** 2 + kr[a + 1] * t * t * (3 - 2 * t) + m[a + 1] * w * t * t * (t - 1)
    grip = grip * np.sqrt(np.clip(1 - np.clip((s - (LONG - .26)) / .26, 0, 1) ** 2, 0, 1))
    for c in (3.02, 3.09): grip = grip - .012 * np.exp(-((s - c) / .012) ** 2)      # two turned grooves
    return np.where(s < .23, nose, np.where(s < 2.6, neck, grip))


def ceiling(s, x):
    """The carved faces: the notch, and the flat where the thumb rests."""
    down, up = smooth((s - .222) / .062), smooth((s - .405) / .40)
    notch = -.030 + .23 * (1 - down) + .23 * up + .9 * x * x * (1 - up)
    inn, out = smooth((s - 3.16) / .34), smooth((s - 4.35) / .55)
    return np.where(s < 2, notch, .168 + .12 * (1 - inn) + .12 * out + .55 * x * x)


def surface(s, a):
    """Places on the finished hook, for a grid of s and angle a (0 is +x, a quarter turn is the notch side)."""
    r = radius(s); floor = ceiling(s, 0 * s); mid = np.minimum(0, floor - .55 * r) * (s < 2); mid = np.maximum(mid, -.62 * r)
    # not quite even, the way a knife and sandpaper leave it
    r = r * (1 + .008 * np.sin(2 * a + 3.1 * s + .6) * np.sin(1.7 * s + .4) + .005 * np.sin(3 * a - 5.3 * s))
    lo, hi = np.zeros_like(r), 2 * r + 1e-9; k = np.where(s < 2, .024, .030)
    for _ in range(44):
        q = (lo + hi) / 2; x, z = q * np.cos(a), mid + q * np.sin(a); p, c = np.hypot(x, z) - r, z - ceiling(s, x)
        h = np.maximum(k - np.abs(p - c), 0) / k; out = np.maximum(p, c) + h * h * k / 4 > 0
        hi = np.where(out, q, hi); lo = np.where(out, lo, q)
    x, z = lo * np.cos(a), mid + lo * np.sin(a)
    lean = .38 * smooth((s - .10) / .14) * (1 - smooth((s - .285) / .15)) * (s < 1)      # the lip leans back over the notch
    return np.stack([x, z, s + lean * (z + .03) * (z > -.03)], -1)


def rows():
    t = np.linspace(0, 1, 23)[1:]
    return np.concatenate([[0.], .2 * (1 - np.cos(t * np.pi / 2)), np.linspace(.2, .30, 21)[1:], np.linspace(.30, .84, 37)[1:], np.linspace(.84, 2.56, 10)[1:],
        np.linspace(2.56, 2.98, 6)[1:], np.linspace(2.98, 3.13, 17)[1:], np.linspace(3.13, 4.9, 26)[1:], np.linspace(4.9, 8.8, 14)[1:], LONG - .30 * np.cos(np.linspace(0, 1, 13) * np.pi / 2)])
