{
const $ = id => document.getElementById(id);
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('knit.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('knit.' + k, JSON.stringify(v)); } catch {} } };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- lessons. {R} {L} are the hands' needles, {r} {l} directions, {cc} the way round, {new} {old} the yarn colours ---------- */
const LESSONS = {
  on: { name: 'Cast on', start: 2, end: 8, intro: 'Put the first row of loops on a needle. This is the thumb loop, the quickest way to begin. White is the loop you’re making.', unit: 'loops on the needle',
    steps: [
      ['Loop', 'Take the yarn round in a circle: to the {l}, up, over the top and back down, until it crosses in front of where it started.', 'Round your thumb is easiest. If the crossing comes undone, the loop won’t hold.', 'Yarn'],
      ['On', 'Turn the loop to face the tip and slip it over the needle.', 'Keep a finger on the last loop so it doesn’t slide off.', 'Loop'],
      ['Snug', 'Pull the ball end until the loop hugs the needle, then push it along beside the others.', 'Snug, not tight. You need to fit a second needle in here on the next row.', 'Yarn']],
    done: 'That’s a row of loops. Move the needle to your other hand and go to Knit.',
    more: ['How to make the slip knot', 'Your first loop is a slip knot. Lay the yarn in a ring with the ball end on top. Reach through the ring, pull a bit of the ball end up through it, and put that new loop on the needle. Pull both ends to tighten.'] },
  knitted: { under: 'on', name: 'Knitted cast-on', start: 2, end: 6, intro: 'Knit each new loop out of the last one, using both needles. It’s slower than the thumb loop, but gives a sturdy edge. White is the loop you’re knitting into.', unit: 'loops on the {L} needle',
    steps: [
      ['In', 'Yarn at the back. Slide the {R} needle into the front of the white loop, from {l} to {r}, and under the {L} needle.', 'This is the start of a knit stitch. The needles make an X with the {R} one behind.', '{R} needle'],
      ['Around', 'Take the yarn {cc} round the tip of the {R} needle: behind it, forward between the two needles, and off to the {r}.', 'Keep it lightly snug so the wrap stays put.', 'Yarn'],
      ['Through', 'Draw the {R} needle back so its tip brings the {new} loop through to the front. Pull that loop long.', 'Leave the white loop on the {L} needle. That’s the one difference from a knit stitch.', '{R} needle'],
      ['On', 'Turn the {R} needle to point up, so the loop gets a little twist. Slip the {L} tip up into it, behind the {R} needle, then take the {R} needle out.', 'Pulling the loop long first makes this easier.', '{R} needle'],
      ['Snug', 'Pull the ball end until the new loop sits neatly beside the last one.', 'Snug, not tight. The next loop has to be knitted out of this one.', 'Yarn']],
    done: 'That’s a row of loops, already on the {L} needle and ready to knit. Go to Knit.',
    more: ['How to start', 'Make a slip knot, leaving a tail of about 15 cm (6 in), and put it on the {L} needle. Knit your first loop out of the slip knot, then each new one out of the loop before it. The slip knot counts as a loop.'] },
  knit: { name: 'Knit', start: 2, end: 7, intro: '{Old} is what you’ve already knitted. {New} is the yarn you’re working with. White is the stitch you’re on.', unit: 'stitches on the {R} needle',
    steps: [
      ['In', 'Yarn at the back. Slide the {R} needle into the front of the white stitch, from {l} to {r}, and under the {L} needle.', 'The needles make an X with the {R} one behind. If it’s in front, you’re set up to purl.', '{R} needle'],
      ['Around', 'Take the yarn {cc} round the tip of the {R} needle: behind it, forward between the two needles, and off to the {r}.', 'Keep it lightly snug. Going round the other way twists the stitch.', 'Yarn'],
      ['Through', 'Draw the {R} needle back and down until its tip ducks under the {L} needle, bringing the {new} loop to the front.', 'This is where loops get lost. Move slowly and keep the yarn snug.', '{R} needle'],
      ['Off', 'Slide the white stitch off the end of the {L} needle. The {new} loop stays on the {R} one.', 'The old stitch now hangs under the new one and can’t unravel. Let go of just one.', '{R} needle']],
    done: 'Row finished. Swap hands so the full needle is on the {l}, and start again.',
    more: ['If it goes wrong', 'A stitch fell off: put the {L} needle back through the loop before it drops any further. An extra stitch appeared: you probably wrapped the yarn twice, or brought it over the needle between stitches. Too tight to get in: hold the yarn looser on the next row.'] },
  purl: { name: 'Purl', start: 2, end: 7, intro: 'A purl is a knit stitch made from the other side. Knit leaves a V facing you, purl leaves a bump.', unit: 'stitches on the {R} needle',
    steps: [
      ['In', 'Yarn at the front. Slide the {R} needle into the white stitch from {r} to {l}, so its tip comes out in front of the {L} needle.', 'The X is the other way round from knitting: the {R} needle is in front.', '{R} needle'],
      ['Around', 'Take the yarn over the top of the {R} needle, down between the two needles, and back under to the front.', 'It’s {cc} again, the same as knitting.', 'Yarn'],
      ['Through', 'Push the tip down and away from you, out of the white stitch, so the {new} loop goes through to the back.', 'Lean the tip against the {L} needle to keep hold of the loop.', '{R} needle'],
      ['Off', 'Slide the white stitch off the end of the {L} needle.', 'Look for the bump sitting under the new loop. That’s a purl.', '{R} needle']],
    done: 'Row finished. Swap hands so the full needle is on the {l}, and start again.',
    more: ['Moving the yarn between knit and purl', 'Yarn goes to the back to knit and to the front to purl. When you switch in the middle of a row, move it between the needle tips, not over the top of the needle. Over the top makes an extra stitch and a hole.'] },
  off: { name: 'Cast off', start: 2, end: 7, long: { 0: [4, 8] }, intro: 'Close the last row so it can’t unravel. Also called binding off.', unit: 'stitches cast off',
    steps: [
      ['Knit one', 'Knit the next stitch as usual, so there are two on the {R} needle.', 'Knit loosely here. A tight edge won’t stretch.', '{R} needle'],
      ['In', 'Slip the {L} tip into the first of the two, the one further from the tip.', 'Go in at the front, from {l} to {r}.', '{L} needle'],
      ['Over', 'Lift that stitch up, over the second one, and past the tip of the {R} needle.', 'Hold the second stitch with a finger so it stays put.', '{L} needle'],
      ['Drop', 'Let it go. It closes round the stitch beside it, and one stitch is left on the {R} needle.', 'A neat row of sideways Vs is building along the top.', '{L} needle']],
    done: 'One stitch left. Cut the yarn, pull the end through that last loop, and tighten.',
    more: ['The last stitch', 'Leave about 15 cm (6 in) of yarn when you cut. Pull it right through the last loop, then weave the end back and forth through the fabric with a blunt needle to hide it.'] },
  fix: { name: 'Dropped stitch', short: 'Fix', start: 1, end: 2, long: { 2: [2, 7] }, intro: 'A stitch slipped off the needle and unravelled a few rows, leaving a ladder of loose yarn. A crochet hook can climb back up it. White is the stitch you’re saving.',
    steps: [
      ['Catch', 'Smooth side facing you, slide the hook into the loose loop from the front, then under the lowest rung.', 'Go gently so the loop doesn’t drop any further.', 'Hook'],
      ['Pull', 'Pull that rung toward you, through the loop. It becomes the new loop, and one row is mended.', 'Always take the lowest rung. A rung you skip stays loose at the back.', 'Hook'],
      ['Climb', 'Do the same with each rung above it: under, then through.', 'One rung is one row. Stop when there are no rungs left.', 'Hook'],
      ['On', 'Lift the loop level with the needles, take the hook out, and slip the {L} needle through from {l} to {r}.', 'The {r} side of the loop sits in front of the needle. If it’s behind, the stitch will be twisted.', '{L} needle']],
    tally: (s, over) => over || s === 3 ? 'All 3 rungs mended' : s === 2 ? '1 of 3 rungs mended' : '3 rungs to mend',
    done: 'Stitch saved. Knit it like any other and carry on along the row.',
    more: ['No hook, or on the bumpy side', 'No crochet hook? Use the tip of a spare needle to lift the loop over each rung. If the bumpy side is facing you, turn the work over, mend it from the smooth side, then turn it back. The mended stitches may look uneven at first. A few gentle tugs even them out.'] },
  fabric: { name: 'Patterns' },
  // crochet, with its US names
  chain: { craft: 'crochet', name: 'Chain', start: 2, end: 7, intro: 'Every crochet piece starts with a row of chains. White is the loop on your hook.', unit: 'chains made',
    steps: [
      ['Over', 'Bring the yarn up behind the hook, over the top, and down in front, so it sits in the notch.', 'This is a yarn over. Every crochet stitch is built from it.', 'Yarn'],
      ['Through', 'Catch the yarn in the notch and pull it through the white loop. The old loop slips off over the tip.', 'Keep it loose. You need to fit the hook back into these on the next row.', 'Hook']],
    done: 'That’s a chain. Your first row of stitches is worked back along it.',
    more: ['Starting and counting', 'Start with a slip knot on the hook. When you count your chains, leave out the knot and the loop that’s on the hook. Each finished chain looks like a little V.'] },
  single: { craft: 'crochet', name: 'Single crochet', short: 'Single', start: 2, end: 7, long: { 3: [2, 6] }, intro: 'The short, firm stitch used for toys and baskets. {Old} is the last row, {new} is your yarn, and white is the stitch you’re working into.', unit: 'stitches made',
    steps: [
      ['In', 'Slide the hook under both white loops, from front to back.', 'Go under both sides of the V. Catching only one leaves a ridge.', 'Hook'],
      ['Over', 'Behind the work, bring the yarn up and over the hook.', 'The yarn goes over the hook from back to front, the same as in a chain.', 'Yarn'],
      ['Up', 'Pull the yarn back through to the front. Now there are two loops on the hook.', 'Point the notch down a little as you come through, so it doesn’t snag.', 'Hook'],
      ['Finish', 'Yarn over again, then pull it through both loops.', 'One loop left on the hook means the stitch is done.', 'Hook']],
    done: 'Row finished. Chain one, turn the work round, and go back the other way.',
    more: ['If a pattern is British', 'These are the US names. British patterns call this stitch double crochet. If a pattern mentions single crochet, it’s using the US names.'] },
  half: { craft: 'crochet', name: 'Half double', short: 'Half', start: 2, end: 7, long: { 2: [2, 6], 3: [2, 6] }, intro: 'A little taller and softer than a single crochet, because the yarn goes round the hook once before you start.', unit: 'stitches made',
    steps: [
      ['Wrap', 'Before you go in, bring the yarn over the hook once.', 'That wrap is what makes the stitch taller.', 'Yarn'],
      ['In', 'Slide the hook under both white loops, from front to back.', 'Hold the wrap with a finger so it doesn’t slide off.', 'Hook'],
      ['Up', 'Yarn over behind the work, then pull it back through to the front.', 'Count them: three loops on the hook.', 'Hook'],
      ['Finish', 'Yarn over once more, then pull it through all three loops.', 'If it catches, turn the notch down and wiggle through one loop at a time.', 'Hook']],
    done: 'Row finished. Chain two, turn the work round, and go back the other way.',
    more: ['If a pattern is British', 'Half double crochet is the US name. British patterns call this stitch half treble.'] },
  double: { craft: 'crochet', name: 'Double crochet', short: 'Double', start: 2, end: 7, long: { 0: [2, 6], 1: [2, 6], 2: [2, 6], 3: [2, 6] }, intro: 'The tall one. It grows fast and drapes well, so it’s the stitch in most blankets and granny squares.', unit: 'stitches made',
    steps: [
      ['In', 'Yarn over first, then slide the hook under both white loops.', 'Hold the wrap with a finger so it doesn’t slide off.', 'Hook'],
      ['Up', 'Yarn over behind the work, then pull it back through to the front.', 'Count them: three loops on the hook.', 'Hook'],
      ['Two', 'Yarn over, then pull it through only the first two loops.', 'Two loops should be left on the hook.', 'Hook'],
      ['Two more', 'Yarn over again, then pull it through the last two.', 'One loop left on the hook means the stitch is done.', 'Hook']],
    done: 'Row finished. Chain three, turn the work round, and go back the other way.',
    more: ['If a pattern is British', 'Double crochet is the US name. British patterns call this stitch treble, and use “double crochet” for the short one.'] }
};
// two ways to do the same job share one tab, with a switch in the panel
// the first is the usual one, until you pick another on the switch
const WAYS = { on: [['Knitted', 'knitted'], ['Thumb loop', 'on']] }, tabOf = l => LESSONS[l].under || l;
const usual = l => { const ways = WAYS[l]?.map(w => w[1]), mine = ways && store.get('pick.' + l, null); return !ways ? l : ways.includes(mine) ? mine : ways[0]; };
const CRAFTS = { knit: { title: 'Knitting teacher', hand: 'I knit', first: 'knit' }, crochet: { title: 'Crochet teacher', hand: 'I crochet', first: 'chain' } }, craftOf = l => LESSONS[l].craft || 'knit';
const PATS = {
  Stockinette: ['Knit one side, purl the other. Smooth in front, bumpy behind, and the edges curl.', () => 1],
  Garter: ['Knit every row. Thick, squashy, lies flat, and looks the same on both sides.', r => (r + 1) % 2],
  'Rib 1×1': ['Knit one, purl one. Stretchy, good for cuffs and hats.', (r, c) => (c + 1) % 2],
  'Rib 2×2': ['Knit two, purl two. The classic hat brim.', (r, c) => +(c % 4 < 2)],
  Seed: ['Swap knits and purls every stitch and every row. Pebbly and flat.', (r, c) => (r + c + 1) % 2],
  Basket: ['Blocks of knit and purl that look woven.', (r, c) => (Math.floor(r / 4) + Math.floor(c / 4) + 1) % 2]
};
const make = f => Array.from({ length: 8 }, (_, r) => Array.from({ length: 8 }, (_, c) => +f(r, c)));

/* ---------- yarn colours: [on a light page, on a dark one]. No white, cream or yellow: white marks the stitch being worked ---------- */
const YARNS = { red: ['#d4173f', '#ff4f70'], pink: ['#d9489a', '#ff86c3'], orange: ['#f2762e', '#ff8a45'], green: ['#3f8f3a', '#6fc163'], teal: ['#0f8285', '#35b8b5'], blue: ['#3a7fc0', '#69abe4'], violet: ['#7a5cc9', '#9b80ea'], gray: ['#5a5f6b', '#9aa1ad'] };
const YARN0 = { knit: { new: 'red', old: 'blue' }, crochet: { new: 'orange', old: 'violet' } };

/* ---------- state ---------- */
let lesson = store.get('lesson', 'knit'); if (!LESSONS[lesson]) lesson = 'knit'; lesson = usual(lesson);
let craft = craftOf(lesson), left = store.get('left', false), speed = store.get('speed', 1), keep = store.get('keep', false);
let grid = store.get('grid', null); if (!Array.isArray(grid) || grid.length !== 8) grid = make(PATS['Rib 2×2'][1]);
const yarnOf = c => { const y = store.get('yarn.' + c, null); return YARNS[y?.new] && YARNS[y?.old] && y.new !== y.old ? { new: y.new, old: y.old } : { ...YARN0[c] }; };
let yarn = yarnOf(craft);
let k = 2, step = 0, u = 0, playing = false, finished = false, turned = false, history = [], dirty = true, pathDots = [];
const hash = () => { const h = location.hash.slice(1); if (LESSONS[h] && h !== lesson) open(h); };

/* ---------- drawing ---------- */
const canvas = $('c'), stage = $('stage'), css = n => { const e = document.createElement('i'); e.style.color = `var(--${n})`; stage.append(e); const c = getComputedStyle(e).color; e.remove(); return new THREE.Color(c); };
const gl = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, 1, 60), world = new THREE.Group(), fabric = new THREE.Group(); scene.add(world, fabric);
const sun = new THREE.DirectionalLight(0xfff3e0, 3.1); sun.position.set(-4, 9, 7); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 6, bottom: -6, near: 1, far: 25 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .02; sun.shadow.radius = 3.2; scene.add(sun);
const rim = new THREE.DirectionalLight(0xffffff, 1.2); rim.position.set(5, 3, -7); scene.add(rim);

const NL = new Look.Needle(world), NR = new Look.Needle(world, .37), HK = new Look.Hook(world, .8), CH = new Look.Hook(world), yOld = new Look.Yarn(world), yNew = new Look.Yarn(world), yBall = new Look.Yarn(world, { plain: true, still: true, fuzz: .6, core: true }), ySw = new Look.Yarn(fabric, { still: true });
// the circle to drag and the dots ahead of it: see-through, and painted once where they overlap so they stay even
const GUIDE = .5, guide = () => new THREE.MeshBasicMaterial({ depthTest: false, transparent: true, opacity: GUIDE, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.ReplaceStencilOp });
const grip = new THREE.Mesh(new THREE.TorusGeometry(.3, .055, 12, 36), guide()); grip.renderOrder = 5; world.add(grip);
const dotGeo = new THREE.SphereGeometry(.05, 10, 8), dotMat = guide(), dots = new THREE.InstancedMesh(dotGeo, dotMat, 20); dots.renderOrder = 4; dots.frustumCulled = false; world.add(dots);
let col = {};
function paint() { for (const c of ['old', 'new', 'red', 'pick', 'ink', 'panel', 'ground']) col[c] = css(c); Look.lacquer.color.copy(col.red); Look.studio(gl, scene, col.ground); grip.material.color.copy(col.ink); dotMat.color.copy(col.ink); placeBall(); dirty = true; }
function placeBall() { if (lesson === 'fabric') return; const c = Knit.ballAt[lesson]; yBall.draw(Knit.ball(...c, 1.05), col.new, null, col.new); yBall.core.position.set(...c); yBall.core.scale.setScalar(.88); yBall.core.material.color.copy(col.new).multiplyScalar(.35); }

/* ---------- camera ---------- */
const VIEWS = { 'Your view': [-.12, .56], 'Straight on': [0, .08], 'From above': [0, 1.15], 'Behind': [Math.PI - .25, .45] }, SW = { Straight: [0, .05], Angled: [-.5, .3] };
let yaw = -.12, pitch = .56, zoom = 1, goal = null;
const aim = new THREE.Vector3();
// crochet: centre the hook and yarn in the space between the lesson names and the view names
const lift = (top, tall, h) => { const a = Math.max(head, 50) / h, b = 1 - 50 / h, mid = (top - 1.2) / 2; return (mid - tall * (.5 - (a + b) / 2)) / .85; };
function lens() { const w = stage.clientWidth, h = stage.clientHeight, ar = w / h, fab = lesson === 'fabric', on = lesson === 'on', kon = lesson === 'knitted', mend = lesson === 'fix', cro = craft === 'crochet', tall = cro ? Crochet.STITCH[lesson].h : 0, wide = fab ? 9.8 : cro ? (ar > 1 ? 7 : 4.9) : mend ? 6.8 : ar > 1 ? 8.8 : 7.2, top = tall * .85 + 1.55, high = fab ? 7.6 : cro ? (top + 1.2) / (1 - (Math.max(head, 50) + 50) / h) : mend ? 6.1 : on || kon ? 5.8 : 6, half = Math.tan(14 * Math.PI / 180), d = Math.max(high / 2 / half, wide / 2 / half / ar) * zoom, m = left && !fab ? -1 : 1;
  aim.set(fab ? 0 : (cro ? tall ? -.1 : .15 : on ? .3 : kon ? -.1 : mend ? .35 : .55) * m, fab ? (ar < 1.2 ? .5 : .1) : cro ? lift(top, d / zoom * half * 2, h) : (on ? -1.0 : kon ? -.75 : mend ? -1.6 : -.95) + (ar < 1.2 ? .3 : 0), 0); const y = yaw; cam.aspect = ar; cam.position.set(aim.x + d * Math.sin(y) * Math.cos(pitch), aim.y + d * Math.sin(pitch), aim.z + d * Math.cos(y) * Math.cos(pitch)); cam.far = d + 30; cam.near = Math.max(.5, d - 14); cam.lookAt(aim); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); }
const v3 = new THREE.Vector3(), scr = p => { v3.set(...p); world.localToWorld(v3); v3.project(cam); return [(v3.x + 1) / 2 * stage.clientWidth, (1 - v3.y) / 2 * stage.clientHeight]; };

/* ---------- a frame ---------- */
let P = null; const eye = new THREE.Matrix4(), toEye = new THREE.Matrix3();
// a long step has a few legs, each dragged on its own: [legs, seconds]
const long = () => LESSONS[lesson].long?.[step] || [1, 3.4], legs = () => long()[0], leg = () => { const n = legs(), i = Math.min(n - 1, Math.floor(u * n + 1e-6)); return [i / n, (i + 1) / n]; };
let head = 0; // how far down the lesson names reach
const tags = {}; const tag = (id, text, p, cls = '', dx = 0, dy = 0) => { let e = tags[id]; if (!e) { e = tags[id] = document.createElement('div'); $('tags').append(e); } e.className = 'tag ' + cls; if (e.textContent !== text) e.textContent = text; e.hidden = !p; if (!p) return; const [x, y] = scr(p), w = e.offsetWidth, W = stage.clientWidth, H = stage.clientHeight, edge = H < 420 ? 50 : 70, top = Math.max(edge, head); e.style.transform = `translate(${Math.max(6, Math.min(W - w - 6, x - w / 2 + dx))}px,${Math.max(top, Math.min(H - edge, y - 13 + dy))}px)`; };
function draw() {
  const fab = lesson === 'fabric'; world.visible = !fab; fabric.visible = fab; world.scale.x = left ? -1 : 1; world.updateMatrixWorld(); lens();
  Look.Yarn.hand.value = left && !fab ? -1 : 1;
  if (fab) { for (const i in tags) tags[i].hidden = true; Look.shade([ySw], []); gl.render(scene, cam); return; }
  P = Knit.pose(lesson, k, step, u); NL.put(P.L); NR.put(P.Rn); HK.put(craft === 'knit' ? P.hook : null); CH.put(craft === 'crochet' ? P.hook : null);
  const o = P.strands.find(s => s.kind === 'old'), n = P.strands.find(s => s.kind === 'new');
  yOld.m.visible = !!o; if (o) yOld.draw(o.P, col.old, lesson === 'off' && step > 0 ? null : o.mark, col.pick, Knit.rY, o.joins, null, o.flow);
  yBall.m.position.x = P.ballX || 0; yNew.draw(n.P, col.new, n.show || lesson === 'on' || lesson === 'off' && step > 0 ? n.mark : null, n.fade ? col.pick.clone().lerp(col.new, n.fade) : col.pick, Knit.rY, n.joins, n.loose, n.flow);
  Look.shade([yOld, yNew, yBall], [NL, NR, HK, CH], toEye.setFromMatrix4(eye.multiplyMatrices(cam.matrixWorldInverse, world.matrixWorld)));
  grip.visible = dots.visible = !finished; grip.position.set(...P.handle); grip.scale.setScalar(craft === 'crochet' ? .8 : 1); grip.quaternion.copy(cam.quaternion); if (left) { grip.quaternion.y *= -1; grip.quaternion.z *= -1; }
  const M = new THREE.Matrix4(), Z = new THREE.Matrix4().makeScale(0, 0, 0); const n0 = pathDots.length - 1, [la, lb] = leg(); for (let i = 0; i < 20; i++) { const q = la + (lb - la) * (i + 1) / 20; dots.setMatrixAt(i, n0 > 0 && q > u + .03 * (lb - la) ? M.makeTranslation(...pathDots[Math.min(n0, Math.round(q * n0 - 1e-3))]) : Z); } dots.instanceMatrix.needsUpdate = true;
  const w = stage.clientWidth, away = w < 500 ? 2.2 : 3.1;
  const hs = scr(P.handle), clear = p => { if (!p) return null; const s = scr(p); return Math.abs(s[0] - hs[0]) < (w < 500 ? 130 : 105) && Math.abs(s[1] - 34 - hs[1]) < 62 ? null : p; };
  tag('l', word('{L} needle').replace(/^./, c => c.toUpperCase()), clear(P.L ? Knit.axis(P.L, away + 1.1) : null), '', 0, -34);
  tag('r', word('{R} needle').replace(/^./, c => c.toUpperCase()), clear(P.L ? Knit.axis(P.Rn, away + (step ? 1.4 : .4)) : P.Rn ? Knit.axis(P.Rn, away + 1) : null), '', 0, -34);
  const s = LESSONS[lesson].steps[step], idle = !playing && !drag && !finished;
  tag('go', bare && playing ? s[0] : (bare ? s[0] + ': ' : '') + (u < .02 ? (bare ? 'drag me' : 'Drag me') : (bare ? 'keep going' : 'Keep going')), idle || bare && playing ? P.handle : null, 'go', 0, hs[1] - 46 < head ? 42 : -40);
  gl.render(scene, cam);
}
const word = t => t.replace(/\{(new|old)\}/gi, (_, c) => { const n = yarn[c.toLowerCase()]; return c[0] < 'a' ? n[0].toUpperCase() + n.slice(1) : n; }).replace(/\{(R|L|r|l|cc)\}/g, (_, c) => c === 'cc' ? (left ? 'clockwise' : 'counterclockwise') : ((c === 'R' || c === 'r') !== left) ? 'right' : 'left');

/* ---------- lesson panel ---------- */
const tabs = () => $('nav').innerHTML = Object.entries(LESSONS).filter(([id, l]) => craftOf(id) === craft && !l.under).map(([id, l]) => `<button id="go-${id}" data-l="${id}"${l.short ? ` aria-label="${l.name}"><span class="long">${l.name}</span><span class="short">${l.short}</span>` : `>${l.name}`}</button>`).join('');
const choose = (box, opts, get, set) => { opts.forEach(([t, v], i) => { const b = document.createElement('button'); b.id = box + i; b.textContent = t; b.onclick = () => { set(v); mark(); }; $(box).append(b); }); const mark = () => opts.forEach(([, v], i) => $(box + i).setAttribute('aria-pressed', get() === v)); mark(); return mark; };
choose('speed', [['Slow', .5], ['Steady', 1], ['Fast', 2.2]], () => speed, v => { speed = v; store.set('speed', v); });
choose('keep', [['One step', false], ['Whole row', true]], () => keep, v => { keep = v; store.set('keep', v); });
choose('hand', [['Right-handed', false], ['Left-handed', true]], () => left, v => { if (left !== v) yaw = -yaw; left = v; store.set('left', v); panel(); dirty = true; });
// one row of little balls for the yarn in hand, one for the work already made. Picking the other row's colour swaps the two, so they never match
const BALL = '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="13"/><path d="M5 11.5C11 7 20 6.5 26.5 9.5M3.5 17.5C10 11 21 10.5 28.5 14.5M5 23C8 16.5 12 13 17 11.5M10 27.5C11 20 15 14.5 21 12M16.5 29C16 22 19 16.5 25 13.5"/></svg>';
$('yarn').querySelectorAll('.balls').forEach(b => { const w = b.dataset.w;
  b.innerHTML = Object.keys(YARNS).map(n => `<button id="${w}-${n}" data-n="${n}" aria-label="${n[0].toUpperCase() + n.slice(1)}" style="color:light-dark(${YARNS[n]})">${BALL}</button>`).join('');
  b.onclick = e => { const n = e.target.closest('button')?.dataset.n, other = w === 'new' ? 'old' : 'new'; if (!n || n === yarn[w]) return; if (n === yarn[other]) yarn[other] = yarn[w]; yarn[w] = n; store.set('yarn.' + craft, yarn); dye(); paint(); panel(); if (lesson === 'fabric') showGrid(); }; });
function dye() { for (const w of ['new', 'old']) { document.documentElement.style.setProperty('--' + w, `light-dark(${YARNS[yarn[w]]})`); $('is-' + w).textContent = word(w === 'new' ? '{New}' : '{Old}'); for (const b of $('yarn').querySelectorAll(`[data-w=${w}] button`)) b.setAttribute('aria-pressed', b.dataset.n === yarn[w]); } }
// it sits with the settings in a lesson and under the chart in Patterns, and only offers the yarns on screen
function yarnRows() { const fab = lesson === 'fabric'; (fab ? $('rows') : $('speed')).before($('yarn')); $('yarn-new').hidden = fab; $('yarn-old').hidden = !fab && !Knit.pose(lesson, k, step, u).strands.some(s => s.kind === 'old');
  $('name-old').textContent = fab ? 'Fabric' : craft === 'knit' ? 'Already knitted' : 'Last row'; }
// knitting and crochet each have their own lessons, colours and trim, and remember where you were
function dress() {
  const C = CRAFTS[craft]; document.documentElement.dataset.craft = craft; document.title = $('title').textContent = C.title; $('hand').firstElementChild.textContent = C.hand; yarn = yarnOf(craft); dye(); tabs();
  for (const b of $('craft').children) b.setAttribute('aria-pressed', b.dataset.c === craft);
  canvas.setAttribute('aria-label', `3D view of the ${craft === 'knit' ? 'needles' : 'hook'} and yarn. Left and right arrow keys move through the stitch, space plays it.`);
  paint(); fit(); document.querySelector('meta[name=theme-color]').content = '#' + col.ground.getHexString();
}
$('craft').onclick = e => { const c = e.target.closest('button')?.dataset.c; if (c && c !== craft) open(usual(store.get('last.' + c, CRAFTS[c].first))); };
let viewMark, bare = false;
$('menu').onclick = () => { bare = !bare; document.body.classList.toggle('bare', bare); $('menu').textContent = bare ? 'Show menu' : 'Hide menu'; $('menu').setAttribute('aria-expanded', !bare); fit(); };
function views() { const set = lesson === 'fabric' ? SW : VIEWS; $('views').innerHTML = Object.keys(set).map((n, i) => `<button id="view${i}">${n}</button>`).join(''); Object.values(set).forEach((v, i) => $('view' + i).onclick = () => { goal = [left && lesson !== 'fabric' ? -v[0] : v[0], v[1]]; zoom = 1; if (calm) { [yaw, pitch] = goal; goal = null; } dirty = true; }); }
function panel() {
  const L = LESSONS[lesson], fab = lesson === 'fabric'; for (const b of $('nav').children) b.setAttribute('aria-current', b.dataset.l === tabOf(lesson)); $('lesson').hidden = fab; $('lesson').style.display = fab ? 'none' : 'contents'; $('swatch').hidden = !fab; $('play2').hidden = fab; yarnRows(); if (fab) return;
  const ways = WAYS[tabOf(lesson)]; $('ways').hidden = !ways; $('ways').innerHTML = ways ? ways.map(([t, l]) => `<button id="way-${l}" data-l="${l}" aria-pressed="${l === lesson}">${t}</button>`).join('') : '';
  $('intro').textContent = word(L.intro);
  $('steps').classList.toggle('five', L.steps.length > 4); $('steps').innerHTML = L.steps.map((s, i) => `<li ${i === step && !finished ? 'aria-current="step"' : ''}><button class="word" id="step${i}">${s[0]}<i></i></button></li>`).join('');
  L.steps.forEach((s, i) => $('step' + i).onclick = () => { finishReset(); step = i; u = 0; playing = false; enter(); });
  $('say').textContent = word(finished ? L.done : L.steps[step][1]); $('tip').textContent = finished ? '' : word(L.steps[step][2]);
  const c = (lesson === 'off' ? k - 1 : k) + (finished ? 1 : 0); $('count').textContent = L.tally ? L.tally(step, finished) : `${c} ${word(c === 1 ? L.unit.replace(/^(stitch|loop)(es|s)/, '$1') : L.unit)}`;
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
function open(l) { lesson = l; if (craftOf(l) !== craft) { craft = craftOf(l); dress(); } store.set('last.' + craft, l); yOld.forget(); yNew.forget(); store.set('lesson', l); step = 0; u = 0; finished = playing = false; k = LESSONS[l].start || 2; zoom = 1; goal = null; [yaw, pitch] = l === 'fabric' ? SW.Angled : VIEWS['Your view']; if (left && l !== 'fabric') yaw = -yaw; views(); if (l === 'fabric') { panel(); showGrid(); } else { placeBall(); enter(); } if (location.hash.slice(1) !== l) try { history_(l); } catch {} dirty = true; }
const history_ = l => { location.hash = l; };
$('nav').onclick = e => { const l = e.target.closest('button')?.dataset.l; if (l) open(usual(l)); };
$('ways').onclick = e => { const l = e.target.closest('button')?.dataset.l; if (l && l !== lesson) { store.set('pick.' + tabOf(l), l); open(l); $('way-' + l).focus({ preventScroll: true }); } };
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
const fit = () => { head = bare ? 0 : $('nav').getBoundingClientRect().bottom; gl.setPixelRatio(Look.pixels()); gl.setSize(stage.clientWidth, stage.clientHeight, false); Look.Yarn.px.value.set(2 / canvas.width, 2 / canvas.height); dirty = true; };
const size = new ResizeObserver(fit); size.observe(stage);
const theme = new MutationObserver(() => { paint(); if (lesson === 'fabric') showGrid(); }); theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { paint(); if (lesson === 'fabric') showGrid(); });
let was = 0, last = 0;
function tick(now) { const dt = Math.min(.05, (now - was) / 1000); was = now;
  if (playing) { u += dt * speed / long()[1]; if (u >= 1) { if (!keep) playing = false; forward(); } else bars(); dirty = true; }
  if (goal) { const f = 1 - Math.exp(-dt * 7); yaw += (goal[0] - yaw) * f; pitch += (goal[1] - pitch) * f; if (Math.hypot(goal[0] - yaw, goal[1] - pitch) < .004) goal = null; dirty = true; }
  const ry = turned ? Math.PI : 0; if (lesson === 'fabric' && Math.abs(fabric.rotation.y - ry) > .002) { fabric.rotation.y += (ry - fabric.rotation.y) * (1 - Math.exp(-dt * 5)); dirty = true; }
  if (dirty) { dirty = false; draw(); if ((playing || drag) && Look.pace((now - last) / 1000)) { fit(); placeBall(); if (lesson === 'fabric') showGrid(); } last = now; } requestAnimationFrame(tick); }
Look.ready.then(() => { $('wait').remove(); const h = location.hash.slice(1); if (LESSONS[h]) lesson = h; craft = craftOf(lesson); dress(); fit(); open(lesson); document.fonts?.ready.then(() => dirty = true); requestAnimationFrame(tick); });
}
