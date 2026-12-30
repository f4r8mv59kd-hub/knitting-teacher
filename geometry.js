// Where every needle and every bit of yarn is, for any moment of any lesson.
// Units: one stitch is 1 wide. x right, y up, z towards the knitter. Nothing here draws.
(function (root) {
const rY = .1, rN = .18, N = 7, R = 5, H = .52, ROW = .68, DZ = .16, A = .17, YT = -1.1, XW = 1.35, S0 = 1.15, LW = .8, TIP = .8;
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = a => Math.hypot(a[0], a[1], a[2]), norm = a => mul(a, 1 / (len(a) || 1));
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const num = (a, b, t) => a + (b - a) * t, clamp = t => t < 0 ? 0 : t > 1 ? 1 : t, ez = t => { t = clamp(t); return t * t * (3 - 2 * t); };
const seg = (u, a, b) => ez((u - a) / (b - a)), rad = d => d * Math.PI / 180;

// Smooth curve through keyframes [time, value, value...]
function track(u, ks, j) {
  if (u <= ks[0][0]) return ks[0][j]; const n = ks.length - 1; if (u >= ks[n][0]) return ks[n][j];
  let i = 0; while (u > ks[i + 1][0]) i++;
  const a = ks[i], b = ks[i + 1], d = b[0] - a[0], t = (u - a[0]) / d, slope = q => q <= 0 || q >= n ? [0, 0, 0] : mul(sub(ks[q + 1][j], ks[q - 1][j]), 1 / (ks[q + 1][0] - ks[q - 1][0]));
  const m = mul(slope(i), d), k = mul(slope(i + 1), d), t2 = t * t, t3 = t2 * t;
  return add(add(mul(a[j], 2 * t3 - 3 * t2 + 1), mul(m, t3 - 2 * t2 + t)), add(mul(b[j], 3 * t2 - 2 * t3), mul(k, t3 - t2)));
}
// Needles: T is the point, D runs from the knob to the point
const needle = (T, D, left) => { D = norm(D); const X = left ? D : mul(D, -1), U = norm(sub([0, 1, 0], mul(X, X[1]))); return { T, D, left: !!left, X, U, F: cross(X, U) }; };
const thick = s => s < 0 ? .04 : s < TIP ? num(.045, rN, Math.sin(Math.PI / 2 * s / TIP)) : rN;
const axis = (n, s) => sub(n.T, mul(n.D, s));
const at = (n, s, l) => add(axis(n, s), add(mul(n.X, l[0]), add(mul(n.U, l[1]), mul(n.F, l[2]))));
const around = (n, s, deg, extra = 0) => { const r = thick(s) + rY + extra, a = rad(deg); return at(n, s, [0, Math.sin(a) * r, Math.cos(a) * r]); };
const keyed = (u, ks, left) => needle(track(u, ks, 1), track(u, ks, 2), left);

// A loop sitting on a needle, control points 5 to 11
const HEAD = [[.2, -.28, .26], [.14, 0, .285], [.08, .2, .2], [0, .285, 0], [-.08, .2, -.2], [-.14, 0, -.285], [-.2, -.28, -.26]];
const TWO = 2 * Math.PI;
// One finished stitch, control point i of 0..16, right foot to left foot. lo / up: 1 knit, -1 purl (this stitch, the one above it)
function loop(x, gr, gl, y, i, lo, up, sideR, sideL) {
  const t = i * Math.PI / 8, q = t <= Math.PI ? t : TWO - t, w = ez((q / Math.PI - .3) / .4);
  let s = num(lo, up, w); if (i === 0) s = (lo + (sideR ?? lo)) / 2; if (i === 16) s = (lo + (sideL ?? lo)) / 2;
  let px = x + .5 - t / TWO - A * Math.sin(2 * t);
  if (i === 0) px = x + gr; if (i === 16) px = x - gl; if (i === 1) px += (gr - .5) * .4; if (i === 15) px -= (gl - .5) * .4;
  return [px, y + H * (1 - Math.cos(t)), -DZ * Math.cos(2 * t) * s];
}

function catmull(C, sub_) {
  const n = C.length, out = new Float32Array(((n - 1) * sub_ + 1) * 3); let o = 0;
  for (let i = 0; i < n - 1; i++) {
    const p0 = C[i ? i - 1 : 0], p1 = C[i], p2 = C[i + 1], p3 = C[i + 2 < n ? i + 2 : n - 1];
    const d1 = Math.max(Math.sqrt(len(sub(p1, p0))), .05), d2 = Math.max(Math.sqrt(len(sub(p2, p1))), .05), d3 = Math.max(Math.sqrt(len(sub(p3, p2))), .05);
    const m1 = [0, 0, 0], m2 = [0, 0, 0];
    for (let a = 0; a < 3; a++) {
      m1[a] = d2 * ((p1[a] - p0[a]) / d1 - (p2[a] - p0[a]) / (d1 + d2) + (p2[a] - p1[a]) / d2);
      m2[a] = d2 * ((p2[a] - p1[a]) / d2 - (p3[a] - p1[a]) / (d2 + d3) + (p3[a] - p2[a]) / d3);
    }
    for (let j = 0; j < sub_; j++) { const t = j / sub_, t2 = t * t, t3 = t2 * t, a = 2 * t3 - 3 * t2 + 1, b = t3 - 2 * t2 + t, c = 3 * t2 - 2 * t3, d = t3 - t2;
      for (let q = 0; q < 3; q++) out[o++] = a * p1[q] + b * m1[q] + c * p2[q] + d * m2[q]; }
  }
  for (let q = 0; q < 3; q++) out[o++] = C[n - 1][q];
  return out;
}

// Let yarn settle: it evens itself out, stays off the needles and off other yarn. Same input, same result.
function settle(parts, needles, rounds) {
  for (let r = 0; r < rounds; r++) {
    for (const { P, a, b, w } of parts) {
      let lx = P[a * 3 - 3], ly = P[a * 3 - 2], lz = P[a * 3 - 1];
      for (let i = a; i <= b; i++) { const o = i * 3, k = .45 * w, x = P[o], y = P[o + 1], z = P[o + 2];
        P[o] += ((lx + P[o + 3]) / 2 - x) * k; P[o + 1] += ((ly + P[o + 4]) / 2 - y) * k; P[o + 2] += ((lz + P[o + 5]) / 2 - z) * k; lx = x; ly = y; lz = z; }
      for (const n of needles) for (let i = a; i <= b; i++) {
        const o = i * 3, e = Math.min(1, (i - a + 1) / 4, (b - i + 1) / 4), dx = P[o] - n.T[0], dy = P[o + 1] - n.T[1], dz = P[o + 2] - n.T[2], s = -(dx * n.D[0] + dy * n.D[1] + dz * n.D[2]), c = Math.max(s, 0);
        const ex = dx + n.D[0] * c, ey = dy + n.D[1] * c, ez_ = dz + n.D[2] * c, d = Math.hypot(ex, ey, ez_) || 1e-6, need = thick(s) + rY;
        if (d < need) { const f = (need - d) / d * e; P[o] += ex * f; P[o + 1] += ey * f; P[o + 2] += ez_ * f; }
      }
    }
    if (parts.length > 1 && r > 3) { const p = parts[0], q = parts[1], need = 2 * rY;
      for (let i = p.a; i <= p.b; i++) for (let j = q.a; j <= q.b; j++) { const a = i * 3, b = j * 3, x = p.P[a] - q.P[b], y = p.P[a + 1] - q.P[b + 1], z = p.P[a + 2] - q.P[b + 2], d2 = x * x + y * y + z * z;
        if (d2 < need * need) { const d = Math.sqrt(d2) || 1e-6, f = (need - d) / d * .25; p.P[a] += x * f * p.w; p.P[a + 1] += y * f * p.w; p.P[a + 2] += z * f * p.w; q.P[b] -= x * f * q.w; q.P[b + 1] -= y * f * q.w; q.P[b + 2] -= z * f * q.w; } } }
  }
}

// The whole piece of knitting. o: X column places, L and Rn needles, k stitches already on the right (or cast off),
// sR place on the right needle, S 1 or -1, bound how many are cast off, old and fresh: the stitch being worked
function assemble(o) {
  const { X, L, Rn, k, sR, S, bound = 0 } = o, SUB = 5;
  const y0 = YT - (R - 1) * ROW, gapR = c => c ? (X[c - 1] - X[c]) / 2 : .5, gapL = c => c < N - 1 ? (X[c] - X[c + 1]) / 2 : .5;
  // how far each part of the fabric is pulled out of flat by the needles, easing off downwards
  const Vs = Array.from({ length: R + 1 }, () => []), flatHead = YT + ROW + LW;
  const onR = c => sub(axis(Rn, sR(c)), [X[c], flatHead, 0]);
  const under = c => add(onR(c), [0, -.04, -.12]); // the closed edge hangs just under the needle
  for (let c = 0; c < N; c++) Vs[R][c] = c < bound ? under(c) : c < k ? onR(c) : [0, 0, 0];
  if (o.drop) Vs[R][k - 2] = mix(Vs[R][k - 2], under(k - 2), o.drop);
  if (k < N) { const base = mul(Vs[R][k - 1], .35); Vs[R][k] = o.vk ? mix(base, onR(k), o.vk) : base; if (o.vk && k + 1 < N) Vs[R][k + 1] = mul(Vs[R][k], .35 * o.vk); }
  const blur = (v, c) => mul(add(add(mul(v[Math.max(c - 1, 0)], .25), mul(v[c], .5)), mul(v[Math.min(c + 1, N - 1)], .25)), .8);
  for (let r = R - 1; r >= 0; r--) for (let c = 0; c < N; c++) {
    let v = blur(Vs[r + 1], c);
    if (r === R - 1 && c >= k) { const s = (L.T[0] - X[c]) / L.D[0], live = mul(sub(axis(L, s), [X[c], 0, 0]), 1); if (c === k && o.pull) live[1] -= o.pull; v = c === k ? mix(live, v, o.free || 0) : live; }
    Vs[r][c] = v;
  }
  const field = p => {
    const l = Math.min(Math.max((p[1] - y0) / ROW, 0), R), r = Math.min(Math.floor(l), R - 1), f = l - r; let c = 0; while (c < N - 2 && p[0] < X[c + 1]) c++;
    const g = clamp((X[c] - p[0]) / (X[c] - X[c + 1])), v = mix(mix(Vs[r][c], Vs[r][c + 1], g), mix(Vs[r + 1][c], Vs[r + 1][c + 1], g), f); return add(p, v);
  };
  const flat = (c, r, i, up = S) => loop(X[c], gapR(c), gapL(c), y0 + r * ROW, i, S, up);
  const onNeedle = (c, r, n, s) => { const P = []; for (let i = 0; i <= 16; i++) P[i] = i >= 5 && i <= 11 ? at(n, s, HEAD[i - 5]) : field(flat(c, r, i));
    P[4] = mix(P[3], P[5], .5); P[12] = mix(P[13], P[11], .5); return P; };
  const worked = c => onNeedle(c, R, Rn, sR(c));
  const cast = c => { const P = [], a = X[c], b = c < N - 1 ? X[c + 1] : a - 1, y = y0 + R * ROW; for (let i = 0; i <= 16; i++) P[i] = field(flat(c, R, i));
    const Q = [[a + .1, .42, .13], [b + .5, .42, .27], [b + .12, .36, .33], [b - .25, .34, .24], [b - .37, .34, 0], [b - .25, .34, -.24], [b + .12, .36, -.33], [b + .5, .42, -.24], [a - .05, .42, -.06]];
    Q.forEach((q, i) => P[i + 4] = field([q[0], y + q[1], q[2]])); return P; };
  const strands = [], parts = [], g = { field, flat, onNeedle, worked, cast, gapL, gapR, X, yR: y0 + R * ROW };
  // earlier rows, one long piece of yarn going to and fro
  let C = [], mark = 0; const saved = [];
  for (let r = 0; r < R; r++) { let row = [];
    for (let c = 0; c < N; c++) { let P;
      if (r < R - 1 || c < k) P = Array.from({ length: 17 }, (_, i) => field(flat(c, r, i)));
      else P = onNeedle(c, r, L, (L.T[0] - X[c]) / L.D[0]);
      if (r === R - 1 && c === k && o.old) { P = o.old(P, g); mark = row.length; }
      if (c === k && o.ladder) P = o.ladder(P, r, g);
      row.push(...(c < N - 1 ? P.slice(0, 16) : P)); }
    if ((R - 1 - r) % 2 === 0) { if (r === R - 1) mark = row.length - 1 - mark; row.reverse(); if (r === R - 1) mark += C.length; }
    if (o.ladder && r) { const a = C.length + ((R - 1 - r) % 2 ? 16 * k : 16 * (N - 1 - k)); saved.push([a * SUB, (a + 16) * SUB]); }
    C.push(...row); }
  const old = catmull(C, SUB); if (o.old && o.oldW > 0) parts.push({ P: old, a: (mark - 13) * SUB, b: (mark - 3) * SUB, w: o.oldW });
  // joins: rings where one stitch ends and the next begins. loose: the stretch of yarn that is still moving through your hand
  const joins = []; for (let r = 0; r < R; r++) for (let c = 0; c <= N; c++) joins.push((r * (16 * N + 1) + 16 * c) * SUB);
  strands.push({ P: old, kind: 'old', joins, mark: o.ladder ? saved : o.old ? [(mark - 16) * SUB, mark * SUB] : null });
  // the row being made
  C = [field(flat(0, R - 1, 0)), ]; let first = 0;
  for (let c = 0; c < k; c++) C.push(...(c < bound ? cast(c) : (o.lift && c === o.lift.c) ? o.lift.fn(worked(c), g) : worked(c)).slice(0, 16));
  if (o.lift) first = 1 + 16 * o.lift.c;
  const start = C.length, J = field([X[k - 1] - (k < N ? gapL(k - 1) : .5), g.yR, -DZ * S]);
  const fresh = o.fresh(J, g); C.push(J, ...fresh.pts, ...fresh.tail);
  const nu = catmull(C, SUB); if (fresh.w > 0) parts.push({ P: nu, a: (start + 1) * SUB, b: (start + fresh.pts.length - 1) * SUB, w: fresh.w });
  if (o.lift) parts.push({ P: nu, a: (first + 3) * SUB, b: (first + 13) * SUB, w: o.lift.w });
  strands.push({ P: nu, kind: 'new', joins: Array.from({ length: k + 1 }, (_, c) => (1 + 16 * c) * SUB), loose: [start * SUB, (start + 16) * SUB], mark: o.lift ? [first * SUB, (first + 16) * SUB] : [start * SUB, (start + 16) * SUB] });
  settle(parts, [L, Rn], 14);
  return { L, Rn, strands, g, fresh, sub: SUB, start };
}

const LREST = needle([1.15, 0, 0], [1, 0, 0], true);
const KNIT = (() => { const D = norm([-.78, .38, -.5]), H0 = [0, -.8, .3], T1 = add(H0, mul(D, 2.25)), T0 = [.75, .05, .6], D0 = norm([-.97, .17, -.17]), T3 = [-.3, .12, .85], D3 = norm([-.93, .3, -.2]);
  return { S: 1, T0, D0, H0, D, cs: .7,
    keys: [
      [[0, T0, D0], [.36, [.25, -.72, .92], D], [.55, H0, D], [1, T1, D]],
      [[0, T1, D], [1, T1, D]],
      [[0, T1, D], [.5, add(H0, mul(D, .1)), D], [.68, [.12, -.62, .82], norm([-.86, .34, -.35])], [1, T3, D3]],
      [[0, T3, D3], [.5, [1.1, .3, .95], D3], [1, T0, D0]]],
    sF: [[S0, 3.3], [3.3, 3.3], [3.3, 1.75], [1.75, S0 + 1]],
    open: [[.3, -.86, 0], [.34, -.42, .2], [.28, 0, .3], [.14, .22, .2], [0, .29, 0], [-.14, .22, -.2], [-.24, -.02, -.29], [-.3, -.33, 0], [-.36, -.68, .4]], open13: [-.3, -1.0, .2],
    ease: [[.32, -.8, .0], [.32, -.42, .2], [.24, 0, .3], [.12, .22, .2], [0, .29, 0], [-.12, .22, -.2], [-.22, -.02, -.29], [-.3, -.4, -.22], [-.33, -.8, 0]],
    phi: [225, 480], phi2: [330, 570], HR: [.1, -.8, .02], HL: [-.1, -.8, .02], BR: [.2, -.86, -.24], BL: [-.12, -.82, -.28],
    pass: (T, D) => 1 - ez((dot(sub(T, [0, -.8, .3]), norm([-.78, .38, -.5])) - .3) / .7),
    G: [[0, [1.7, -.75, -1.5]], [.22, [-.7, -.9, -1.9]], [.42, [-2.5, -.25, -1.5]], [.62, [-2.0, 1.25, -.5]], [.8, [-.2, 1.35, -.3]], [1, [1.9, .2, -1.5]]],
    G2: [[0, [1.9, .2, -1.5]], [.6, [1.5, -.5, -1.5]], [1, [1.6, -.7, -1.5]]],
    tail: [[2.7, -1.7, -2.1], [3.6, -2.9, -2.3], [4.3, -3.3, -2.3]] }; })();
const PURL = (() => { const D = norm([-.82, .5, .28]), H0 = [0, -.05, .42], T1 = add(H0, mul(D, 1.65)), T0 = [.95, -.5, .3], D0 = norm([-.97, .2, -.08]), T3 = [-.3, .1, -.8], D3 = norm([-.92, .36, .1]);
  return { S: -1, T0, D0, H0, D, cs: .65,
    keys: [
      [[0, T0, D0], [.3, [.7, -.5, .22], norm([-.88, .42, .14])], [.5, [.2, -.2, .36], D], [1, T1, D]],
      [[0, T1, D], [1, T1, D]],
      [[0, T1, D], [.45, [.45, -.42, .22], D], [.7, [.42, -.62, -.5], norm([-.88, .42, .1])], [1, T3, D3]],
      [[0, T3, D3], [.5, [1.2, .15, -.7], D3], [.75, [1.55, -.3, -.15], D0], [1, T0, D0]]],
    sF: [[S0, 2.7], [2.7, 2.7], [2.7, 1.75], [1.75, S0 + 1]],
    open: [[.26, -.76, .36], [.28, -.36, .64], [.22, .05, .74], [.12, .32, .55], [0, .36, .15], [-.08, .24, -.16], [-.15, 0, -.285], [-.2, -.36, -.22], [-.24, -.74, 0]], open13: [-.2, -.98, .05],
    ease: [[.32, -.78, .12], [.32, -.42, .24], [.24, 0, .3], [.12, .22, .2], [0, .29, 0], [-.12, .22, -.2], [-.22, -.02, -.29], [-.3, -.4, -.22], [-.33, -.8, -.05]],
    phi: [-20, 285], phi2: [-30, 210], HR: [.1, -.68, .02], HL: [-.1, -.68, .02], BR: [.16, -.86, .3], BL: [-.12, -.84, .34],
    pass: (T, D) => ez((T[0] - D[0] * .65 + .25) / .8),
    G: [[0, [1.7, -1.1, 1.6]], [.2, [.3, .6, 2.1]], [.4, [-.7, 1.9, 1.1]], [.6, [-1.9, 1.3, -.1]], [.78, [-1.9, -.4, .9]], [1, [1.3, -1.25, 1.9]]],
    G2: [[0, [1.3, -1.25, 1.9]], [.6, [1.5, -1.2, 1.7]], [1, [1.6, -1.1, 1.6]]],
    tail: [[2.5, -2.0, 1.9], [3.3, -3.1, 1.8], [3.9, -3.3, 1.7]] }; })();

// more places along a long, loose run of yarn, so its twist can be drawn
const fine = (from, C) => { const P = catmull([from, ...C], 4), out = []; for (let i = 3; i < P.length; i += 3) out.push([P[i], P[i + 1], P[i + 2]]); return out; };
// a little slack between two points
const hang = (a, b, w) => [.15, .35, .55, .78].map(t => { const p = mix(a, b, t); p[1] -= .5 * t * (1 - t) * w; return p; });
// the ball rolls aside as the finished side grows, so it never sits behind the fabric
const away = (k, bound) => (k - 2) * 1.05 + (bound ? .6 : 0), shift = (T, d) => T.map((p, i) => [p[0] + d * (i + 1) / T.length, p[1], p[2]]);
function stitch(M, k, step, u, bound = 0, extra = null) {
  const e1 = step === 3 ? seg(u, 0, .6) : 0, e2 = step === 3 ? seg(u, .35, .95) : 0, X = [];
  for (let c = 0; c < N; c++) X[c] = c < k ? XW + k - 1 - c + e1 : c === k ? XW * e1 : -(c - k) + e2;
  const Rn = keyed(u, M.keys[step]), f = M.sF[step], sf = num(f[0], f[1], step === 3 ? seg(u, 0, 1) : step === 2 ? seg(u, .1, .8) : seg(u, .2, 1)), fin = step === 3 ? seg(u, .3, 1) : 0;
  const cs = num(M.cs, S0, fin), sR = c => c === k ? cs : sf + k - 1 - c, set = step === 3 ? seg(u, .48, .95) : 0;
  const mid = step === 0 ? seg(u, .1, .62) : 1, relaxOpen = step < 2 ? 0 : step === 2 ? seg(u, .45, .9) : 1;
  const old = (P, g) => { const Q = P.slice(), off = [X[k], 0, 0];
    for (let i = 4; i <= 12; i++) { const t = add(mix(M.open[i - 4], M.ease[i - 4], relaxOpen), off); Q[i] = mix(mix(P[i], t, mid), g.field(g.flat(k, R - 1, i)), set); }
    Q[13] = mix(P[13], add(M.open13, off), mid * (1 - relaxOpen)); return Q; };
  const fresh = (J, g) => {
    const G = track(step === 1 ? u : step === 0 ? 0 : step === 2 ? 1 : u, step === 3 ? M.G2 : M.G, 1), pts = [];
    // the loose yarn follows the hand round the outside of the needle tip
    const trail = mix(G, M.tail[0], .4); if (step === 1 && M.S < 0) { const w = Math.sin(Math.PI * u); trail[1] += .3 * w; trail[2] += 1.5 * w; trail[0] -= .6 * w; }
    const line = i => { const t = i / 17, p = mix(J, G, t); p[1] -= .5 * t * (1 - t); p[2] -= M.S * 1.1 * t * (1 - t) * (1 - t); return p; };
    if (step === 0) for (let i = 1; i <= 16; i++) pts.push(line(i));
    else {
      const off = [X[k], 0, 0], grow = step === 1 ? seg(u, .12, .95) : 1, hold = step === 1 ? seg(u, 0, .3) : 1, turn = step < 2 ? 0 : step === 2 ? seg(u, .25, .95) : 1;
      const a = num(M.phi[0], M.phi2[0], turn), b = num(num(M.phi[0], M.phi[1], grow), M.phi2[1], turn), pass = step < 2 ? 0 : step === 3 ? 1 : u > .55 ? 1 : M.pass(Rn.T, Rn.D);
      const con = i => around(Rn, cs - (i - 8) * .035, num(a, b, clamp((i - 4) / 8)), step === 1 ? .12 * (1 - grow) : 0), Q = [];
      for (let i = 4; i <= 12; i++) Q[i] = con(i);
      if (pass > 0) { Q[4] = mix(Q[4], add(M.HR, off), pass); Q[12] = mix(Q[12], add(M.HL, off), pass); }
      for (let i = 1; i <= 3; i++) { const q = mix(J, Q[4], i / 4); q[2] -= M.S * [0, .22, .28, .18][i]; Q[i] = mix(q, mix(J, add(M.BR, off), i / 3), pass); }
      for (let i = 13; i <= 16; i++) Q[i] = mix(mix(Q[12], G, (i - 12) / 5), i === 13 ? add(M.BL, off) : mix(add(M.BL, off), G, (i - 13) / 4), pass);
      if (hold < 1) for (let i = 1; i <= 16; i++) Q[i] = mix(line(i), Q[i], hold);
      if (fin > 0) { const W = g.worked(k), G0 = track(1, M.G2, 1); for (let i = 1; i <= 16; i++) Q[i] = mix(Q[i], W[i], fin); }
      for (let i = 1; i <= 16; i++) pts.push(Q[i]);
    }
    return { pts, tail: fine(pts[15], [...hang(pts[15], G, fin), G, trail, ...shift(M.tail, away(k + e1, bound))]), w: 1 - fin, G };
  };
  const o = { X, L: LREST, Rn, k, sR, S: M.S, bound, old, oldW: Math.min(mid, 1 - set), fresh, pull: .15 * mid * (1 - set), vk: fin, free: set, ...extra };
  const r = assemble(o); r.handle = step === 1 ? r.fresh.G : Rn.T; r.at = { k, X }; r.ballX = away(k + e1, bound); return r;
}

// Casting off: with two on the right needle, lift the first over the second
const BO = (() => { const Tb = [.55, .3, -.25], Db = norm([-.96, .25, -.1]);
  return { right: [[0, KNIT.T0, KNIT.D0], [1, Tb, Db]], back: [[0, Tb, Db], [1, KNIT.T0, KNIT.D0]],
    left: [
      [[0, [1.15, 0, 0], [1, 0, 0]], [.16, [.75, -.05, .5], [.99, -.05, 0]], [.4, [1.1, -.12, 1.0], [.98, -.1, -.08]], [.68, [1.72, -.2, .56], [.98, -.03, -.16]], [1, [2.45, -.1, .27], [.995, 0, -.08]]],
      [[0, [2.45, -.1, .27], [.995, 0, -.08]], [.35, [2.35, .8, .3], [.93, .36, -.02]], [.65, [1.55, 1.12, .2], [.87, .48, 0]], [1, [.72, .85, .1], [.83, .55, 0]]],
      [[0, [.72, .85, .1], [.83, .55, 0]], [.35, [.25, .62, .15], [.88, .45, 0]], [1, [1.15, 0, 0], [1, 0, 0]]]],
    open: [[.1, -.75, .3], [.15, -.4, .58], [.1, -.05, .62], [.05, .25, .45], [0, .3, .1], [-.05, .2, -.25], [-.1, -.05, -.4], [-.12, -.4, -.35], [-.05, -.75, -.15]] }; })();
function castOff(k, step, u) {
  if (step === 0) { const t = Math.min(u * 4, 3.9999), s = Math.floor(t); return Object.assign(stitch(KNIT, k, s, t - s, k - 1), { sub4: s }); }
  const K = k + 1, i = step - 1, e = step === 1 ? seg(u, 0, .8) : step === 2 ? 1 : 1 - seg(u, .35, 1), done = step === 3 ? seg(u, .1, .8) : 0, X = [];
  const L = keyed(u, BO.left[i], true), back = .55 * e;
  for (let c = 0; c < N; c++) X[c] = c < K ? XW + K - 1 - c : -(c - K) - back;
  const Rn = step === 1 ? keyed(seg(u, 0, .75), BO.right) : step === 2 ? keyed(1, BO.right) : keyed(seg(u, .35, 1), BO.back);
  const sB = num(S0, .8, e), sA = step === 3 ? num(1.5, S0 + 1, 1 - e) : num(S0 + 1, 1.5, e), sR = c => c === k ? sB : sA + k - 1 - c;
  const inn = step === 1 ? seg(u, .3, 1) : 1, carry = step === 1 ? 0 : step === 2 ? seg(u, 0, .4) : 1;
  const fn = (W, g) => { const Q = W.slice(), a = axis(Rn, sA), foot = g.field([X[k - 1], g.yR + .3, 0]);
    let C = at(L, .4, [-.2, .2, 0]); if (step === 3) C = track(u, [[0, C], [.3, [.2, .25, -.05]], [.55, [.45, -.25, -.1]], [.8, g.field([X[k] - .37, g.yR + .34, 0])]], 1);
    const mids = step === 3 ? seg(u, .2, .8) : 0, F = g.cast(k - 1);
    for (let j = 4; j <= 12; j++) { const open = add(a, BO.open[j - 4]), q = Math.abs(j - 8), side = j < 8 ? 1 : -1;
      const t = [0, .06, .3, .58, .82][q], z = [0, .24, .36, .34, .16][q], ring = mix(C, foot, t); ring[2] += side * z; if (q === 1) ring[1] += .02;
      Q[j] = mix(mix(mix(W[j], open, inn), ring, carry), F[j], mids); }
    if (done > 0) for (let j = 0; j <= 16; j++) if (j < 4 || j > 12) Q[j] = mix(Q[j], F[j], done);
    return Q; };
  const settledBound = step === 3 && u >= .999 ? k : k - 1;
  const fresh = (J, g) => { const G = track(1, KNIT.G2, 1), pts = []; for (let j = 1; j <= 16; j++) { const t = j / 17, p = mix(J, G, t); p[1] -= .5 * t * (1 - t); p[2] -= 1.1 * t * (1 - t) * (1 - t); pts.push(p); } return { pts, tail: fine(pts[15], [...hang(pts[15], G, 0), G, mix(G, KNIT.tail[0], .4), ...shift(KNIT.tail, away(k + 1, k - 1))]), w: .4, G }; };
  const r = assemble({ X, L, Rn, k: K, sR, S: 1, bound: k - 1, fresh, drop: done, lift: { c: k - 1, fn, w: Math.max(0, Math.min(inn, 1 - mids_(step, u))) } });
  r.handle = L.T; r.at = { k, X }; r.ballX = away(k + 1, k - 1); return r;
}
const mids_ = (step, u) => step === 3 ? seg(u, .2, .8) : 0;

// Casting on with thumb loops: k loops already on, one being made
const CO = { T: [-.55, .1, 0], D: norm([-1, .1, 0]), gap: .62, cen: [-1.75, -1.15, .6], r: .8, from: -28, to: 388, lead: 14, slack: [-1.15, -1.75, .75], under: 2 * rY + .01 };
function castOn(k, step, u) {
  const n = needle(CO.T, CO.D), slide = step === 2 ? seg(u, .25, 1) : 0, C = [], tight = rN + rY + .01;
  // a place on a loop, by angle: in from the needle side, under, up, over, down, and across the front of its own start
  const place = (cen, X, U, F, x, r, deg) => add(cen, add(mul(X, x), add(mul(U, -Math.cos(rad(deg)) * r), mul(F, Math.sin(rad(deg)) * r))));
  // The crossing that holds the loop: the start comes in underneath the end, then the end comes forward and passes in front of the start.
  // under is how far each steps out to clear the other, so the two never touch
  const spot = (cen, X, U, F, r, spread, deg, under = 0) => place(cen, X, U, F, ((deg - CO.from) / (CO.to - CO.from) - .5) * spread, r + under * (1 - seg(deg, -5, 35) + seg(deg, 365, 392)), deg);
  const coil = (cen, X, U, F, r, spread, end, under) => Array.from({ length: 17 }, (_, i) => spot(cen, X, U, F, r, spread, num(CO.from, end, i / 16), under));
  // on the needle: the end goes left across the front of its own start, then back underneath the end of the next loop
  const onN = (c, x, r, deg) => place(axis(n, 1.25 + (k - 1 - c + slide) * CO.gap), n.X, n.U, n.F, x, r, deg), over = c => onN(c, -.13, tight + CO.under, 42);
  const tuck = c => [onN(c, -.27, tight + CO.under, 15), onN(c, -.4, tight + CO.under, -12), onN(c, -.54, tight + CO.under, -30)];
  const lead = (a, b, n = 4) => Array.from({ length: n - 1 }, (_, i) => (i + 1) / n).map(t => { const p = mix(a, b, t); p[1] -= .45 * t * (1 - t) * Math.max(0, len(sub(a, b)) - .8); return p; });
  // slip knot, tail and the loops already made
  const kx = add(axis(n, 1.25 + (k - 1 + slide) * CO.gap), [.02, -.5, 0]);
  C.push(add(kx, [.55, -1.7, .1]), add(kx, [.42, -1.2, .02]), add(kx, [.2, -.6, .05]));
  for (let i = 0; i <= 14; i++) { const t = .35 + i / 14 * 5.4; C.push(add(kx, [(Math.sin(t) + 1.6 * Math.sin(2 * t)) * .085, (Math.cos(t) - 1.6 * Math.cos(2 * t)) * .085, -Math.sin(3 * t) * .11])); }
  for (let c = 0; c < k; c++) { const P = coil(axis(n, 1.25 + (k - 1 - c + slide) * CO.gap), n.X, n.U, n.F, tight, .22, CO.to, CO.under); if (c) C.push(...tuck(c - 1)); C.push(...P, over(c)); }
  // the new one: drawn as a big ring facing you, turned to face the tip, slipped on, then pulled small
  const on = step === 0 ? 0 : step === 1 ? u : 1, snug = step === 2 ? seg(u, .1, .85) : 0, yaw = seg(on, 0, .45) * Math.PI / 2;
  const X = mix([Math.sin(yaw), 0, Math.cos(yaw)], n.X, snug), F = mix([-Math.cos(yaw), 0, Math.sin(yaw)], n.F, snug), U = mix([0, 1, 0], n.U, snug);
  const r = num(CO.r, tight, snug), under = CO.under * seg(on, 0, .3), hung = s => sub(axis(n, s), [0, r - tight, 0]);
  const cen = step === 0 ? CO.cen : step === 1 ? track(u, [[0, CO.cen], [.42, [-1.6, -.1, .1]], [.6, [-1.15, -.05, 0]], [1, hung(1.25 - CO.gap)]], 1) : hung(1.25 - CO.gap + slide * CO.gap);
  const spread = num(.5, .22, step === 0 ? 0 : step === 1 ? seg(u, .3, 1) * .6 : .6 + .4 * snug), end = step === 0 ? num(CO.from, CO.to, u) : CO.to;
  const ringAt = deg => spot(CO.cen, [0, 0, 1], [0, 1, 0], [-1, 0, 0], CO.r, .5, deg), rest = ringAt(CO.from + CO.lead);
  const G = step === 0 ? ringAt(end + CO.lead) : step === 1 ? mix(ringAt(CO.to + CO.lead), CO.slack, seg(u, .1, 1)) : mix(CO.slack, rest, seg(u, 0, .95));
  const P = coil(cen, X, U, F, r, spread, end, under), last = P[P.length - 1], T = tuck(k - 1), turned = yaw / Math.PI * 2, via = place(cen, X, U, F, num(num(-.25, .3, turned), CO.gap - .54, snug * snug), r + num(.26, CO.under, snug), num(-58, num(-32, -30, snug), turned)), come = [...lead(C[C.length - 1], via, 3), via]; C.push(...come.map((p, i) => i < 2 ? mix(p, T[i], seg(snug, .5, 1)) : p)); const a0 = C.length * 5, a1 = a0 + (P.length - 1) * 5; C.push(...P);
  const out = mix(mix(last, G, .1), place(cen, X, U, F, -.13, r + under, 42), snug); C.push(out);
  C.push(...fine(out, [...hang(out, G, step === 0 ? 0 : .5), G, [-.75, -2.75, 1.3], [.4, -3.25, 1.6], [1.8, -3.35, 1.7]]));
  const S = catmull(C, 5); settle([{ P: S, a: a0 - 14, b: a1 + 2, w: .35 }], [n], 8);
  return { L: null, Rn: n, strands: [{ P: S, kind: 'new', joins: [], loose: [a0 - 2, a1 + 2], mark: [a0 - 2, a1 + 2], fade: step === 2 ? seg(u, .5, 1) : step === 0 ? 1 - seg(u, 0, .08) : 0 }], handle: step === 1 ? add(cen, mul(U, r)) : G, fresh: { G }, at: { k } };
}

// Casting on by knitting: k loops already on the left needle, one more knitted out of the last and hung beside it.
// SET is one finished loop, from the yarn behind the loop before it, out through that loop, across the front of it, round the
// needle (under, up behind, over, down) and back the same way. Worked out by letting a row of them settle against the needle.
const KO = (() => { const D = norm([-.6, .34, -.72]), H0 = [0, -.8, .3], T1 = add(H0, mul(D, 2.1)), T0 = [.75, .05, .6], D0 = norm([-.97, .17, -.17]), T3 = [1.5, .05, 1.1], D3 = norm([-.93, .3, -.2]), DB = norm([-.5, .8, -.1]), TB = [.42, .63, .38], far = [1.1, 0, 0], T4 = [1.75, -1.15, 1.0];
  return { gap: .8, cs: .6, D, H0, phi: [285, 480], phi2: [330, 570],
    keys: [
      [[0, T0, D0], [.36, [.25, -.72, .92], D], [.55, H0, D], [1, T1, D]],
      [[0, T1, D], [1, T1, D]],
      [[0, T1, D], [.45, add(H0, mul(D, .1)), D], [.6, [.2, -.62, .82], norm([-.86, .34, -.35])], [1, T3, D3]],
      [[0, T3, D3], [.32, add(TB, far), DB], [.62, TB, DB], [1, T4, DB]],
      [[0, T4, DB], [.45, [1.9, -.7, 1.1], norm([-.8, .5, -.12])], [1, T0, D0]]],
    G: [[[0, [1.7, -.75, -1.5]], [1, [1.7, -.75, -1.5]]],
      [[0, [1.7, -.75, -1.5]], [.22, [-.7, -.9, -1.9]], [.42, [-2.5, -.25, -1.5]], [.62, [-2.0, 1.25, -.5]], [.8, [-.2, 1.35, -.3]], [1, [1.9, .2, -1.5]]],
      [[0, [1.9, .2, -1.5]], [1, [1.9, -.1, -1.5]]],
      [[0, [1.9, -.1, -1.5]], [1, [1.0, -.95, -1.1]]],
      [[0, [1.0, -.95, -1.1]], [.8, [2.3, -.55, -1.5]], [1, [1.7, -.75, -1.5]]]],
    SET: [[-1.143, -.448, -.343], [-.951, -.498, -.33], [-.83, -.511, -.192], [-.863, -.475, .019], [-1.033, -.365, .195], [-1.105, -.206, .373], [-.975, -.223, .552], [-.738, -.378, .528], [-.48, -.51, .34], [-.303, -.532, .057], [-.163, -.35, -.162], [-.066, -.084, -.272], [-.021, .175, -.225], [0, .285, .005], [.022, .165, .233], [.058, -.108, .304], [-.121, -.329, .384], [-.391, -.351, .486], [-.641, -.203, .527], [-.842, -.091, .483], [-.943, -.107, .313], [-.863, -.248, .141], [-.712, -.316, -.067], [-.535, -.374, -.248], [-.343, -.448, -.343]],
    // the last loop, opened by the right needle. Places not listed stay as they are
    OPEN: { 7: [-.64, -.6, .42], 8: [-.42, -.82, .2], 9: [-.33, -.42, .0], 10: [-.27, -.1, -.26], 11: [-.2, .14, -.25], 12: [-.1, .26, -.13], 13: [.02, .29, .02], 14: [.14, .22, .2], 15: [.28, 0, .3], 16: [.37, -.42, .22], 17: [.32, -.86, .1], 18: [.0, -1.18, .3], 19: [-.68, -.26, .62], 22: [-.73, -.3, -.12], 23: [-.63, -.74, -.1], 24: [-.38, -1.04, -.48] },
    // the new loop, places 9 to 17: held open round both needles, then hanging loose on the left one
    BOTH: [[.5, -.45, .72], [.95, -.42, .7], [1.15, -.4, .3], [1.02, -.2, -.25], [.85, .2, -.28], [.66, .37, 0], [.42, .2, .33], [.28, -.1, .48], [.12, -.35, .5]],
    HUNG: [[.3, -.62, .6], [.6, -.64, .35], [.85, -.5, -.1], [.9, -.1, -.42], [.85, .28, -.28], [.8, .38, .05], [.7, .2, .4], [.55, -.15, .55], [.3, -.4, .6]],
    far, inn: [0, -.92, .02], out: [0, -.7, .02],
    tail: [[2.6, -1.6, -1.9], [3.4, -2.6, -2.1], [4.1, -3.1, -2.1]] }; })();
function knitOn(k, step, u) {
  const M = KO, g = M.gap, SUB = 5, C = [], joins = [], snug = step === 4 ? seg(u, .05, .72) : 0, slide = step === 4 ? g * seg(u, .4, .95) : 0, off = x => p => [p[0] + x - slide, p[1], p[2]];
  const L = LREST, Rn = keyed(u, M.keys[step]), G = track(u, M.G[step], 1), wide = step === 0 ? seg(u, .1, .62) : 1 - snug;
  // the slip knot, its tail, and the loop that comes out of it
  const x0 = off(-(k - 1) * g); C.push(...[[.5, -2.0, .1], [.4, -1.55, .02], [.18, -1.0, .05]].map(x0));
  for (let i = 0; i <= 14; i++) { const t = .35 + i / 14 * 5.4; C.push(x0([(Math.sin(t) + 1.6 * Math.sin(2 * t)) * .085, -.88 + (Math.cos(t) - 1.6 * Math.cos(2 * t)) * .085, -Math.sin(3 * t) * .11])); }
  C.push(...[[-.3, -.72, .04], [-.2, -.4, -.14], [-.05, -.04, -.29], [0, .2, -.2], [0, .285, 0], [0, .2, .2], [.02, 0, .29], [.03, -.3, .27], [.03, -.62, .16], [.02, -.9, .2], [-.1, -1.08, 0], [-.3, -.8, -.26]].map(x0));
  let last = 0; for (let c = 1; c < k; c++) { joins.push(C.length * SUB); last = C.length; const open = c === k - 1 ? wide : 0; C.push(...M.SET.map((p, i) => M.OPEN[i] && open ? mix(p, M.OPEN[i], open) : p).map(off(-(k - 1 - c) * g))); }
  joins.push((C.length - 1) * SUB); const J = C.pop(), start = C.length, Q = [J];
  const line = i => { const t = i / 25, p = mix(J, G, t); p[1] -= .5 * t * (1 - t); return p; };
  if (step === 0) for (let i = 1; i <= 24; i++) Q[i] = line(i);
  else {
    const grow = step === 1 ? seg(u, .12, .95) : 1, hold = step === 1 ? seg(u, 0, .3) : 1, turn = step < 2 ? 0 : step === 2 ? seg(u, .25, .9) : 1;
    const a = num(M.phi[0], M.phi2[0], turn), b = num(num(M.phi[0], M.phi[1], grow), M.phi2[1], turn), pass = step < 2 ? 0 : step > 2 || u > .5 ? 1 : 1 - ez((dot(sub(Rn.T, M.H0), M.D) - .3) / .7);
    const reach = step === 3 ? seg(u, 0, .32) : +(step > 3), hung = step === 3 ? seg(u, .62, .95) : +(step > 3), shift = mul(M.far, step === 3 ? 1 - seg(u, .32, .62) : 0);
    for (let i = 9; i <= 17; i++) { const q = around(Rn, M.cs - (i - 13) * .035, num(a, b, (i - 9) / 8), step === 1 ? .12 * (1 - grow) : 0); Q[i] = reach ? mix(q, mix(add(M.BOTH[i - 9], shift), M.HUNG[i - 9], hung), reach) : q; }
    const leg = (A, B, n) => Array.from({ length: n }, (_, i) => { const t = (i + 1) / (n + 1), p = mix(A, B, t); p[1] -= .25 * t * (1 - t) * pass; p[2] += .5 * t * (1 - t) * pass; return p; });
    leg(M.inn, Q[9], 5).forEach((p, i) => Q[4 + i] = mix(mix(J, Q[9], (4 + i) / 9), p, pass));
    leg(Q[17], M.out, 3).forEach((p, i) => Q[18 + i] = mix(mix(Q[17], G, (i + 1) / 9), p, pass));
    [[-.2, -1.08, -.42], [-.04, -1.02, -.22], M.inn].forEach((p, i) => Q[1 + i] = mix(mix(J, Q[9], (1 + i) / 9), p, pass));
    [M.out, [.06, -.72, -.22]].forEach((p, i) => Q[21 + i] = mix(mix(Q[17], G, (4 + i) / 9), p, pass));
    for (let i = 23; i <= 24; i++) Q[i] = mix(mix(Q[17], G, (i - 17) / 9), mix([.06, -.72, -.22], G, (i - 22) / 5), pass);
    if (hold < 1) for (let i = 1; i <= 24; i++) Q[i] = mix(line(i), Q[i], hold);
    if (step === 4) { const W = M.SET.map(off(g)); for (let i = 1; i <= 24; i++) Q[i] = mix(off(0)(Q[i]), W[i], snug); }
  }
  C.push(...Q); const end = Q[24], sag = step === 4 ? snug : 0;
  C.push(...fine(end, [...(step === 0 ? [] : hang(end, G, sag)), G, mix(G, M.tail[0], .4), ...M.tail]));
  const P = catmull(C, SUB), w = step === 4 ? 1 - snug : 1, parts = []; if (step || wide) parts.push({ P, a: (last + 7) * SUB, b: (last + 19) * SUB, w: .5 * Math.min(w, wide) });
  if (step && w) parts.push({ P, a: (start + 1) * SUB, b: (start + 23) * SUB, w: .6 * w }); if (parts.length && w) settle(parts, [L, Rn], 12);
  // white is the loop being knitted into, then the new one takes over
  const next = step === 4 && u >= .5, from = next ? start : last;
  return { L, Rn, strands: [{ P, kind: 'new', show: true, joins, loose: [start * SUB, (start + 24) * SUB], mark: [(from + 3) * SUB, (from + 21) * SUB], fade: step === 4 ? next ? 1 - seg(u, .5, 1) : seg(u, 0, .5) : 0 }], handle: step === 1 || step === 4 ? G : Rn.T, fresh: { G }, at: { k }, sub: SUB, start, last };
}

// A dropped stitch: the loose loop, three rungs of unravelled yarn above it, and a crochet hook to climb back up
const FIX = (() => { const D = norm([-.2, .27, -.9]), U = norm(sub([0, 1, 0], mul(D, D[1])));
  return { D, U, k: 2, base: 1, rungs: 3, sink: .076, reach: .28, sag: .17, tip: [[0, [-.35, 0, 0]], [.36, [-.19, 0, 0]], [.92, [1.15, 0, 0]], [1, [1.15, 0, 0]]],
    // where the yarn in the hook sits, measured from the foot of the loose loop
    into: [[0, [.85, .56, .9]], [.4, [.3, .56, .66]], [.62, [-.02, .70, .06]], [.86, [-.05, .82, -.54]], [1, [-.05, .80, -.28]]],
    next: [[0, [0, .88, .1]], [.3, [.06, .66, .34]], [.58, [-.03, .72, 0]], [.84, [-.05, .82, -.54]], [1, [-.05, .80, -.28]]],
    lift: [[0, [0, .66, 0]], [.55, [0, .70, 0]], [.74, [0, .95, 0]], [.88, [0, .95, 0]], [1, [0, .80, 0]]],
    pull: [[0, [-.05, .80, -.28]], [.32, [.06, .62, .36]], [.56, [.12, .72, .80]], [.8, [.08, 1.24, .62]], [1, [0, 1.56, .1]]],
    out: [[0, [0, .88, .1]], [.18, [0, 1.2, .1]], [.27, [.03, 1.0, .3]], [.4, [.3, .7, 1.2]], [.7, [2.4, -1.6, 4.4]], [1, [2.4, -1.6, 4.4]]] }; })();
function fix(step, u) {
  const F = FIX, k = F.k, leg = step === 2 ? Math.min(1, Math.floor(u * 2)) : 0, t = step === 2 ? u * 2 - leg : u;
  // which rung is being worked, how far the hook has got to it, and how far it has been pulled through
  const rung = step < 2 ? 0 : step === 2 ? 1 + leg : F.rungs, reach = step === 0 ? u : step === 1 ? 1 : step === 2 ? clamp(t / .42) : 0, pull = step === 1 ? u : step === 2 ? clamp((t - .42) / .58) : 0;
  const on = step === 3 ? u : 0, live = F.base + Math.min(rung, F.rungs), turn = seg(on, .16, .42), y0 = YT - (R - 1) * ROW, foot = r => y0 + r * ROW;
  const c = step === 3 ? track(on, F.out, 1) : pull > 0 || step === 1 ? track(pull, F.pull, 1) : track(reach, step ? F.next : F.into, 1), held = add(c, [0, foot(live), 0]);
  const L = needle(track(on, F.tip, 1), [1, 0, 0], true); let hook;
  const ladder = (P, r, g) => { const Q = [], full = i => g.flat(k, r, i), a = full(0), b = full(16);
    if (r <= live) { // a loop. the loose one sags, then stretches and opens to let the rung through
      const top = r !== live ? 0 : step === 3 ? 1 - turn : 1 - seg(pull, .5, .9), low = r !== live ? 0 : step === 3 ? 1 - 1.9 * seg(on, 0, .18) : 1 - seg(pull, 0, .28), wide = r === live ? .34 * Math.max(seg(reach, .3, .6) * (1 - seg(pull, .3, .6)), 0) : 0;
      for (let i = 0; i <= 16; i++) { const p = full(i), w = Math.max(0, 1 - Math.abs(i - 8) / 5); p[1] -= F.sag * low * (p[1] - foot(r)); p[2] += .26 * top * ez(w); p[0] += (p[0] - X0) * wide * ez(Math.min(1, w * 2)); Q[i] = r === R - 1 ? mix(g.field(p), P[i], turn) : g.field(p); }
      return Q; }
    const mine = r === live + 1 && rung < F.rungs, up = mine ? track(reach, F.lift, 1)[1] - .66 : 0, grown = mine ? seg(pull, .42, 1) : 0, taut = mine ? clamp(pull * 4) : 0, grip = [];
    for (let i = 0; i <= 16; i++) { const q = i / 16, s = Math.sin(Math.PI * q), bar = mix(a, b, q); bar[1] += -.03 * s + .035 * Math.sin(q * 9) * s * (1 - taut) + up * ez(s) ; bar[2] -= .12 * s;
      const w = [0, .02, .06, .15, .34, .6, .84, .97, 1][8 - Math.abs(i - 8)] * clamp(pull / .15), side = [0, .11, .13, .14, .15, .2, .3, .4, .5][Math.abs(i - 8)] * (i < 8 ? 1 : -1), pulled = [X0 + side, held[1], held[2]], drawn = pull > 0 && mine ? [num(bar[0], pulled[0] + c[0], w), num(bar[1], pulled[1], w), num(bar[2], pulled[2], w)] : bar;
      const f = full(i), e = Math.max(0, 1 - Math.abs(i - 8) / 5); f[1] -= F.sag * (f[1] - foot(r)); f[2] += .26 * ez(e); Q[i] = mix(drawn, f, grown); if (pull > 0 && mine) grip.push(w); }
    if (grip.length) { const off = sub([X0 + c[0], held[1], held[2]], Q[8]); grip.forEach((w, i) => Q[i] = add(Q[i], mul(off, w))); } // it stays in the hook
    return Q.map(g.field); };
  const X0 = 0, r = stitch(KNIT, k, 0, 0, 0, { L, ladder, free: 1 - turn });
  const T = add(r.g.field(held), add(mul(F.U, -F.sink), mul(F.D, F.reach))); hook = { T, D: F.D, U: F.U };
  r.hook = hook; r.handle = step === 3 ? L.T : T; r.left = F.rungs - rung; return r;
}

// A piece of fabric for the pattern builder: grid[row][col], row 0 at the bottom, 1 knit, 0 purl, seen from the front
function swatch(grid) {
  const rows = grid.length, cols = grid[0].length, C = [], sg = (r, c) => grid[Math.min(r, rows - 1)][c] ? 1 : -1;
  const relief = (r, c) => { let s = 0, n = 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const q = grid[r + a]?.[c + b]; if (q === undefined) continue; const w = (a ? .6 : 1) * (b ? .35 : 1); s += (q ? 1 : -1) * w; n += w; } return s / n * .15; };
  for (let r = 0; r < rows; r++) { let row = [];
    for (let c = 0; c < cols; c++) for (let i = 0; i < (c < cols - 1 ? 16 : 17); i++) { const x = (cols - 1) / 2 - c, p = loop(x, .5, .5, (r - (rows - 1) / 2) * ROW - H, i, sg(r, c), sg(r + 1, c), c ? sg(r, c - 1) : undefined, c < cols - 1 ? sg(r, c + 1) : undefined);
      const f = i / 16, nb = f < .5 ? Math.max(c - 1, 0) : Math.min(c + 1, cols - 1), g = Math.abs(f - .5); p[2] += num(relief(r, c), relief(r, nb), g); row.push(p); }
    if (r % 2) row.reverse(); C.push(...row); }
  return catmull(C, 4);
}

// A hand-wound ball: a few turns side by side, then the ball is turned and the next few go across them
function ball(cx, cy, cz, r) {
  const C = [], BANDS = 14, TURNS = 7, STEPS = 24, M = STEPS * TURNS, axes = Array.from({ length: BANDS + 1 }, (_, b) => { const z = 1 - 2 * ((b * .381966 + .2) % 1), a = b * 2.4 + 1.1, q = Math.sqrt(1 - z * z); return [Math.cos(a) * q, Math.sin(a) * q, z]; });
  let X = [1, 0, 0], ang = 0;
  for (let b = 0; b < BANDS; b++) for (let i = 0; i < M; i++) {
    const t = i / M, turn = ez((t - .9) / .1), N = norm(mix(axes[b], axes[b + 1], turn)); X = norm(sub(X, mul(N, dot(X, N)))); const Y = cross(N, X); ang += TWO / STEPS;
    const side = Math.sin((t / .9 - .5) * Math.PI) * (t < .9 ? 1 : 1 - 2 * turn) * .56, R = r * (.90 + .10 * (b + t) / BANDS), d = side * r, q = Math.sqrt(Math.max(.05, R * R - d * d));
    C.push([0, 1, 2].map(a => [cx, cy, cz][a] + N[a] * d + (X[a] * Math.cos(ang) + Y[a] * Math.sin(ang)) * q)); }
  return catmull(C, 3);
}

const pose = (lesson, k, step, u) => lesson === 'knit' ? stitch(KNIT, k, step, u) : lesson === 'purl' ? stitch(PURL, k, step, u) : lesson === 'off' ? castOff(k, step, u) : lesson === 'fix' ? fix(step, u) : lesson === 'knitted' ? knitOn(k, step, u) : castOn(k, step, u);
root.Knit = { tools: { add, sub, mul, dot, cross, len, norm, mix, num, clamp, ez, seg, rad, track, catmull, fine }, pose, swatch, ball, thick, axis, rY, rN, N, R, ROW, H, ballAt: { knit: [5.1, -3.1, -2.3], fix: [5.1, -3.1, -2.3], off: [5.1, -3.1, -2.3], purl: [4.7, -3.2, 1.7], on: [2.6, -3.2, 1.7], knitted: [4.7, -3.0, -2.1] } };
})(typeof window !== 'undefined' ? window : globalThis);
