{
const $ = id => document.getElementById(id);
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('knit.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('knit.' + k, JSON.stringify(v)); } catch {} } };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- lessons. {R} {L} are the hands' needles, {r} {l} directions, {cc} the way round ---------- */
const LESSONS = {
  on: { name: 'Cast on', start: 2, end: 8, intro: 'Put the first row of loops on a needle. This is the thumb loop, the quickest way to begin. White is the loop you’re making.', unit: 'loops on the needle',
    steps: [
      ['Loop', 'Take the yarn round in a circle: to the {l}, up, over the top and back down, until it crosses in front of where it started.', 'Round your thumb is easiest. If the crossing comes undone, the loop won’t hold.', 'Yarn'],
      ['On', 'Turn the loop to face the tip and slip it over the needle.', 'Keep a finger on the last loop so it doesn’t slide off.', 'Loop'],
      ['Snug', 'Pull the ball end until the loop hugs the needle, then push it along beside the others.', 'Snug, not tight. You need to fit a second needle in here on the next row.', 'Yarn']],
    done: 'That’s a row of loops. Move the needle to your other hand and go to Knit.',
    more: ['How to make the slip knot', 'Your first loop is a slip knot. Lay the yarn in a ring with the ball end on top. Reach through the ring, pull a bit of the ball end up through it, and put that new loop on the needle. Pull both ends to tighten.'] },
  knit: { name: 'Knit', start: 2, end: 7, intro: 'Blue is what you’ve already knitted. Red is the yarn you’re working with. White is the stitch you’re on.', unit: 'stitches on the {R} needle',
    steps: [
      ['In', 'Yarn at the back. Slide the {R} needle into the front of the white stitch, from {l} to {r}, and under the {L} needle.', 'The needles make an X with the {R} one behind. If it’s in front, you’re set up to purl.', '{R} needle'],
      ['Around', 'Take the yarn {cc} round the tip of the {R} needle: behind it, forward between the two needles, and off to the {r}.', 'Keep it lightly snug. Going round the other way twists the stitch.', 'Yarn'],
      ['Through', 'Draw the {R} needle back and down until its tip ducks under the {L} needle, bringing the red loop to the front.', 'This is where loops get lost. Move slowly and keep the yarn snug.', '{R} needle'],
      ['Off', 'Slide the white stitch off the end of the {L} needle. The red loop stays on the {R} one.', 'The old stitch now hangs under the new one and can’t unravel. Let go of just one.', '{R} needle']],
    done: 'Row finished. Swap hands so the full needle is on the {l}, and start again.',
    more: ['If it goes wrong', 'A stitch fell off: put the {L} needle back through the loop before it drops any further. An extra stitch appeared: you probably wrapped the yarn twice, or brought it over the needle between stitches. Too tight to get in: hold the yarn looser on the next row.'] },
  purl: { name: 'Purl', start: 2, end: 7, intro: 'A purl is a knit stitch made from the other side. Knit leaves a V facing you, purl leaves a bump.', unit: 'stitches on the {R} needle',
    steps: [
      ['In', 'Yarn at the front. Slide the {R} needle into the white stitch from {r} to {l}, so its tip comes out in front of the {L} needle.', 'The X is the other way round from knitting: the {R} needle is in front.', '{R} needle'],
      ['Around', 'Take the yarn over the top of the {R} needle, down between the two needles, and back under to the front.', 'It’s {cc} again, the same as knitting.', 'Yarn'],
      ['Through', 'Push the tip down and away from you, out of the white stitch, so the red loop goes through to the back.', 'Lean the tip against the {L} needle to keep hold of the loop.', '{R} needle'],
      ['Off', 'Slide the white stitch off the end of the {L} needle.', 'Look for the bump sitting under the new loop. That’s a purl.', '{R} needle']],
    done: 'Row finished. Swap hands so the full needle is on the {l}, and start again.',
    more: ['Moving the yarn between knit and purl', 'Yarn goes to the back to knit and to the front to purl. When you switch in the middle of a row, move it between the needle tips, not over the top of the needle. Over the top makes an extra stitch and a hole.'] },
  off: { name: 'Cast off', start: 2, end: 7, intro: 'Close the last row so it can’t unravel. Also called binding off.', unit: 'stitches cast off',
    steps: [
      ['Knit one', 'Knit the next stitch as usual, so there are two on the {R} needle.', 'Knit loosely here. A tight edge won’t stretch.', '{R} needle'],
      ['In', 'Slip the {L} tip into the first of the two, the one further from the tip.', 'Go in at the front, from {l} to {r}.', '{L} needle'],
      ['Over', 'Lift that stitch up, over the second one, and past the tip of the {R} needle.', 'Hold the second stitch with a finger so it stays put.', '{L} needle'],
      ['Drop', 'Let it go. It closes round the stitch beside it, and one stitch is left on the {R} needle.', 'A neat row of sideways Vs is building along the top.', '{L} needle']],
    done: 'One stitch left. Cut the yarn, pull the end through that last loop, and tighten.',
    more: ['The last stitch', 'Leave about 15 cm (6 in) of yarn when you cut. Pull it right through the last loop, then weave the end back and forth through the fabric with a blunt needle to hide it.'] },
  fabric: { name: 'Patterns' }
};
const PATS = {
  Stockinette: ['Knit one side, purl the other. Smooth in front, bumpy behind, and the edges curl.', () => 1],
  Garter: ['Knit every row. Thick, squashy, lies flat, and looks the same on both sides.', r => (r + 1) % 2],
  'Rib 1×1': ['Knit one, purl one. Stretchy, good for cuffs and hats.', (r, c) => (c + 1) % 2],
  'Rib 2×2': ['Knit two, purl two. The classic hat brim.', (r, c) => +(c % 4 < 2)],
  Seed: ['Swap knits and purls every stitch and every row. Pebbly and flat.', (r, c) => (r + c + 1) % 2],
  Basket: ['Blocks of knit and purl that look woven.', (r, c) => (Math.floor(r / 4) + Math.floor(c / 4) + 1) % 2]
};
const make = f => Array.from({ length: 8 }, (_, r) => Array.from({ length: 8 }, (_, c) => +f(r, c)));

/* ---------- state ---------- */
let lesson = store.get('lesson', 'knit'); if (!LESSONS[lesson]) lesson = 'knit';
let left = store.get('left', false), speed = store.get('speed', 1), keep = store.get('keep', false);
let grid = store.get('grid', null); if (!Array.isArray(grid) || grid.length !== 8) grid = make(PATS['Rib 2×2'][1]);
let k = 2, step = 0, u = 0, playing = false, finished = false, turned = false, history = [], dirty = true, pathDots = [];
const hash = () => { const h = location.hash.slice(1); if (LESSONS[h] && h !== lesson) open(h); };

/* ---------- drawing ---------- */
const canvas = $('c'), stage = $('stage'), css = n => { const e = document.createElement('i'); e.style.color = `var(--${n})`; stage.append(e); const c = getComputedStyle(e).color; e.remove(); return new THREE.Color(c); };
const gl = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true }); gl.setPixelRatio(Math.min(devicePixelRatio, 2));
gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, 1, 60), world = new THREE.Group(), fabric = new THREE.Group(); scene.add(world, fabric);
scene.add(new THREE.HemisphereLight(0xffffff, 0xb48aa0, 1.5));
const sun = new THREE.DirectionalLight(0xfff6e6, 2.6); sun.position.set(-4, 9, 7); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 6, bottom: -6, near: 1, far: 25 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .02; sun.shadow.radius = 4; scene.add(sun);
const rim = new THREE.DirectionalLight(0xffffff, .9); rim.position.set(5, 3, -7); scene.add(rim);

// plied wool: diagonal strands with a little fuzz, as a bump map
const wool = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), d = x.createImageData(128, 128); let s = 7; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (let j = 0; j < 128; j++) for (let i = 0; i < 128; i++) { const a = (i / 128 + j / 128) * 3 % 1, ply = Math.pow(Math.sin(Math.PI * a), .6), fib = .5 + .5 * Math.sin((i / 128 * 2 - j / 128 * 3) * 6.283 * 5), v = 255 * (.12 + .7 * ply + .12 * fib * ply + .1 * rnd()), o = (j * 128 + i) * 4; d.data[o] = d.data[o + 1] = d.data[o + 2] = v; d.data[o + 3] = 255; }
  x.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; })();
const woolMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, bumpMap: wool, bumpScale: 2.2 });
const SIDES = 10, ring = Array.from({ length: SIDES + 1 }, (_, i) => [Math.cos(i / SIDES * 2 * Math.PI), Math.sin(i / SIDES * 2 * Math.PI)]);
class Yarn {
  constructor(parent) { this.g = new THREE.BufferGeometry(); this.m = new THREE.Mesh(this.g, woolMat); this.m.castShadow = this.m.receiveShadow = true; this.m.frustumCulled = false; parent.add(this.m); this.n = 0; }
  size(n) { if (n === this.n) return; this.n = n; const W = SIDES + 1, v = n * W, idx = new Uint32Array((n - 1) * SIDES * 6); let o = 0;
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < SIDES; j++) { const a = i * W + j, b = a + W; idx.set([a, a + 1, b, b, a + 1, b + 1], o); o += 6; }
    this.g.dispose(); this.g.setIndex(new THREE.BufferAttribute(idx, 1)); for (const [q, s] of [['position', 3], ['normal', 3], ['color', 3], ['uv', 2]]) this.g.setAttribute(q, new THREE.BufferAttribute(new Float32Array(v * s), s)); }
  draw(P, color, mark, markColor, r = Knit.rY) {
    const n = P.length / 3; this.size(n); const p = this.g.attributes.position.array, q = this.g.attributes.normal.array, c = this.g.attributes.color.array, t = this.g.attributes.uv.array;
    let nx = 0, ny = 0, nz = 1, along = 0, o = 0, w = 0;
    for (let i = 0; i < n; i++) { const a = Math.max(i - 1, 0) * 3, b = Math.min(i + 1, n - 1) * 3; let tx = P[b] - P[a], ty = P[b + 1] - P[a + 1], tz = P[b + 2] - P[a + 2]; const l = Math.hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l;
      let d = nx * tx + ny * ty + nz * tz; nx -= d * tx; ny -= d * ty; nz -= d * tz; let m = Math.hypot(nx, ny, nz); if (m < 1e-4) { nx = ty; ny = -tx; nz = 0; m = Math.hypot(nx, ny) || 1; } nx /= m; ny /= m; nz /= m;
      const bx = ty * nz - tz * ny, by = tz * nx - tx * nz, bz = tx * ny - ty * nx; if (i) along += Math.hypot(P[i * 3] - P[i * 3 - 3], P[i * 3 + 1] - P[i * 3 - 2], P[i * 3 + 2] - P[i * 3 - 1]);
      const f = mark ? Math.max(0, Math.min(1, Math.min(i - mark[0], mark[1] - i) / 5)) : 0, R = color.r + (markColor.r - color.r) * f, G = color.g + (markColor.g - color.g) * f, B = color.b + (markColor.b - color.b) * f;
      for (let j = 0; j <= SIDES; j++) { const [ca, sa] = ring[j], x = nx * ca + bx * sa, y = ny * ca + by * sa, z = nz * ca + bz * sa; p[o] = P[i * 3] + x * r; p[o + 1] = P[i * 3 + 1] + y * r; p[o + 2] = P[i * 3 + 2] + z * r; q[o] = x; q[o + 1] = y; q[o + 2] = z; c[o] = R; c[o + 1] = G; c[o + 2] = B; o += 3; t[w++] = along * 1.5; t[w++] = j / SIDES; } }
    for (const a of Object.values(this.g.attributes)) a.needsUpdate = true;
  }
}
const steel = new THREE.MeshStandardMaterial({ roughness: .32, metalness: .15 }), knobMat = new THREE.MeshStandardMaterial({ roughness: .5 });
const needleGeo = (() => { const pts = [new THREE.Vector2(0, .05)]; for (let i = 0; i <= 16; i++) { const s = i / 16 * .85; pts.push(new THREE.Vector2(Knit.thick(s), -s)); } pts.push(new THREE.Vector2(Knit.rN, -9.5)); return new THREE.LatheGeometry(pts.reverse(), 28); })();
class Needle { constructor() { this.o = new THREE.Group(); const a = new THREE.Mesh(needleGeo, steel), b = new THREE.Mesh(new THREE.SphereGeometry(.42, 24, 16), knobMat); b.position.y = -9.5; b.scale.y = .7; a.castShadow = a.receiveShadow = b.castShadow = true; this.o.add(a, b); world.add(this.o); }
  put(n) { this.o.visible = !!n; if (n) { this.o.position.set(...n.T); this.o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...n.D)); } } }
const NL = new Needle(), NR = new Needle(), yOld = new Yarn(world), yNew = new Yarn(world), yBall = new Yarn(world), ySw = new Yarn(fabric);
const grip = new THREE.Mesh(new THREE.TorusGeometry(.3, .055, 12, 36), new THREE.MeshBasicMaterial({ depthTest: false, transparent: true })); grip.renderOrder = 5; world.add(grip);
const dotGeo = new THREE.SphereGeometry(.05, 10, 8), dotMat = new THREE.MeshBasicMaterial({ depthTest: false, transparent: true }), dots = new THREE.InstancedMesh(dotGeo, dotMat, 20); dots.renderOrder = 4; dots.frustumCulled = false; world.add(dots);
let col = {};
function paint() { for (const c of ['old', 'red', 'pick', 'steel', 'ink', 'panel']) col[c] = css(c); steel.color.copy(col.steel); knobMat.color.copy(col.red); grip.material.color.copy(col.ink); dotMat.color.copy(col.ink); placeBall(); dirty = true; }
function placeBall() { if (lesson !== 'fabric') yBall.draw(Knit.ball(...Knit.ballAt[lesson], 1.05), col.red, null, col.red); }

/* ---------- camera ---------- */
const VIEWS = { 'Your view': [-.12, .56], 'Straight on': [0, .08], 'From above': [0, 1.15], 'Behind': [Math.PI - .25, .45] }, SW = { Straight: [0, .05], Angled: [-.5, .3] };
let yaw = -.12, pitch = .56, zoom = 1, goal = null;
const aim = new THREE.Vector3();
function lens() { const w = stage.clientWidth, h = stage.clientHeight, ar = w / h, fab = lesson === 'fabric', on = lesson === 'on', wide = fab ? 9.8 : ar > 1 ? 8.8 : 7.2, high = fab ? 7.6 : on ? 5.8 : 6, half = Math.tan(14 * Math.PI / 180), d = Math.max(high / 2 / half, wide / 2 / half / ar) * zoom, m = left && !fab ? -1 : 1;
  aim.set(fab ? 0 : (on ? .3 : .55) * m, fab ? (ar < 1.2 ? .5 : .1) : (on ? -1.0 : -.95) + (ar < 1.2 ? .3 : 0), 0); const y = yaw; cam.aspect = ar; cam.position.set(aim.x + d * Math.sin(y) * Math.cos(pitch), aim.y + d * Math.sin(pitch), aim.z + d * Math.cos(y) * Math.cos(pitch)); cam.far = d + 30; cam.near = Math.max(.5, d - 14); cam.lookAt(aim); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); }
const v3 = new THREE.Vector3(), scr = p => { v3.set(...p); world.localToWorld(v3); v3.project(cam); return [(v3.x + 1) / 2 * stage.clientWidth, (1 - v3.y) / 2 * stage.clientHeight]; };

/* ---------- a frame ---------- */
let P = null;
const legs = () => lesson === 'off' && step === 0 ? 4 : 1, leg = () => { const n = legs(), i = Math.min(n - 1, Math.floor(u * n + 1e-6)); return [i / n, (i + 1) / n]; };
const tags = {}; const tag = (id, text, p, cls = '', dx = 0, dy = 0) => { let e = tags[id]; if (!e) { e = tags[id] = document.createElement('div'); $('tags').append(e); } e.className = 'tag ' + cls; if (e.textContent !== text) e.textContent = text; e.hidden = !p; if (!p) return; const [x, y] = scr(p), w = e.offsetWidth, W = stage.clientWidth, H = stage.clientHeight, edge = H < 420 ? 50 : 70; e.style.transform = `translate(${Math.max(6, Math.min(W - w - 6, x - w / 2 + dx))}px,${Math.max(edge, Math.min(H - edge, y - 13 + dy))}px)`; };
function draw() {
  const fab = lesson === 'fabric'; world.visible = !fab; fabric.visible = fab; world.scale.x = left ? -1 : 1; world.updateMatrixWorld(); lens();
  if (fab) { for (const i in tags) tags[i].hidden = true; gl.render(scene, cam); return; }
  P = Knit.pose(lesson, k, step, u); NL.put(P.L); NR.put(P.Rn);
  const o = P.strands.find(s => s.kind === 'old'), n = P.strands.find(s => s.kind === 'new');
  yOld.m.visible = !!o; if (o) yOld.draw(o.P, col.old, lesson === 'off' && step > 0 ? null : o.mark, col.pick);
  yBall.m.position.x = P.ballX || 0; yNew.draw(n.P, col.red, lesson === 'on' || lesson === 'off' && step > 0 ? n.mark : null, n.fade ? col.pick.clone().lerp(col.red, n.fade) : col.pick);
  grip.visible = dots.visible = !finished; grip.position.set(...P.handle); grip.quaternion.copy(cam.quaternion); if (left) { grip.quaternion.y *= -1; grip.quaternion.z *= -1; }
  const M = new THREE.Matrix4(), Z = new THREE.Matrix4().makeScale(0, 0, 0); const n0 = pathDots.length - 1, [la, lb] = leg(); for (let i = 0; i < 20; i++) { const q = la + (lb - la) * (i + 1) / 20; dots.setMatrixAt(i, n0 > 0 && q > u + .03 * (lb - la) ? M.makeTranslation(...pathDots[Math.min(n0, Math.round(q * n0 - 1e-3))]) : Z); } dots.instanceMatrix.needsUpdate = true;
  const w = stage.clientWidth, away = w < 500 ? 2.2 : 3.1;
  const hs = scr(P.handle), clear = p => { if (!p) return null; const s = scr(p); return Math.abs(s[0] - hs[0]) < (w < 500 ? 130 : 105) && Math.abs(s[1] - 34 - hs[1]) < 62 ? null : p; };
  tag('l', word('{L} needle').replace(/^./, c => c.toUpperCase()), clear(P.L ? Knit.axis(P.L, away + 1.1) : null), '', 0, -34);
  tag('r', word('{R} needle').replace(/^./, c => c.toUpperCase()), clear(P.L ? Knit.axis(P.Rn, away + (step ? 1.4 : .4)) : Knit.axis(P.Rn, away + 1)), '', 0, -34);
  const s = LESSONS[lesson].steps[step], idle = !playing && !drag && !finished;
  tag('go', bare && playing ? s[0] : (bare ? s[0] + ': ' : '') + (u < .02 ? (bare ? 'drag me' : 'Drag me') : (bare ? 'keep going' : 'Keep going')), idle || bare && playing ? P.handle : null, 'go', 0, -40);
  gl.render(scene, cam);
}
const word = t => t.replace(/\{(R|L|r|l|cc)\}/g, (_, c) => c === 'cc' ? (left ? 'clockwise' : 'counterclockwise') : ((c === 'R' || c === 'r') !== left) ? 'right' : 'left');

/* ---------- lesson panel ---------- */
$('nav').innerHTML = Object.entries(LESSONS).map(([id, l]) => `<button id="go-${id}" data-l="${id}">${l.name}</button>`).join('');
const choose = (box, opts, get, set) => { opts.forEach(([t, v], i) => { const b = document.createElement('button'); b.id = box + i; b.textContent = t; b.onclick = () => { set(v); mark(); }; $(box).append(b); }); const mark = () => opts.forEach(([, v], i) => $(box + i).setAttribute('aria-pressed', get() === v)); mark(); return mark; };
choose('speed', [['Slow', .5], ['Steady', 1], ['Fast', 2.2]], () => speed, v => { speed = v; store.set('speed', v); });
choose('keep', [['One step', false], ['Whole row', true]], () => keep, v => { keep = v; store.set('keep', v); });
choose('hand', [['Right-handed', false], ['Left-handed', true]], () => left, v => { if (left !== v) yaw = -yaw; left = v; store.set('left', v); panel(); dirty = true; });
let viewMark, bare = false;
$('menu').onclick = () => { bare = !bare; document.body.classList.toggle('bare', bare); $('menu').textContent = bare ? 'Show menu' : 'Hide menu'; $('menu').setAttribute('aria-expanded', !bare); dirty = true; };
function views() { const set = lesson === 'fabric' ? SW : VIEWS; $('views').innerHTML = Object.keys(set).map((n, i) => `<button id="view${i}">${n}</button>`).join(''); Object.values(set).forEach((v, i) => $('view' + i).onclick = () => { goal = [left && lesson !== 'fabric' ? -v[0] : v[0], v[1]]; zoom = 1; if (calm) { [yaw, pitch] = goal; goal = null; } dirty = true; }); }
function panel() {
  const L = LESSONS[lesson], fab = lesson === 'fabric'; for (const b of $('nav').children) b.setAttribute('aria-current', b.dataset.l === lesson); $('lesson').hidden = fab; $('lesson').style.display = fab ? 'none' : 'contents'; $('swatch').hidden = !fab; $('play2').hidden = fab; if (fab) return;
  $('intro').textContent = word(L.intro);
  $('steps').innerHTML = L.steps.map((s, i) => `<li ${i === step && !finished ? 'aria-current="step"' : ''}><button class="word" id="step${i}">${s[0]}<i></i></button></li>`).join('');
  L.steps.forEach((s, i) => $('step' + i).onclick = () => { finishReset(); step = i; u = 0; playing = false; enter(); });
  $('say').textContent = word(finished ? L.done : L.steps[step][1]); $('tip').textContent = finished ? '' : word(L.steps[step][2]);
  const c = (lesson === 'off' ? k - 1 : k) + (finished ? 1 : 0); $('count').textContent = `${c} ${word(c === 1 ? L.unit.replace(/^(stitch|loop)(es|s)/, '$1') : L.unit)}`;
  $('more').firstElementChild.textContent = L.more[0]; $('more').lastElementChild.innerHTML = `<p>${word(L.more[1])}</p>`;
  bars(); button();
}
const bars = () => LESSONS[lesson].steps?.forEach((s, i) => { const e = $('step' + i)?.lastElementChild; if (e) e.style.width = (finished || i < step ? 100 : i === step ? u * 100 : 0) + '%'; });
const ICON = { play: 'M3 1.5v13l11-6.5z', pause: 'M3 2h3.5v12H3zM9.5 2H13v12H9.5z', again: 'M8 2a6 6 0 1 0 6 6h-2.2A3.8 3.8 0 1 1 8 4.2V7l4.5-4L8-.8z' };
const button = () => { const [t, i] = finished ? ['Start again', 'again'] : playing ? ['Pause', 'pause'] : ['Show me', 'play']; for (const b of [$('play'), $('play2')]) b.innerHTML = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="${ICON[i]}"/></svg>${t}`; $('next').disabled = finished; };
const finishReset = () => { if (finished) { finished = false; k = LESSONS[lesson].start; } };
function enter() { pathDots = finished ? [] : Array.from({ length: legs() * 40 + 1 }, (_, i) => Knit.pose(lesson, k, step, i / (legs() * 40)).handle); panel(); dirty = true; }
function forward() { const L = LESSONS[lesson]; u = 0; step++; if (step >= L.steps.length) { step = 0; k++; if (k >= L.end) { finished = true; playing = false; k = L.end - 1; step = L.steps.length - 1; u = 1; } } enter(); }
function backward() { if (finished) { finished = false; u = 0; } else if (u > .02) u = 0; else if (step) step--; else if (k > LESSONS[lesson].start) { k--; step = LESSONS[lesson].steps.length - 1; } playing = false; enter(); }
const play = () => { if (finished) { finishReset(); step = 0; u = 0; playing = false; enter(); return; } playing = !playing; button(); dirty = true; };
$('play').onclick = $('play2').onclick = play; $('next').onclick = () => { playing = false; forward(); }; $('back').onclick = backward;
function open(l) { lesson = l; store.set('lesson', l); step = 0; u = 0; finished = playing = false; k = LESSONS[l].start || 2; zoom = 1; goal = null; [yaw, pitch] = l === 'fabric' ? SW.Angled : VIEWS['Your view']; if (left && l !== 'fabric') yaw = -yaw; views(); if (l === 'fabric') { panel(); showGrid(); } else { placeBall(); enter(); } if (location.hash.slice(1) !== l) try { history_(l); } catch {} dirty = true; }
const history_ = l => { location.hash = l; };
$('nav').onclick = e => { const l = e.target.dataset.l; if (l) open(l); };
addEventListener('hashchange', hash);
addEventListener('keydown', e => { if (lesson === 'fabric' || e.metaKey || e.ctrlKey || e.altKey) return; const onBtn = e.target.closest?.('button,summary'); if (e.key === 'ArrowRight' && !finished) { playing = false; forward(); } else if (e.key === 'ArrowLeft') backward(); else if (e.key === ' ' && !onBtn) play(); else return; e.preventDefault(); });

/* ---------- patterns ---------- */
$('pats').innerHTML = Object.keys(PATS).map((n, i) => `<button class="btn" id="pat${i}">${n}</button>`).join('');
Object.keys(PATS).forEach((n, i) => $('pat' + i).onclick = () => { history.push(grid); grid = make(PATS[n][1]); showGrid(); });
$('chart').innerHTML = Array.from({ length: 64 }, (_, i) => `<button id="cell${i}" data-r="${7 - (i >> 3)}" data-c="${7 - i % 8}"></button>`).join('');
$('chart').onclick = e => { const d = e.target.dataset; if (d.r) flipCell(+d.r, +d.c); };
$('undo').onclick = () => { if (history.length) { grid = history.pop(); showGrid(); } };
$('flip').onclick = () => { turned = !turned; $('flip').textContent = turned ? 'Turn back to the front' : 'Turn it over'; if (calm) fabric.rotation.y = turned ? Math.PI : 0; dirty = true; };
const flipCell = (r, c) => { history.push(grid); grid = grid.map((row, i) => row.map((v, j) => i === r && j === c ? 1 - v : v)); showGrid(); };
function showGrid() {
  const same = Object.keys(PATS).find(n => JSON.stringify(make(PATS[n][1])) === JSON.stringify(grid)); store.set('grid', grid);
  $('pname').textContent = same || 'Your own pattern'; $('about').textContent = same ? PATS[same][0] : 'Click stitches on the chart or on the fabric to switch them between knit and purl.';
  Object.keys(PATS).forEach((n, i) => $('pat' + i).setAttribute('aria-pressed', n === same)); $('undo').disabled = !history.length;
  for (const b of $('chart').children) { const p = !grid[b.dataset.r][b.dataset.c]; b.toggleAttribute('data-p', p); b.setAttribute('aria-label', `Row ${+b.dataset.r + 1}, stitch ${+b.dataset.c + 1}: ${p ? 'purl' : 'knit'}`); }
  // odd rows are worked on the front from the right; even rows on the back, from the other end, with knit and purl swapped
  $('rows').innerHTML = grid.map((row, r) => { const s = r % 2 ? row.map(v => 1 - v).reverse() : row, out = []; for (let i = 0; i < 8;) { let j = i; while (j < 8 && s[j] === s[i]) j++; out.push((s[i] ? 'knit ' : 'purl ') + (j - i)); i = j; } return `<li><b>Row ${r + 1}</b><span>${out.join(', ')}</span></li>`; }).join('');
  ySw.draw(Knit.swatch(grid), col.old, null, col.pick, .115); dirty = true;
}

/* ---------- hands on ---------- */
let drag = null; const touches = new Map(); let pinch = 0;
const near = e => { if (lesson === 'fabric' || finished || !P) return 1e9; const b = canvas.getBoundingClientRect(), [x, y] = scr(P.handle); return Math.hypot(e.clientX - b.left - x, e.clientY - b.top - y); };
canvas.onpointerdown = e => { touches.set(e.pointerId, e); canvas.setPointerCapture(e.pointerId); if (touches.size === 2) { const [a, b] = [...touches.values()]; pinch = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); drag = null; return; }
  if (near(e) < (e.pointerType === 'touch' ? 56 : 38)) { playing = false; const b = canvas.getBoundingClientRect(), [x, y] = scr(P.handle); drag = { needle: true, dx: x - (e.clientX - b.left), dy: y - (e.clientY - b.top) }; button(); } else drag = { x: e.clientX, y: e.clientY, moved: 0 }; canvas.classList.add('grab'); goal = null; dirty = true; };
canvas.onpointermove = e => {
  if (touches.has(e.pointerId)) touches.set(e.pointerId, e);
  if (touches.size === 2) { const [a, b] = [...touches.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); zoom = Math.max(.45, Math.min(1.6, zoom * pinch / d)); pinch = d; dirty = true; return; }
  if (!drag) { canvas.classList.toggle('hand', near(e) < 38); return; }
  if (drag.needle) { const b = canvas.getBoundingClientRect(), x = e.clientX - b.left + drag.dx, y = e.clientY - b.top + drag.dy; let best = 1e9, bu = u; const near_ = [];
    // nearest place on the path, looking only a little way ahead and behind so it can't skip
    const n = pathDots.length - 1, [la, lb] = leg(), wide = lb - la, end = lb - (lb < 1 ? wide * .001 : 0);
    for (let j = -14; j <= 14; j++) { const q = Math.max(la, Math.min(end, u + j * .01 * wide)), f = q * n, i = Math.min(n - 1, Math.floor(f)), A = pathDots[i], B = pathDots[i + 1], g = f - i, s = scr([0, 1, 2].map(a => A[a] + (B[a] - A[a]) * g)), d = Math.hypot(s[0] - x, s[1] - y); near_.push([q, d]); best = Math.min(best, d); }
    // of the places about as close, take the furthest on: that carries you round turns and through pauses
    for (const [q, d] of near_) if (d <= best + 5) bu = q;
    u = bu; bars(); dirty = true; if (u > lb - .015 * wide) { if (lb < 1) { u = lb; drag = null; canvas.classList.remove('grab'); bars(); return; } drag = null; canvas.classList.remove('grab'); forward(); } return; }
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.moved += Math.abs(dx) + Math.abs(dy); drag.x = e.clientX; drag.y = e.clientY; yaw -= dx * .008; pitch = Math.max(-1.3, Math.min(1.45, pitch + dy * .008)); dirty = true; };
canvas.onpointerup = canvas.onpointercancel = e => { touches.delete(e.pointerId); const d = drag; drag = null; canvas.classList.remove('grab'); dirty = true;
  if (lesson === 'fabric' && d && d.moved < 6 && e.type === 'pointerup') { const b = canvas.getBoundingClientRect(), rc = new THREE.Raycaster(); rc.setFromCamera(new THREE.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), cam); const inv = fabric.matrixWorld.clone().invert(), ray = rc.ray.clone().applyMatrix4(inv), t = -ray.origin.z / ray.direction.z, x = ray.origin.x + ray.direction.x * t, y = ray.origin.y + ray.direction.y * t, c = Math.round(3.5 - x), r = Math.round(y / Knit.ROW + 3.5); if (c >= 0 && c < 8 && r >= 0 && r < 8) flipCell(r, c); } };
canvas.addEventListener('wheel', e => { e.preventDefault(); zoom = Math.max(.45, Math.min(1.6, zoom * Math.exp(e.deltaY * .001))); dirty = true; }, { passive: false });

/* ---------- music ---------- */
// browsers only allow sound after a tap, so it starts on the first one unless it was turned off before.
// the file has half a second of overlap at each end, so the loop points never land on the encoder's padding
let sound = null, vol = null, musicOn = false;
async function music(on) {
  musicOn = on; $('music').setAttribute('aria-pressed', on);
  if (!on) { if (sound) { vol.gain.setTargetAtTime(0, sound.currentTime, .08); setTimeout(() => { if (!musicOn) sound.suspend(); }, 400); } return; }
  try {
    if (!sound) { sound = new AudioContext(); vol = sound.createGain(); vol.gain.value = 0; vol.connect(sound.destination); sound.resume();
      const src = sound.createBufferSource(); src.buffer = await sound.decodeAudioData(await (await fetch('music.m4a')).arrayBuffer()); src.loop = true; src.loopStart = .5; src.loopEnd = 60.5; src.connect(vol); src.start(0, .5); }
    else sound.resume();
    if (musicOn) vol.gain.setTargetAtTime(.3, sound.currentTime, .5);
  } catch { sound = null; musicOn = false; $('music').setAttribute('aria-pressed', false); }
}
$('music').onclick = () => { store.set('music', !musicOn); music(!musicOn); };
const firstTap = e => { if (e.target.closest?.('#music')) return; for (const t of ['pointerup', 'click', 'keydown']) removeEventListener(t, firstTap); if (!musicOn && store.get('music', true)) music(true); };
for (const t of ['pointerup', 'click', 'keydown']) addEventListener(t, firstTap);
document.addEventListener('visibilitychange', () => { if (sound && musicOn) document.hidden ? sound.suspend() : sound.resume(); });

/* ---------- run ---------- */
// Instagram's own browser stays upright, so point people to one that turns
if (/Instagram/.test(navigator.userAgent) && !store.get('instaTip', false)) { $('insta').hidden = false; $('insta').lastElementChild.onclick = () => { $('insta').hidden = true; store.set('instaTip', true); }; }
const size = new ResizeObserver(() => { gl.setSize(stage.clientWidth, stage.clientHeight, false); dirty = true; }); size.observe(stage);
const theme = new MutationObserver(() => { paint(); if (lesson === 'fabric') showGrid(); }); theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { paint(); if (lesson === 'fabric') showGrid(); });
let was = 0;
function tick(now) { const dt = Math.min(.05, (now - was) / 1000); was = now;
  if (playing) { u += dt * speed / (lesson === 'off' && step === 0 ? 8 : 3.4); if (u >= 1) { if (!keep) playing = false; forward(); } else bars(); dirty = true; }
  if (goal) { const f = 1 - Math.exp(-dt * 7); yaw += (goal[0] - yaw) * f; pitch += (goal[1] - pitch) * f; if (Math.hypot(goal[0] - yaw, goal[1] - pitch) < .004) goal = null; dirty = true; }
  const ry = turned ? Math.PI : 0; if (lesson === 'fabric' && Math.abs(fabric.rotation.y - ry) > .002) { fabric.rotation.y += (ry - fabric.rotation.y) * (1 - Math.exp(-dt * 5)); dirty = true; }
  if (dirty) { dirty = false; draw(); } requestAnimationFrame(tick); }
$('wait').remove(); paint();
{ const h = location.hash.slice(1); open(LESSONS[h] ? h : lesson); }
document.fonts?.ready.then(() => dirty = true);
requestAnimationFrame(tick);
}
