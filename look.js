// How the yarn and needles look. geometry.js says where everything is; this file draws it.
// The texture maps come from real fibre-by-fibre models: see the blender folder.
(function (root) {
const rY = Knit.rY, TILE = 18 * rY, PLY = TILE / 8; // the wool pattern repeats every TILE; one ply bump is PLY long
const SPLIT = 256; // rings per row of a strand's data texture

/* ---------- how much detail: 2 for computers, 1 for phones, 0 if the device can't keep up ---------- */
const LEVELS = [{ sides: 12, cut: 1, hairs: 20, bends: 6, px: 1.25 }, { sides: 20, cut: 2, hairs: 44, bends: 8, px: 2 }, { sides: 28, cut: 2, hairs: 90, bends: 12, px: 2 }];
const phone = matchMedia('(pointer: coarse)').matches;
let level = phone ? 1 : 2;

/* ---------- textures ---------- */
const flat = (r, g, b) => { const t = new THREE.DataTexture(new Uint8Array([r, g, b, 255]), 1, 1); t.needsUpdate = true; return t; };
const maps = { woolN: { value: flat(128, 128, 255) }, woolD: { value: flat(180, 128, 128) }, wood: { value: flat(120, 80, 55) }, woodS: { value: flat(128, 128, 90) }, hook: { value: flat(120, 80, 55) }, hookS: { value: flat(128, 128, 90) } };
const waits = Object.entries({ woolN: 'wool-normal', woolD: 'wool-data', wood: 'walnut-color', woodS: 'walnut-surface', hook: 'hook-color', hookS: 'hook-surface' }).map(([k, f]) => new Promise(done => new THREE.TextureLoader().load(`textures/${f}.webp`, t => {
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (k === 'wood' || k === 'hook') t.colorSpace = THREE.SRGBColorSpace; maps[k].value = t; done(); }, undefined, done)));

/* ---------- strands ---------- */
// Each strand is a line of rings. Their places go to the graphics chip in a texture, three texels a ring:
//   place + distance along, sideways direction + how white, and how closed in it is by its neighbours.
const ROPE = `
uniform highp sampler2D uRope; uniform sampler2D uWoolD; uniform float uCount, uThick;
vec4 rope(int i, int k) { i = clamp(i, 0, int(uCount) - 1); return texelFetch(uRope, ivec2((i % ${SPLIT}) * 3 + k, i / ${SPLIT}), 0); }
// smooth place and direction between rings
void along(float r, out vec4 p, out vec3 t, out vec4 n) {
  int i = int(clamp(floor(r), 0., uCount - 2.)); float f = clamp(r - float(i), 0., 1.);
  vec4 a = rope(i - 1, 0), b = rope(i, 0), c = rope(i + 1, 0), d = rope(i + 2, 0); vec3 m = (c.xyz - a.xyz) * .5, k = (d.xyz - b.xyz) * .5;
  float g = f * f, h = g * f;
  p = vec4(b.xyz * (2. * h - 3. * g + 1.) + m * (h - 2. * g + f) + c.xyz * (3. * g - 2. * h) + k * (h - g), mix(b.w, c.w, f));
  t = normalize(b.xyz * (6. * g - 6. * f) + m * (3. * g - 4. * f + 1.) + c.xyz * (6. * f - 6. * g) + k * (3. * g - 2. * f) + 1e-6);
  n = mix(rope(i, 1), rope(i + 1, 1), f); n.xyz = normalize(n.xyz - t * dot(n.xyz, t));
}
`;
const RING = `
vec4 rp, rn; vec3 rt; along(position.x, rp, rt, rn);
float ang = position.y * 6.2831853; vec3 rb = cross(rt, rn.xyz), out_ = rn.xyz * cos(ang) + rb * sin(ang);
vec2 wuv = vec2(rp.w / ${TILE.toFixed(4)}, position.y);
// plies stand proud of the grooves between them, and a cut end is rounded over
float edge = min(position.x, uCount - 1. - position.x), high = .35 + .85 * textureLod(uWoolD, wuv, 3.).r; high = 1. - (1. - high) * 1.35;
float rad = uThick * clamp(high + .05, .5, 1.05) * sqrt(clamp(edge / 2.5, 0., 1.));
vec3 at_ = rp.xyz + out_ * rad;
`;
const WOOL_LIGHT = `
varying vec3 vLie, vOut; varying vec4 vShut; varying float vWhite, vHairShade; varying vec2 vWool;
uniform sampler2D uWoolN, uWoolD; uniform vec3 uPick;
vec3 fibre, roundN; float deep = 1.;
// Light on wool: soft all round, a faint streak across the fibres, and a glow where light comes through the fuzz
void RE_Direct_Wool(const in IncidentLight l, const in vec3 p, const in vec3 n, const in vec3 v, const in vec3 cn, const in PhysicalMaterial m, inout ReflectedLight o) {
  float a = dot(n, l.direction), b = dot(roundN, l.direction), w = .22;
  float lit = mix(max(0., a + w), max(0., b + w), .3) / ((1. + w) * (1. + w));
  vec3 h = normalize(l.direction + v); float th = dot(fibre, h), streak = pow(max(0., 1. - th * th), 18.) * smoothstep(-.1, .5, b);
  float thin = pow(1. - max(0., dot(roundN, v)), 3.), back = max(0., .35 + .65 * dot(-v, l.direction));
  o.directDiffuse += l.color * RECIPROCAL_PI * mix(1., deep, .8) * m.diffuseColor * (lit + thin * (.30 * max(0., b + .5) + .5 * back));
  o.directSpecular += l.color * streak * .030 * deep * mix(vec3(1.), sqrt(m.diffuseColor), .55);
}
#undef RE_Direct
#undef RE_IndirectSpecular
#define RE_Direct RE_Direct_Wool
`;
// openness to the light around, then light that bounces between fibres picks up their colour
const SHUT = `float open_ = clamp(1. - (vShut.w + dot(NORMAL, vShut.xyz)) * .85, .22, 1.) * mix(.35, 1., deep); vec3 al = material.diffuseColor;
vec3 bounce = max(vec3(open_), ((open_ * (2.0404 * al - .3324) + (-4.7951 * al + .6417)) * open_ + (2.7552 * al + .6903)) * open_);
reflectedLight.indirectDiffuse = iblIrradiance * RECIPROCAL_PI * al * bounce;`;
const TINT = `
float white = smoothstep(0., 1., vWhite); vec3 dye = mix(diffuse, uPick, white); float grey = dot(dye, vec3(.3, .6, .1));
dye = mix(dye, vec3(grey), .05) * mix(.98, .84, smoothstep(.5, 1., grey)) + .006;`;

const swap = (s, pairs) => { for (const [a, b] of pairs) { if (!s.includes(a)) throw new Error('shader: ' + a); s = s.replace(a, b.replace(/#include <\w+>/, '$&\n')); } return s; };
const inc = n => `#include <${n}>`;
function woolMaterial(u, hair) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, envMapIntensity: .66, transparent: !!hair, depthWrite: !hair }); if (hair) m.side = THREE.DoubleSide;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = swap(s.vertexShader, [[inc('common'), inc('common') + ROPE + (hair ? HAIR_IN : '') + 'varying vec3 vLie, vOut; varying vec4 vShut; varying float vWhite, vHairShade; varying vec2 vWool;'],
      [inc('beginnormal_vertex'), (hair ? HAIR : RING + 'vec4 shut = mix(rope(int(position.x), 2), rope(int(position.x) + 1, 2), fract(position.x)); vWool = wuv; vHairShade = 0.;') + `
        vec3 objectNormal = out_; vWhite = rn.w; vShut = vec4(normalMatrix * shut.xyz, shut.w);`],
      [inc('begin_vertex'), `vec3 transformed = at_; vLie = mat3(modelViewMatrix) * rt; vOut = mat3(modelViewMatrix) * out_;`],
      ...(hair ? [[inc('project_vertex'), inc('project_vertex') + HAIR_WIDE]] : [])]);
    s.fragmentShader = swap(s.fragmentShader, [[inc('lights_physical_pars_fragment'), inc('lights_physical_pars_fragment') + WOOL_LIGHT + (hair ? 'varying float vFade;' : '')],
      ['vec4 diffuseColor = vec4( diffuse, opacity );', TINT + (hair ? 'vec4 diffuseColor = vec4(dye * mix(1.05, 1.6, vHairShade) + .02, vFade);' : `
        vec3 wd = texture2D(uWoolD, vWool, -.7).rgb, wn = texture2D(uWoolN, vWool, -.7).rgb;
        vec4 diffuseColor = vec4(dye * mix(.74, 1.24, wd.g), 1.);`)],
      [inc('normal_fragment_maps'), hair ? 'roundN = normalize(vOut); normal = roundN; fibre = normalize(vLie);' : `
        roundN = normalize(vOut); vec3 T = normalize(vLie - roundN * dot(vLie, roundN)), B = cross(T, roundN) * uHand;
        vec2 nn = wn.rg * 2. - 1.; normal = normalize(T * nn.x + B * nn.y + roundN * max(.25, sqrt(max(0., 1. - dot(nn, nn)))));
        float lean = wd.b * 2. - 1.; fibre = normalize(T * sqrt(max(0., 1. - lean * lean)) + B * lean); deep = mix(.10, 1., wn.b) * mix(.45, 1., smoothstep(.35, .72, wd.r));`],
      [inc('aomap_fragment'), SHUT.replace('NORMAL', hair ? 'roundN' : 'normalize(roundN + normal * .5)')]]);
    if (!hair) s.fragmentShader = 'uniform float uHand;\n' + s.fragmentShader;
  };
  m.customProgramCacheKey = () => hair ? 'hair' : 'wool'; return m;
}

// Loose fibres. Every one follows the strand it grew from, so it bends round the loops with the yarn.
const HAIR_IN = `attribute vec4 aRoot, aCurl; uniform vec2 uPx; varying float vFade; vec3 hairWay;`;
const HAIR = `
float t = position.x, seg = max(.004, distance(rope(int(aRoot.x), 0).xyz, rope(int(aRoot.x) + 1, 0).xyz)), span = aRoot.z * uThick, rise = aRoot.w;
float free = step(.5, aCurl.w), e = min(1., t * 5.), way = aRoot.x + span * t / seg + .8 * sin(t * aCurl.x + aCurl.y * 2.) * e * min(1., rise * 3.);
vec4 rp, rn; vec3 rt; along(clamp(way, 0., uCount - 1.), rp, rt, rn);
float up = rise * mix(sin(3.14159 * t), pow(t, 1.3), free);
float ang = aRoot.y + aCurl.z * t + .10 * sin(t * abs(aRoot.z) * 8. + aCurl.y) * e + .30 * sin(t * aCurl.x * .7 + aCurl.y) * t * min(1., rise * 4.);
vec3 rb = cross(rt, rn.xyz), out_ = rn.xyz * cos(ang) + rb * sin(ang), round_ = -rn.xyz * sin(ang) + rb * cos(ang);
vec3 at_ = rp.xyz + out_ * uThick * (.93 + up + .03 * sin(t * 17. + aCurl.y * 3.) * e);
float lift = rise * mix(3.14159 * cos(3.14159 * t), 1.3 * pow(max(t, .01), .3), free);
hairWay = normalize(rt * span + out_ * uThick * lift + round_ * uThick * aCurl.z + 1e-6); rt = hairWay;
vec4 shut = rope(int(way), 2); vHairShade = fract(aCurl.y * 7.31); vWool = vec2(0.);`;
const HAIR_WIDE = `
vec4 ahead = projectionMatrix * modelViewMatrix * vec4(transformed + hairWay * .01, 1.);
vec2 go = (ahead.xy / ahead.w - gl_Position.xy / gl_Position.w) / uPx; go = normalize(go + 1e-6);
float real = .011 * uThick * projectionMatrix[1][1] / gl_Position.w / uPx.y, wide = max(real, .62) * mix(1., .35, free * t * t);
gl_Position.xy += vec2(-go.y, go.x) * position.y * wide * uPx * gl_Position.w; vFade = min(.9, .16 + real / .62) * mix(1., .4, t * free) * step(way, uCount - 2.) * step(1., way) * smoothstep(.004, .02, seg);`;

const seed = n => { let s = n; return () => (s = s * 16807 % 2147483647) / 2147483647; };
const bell = r => (r() + r() + r() + r() - 2) * 1.0;
class Yarn {
  constructor(parent, opt = {}) {
    this.opt = opt; this.n = 0; this.held = null; this.u = { uRope: { value: null }, uCount: { value: 2 }, uThick: { value: rY }, uWoolN: maps.woolN, uWoolD: maps.woolD, uPick: { value: new THREE.Color() }, uHand: Yarn.hand, uPx: Yarn.px };
    this.mat = woolMaterial(this.u); this.hairMat = woolMaterial(this.u, true);
    this.m = new THREE.Mesh(new THREE.BufferGeometry(), this.mat); this.h = new THREE.Mesh(new THREE.InstancedBufferGeometry(), this.hairMat); this.h.renderOrder = 2;
    const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
    depth.onBeforeCompile = s => { Object.assign(s.uniforms, this.u); s.vertexShader = swap(s.vertexShader, [[inc('common'), inc('common') + ROPE], [inc('begin_vertex'), RING + 'vec3 transformed = at_;']]); };
    depth.customProgramCacheKey = () => 'wool-depth'; this.m.customDepthMaterial = depth;
    this.m.castShadow = this.m.receiveShadow = this.h.receiveShadow = true; this.m.frustumCulled = this.h.frustumCulled = false; if (opt.core) this.m.receiveShadow = this.h.receiveShadow = false; // the needle's shadow on the ball only confuses
    this.m.add(this.h); parent.add(this.m);
    if (opt.core) { this.core = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), new THREE.MeshStandardMaterial({ roughness: 1, envMapIntensity: .25 })); this.m.add(this.core); }
  }
  size(n) {
    if (n === this.n && this.level === level) return; const L = LEVELS[level], cut = this.opt.plain ? 1 : L.cut, S = this.opt.plain ? Math.min(L.sides, 12) : L.sides;
    if (n > (this.room || 0)) { this.room = n + 400; const rows = Math.ceil(this.room / SPLIT); this.data = new Float32Array(rows * SPLIT * 12); this.u.uRope.value?.dispose();
      this.u.uRope.value = new THREE.DataTexture(this.data, SPLIT * 3, rows, THREE.RGBAFormat, THREE.FloatType); this.level = -1; }
    if (this.level !== level) {
      const R = (this.room - 1) * cut + 1, W = S + 1, p = new Float32Array(R * W * 3), idx = new Uint32Array((R - 1) * S * 6); let o = 0, q = 0;
      for (let i = 0; i < R; i++) for (let j = 0; j <= S; j++) { p[o++] = i / cut; p[o++] = j / S; p[o++] = 0; }
      for (let i = 0; i < R - 1; i++) for (let j = 0; j < S; j++) { const a = i * W + j, b = a + W; idx[q++] = a; idx[q++] = a + 1; idx[q++] = b; idx[q++] = b; idx[q++] = a + 1; idx[q++] = b + 1; }
      this.m.geometry.dispose(); const g = this.m.geometry = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1)); this.per = cut * S * 6;
      // loose fibres, in order along the strand
      const each = L.hairs * (this.opt.fuzz ?? 1) * .2, N = Math.round(this.room * each), root_ = new Float32Array(N * 4), curl = new Float32Array(N * 4), r = seed(77); this.each = each;
      for (let i = 0; i < N; i++) { const far = r() < .16; root_.set([(i + r()) / each, r() * 6.283, (.6 + 1.5 * r()) * (r() < .5 ? -1 : 1), far ? .25 + .55 * r() * r() : .05 + .22 * r() * r()], i * 4); curl.set([3 + 6 * r(), r() * 6.283, bell(r) * 1.1, r() < .5 ? 0 : 1], i * 4); }
      const K = L.bends, hp = [], hi = []; for (let i = 0; i <= K; i++) hp.push(i / K, -1, 0, i / K, 1, 0); for (let i = 0; i < K; i++) hi.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3);
      this.h.geometry.dispose(); const hg = this.h.geometry = new THREE.InstancedBufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(hp, 3)); hg.setIndex(hi);
      hg.setAttribute('aRoot', new THREE.InstancedBufferAttribute(root_, 4)); hg.setAttribute('aCurl', new THREE.InstancedBufferAttribute(curl, 4)); this.level = level;
    }
    this.n = n; this.m.geometry.setDrawRange(0, (n - 1) * this.per); this.h.geometry.instanceCount = Math.floor((n - 3) * this.each); this.u.uCount.value = n; this.forget(true);
  }
  forget(grew) { this.rest = null; this.held = {}; if (!grew) this.S = null; } // a strand that only grew keeps its twist
  // P: places along the strand. mark: [from, to] of the stitch being worked, or a list of those, to show in markColor.
  // joins, loose: see assemble in geometry.js
  draw(P, color, mark, markColor, r = rY, joins = [], loose = null, flow = false) {
    const n = P.length / 3; this.size(n); this.P = P; this.still = false; const D = this.data; this.mat.color.copy(color); this.hairMat.color.copy(color); this.u.uPick.value.copy(markColor); this.u.uThick.value = r;
    if (flow) return this.flow(P, mark, joins, loose);
    let nx = 0, ny = 0, nz = 1, dist = 0; const F = this.F && this.F.length >= n * 3 ? this.F : this.F = new Float32Array(n * 3), A = this.A && this.A.length >= n ? this.A : this.A = new Float32Array(n); let tx, ty, tz;
    for (let i = 0; i < n; i++) { const a = Math.max(i - 1, 0) * 3, b = Math.min(i + 1, n - 1) * 3; tx = P[b] - P[a]; ty = P[b + 1] - P[a + 1]; tz = P[b + 2] - P[a + 2]; const l = Math.hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l;
      const d = nx * tx + ny * ty + nz * tz; nx -= d * tx; ny -= d * ty; nz -= d * tz; let m = Math.hypot(nx, ny, nz); if (m < 1e-4) { nx = ty; ny = -tx; nz = 0; m = Math.hypot(nx, ny) || 1; } nx /= m; ny /= m; nz /= m;
      if (i) dist += Math.hypot(P[i * 3] - P[i * 3 - 3], P[i * 3 + 1] - P[i * 3 - 2], P[i * 3 + 2] - P[i * 3 - 1]); F[i * 3] = nx; F[i * 3 + 1] = ny; F[i * 3 + 2] = nz; A[i] = dist; }
    // Every fibre has to stay where it is on the yarn, or they would all crawl as you drag. So every join
    // between stitches keeps the distance it started with, and the twist is squared up afresh there. The yarn on its
    // way to the ball is measured from the ball. What doesn't fit is taken up in the loop between the two.
    const last = n - 1, turn = 2 * Math.PI, held = this.held, L = this.L && this.L.length >= n ? this.L : this.L = new Float32Array(n), W = this.W && this.W.length >= n ? this.W : this.W = new Float32Array(n);
    if (!this.rest) this.rest = A.slice(0, n); const rest = this.rest;
    const pins = joins.filter(j => j < n && (!loose || j <= loose[0])); L.set(A.subarray(0, n));
    if (pins.length) for (let i = 0, q = 0; i < n; i++) { while (q < pins.length && i >= pins[q]) q++; const a = pins[Math.max(q - 1, 0)], b = pins[Math.min(q, pins.length - 1)]; L[i] = q && q < pins.length && A[b] > A[a] ? rest[a] + (rest[b] - rest[a]) * (A[i] - A[a]) / (A[b] - A[a]) : rest[a] + A[i] - A[a]; }
    if (loose) { const [a, b] = loose, base = L[a], want = (base - A[a] + dist) / PLY; if (held.plies === undefined || Math.abs(want - held.plies) > 5) held.plies = Math.round(want);
      const end = A[b] - dist + held.plies * PLY, run = A[b] - A[a]; for (let i = 0; i < n; i++) if (i > a) L[i] = i >= b ? A[i] - dist + held.plies * PLY : base + (end - base) * (run > .3 ? (A[i] - A[a]) / run : (i - a) / (b - a)); }
    // the angle at ring i from facing you to the direction carried along the strand
    const lean = i => { const a = Math.max(i - 1, 0) * 3, b = Math.min(i + 1, last) * 3, j = i * 3; let x = P[b] - P[a], y = P[b + 1] - P[a + 1], z = P[b + 2] - P[a + 2]; const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l;
      const ex = -z * x, ey = -z * y, ez = 1 - z * z; return Math.atan2(x * (ey * F[j + 2] - ez * F[j + 1]) + y * (ez * F[j] - ex * F[j + 2]) + z * (ex * F[j + 1] - ey * F[j]), ex * F[j] + ey * F[j + 1] + ez * F[j + 2]); };
    let fix = 0; W.fill(0, 0, n); const stops = pins.map(j => [j, j]); if (loose) stops.push([last, loose[1]]);
    stops.forEach(([j, to], q) => { const from = q ? stops[q - 1][0] : loose && !joins.length ? loose[0] : to, l = lean(j), quarter = turn / 4;
      const h = held[q] || (held[q] = { ply: Math.round((l + fix) / quarter), by: 0 }); let by = h.ply * quarter - l - fix; by += turn * Math.round((h.by - by) / turn); if (Math.abs(by) > 1.6 * Math.PI) by -= turn * Math.round(by / turn); h.by = by;
      for (let i = from; i < to; i++) W[i] = fix + by * (i - from) / (to - from); fix += by; const stop = q + 1 < stops.length ? to + 1 : n; for (let i = to; i < stop; i++) W[i] = fix; if (!q && from === to) for (let i = 0; i < to; i++) W[i] = fix; });
    const marks = !mark ? [] : mark[0].length ? mark : [mark];
    for (let i = 0; i < n; i++) { const o = i * 12, j = i * 3, a = W[i];
      D[o] = P[j]; D[o + 1] = P[j + 1]; D[o + 2] = P[j + 2]; D[o + 3] = L[i];
      let x = F[j], y = F[j + 1], z = F[j + 2]; if (a) { const e = Math.max(i - 1, 0) * 3, f = Math.min(i + 1, last) * 3; let ux = P[f] - P[e], uy = P[f + 1] - P[e + 1], uz = P[f + 2] - P[e + 2]; const l = Math.hypot(ux, uy, uz) || 1; ux /= l; uy /= l; uz /= l; const c = Math.cos(a), s = Math.sin(a), bx = uy * z - uz * y, by = uz * x - ux * z, bz = ux * y - uy * x; x = x * c + bx * s; y = y * c + by * s; z = z * c + bz * s; }
      D[o + 4] = x; D[o + 5] = y; D[o + 6] = z; let lit = 0; for (const [from, to] of marks) lit = Math.max(lit, Math.min(1, Math.min(i - from, to - i) / 5)); D[o + 7] = lit; }
    this.u.uRope.value.needsUpdate = true;
  }
  // For crochet, where the same ring is the same bit of yarn from one moment to the next. Each ring keeps the way it was
  // facing and only leans as its strand bends, so nothing spins when a loop far away moves. What twist builds up spreads out along the strand
  flow(P, mark, joins, loose) {
    const n = P.length / 3, last = n - 1, D = this.data, S = this.S && this.S.room >= n ? this.S : this.S = { room: n + 6000, n: 0, N: new Float32Array((n + 6000) * 3), T: new Float32Array((n + 6000) * 3), B: new Float32Array((n + 6000) * 3), A: new Float32Array(n + 6000), at: new Map() }, { N, T, A, at } = S;
    A[0] = 0; for (let i = 0; i < n; i++) { const a = Math.max(i - 1, 0) * 3, b = Math.min(i + 1, last) * 3, j = i * 3; let x = P[b] - P[a], y = P[b + 1] - P[a + 1], z = P[b + 2] - P[a + 2]; const l = Math.hypot(x, y, z) || 1; T[j] = x / l; T[j + 1] = y / l; T[j + 2] = z / l; if (i) A[i] = A[i - 1] + Math.hypot(P[j] - P[j - 3], P[j + 1] - P[j - 2], P[j + 2] - P[j - 1]); }
    // square to the strand again. A ring seen for the first time takes after the one before it
    const square = (M, i, x, y, z) => { const j = i * 3, d = x * T[j] + y * T[j + 1] + z * T[j + 2]; x -= d * T[j]; y -= d * T[j + 1]; z -= d * T[j + 2]; const m = Math.hypot(x, y, z); if (m < .05) return false; M[j] = x / m; M[j + 1] = y / m; M[j + 2] = z / m; return true; };
    for (let i = 0; i < n; i++) { const j = i * 3; if (i < S.n && square(N, i, N[j], N[j + 1], N[j + 2])) continue; if (i && square(N, i, N[j - 3], N[j - 2], N[j - 1])) continue; square(N, i, 0, 0, 1) || square(N, i, 0, 1, 0); }
    S.n = n;
    for (let round = 0; round < 2; round++) { const B = S.B; B.set(N.subarray(0, n * 3)); for (let i = 1; i < last; i++) { const j = i * 3; square(N, i, B[j] * 2 + B[j - 3] + B[j + 3], B[j + 1] * 2 + B[j - 2] + B[j + 4], B[j + 2] * 2 + B[j - 1] + B[j + 5]); } }
    // how far along the yarn each ring is. A join between stitches stays at the same bit of yarn for good, and past the last one it is simply measured on, so new yarn slides in from the ball
    const pins = joins.filter(j => j < n && (!loose || j <= loose[0])), marks = !mark ? [] : mark[0].length ? mark : [mark]; let q = -1;
    for (const [i, j] of pins.entries()) if (!at.has(j)) at.set(j, i ? at.get(pins[i - 1]) + A[j] - A[pins[i - 1]] : A[j]);
    for (let i = 0; i < n; i++) { while (q + 1 < pins.length && i >= pins[q + 1]) q++; const a = pins[Math.max(q, 0)] || 0, b = pins[q + 1], from = at.get(a) || 0, o = i * 12, j = i * 3;
      D[o] = P[j]; D[o + 1] = P[j + 1]; D[o + 2] = P[j + 2]; D[o + 3] = q >= 0 && b !== undefined && A[b] > A[a] ? from + (at.get(b) - from) * (A[i] - A[a]) / (A[b] - A[a]) : from + A[i] - A[a]; D[o + 4] = N[j]; D[o + 5] = N[j + 1]; D[o + 6] = N[j + 2];
      let lit = 0; for (const [from, to] of marks) lit = Math.max(lit, Math.min(1, Math.min(i - from, to - i) / 5)); D[o + 7] = lit; }
    this.u.uRope.value.needsUpdate = true;
  }
}
Yarn.hand = { value: 1 }; Yarn.px = { value: new THREE.Vector2(.001, .001) };

/* ---------- needles ---------- */
const NEEDLE = 9.5, RINGS = 128;
const needleGeo = (() => { const pts = [new THREE.Vector2(0, .032)]; for (let i = 1; i <= 5; i++) { const a = i / 5 * Math.PI / 2; pts.push(new THREE.Vector2(Math.sin(a) * .045, Math.cos(a) * .032)); } for (let i = 1; i <= 24; i++) { const s = i / 24 * .85; pts.push(new THREE.Vector2(Knit.thick(s), -s)); } for (let i = 1; i <= 12; i++) pts.push(new THREE.Vector2(Knit.rN, -.85 - i / 12 * (NEEDLE - .85))); return new THREE.LatheGeometry(pts.reverse(), 48); })();
// a turned end with a brass collar, so the needle can't be drawn right through the knitting
const turned_ = (pts, n = 48) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), n);
const capGeo = turned_([[0, -.60], [.10, -.592], [.20, -.565], [.29, -.51], [.35, -.43], [.375, -.34], [.36, -.25], [.31, -.17], [.25, -.11], [.225, -.07], [.225, -.03]]);
const collarGeo = turned_([[.18, -.05], [.232, -.045], [.24, -.03], [.225, -.015], [.225, .02], [.24, .035], [.24, .05], [.225, .065], [.225, .10], [.215, .115], [.18, .118]]);
// carved: the crochet hook. Its wood is peeled off its own carved shape, so the grain opens where the knife went in
const woodMat = (u, carved) => { const m = new THREE.MeshPhysicalMaterial({ roughness: 1, metalness: 0, clearcoat: carved ? .5 : .42, clearcoatRoughness: carved ? .2 : .24, envMapIntensity: 1.1 });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u, carved ? { uWood: maps.hook, uWoodS: maps.hookS } : { uWood: maps.wood, uWoodS: maps.woodS });
    s.vertexShader = swap(s.vertexShader, [[inc('common'), inc('common') + 'varying vec3 vRound, vLong; varying vec2 vPeel; uniform float uTurn; varying float vAlong, vOpen;' + (carved ? 'attribute float aOpen;' : '')],
      [inc('begin_vertex'), inc('begin_vertex') + (carved ? 'vec3 lo_ = normalize(vec3(0., -1., 0.) + objectNormal * objectNormal.y + 1e-5), gr_ = cross(lo_, objectNormal); vPeel = uv; vOpen = aOpen;'
        : 'float ga = atan(position.z, position.x); vec3 gr_ = vec3(-sin(ga), 0., cos(ga)), lo_ = vec3(0., -1., 0.); vPeel = vec2(clamp(-position.y / 10., .0005, 1.), uv.x + uTurn); vOpen = 1.;') + 'vRound = mat3(modelViewMatrix) * gr_; vLong = mat3(modelViewMatrix) * lo_; vAlong = -position.y;']]);
    s.fragmentShader = swap(s.fragmentShader, [[inc('common'), inc('common') + 'varying vec3 vRound, vLong; varying vec2 vPeel; varying float vAlong, vOpen; uniform sampler2D uWood, uWoodS; uniform highp sampler2D uGrip; float shutN = 1.;'],
      [inc('map_fragment'), 'vec3 ws = texture2D(uWoodS, vPeel).rgb; diffuseColor.rgb *= texture2D(uWood, vPeel, -.5).rgb;'],
      [inc('roughnessmap_fragment'), 'float roughnessFactor = clamp(ws.b + .08, .05, 1.);'],
      [inc('normal_fragment_maps'), `vec3 smoothN = normal; normal = normalize(normal + (normalize(vLong) * (ws.r - .502) + normalize(vRound) * (ws.g - .502)) * ${carved ? '2.2' : '1.5'});
        vec4 gr = texture2D(uGrip, vec2(clamp(vAlong / ${NEEDLE.toFixed(1)}, 0., 1.), .5)); shutN = clamp(1. - gr.w - dot(smoothN, gr.xyz), .12, 1.) * vOpen;`],
      [inc('clearcoat_normal_fragment_maps'), 'clearcoatNormal = normalize(mix(smoothN, normal, .35));'],
      [inc('aomap_fragment'), 'reflectedLight.indirectDiffuse *= shutN; reflectedLight.indirectSpecular *= shutN; clearcoatSpecularIndirect *= shutN; reflectedLight.directDiffuse *= mix(1., shutN, .35);']]); };
  m.customProgramCacheKey = () => carved ? 'carved' : 'wood'; return m; };
const brass = new THREE.MeshStandardMaterial({ color: 0xd9a648, roughness: .26, metalness: 1 }), lacquer = new THREE.MeshPhysicalMaterial({ roughness: .5, clearcoat: 1, clearcoatRoughness: .08 });
class Needle {
  constructor(parent, turn = 0) {
    this.grip = new Float32Array(RINGS * 4);
    this.half = new Uint16Array(RINGS * 4); this.tex = new THREE.DataTexture(this.half, RINGS, 1, THREE.RGBAFormat, THREE.HalfFloatType); this.tex.magFilter = this.tex.minFilter = THREE.LinearFilter; this.tex.needsUpdate = true;
    this.o = new THREE.Group(); const a = new THREE.Mesh(needleGeo, woodMat({ uGrip: { value: this.tex }, uTurn: { value: turn } })), b = new THREE.Mesh(capGeo, lacquer), c = new THREE.Mesh(collarGeo, brass); b.position.y = c.position.y = -NEEDLE;
    for (const m of [a, b, c]) m.castShadow = m.receiveShadow = true; this.o.add(a, b, c); parent.add(this.o); }
  put(n) { this.n = n; this.o.visible = !!n; if (n) { this.o.position.set(...n.T); this.o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...n.D)); } }
}

/* ---------- crochet hooks: walnut, turned and carved in blender/hook_shape.py, with a brass band ---------- */
const hookGeo = (() => { const H = root.HOOK_SHAPE, R = H.rows, S = H.sides, W = S + 1, raw = atob(H.data), b = new Uint8Array(raw.length); for (let i = 0; i < b.length; i++) b[i] = raw.charCodeAt(i);
  const q = new Int16Array(b.buffer), pos = new Float32Array(R * W * 3), uv = new Float32Array(R * W * 2), open = new Float32Array(R * W), idx = [];
  for (let i = 0, n = 0; i < R; i++) for (let j = 0; j < W; j++, n++) { pos[n * 3] = q[n * 4] / 6e4; pos[n * 3 + 1] = -q[n * 4 + 2] / 3500; pos[n * 3 + 2] = q[n * 4 + 1] / 6e4; open[n] = q[n * 4 + 3] / 3e4; uv[n * 2] = Math.min(.9995, Math.max(.0005, H.u[i])); uv[n * 2 + 1] = j / S; }
  for (let i = 0; i < R - 1; i++) for (let j = 0; j < S; j++) { const a = i * W + j, c = a + W; idx.push(a, a + 1, c, c, a + 1, c + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('aOpen', new THREE.BufferAttribute(open, 1)); g.setIndex(idx); g.computeVertexNormals();
  // the two edges of the sheet meet at the back: give them one direction there
  const N = g.attributes.normal, v = new THREE.Vector3(), w = new THREE.Vector3(); for (let i = 0; i < R; i++) { v.fromBufferAttribute(N, i * W).add(w.fromBufferAttribute(N, i * W + S)).normalize(); if (!i) v.set(0, 1, 0); if (i === R - 1) v.set(0, -1, 0);
    for (const j of i && i < R - 1 ? [0, S] : Array.from({ length: W }, (_, j) => j)) N.setXYZ(i * W + j, v.x, v.y, v.z); } return g; })();
const bandGeo = turned_([[.15, -2.915], [.196, -2.91], [.206, -2.895], [.206, -2.865], [.194, -2.85], [.190, -2.835], [.190, -2.70], [.194, -2.685], [.203, -2.67], [.203, -2.645], [.194, -2.63], [.18, -2.622], [.15, -2.62]], 64);
class Hook {
  constructor(parent, size = 1) {
    this.size = size; this.grip = new Float32Array(RINGS * 4); this.half = new Uint16Array(RINGS * 4); this.tex = new THREE.DataTexture(this.half, RINGS, 1, THREE.RGBAFormat, THREE.HalfFloatType); this.tex.magFilter = this.tex.minFilter = THREE.LinearFilter; this.tex.needsUpdate = true;
    this.o = new THREE.Group(); this.o.scale.setScalar(size); for (const [g, mat] of [[hookGeo, woodMat({ uGrip: { value: this.tex }, uTurn: { value: 0 } }, true)], [bandGeo, brass]]) { const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; this.o.add(m); } parent.add(this.o); }
  thick(s) { return Math.min(.15, .06 + s * .5) * this.size; }
  put(h) { this.n = h; this.o.visible = !!h; if (h) { const Y = new THREE.Vector3(...h.D), Z = new THREE.Vector3(...h.U); this.o.position.set(...h.T); this.o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(Y, Z), Y, Z)); } }
}

/* ---------- soft shade where things touch ---------- */
// Each bit of yarn blocks some light from its neighbours. Added up as one direction and one amount per ring,
// which is smooth, and quick enough to redo for every frame.
function shade(yarns, needles, view) {
  const pts = [], STEP = 2, CELL = .42, hashOf = (x, y, z) => (Math.floor(x / CELL) + 512) * 1048576 + (Math.floor(y / CELL) + 512) * 1024 + Math.floor(z / CELL) + 512, grid = new Map(); yarns = yarns.filter(y => y.m.visible && y.P && !y.still);
  yarns.forEach((y, k) => { const P = y.P, ox = y.m.position.x; for (let i = 0; i < y.n; i += STEP) { const a = i * 3, b = Math.min(i + STEP, y.n - 1) * 3, p = { y, k, i, x: P[a] + ox, yy: P[a + 1], z: P[a + 2], l: Math.hypot(P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]), v: [0, 0, 0, 0] }; pts.push(p); const h = hashOf(p.x, p.yy, p.z), c = grid.get(h); if (c) c.push(p); else grid.set(h, [p]); } });
  for (const p of pts) { const v = p.v;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) { const L = grid.get(hashOf(p.x + a * CELL, p.yy + b * CELL, p.z + c * CELL)); if (!L) continue;
      for (const q of L) { if (q.k === p.k && Math.abs(q.i - p.i) < 9) continue; const x = q.x - p.x, y = q.yy - p.yy, z = q.z - p.z, d2 = x * x + y * y + z * z; if (d2 > CELL * CELL) continue; const d = Math.sqrt(d2) || 1e-3, w = q.l * .2 / (Math.PI * Math.max(d2, .026)) * (1 - d2 / (CELL * CELL)) * 1.25;
        v[0] += x / d * w * .5; v[1] += y / d * w * .5; v[2] += z / d * w * .5; v[3] += w * .25; } }
    for (const n of needles) { if (!n.n) continue; const T = n.n.T, D = n.n.D, x = p.x - T[0], y = p.yy - T[1], z = p.z - T[2], s = -(x * D[0] + y * D[1] + z * D[2]); if (s < -.15 || s > NEEDLE) continue; const rx = -(x + D[0] * s), ry = -(y + D[1] * s), rz = -(z + D[2] * s), d = Math.hypot(rx, ry, rz) || 1e-3; if (d > 1) continue; const w = Math.min(1, (n.thick ? n.thick(Math.max(0, s)) : Knit.thick(Math.max(0, s))) / d) * (1 - d); v[0] += rx / d * w * .5; v[1] += ry / d * w * .5; v[2] += rz / d * w * .5; v[3] += w * .25; } }
  for (const p of pts) { const D = p.y.data, n = p.y.n; for (let j = 0; j < STEP && p.i + j < n; j++) D.set(p.v, (p.i + j) * 12 + 8); }
  for (const y of yarns) { const D = y.data; for (let i = 1; i < y.n - 1; i += 2) for (let k = 8; k < 12; k++) D[i * 12 + k] = (D[i * 12 + k - 12] + D[i * 12 + k + 12]) / 2; y.u.uRope.value.needsUpdate = true; if (y.opt.still) y.still = true; }
  const V = new THREE.Vector3();
  for (const n of needles) { if (!n.n) continue; const G = n.grip.fill(0), T = n.n.T, D = n.n.D;
    for (const p of pts) { const x = p.x - T[0], y = p.yy - T[1], z = p.z - T[2], s = -(x * D[0] + y * D[1] + z * D[2]); if (s < -.5 || s > NEEDLE + .5) continue; const rx = x + D[0] * s, ry = y + D[1] * s, rz = z + D[2] * s, d = Math.hypot(rx, ry, rz) || 1e-3; if (d > .75) continue;
      const g = Math.max(.02, d - (n.size ? .15 * n.size : Knit.rN)), c = s / (n.size || 1) / NEEDLE * (RINGS - 1); for (let i = Math.max(0, Math.ceil(c - 6)); i <= Math.min(RINGS - 1, c + 6); i++) { const e = (i - c) * NEEDLE / (RINGS - 1), w = p.l * .2 / (Math.PI * (g * g + e * e + .012)) * (n.size ? .42 : .75), o = i * 4; G[o] += rx / d * w * .5; G[o + 1] += ry / d * w * .5; G[o + 2] += rz / d * w * .5; G[o + 3] += w * .25; } }
    // the needle's shader works in the camera's directions
    for (let i = 0; i < RINGS; i++) { const o = i * 4; V.set(G[o], G[o + 1], G[o + 2]).applyMatrix3(view); n.half[o] = THREE.DataUtils.toHalfFloat(V.x); n.half[o + 1] = THREE.DataUtils.toHalfFloat(V.y); n.half[o + 2] = THREE.DataUtils.toHalfFloat(V.z); n.half[o + 3] = THREE.DataUtils.toHalfFloat(Math.min(1, G[o + 3])); } n.tex.needsUpdate = true; }
}

/* ---------- light: a small photo studio, tinted by the page behind ---------- */
let envMap = null;
function studio(gl, scene, page) {
  const s = new THREE.Scene(), box = (w, h, x, y, z, power, tint = 0xffffff) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(tint).multiplyScalar(power), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  const wall = new THREE.Color(page).lerp(new THREE.Color(.62, .60, .60), .62); s.add(new THREE.Mesh(new THREE.SphereGeometry(20, 24, 16), new THREE.MeshBasicMaterial({ color: wall.clone().multiplyScalar(.62), side: THREE.BackSide })));
  const floor = new THREE.Mesh(new THREE.CircleGeometry(16, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(page).lerp(new THREE.Color(.4, .38, .38), .5).multiplyScalar(.55) })); floor.rotation.x = -Math.PI / 2; floor.position.y = -6; s.add(floor);
  box(9, 5, -5, 10, 5, 6.5, 0xfff4e4); box(2.2, 10, 11, 3, 3, 3.6); box(10, 1.4, 1, 5, 12, 2.6); box(8, 3, 3, 6, -11, 3);
  const p = new THREE.PMREMGenerator(gl), t = p.fromScene(s, .02); envMap?.dispose(); envMap = t; scene.environment = t.texture; p.dispose(); s.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); });
}

// if frames come too slowly while something is moving, use less detail
let slow = 0, seen = 0;
function pace(dt) { if (dt > 1) return false; seen++; if (dt > .034) slow++; if (seen < 40 && slow < 26) return false; const bad = slow > 25; seen = slow = 0; if (bad && level) { level--; return true; } return false; }

root.Look = { Yarn, Needle, Hook, shade, studio, pace, lacquer, ready: Promise.all(waits), pixels: () => Math.min(devicePixelRatio, LEVELS[level].px), get level() { return level; }, set level(v) { level = v; } };
})(window);
