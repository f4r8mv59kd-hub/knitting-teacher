// The crochet lessons: where the hook and every bit of yarn is, for any moment of any stitch.
// x right, y up, z towards you, in the same units as geometry.js. Nothing here draws.
(function (root) {
const { add, sub, mul, cross, len, norm, mix, num, clamp, ez, seg, rad, track, catmull, fine } = Knit.tools, rY = Knit.rY;
const SUB = 2, W = .68, rH = .15, THROAT = .36, RING = rH + rY + .01; // W: one stitch wide. THROAT: how far the notch is behind the hook's tip

// A hook: T is the tip, D runs from the handle to the tip, U is the way the notch faces, F the third way
const hookAt = (T, D, U) => { D = norm(D); U = norm(sub(U, mul(D, U[0] * D[0] + U[1] * D[1] + U[2] * D[2]))); const up = norm(sub([0, 1, 0], mul(D, D[1]))); return { T, D, U, up, out: cross(up, D) }; };
const on = (h, s, deg, r = RING) => { const a = rad(deg); return add(sub(h.T, mul(h.D, s)), add(mul(h.up, Math.sin(a) * r), mul(h.out, Math.cos(a) * r))); };

/* ---------- the yarn ----------
   Where the yarn is comes from yarn-motion.js. It was worked out ahead of time by letting solid yarn follow the hook
   (see sim/), so no strand passes through another. Each stitch is a run of places from one stitch to the next. */
const SCALE = 800, bytes = s => { const raw = atob(s), b = new Uint8Array(raw.length); for (let i = 0; i < b.length; i++) b[i] = raw.charCodeAt(i); return b; };
const STITCH = {}, wait = root.YARN_MOTION || {};
for (const kind of ['chain', 'single', 'half', 'double']) STITCH[kind] = { h: { chain: 0, single: .64, half: 1.0, double: 1.42 }[kind] };
for (const kind in wait) { const M = wait[kind], S = STITCH[kind], q = new Int16Array(bytes(M.rest).buffer); S.pts = []; for (let i = 0; i < q.length; i += 3) S.pts.push([q[i] / SCALE, q[i + 1] / SCALE, q[i + 2] / SCALE]); S.top = M.top; const o = new Int16Array(bytes(M.old).buffer); S.old = S.pts.map((_, i) => [o[i * 3] / SCALE, o[i * 3 + 1] / SCALE, o[i * 3 + 2] / SCALE]); }
root.Crochet = { STITCH, hookAt, on, W, rH, THROAT };
// the moments of a lesson, unpacked the first time it is opened. The first is stored whole, the rest as how far each place moved
function motion(kind) {
  const M = wait[kind]; if (M.at) return M; const n = M.places * 3, a = new Int16Array(bytes(M.first).buffer), d = new Int8Array(bytes(M.moves).buffer), F = [Float32Array.from(a, v => v / SCALE)], at = Int32Array.from(a);
  for (let o = 0; o < d.length; o += n) { for (let i = 0; i < n; i++) at[i] += d[o + i]; F.push(Float32Array.from(at, v => v / SCALE)); }
  M.at = F; return M;
}
// every place at one moment, smoothly between the stored ones
function places(kind, step, u) {
  const M = motion(kind), a0 = M.starts[step], n = M.starts[step + 1] - a0, x = clamp(u) * n, i = Math.min(n - 1, Math.floor(x)), t = x - i, F = M.at, p1 = F[a0 + i], p2 = F[a0 + i + 1], p0 = i ? F[a0 + i - 1] : null, p3 = i + 2 <= n ? F[a0 + i + 2] : null, out = [];
  const t2 = t * t, t3 = t2 * t; for (let j = 0; j < p1.length; j += 3) { const p = [0, 0, 0]; for (let k = 0; k < 3; k++) { const A = p1[j + k], B = p2[j + k], m = p0 ? (B - p0[j + k]) / 2 : B - A, q = p3 ? (p3[j + k] - A) / 2 : B - A; p[k] = (2 * t3 - 3 * t2 + 1) * A + (t3 - 2 * t2 + t) * m + (3 * t2 - 2 * t3) * B + (t3 - t2) * q; } out.push(p); }
  return out;
}

// a finished stitch standing at x on a row whose foot is at y. dir -1: seen from behind
const place = (x, y, dir) => p => [x - p[0] * dir, y + p[1], p[2] * dir];

/* ---------- the piece so far ---------- */
const COLS = 9; // how many stitches wide the rows below are
// rows below the one being worked. Each row is turned over from the last, as in real crochet. A stitch goes under the
// middle of the V below, and the V leans the way its own row was going, so the rows sit half a stitch to and fro
function below(kind, k, shift, nudge) {
  const S = STITCH[kind], ROWS = S.h > .8 ? 2 : 3, C = [], joins = []; let mark = null;
  const put = (key, y, dir, isTop) => { for (let j = 0; j < COLS; j++) { const c = dir > 0 ? j : COLS - 1 - j, x = (k - c) * W + shift + (dir < 0 ? -W / 2 : 0), P = STITCH[key].pts.map(place(x, y, dir)); joins.push(C.length * SUB);
      if (isTop) { if (c === k) mark = [C.length + STITCH[key].top + 4, C.length + STITCH[key].top + 32]; P.forEach((p, i) => { const q = nudge.get(Math.min(k - c, 3) * 1000 + i); if (q) for (let a = 0; a < 3; a++) p[a] += q[a]; }); } // the hook pushes the nearest ones about
      C.push(...P); } };
  let dir = ROWS % 2 ? 1 : -1; const y0 = -ROWS * S.h; put('chain', y0, dir, false);
  for (let r = 0; r < ROWS; r++) { dir = -dir; const y = y0 + r * S.h, x = dir > 0 ? k * W + shift : (k - COLS + .5) * W + shift; C.push([x + dir * W * .86, y + .12, 0], [x + dir * W * .84, y + S.h * .7, -.05 * dir]); put(kind, y, dir, r === ROWS - 1); }
  return { C, joins, mark };
}

/* ---------- the lessons ----------
   Every stitch is made of the same three moves, so a lesson step is a short list of them:
   in    the hook goes through the work
   lay   the yarn goes over the hook, to become loop i
   draw  the hook pulls loop i out: back through the work, or through the newest `off` loops on the hook */
const MOVES = {
  chain: [[['lay', 1]], [['draw', 1, 1]]],
  single: [[['in']], [['lay', 1]], [['draw', 1]], [['lay', 3], ['draw', 3, 2]]],
  half: [[['lay', 1, 'keep']], [['in']], [['lay', 3], ['draw', 3]], [['lay', 5], ['draw', 5, 3]]],
  double: [[['lay', 1, 'keep'], ['in']], [['lay', 3], ['draw', 3]], [['lay', 5], ['draw', 5, 2]], [['lay', 7], ['draw', 7, 2]]]
};
const SLOT = .74, GAP = .25; // where the newest loop rides on the hook, and the room each one takes
const D0 = norm([-.93, .16, -.33]), DI = norm([-.38, .09, -.92]), FACE = -20; // resting, going in, and how far the notch is turned down
const REST = h => [-.06, h + .60, -.12], WORK = h => [-.30, h + .52, .02], IN = [-.38, .05, -.88];
const facing = (T, D, turn = FACE) => { const h = hookAt(T, D, [0, 0, 1]), a = rad(turn); return Object.assign(h, { U: add(mul(h.up, Math.sin(a)), mul(h.out, Math.cos(a))), turn }); };

// where the hook and the hand are. The simulation in sim/ follows this too
function path(kind, step, u) {
  const h = STITCH[kind].h, flat = kind === 'chain', legs = MOVES[kind][step], n = Math.min(legs.length - 1, Math.floor(u * legs.length + 1e-9)), t = clamp(u * legs.length - n);
  const all = MOVES[kind].flat(), now = MOVES[kind].slice(0, step).flat().length + n, [what, which, off] = all[now], keep = off === 'keep', end = now === all.length - 1;
  // which loops are on the hook as this move begins, newest first. -1 is the last stitch's top loop
  let ride = [-1], inside = false; for (let m = 0; m < now; m++) { const [w, i, o] = all[m]; if (w === 'in') inside = true; if (w === 'lay' && o === 'keep') ride.unshift(i); if (w === 'draw') { ride.splice(0, o || 0); ride.unshift(i); inside = false; } }
  const R = flat ? REST(0) : ride.length > 1 || now > 0 && !keep ? WORK(h) : REST(h);
  // the hook
  let T = now === 0 ? REST(h) : R, D = D0; const home = add(REST(h), [-W, 0, 0]);
  if (inside || what === 'in') { T = IN; D = DI; }
  if (what === 'in') { T = track(t, [[0, REST(h)], [.42, sub(IN, mul(DI, 1.55))], [1, IN]], 1); D = norm(mix(D0, DI, seg(t, 0, .42))); }
  if (what === 'draw' && inside) { T = track(t, [[0, IN], [.5, sub(IN, mul(DI, 1.55))], [1, WORK(h)]], 1); D = norm(mix(DI, D0, seg(t, .45, 1))); }
  else if (what === 'draw') { const fwd = seg(t, .55, 1), out = sub(R, mul(D0, (SLOT + GAP * (off - 1) + .42) * seg(t, .04, .55))); T = fwd ? mix(out, end ? home : WORK(h), fwd) : out; }
  // the hand holding the yarn: behind and to the left, over the hook, then back behind for the next move
  const G0 = add(REST(h), [-1.15, .25, -1.05]), GI = [-1.35, .85, -1.05], start = inside ? GI : G0, laid = inside ? [-1.25, -.42, -.95] : add(R, [-1.0, -.42, .62]);
  const next = end ? add(G0, [-W, 0, 0]) : all[now + 1] && all[now + 1][0] === 'in' ? GI : G0;
  let G = start; if (what === 'in') G = mix(G0, GI, seg(t, .1, .9));
  if (what === 'lay') G = inside ? track(t, [[0, start], [.5, [-1.45, .35, -1.2]], [1, laid]], 1) : track(t, [[0, start], [.38, add(R, [-1.05, .8, -.45])], [.68, add(R, [-1.1, .55, .55])], [1, keep ? G0 : laid]], 1);
  if (what === 'draw') G = track(t, [[0, laid], [.45, inside ? [-1.3, .1, -1.15] : add(R, [-1.25, -.2, -.35])], [1, next]], 1);
  // the finished stitch moves along to make room for the next
  return { hook: facing(T, D), hand: G, shift: end ? W * seg(t, .45, 1) : 0, what, which, off, keep, t, all, now, ride, inside, end, R };
}

function crochet(kind, k, step, u) {
  const { h, pts, old, top } = STITCH[kind], flat = kind === 'chain', { hook, hand, shift, what, ride } = path(kind, step, u), M = motion(kind), N = pts.length, at = places(kind, step, u), C = [], joins = [];
  if (flat) { const x = k * W; C.push([x + .9, -1.25, .15], [x + .62, -.75, .05], [x + .3, -.3, -.02], [x + .1, -.1, .16], [x + .22, .16, .14], [x + .42, .05, -.05], [x + .3, -.16, -.12], [x + .12, -.12, -.1]); }
  else C.push([k * W + 1.3, -.6, -.1], [k * W + 1.15, -.1, -.3], [k * W + .85, h * .6, -.4]);
  // the row so far. Only the last two stitches still move
  for (let c = 0; c < k - 2; c++) { const x = (k - c) * W; joins.push(C.length * SUB); for (const q of old) C.push([x + q[0], q[1], q[2]]); }
  joins.push(C.length * SUB, (C.length + N) * SUB); const live = C.length + N + top, from = C.length + 2 * N; joins.push(from * SUB);
  C.push(...at.slice(0, M.yarn)); for (const p of C) p[0] += shift;
  const g = add(hand, [shift, 0, 0]), loose = [from * SUB, C.length * SUB]; hook.T = add(hook.T, [shift, 0, 0]);
  C.push(...fine(C[C.length - 1], [g, [-2.6, h - .2, -1.7], [-3.3, h - 1.6, -2.1], [-3.8, h - 2.6, -2.3]]));
  const strands = [{ P: catmull(C, SUB), kind: 'new', joins, loose, mark: flat ? [live * SUB, (live + N - top) * SUB] : null, show: flat, flow: true }];
  if (!flat) { const nudge = new Map(M.near.map((id, i) => [id, at[M.yarn + i]])), b = below(kind, k, shift, nudge); strands.push({ P: catmull(b.C, SUB), kind: 'old', joins: b.joins, mark: b.mark.map(m => m * SUB), flow: true }); }
  return { L: null, Rn: null, hook, strands, handle: what === 'lay' ? g : on(hook, .12, 90, 0), hand: g, loops: ride.length };
}

Object.assign(root.Crochet, { below, MOVES, path, facing, SLOT, GAP, D0, RING, pose: crochet });
const knit = Knit.pose; Knit.pose = (lesson, k, step, u) => STITCH[lesson] ? crochet(lesson, k, step, u) : knit(lesson, k, step, u);
for (const [l, y] of [['chain', -2.7], ['single', -2.6], ['half', -2.3], ['double', -2.0]]) Knit.ballAt[l] = [-4.4, y, -2.4];
})(typeof window !== 'undefined' ? window : globalThis);
