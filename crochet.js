// The crochet lessons: where the hook and every bit of yarn is, for any moment of any stitch.
// x right, y up, z towards you, in the same units as geometry.js. Nothing here draws.
(function (root) {
const { add, sub, mul, cross, len, norm, mix, num, clamp, ez, seg, rad, track, catmull, fine } = Knit.tools, rY = Knit.rY;
const SUB = 5, W = .68, rH = .15, THROAT = .36, RING = rH + rY + .01; // W: one stitch wide. THROAT: how far the notch is behind the hook's tip

// A hook: T is the tip, D runs from the handle to the tip, U is the way the notch faces, F the third way
const hookAt = (T, D, U) => { D = norm(D); U = norm(sub(U, mul(D, U[0] * D[0] + U[1] * D[1] + U[2] * D[2]))); const up = norm(sub([0, 1, 0], mul(D, D[1]))); return { T, D, U, up, out: cross(up, D) }; };
const on = (h, s, deg, r = RING) => { const a = rad(deg); return add(sub(h.T, mul(h.D, s)), add(mul(h.up, Math.sin(a) * r), mul(h.out, Math.cos(a) * r))); };

/* ---------- finished stitches ----------
   Each is a run of places from one stitch to the next: [how far along, how high, how near you].
   It starts behind the work, coming from the stitch before, and height 0 is the top of the row below.
   A part is either carried yarn or a loop of nine places, and every loop has been pulled through the ones named in `through`. */
const top = h => [[.0, h - .13, -.09], [-.03, h + .06, -.12], [.14, h + .11, -.17], [.42, h + .03, -.18], [W + .15, h - .01, -.01], [.42, h + .03, .18], [.14, h + .11, .17], [-.01, h + .05, .1], [.03, h - .15, .05]];
const STITCH = {
  // chain: only the loops along the top
  chain: { h: 0, parts: [{ pts: [[-.4, -.22, -.03], [-.12, -.24, -.02]] }, { loop: 'top', pts: top(0) }] },
  single: { h: .64, parts: [
    { pts: [[-.36, .34, -.18], [-.16, .14, -.34], [-.07, -.14, -.26], [-.06, -.2, -.02]] },
    { loop: 'up', pts: [[-.08, -.13, .22], [-.15, .1, .29], [-.21, .32, .2], [-.21, .46, -.0], [0, .49, -.2], [.2, .46, 0], [.17, .32, .2], [.1, .1, .29], [.06, -.13, .22]] },
    { pts: [[.05, -.2, -.02], [.06, -.14, -.26], [.12, .14, -.35], [.06, .36, -.26]] },
    { loop: 'top', pts: top(.64) }] },
  half: { h: 1.0, parts: [
    { pts: [[-.34, .84, -.2]] },
    { loop: 'wrap', pts: [[-.14, .86, -.29], [.05, .83, -.28], [.22, .81, -.1], [.21, .78, .12], [.03, .73, .27], [-.17, .67, .21], [-.27, .58, .02], [-.21, .45, -.19], [-.14, .3, -.31]] },
    { pts: [[-.08, .06, -.35], [-.06, -.14, -.26], [-.06, -.2, -.02]] },
    { loop: 'up', pts: [[-.08, -.13, .22], [-.13, .1, .28], [-.18, .33, .18], [-.19, .5, -.02], [0, .55, -.19], [.19, .5, 0], [.15, .33, .18], [.09, .1, .28], [.06, -.13, .22]] },
    { pts: [[.05, -.2, -.02], [.06, -.14, -.26], [.12, .2, -.36], [.05, .64, -.24]] },
    { loop: 'top', pts: top(1.0) }] },
  double: { h: 1.42, parts: [
    { pts: [[-.36, 1.1, -.17], [-.27, .95, -.24]] },
    { loop: 'wrap', pts: [[-.14, .86, -.29], [.05, .83, -.28], [.22, .81, -.1], [.21, .78, .12], [.03, .73, .27], [-.17, .67, .21], [-.27, .58, .02], [-.21, .45, -.19], [-.14, .3, -.31]] },
    { pts: [[-.08, .06, -.35], [-.06, -.14, -.26], [-.06, -.2, -.02]] },
    { loop: 'up', pts: [[-.08, -.13, .22], [-.13, .1, .28], [-.18, .33, .18], [-.19, .5, -.02], [0, .55, -.19], [.19, .5, 0], [.15, .33, .18], [.09, .1, .28], [.06, -.13, .22]] },
    { pts: [[.05, -.2, -.02], [.06, -.14, -.26], [.12, .14, -.34], [.06, .38, -.25]] },
    { loop: 'mid', pts: [[.0, .52, -.08], [-.07, .74, -.05], [-.16, .98, .07], [-.2, 1.2, .0], [0, 1.27, -.2], [.2, 1.2, 0], [.15, .98, .09], [.07, .74, .06], [.03, .52, .06]] },
    { pts: [[.08, .42, -.12], [.17, .62, -.29], [.13, .95, -.28], [.06, 1.14, -.24]] },
    { loop: 'top', pts: top(1.42) }] }
};
root.Crochet = { STITCH, hookAt, on, W, rH, THROAT };

// a finished stitch, from its table, standing at x on a row whose foot is at y. dir -1: seen from behind
const place = (x, y, dir) => p => [x - p[0] * dir, y + p[1], p[2] * dir];

/* ---------- the piece so far ---------- */
const COLS = 9; // how many stitches wide the rows below are
// rows below the one being worked. Each row is turned over from the last, as in real crochet. A stitch goes under the
// middle of the V below, and the V leans the way its own row was going, so the rows sit half a stitch to and fro
function below(kind, k, shift) {
  const S = STITCH[kind], ROWS = S.h > .8 ? 2 : 3, C = [], joins = []; let mark = null;
  const put = (key, y, dir, isTop) => { for (let j = 0; j < COLS; j++) { const c = dir > 0 ? j : COLS - 1 - j, x = (k - c) * W + shift + (dir < 0 ? -W / 2 : 0), at = place(x, y, dir), P = STITCH[key].parts; joins.push(C.length * SUB);
      for (const part of P) { if (isTop && c === k && part.loop === 'top') mark = [C.length + 1, C.length + 8]; for (const p of part.pts) C.push(at(p)); } } };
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
const D0 = norm([-.93, .16, -.33]), DI = norm([-.42, .3, -.86]), FACE = -20; // resting, going in, and how far the notch is turned down
const REST = h => [-.06, h + .60, -.12], WORK = h => [-.30, h + .52, .02], IN = [-.42, .13, -.88];
const facing = (T, D, turn = FACE) => { const h = hookAt(T, D, [0, 0, 1]), a = rad(turn); return Object.assign(h, { U: add(mul(h.up, Math.sin(a)), mul(h.out, Math.cos(a))), turn }); };

// a loop on the hook, s behind its tip: nine places, legs at both ends. a: angle the yarn comes in at, b: where it leaves
function ring(h, s, a, b, notch = 0) {
  const P = []; for (let i = 0; i < 9; i++) { const t = (i - 1.5) / 5, deg = num(a, b, clamp(t)), bump = notch * Math.max(0, Math.cos(rad(deg - h.turn))) ** 2; P[i] = on(h, s + (4 - i) * .012, deg, RING - .13 * bump + (t < 0 || t > 1 ? .05 : 0)); }
  return P;
}
// hold a loop on the hook by its two feet
const held = (h, s, A, B, notch = 0) => { const P = ring(h, s, 205, -25, notch); P[0] = A; P[8] = B; P[1] = mix(A, P[2], .55); P[7] = mix(B, P[6], .55); return P; };

function crochet(kind, k, step, u) {
  const S = STITCH[kind], h = S.h, flat = kind === 'chain', parts = S.parts, legs = MOVES[kind][step], n = Math.min(legs.length - 1, Math.floor(u * legs.length + 1e-9)), t = clamp(u * legs.length - n);
  const all = MOVES[kind].flat(), now = MOVES[kind].slice(0, step).flat().length + n, move = all[now];
  const loops = parts.map((p, i) => p.loop ? i : -1).filter(i => i >= 0), last = parts.length - 1;
  // which loops are on the hook as this move begins, newest first. -1 is the last stitch's top loop
  let ride = [-1]; for (let m = 0; m < now; m++) { const [what, i, off] = all[m]; if (what === 'lay' && off === 'keep') ride.unshift(i); if (what === 'draw') { ride.splice(0, off || 0); ride.unshift(i); } }
  const inside = now > 0 && (() => { for (let m = now - 1; m >= 0; m--) { if (all[m][0] === 'in') return true; if (all[m][0] === 'draw') return false; } return false; })();
  const [what, which, off] = move, keep = off === 'keep', lay = what === 'lay' ? t : what === 'draw' ? 1 : 0, end = now === all.length - 1;
  const at0 = kind === 'chain' ? REST(0) : ride.length > 1 || now > 0 && !keep ? WORK(h) : REST(h), R = flat ? at0 : now === 0 ? REST(h) : at0;
  // the hook
  let T = R, D = D0, turn = FACE, go = 0; const home = add(REST(h), [-W, 0, 0]);
  if (inside || what === 'in') { T = IN; D = DI; }
  if (what === 'in') { const from = REST(h); T = track(t, [[0, from], [.42, [.12, -.27, .36]], [1, IN]], 1); D = norm(mix(D0, DI, seg(t, 0, .42))); }
  const back = what === 'draw' ? seg(t, .04, inside ? .5 : .55) : 0, fwd = what === 'draw' ? seg(t, inside ? .46 : .55, 1) : 0; let gone = 0;
  if (what === 'draw' && inside) { T = track(t, [[0, IN], [.5, sub(IN, mul(DI, 1.42))], [1, WORK(h)]], 1); D = norm(mix(DI, D0, seg(t, .45, 1))); }
  else if (what === 'draw') { gone = (SLOT + GAP * (off - 1) + .42) * back; const out = sub(R, mul(D0, gone)); T = fwd ? mix(out, end ? home : WORK(h), fwd) : out; }
  const hook = facing(T, D, turn);
  // how far back the loops on the hook ride. They bunch up out of the way while it is through the work
  const deep = what === 'in' ? seg(t, .35, .9) : inside ? (what === 'draw' ? 1 - seg(t, .04, .5) : 1) : 0, slot = q => num(SLOT + q * GAP, 1.42 + q * .22, deep);
  const strandAt = (base, q) => flat ? [base - q[0], q[1] * .57 - q[2] * .82, q[1] * .82 + q[2] * .57] : place(base, 0, 1)(q); // a finished place, for the stitch at x = base
  // the hand holding the yarn: behind and to the left, over the hook, then back behind for the next move
  const G0 = add(REST(h), [-1.15, .25, -1.05]), GI = [-1.35, .85, -1.05], start = inside ? GI : G0, laid = inside ? [-1.25, -.42, -.95] : add(R, [-1.0, -.42, .62]);
  const next = end ? add(G0, [-W, 0, 0]) : all[now + 1] && all[now + 1][0] === 'in' ? GI : G0;
  let G = start; if (what === 'in') G = mix(G0, GI, seg(t, .1, .9));
  if (what === 'lay') G = inside ? track(t, [[0, start], [.5, [-1.45, .35, -1.2]], [1, laid]], 1) : track(t, [[0, start], [.38, add(R, [-1.05, .8, -.45])], [.68, add(R, [-1.1, .55, .55])], [1, keep ? G0 : laid]], 1);
  if (what === 'draw') G = track(t, [[0, laid], [.45, inside ? [-1.3, .1, -1.15] : add(R, [-1.25, -.2, -.35])], [1, next]], 1);

  /* the row so far, then this stitch */
  const C = [], joins = [], y0 = 0; let live = null;
  if (flat) { const x = (k + 0) * W; C.push([x + .9, -1.25, .15], [x + .62, -.75, .05], [x + .3, -.3, -.02], [x + .1, -.1, .16], [x + .22, .16, .14], [x + .42, .05, -.05], [x + .3, -.16, -.12], [x + .12, -.12, -.1]); }
  else C.push([k * W + 1.0, -.55, .1], [k * W + .62, -.25, .15], [k * W + .52, .1, .05], [k * W + .5, h * .6, -.02], [k * W + .46, h - .2, -.05]);
  const drops = (order, gap) => { // a loop slips off as the tip goes past it, then closes up round the yarn now inside
    if (what !== 'draw' || inside || order >= off) return 0; const pass = (SLOT + order * GAP + .02) / (SLOT + GAP * (off - 1) + .42); return back < pass ? 0 : ez(clamp((t * 1.0 - (.04 + .51 * invEz(pass))) / .3)); };
  const riding = (i, fin) => { const q = ride.indexOf(i); if (q < 0) return null; const A = fin[0], B = fin[8], free = i !== -1 && parts[i].loop === 'wrap';
    const newer = what === 'draw' ? (inside ? 1 : 0) * seg(t, .55, 1) : what === 'lay' && keep ? seg(t, .5, 1) : 0, s = slot(q + newer) - (what === 'draw' && !inside ? q < off ? gone : (off - 1) * GAP * back + Math.min(gone, .5) * (1 - fwd) : 0);
    const H = q < (off || 0) && what === 'draw' && !inside && fwd ? facing(sub(R, mul(D0, gone)), D0, turn) : hook; // left behind when the hook moves on
    const P = free ? (() => { const r = ring(H, s, 205, -25); r[0] = add(r[2], [.14, -.34, -.12]); r[1] = mix(r[0], r[2], .5); r[8] = add(r[6], [-.05, -.42, -.05]); r[7] = mix(r[6], r[8], .5); return r; })() : held(H, s, A, B);
    const d = drops(q); return d ? P.map((p, j) => mix(p, fin[j], d)) : P; };
  for (let c = 0; c < k; c++) { const x = (k - c) * W; joins.push(C.length * SUB); for (const p of parts) { let P = p.pts.map(q => strandAt(x, q)); if (c === k - 1 && p === parts[last]) { live = C.length; P = riding(-1, P) || P; } C.push(...P); } }
  const from = C.length; joins.push(from * SUB);
  const J = C[from - 1], mine = [], total = parts.reduce((a, p) => a + p.pts.length, 0);
  // everything not yet made lies along the yarn between here and your hand
  const done = i => { for (let m = 0; m < now; m++) if (all[m][1] === i && (all[m][0] === 'draw' || all[m][2] === 'keep')) return true; return false; };
  const edge = [-.4, .5, -.06], path = (A, B, q) => { const over = flat ? 0 : seg(A[2], -.1, .45) * seg(.6 - A[1], 0, .8) * seg(-B[2], .2, .6), p = mix(A, B, q), v = q < .5 ? mix(A, edge, q * 2) : mix(edge, B, q * 2 - 1); return mix(p, v, over); };
  const lying = (A, N, j) => { const q = (j + 1) / (N + 1), p = path(A, G, q); p[1] -= .35 * q * (1 - q); return p; };
  let A = J, left = total, B = J, rest = total, q = 0, hold = 0, loosened = 0; // B: the last fixed place, with `rest` places after it still lying loose
  parts.forEach((part, i) => { const fin = part.pts.map(p => strandAt(0, p)), N = fin.length, base = fin.map((_, j) => lying(B, rest, q + j)); let P;
    const target = part.loop ? i : i + 1, made = done(target), active = target === which && what !== 'in';
    if (made) P = part.loop ? riding(i, fin) || fin : fin;
    else if (active && lay > 0) {
      hold = what === 'lay' ? seg(t, 0, .45) : 1; const pull = what === 'draw' ? t : 0;
      if (!part.loop) { // the yarn on its way to the hook. It goes through the work with the loop
        const thr = on(hook, THROAT, inside ? 120 : 215, RING + .1), set = what === 'draw' ? ride.length > 1 && inside ? seg(t, .5, .95) : seg(t, 0, inside ? .4 : .6) : keep ? seg(t, .6, 1) : 0;
        // with a wrap already on the hook, this yarn goes over the top edge and down the back until the wrap swings up
        const via = what === 'draw' && inside && ride.length > 1 ? [edge, [-.12, .04, -.42], fin[2]] : null, tuck = via ? seg(t, 0, .22) : 0;
        P = fin.map((f, j) => { const p = mix(base[j], path(A, thr, (j + 1) / (N + 1)), hold); return mix(via ? mix(p, via[j], tuck) : p, f, set); });
      } else {
        const a0 = inside && !pull ? 110 : inside ? num(110, 205, seg(t, 0, .4)) : 205, grow = what === 'lay' ? seg(t, .12, .95) : 1, b = num(a0 - 20, -25, grow);
        const s = what === 'draw' ? num(THROAT, SLOT, seg(t, .6, 1)) : keep ? num(THROAT, SLOT, seg(t, .6, 1)) : THROAT, notch = what === 'draw' ? 1 - seg(t, .6, .9) : grow * (keep ? 1 - seg(t, .6, .9) : 1);
        const R9 = ring(hook, s, a0, b, notch), set = what === 'draw' ? seg(t, inside ? .32 : .3, inside ? .62 : .75) : 0;
        P = R9.map((p, j) => mix(base[j], j === 0 ? mix(p, A, .35) : j === 8 ? mix(p, G, .12) : p, hold));
        if (what === 'draw') { const H = held(hook, s, fin[0], fin[8], notch), hole = inside ? strandAt(0, [0, -.2, 0]) : null; P = P.map((p, j) => mix(p, H[j], Math.max(set, j > 1 && j < 7 ? seg(t, 0, .4) : 0))); }
        if (keep && what === 'lay') { const e = seg(t, .6, 1), F = riding2(hook, s); P = P.map((p, j) => mix(p, F[j], e)); }
      }
    } else P = base.map((p, j) => mix(p, lying(A, left, loosened + j), hold));
    if (made) { B = A = P[N - 1]; left = rest -= N; } else { q += N; if (active) { A = P[N - 1]; left -= N; } else loosened += N; }
    mine.push(P); });
  for (const P of mine) C.push(...P);
  const end_ = C[C.length - 1], shift = end ? W * seg(t, .45, 1) : 0; for (const p of C) p[0] += shift; const g = add(G, [shift, 0, 0]); hook.T = add(hook.T, [shift, 0, 0]);
  const tail = [[-2.6, h - .2, -1.7], [-3.3, h - 1.6, -2.1], [-3.8, h - 2.6, -2.3]], loose = [from * SUB, (C.length) * SUB];
  C.push(...fine(end_, [g, ...tail]));
  const strands = [{ P: catmull(C, SUB), kind: 'new', joins, loose, mark: flat ? [(live + 0) * SUB, (live + 9) * SUB] : null, show: flat }];
  if (!flat) { const b = below(kind, k, shift); strands.push({ P: catmull(b.C, SUB), kind: 'old', joins: b.joins, mark: b.mark.map(m => m * SUB) }); }
  return { L: null, Rn: null, hook, strands, handle: what === 'lay' ? g : on(hook, .12, 90, 0), hand: g, loops: ride.length };
}
const invEz = y => { let a = 0, b = 1; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; ez(m) < y ? a = m : b = m; } return a; };
const riding2 = (H, s) => { const r = ring(H, s, 205, -25); r[0] = add(r[2], [.14, -.34, -.12]); r[1] = mix(r[0], r[2], .5); r[8] = add(r[6], [-.05, -.42, -.05]); r[7] = mix(r[6], r[8], .5); return r; };

Object.assign(root.Crochet, { below, MOVES, pose: crochet });
const knit = Knit.pose; Knit.pose = (lesson, k, step, u) => STITCH[lesson] ? crochet(lesson, k, step, u) : knit(lesson, k, step, u);
for (const [l, y] of [['chain', -2.7], ['single', -2.6], ['half', -2.3], ['double', -2.0]]) Knit.ballAt[l] = [-4.4, y, -2.4];
})(typeof window !== 'undefined' ? window : globalThis);
