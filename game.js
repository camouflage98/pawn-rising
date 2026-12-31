// Pawn Rising: the 3D board, the moves and battles, and the game itself. Rules are in rules.js, the computer player in ai.js.
const $ = id => document.getElementById(id);
const boom = e => { console.error(e); $('load').hidden = false; $('load').textContent = 'The game could not load. Check your connection and open the page again.' };
let THREE, GLTFLoader, clone, RL, AI, LS, VO, SHOUT, SOUND, MUSIC;
try {
  [THREE, { GLTFLoader }, { clone }, RL, AI, LS, { VOICE: VO }, { SHOUT, SOUND }, { MUSIC }] = await Promise.all([import('three'), import('three/addons/loaders/GLTFLoader.js'), import('three/addons/utils/SkeletonUtils.js'), import('./rules.js?v=29a27335'), import('./ai.js?v=29a27335'), import('./lessons.js?v=29a27335'), import('./voices.js?v=29a27335'), import('./sounds.js?v=29a27335'), import('./music.js?v=29a27335')]);
} catch (e) { boom(e); throw e }
const { START, load, moves, apply, inCheck, ending, king, key, side, other, nm, at } = RL, V = (x, y, z) => new THREE.Vector3(x, y, z);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), ease = x => x * x * (3 - 2 * x);

/* ==== SETTINGS, saved in this browser ==== */
const OPT = { foe: [['0', 'Easy'], ['1', 'Medium'], ['2', 'Hard'], ['two', '2 players']], side: [['w', 'Blue'], ['b', 'Red']], cine: [['1', 'On'], ['0', 'Off']], fast: [['0', 'Normal'], ['1', 'Fast']], snd: [['1', 'On'], ['0', 'Off']], voc: [['1', 'On'], ['0', 'Off']], mus: [['1', 'On'], ['0', 'Off']] };
let set = { foe: '0', side: 'w', cine: calm ? '0' : '1', fast: '0', snd: '1', voc: '1', mus: '1' }, saved = null, learned = [];
try { saved = JSON.parse(localStorage.pawnrising || 'null'); if (saved?.set) Object.assign(set, saved.set); if (Array.isArray(saved?.learned)) learned = saved.learned } catch {}
let kept = null; // the match as it stood after the last finished move
const store = () => { try { localStorage.pawnrising = JSON.stringify({ set, learned, ...kept }) } catch {} }, keep = () => { kept = lesson ? stash : { S, hist: hist.slice(-60), seen: { ...seen }, last, game }; store() };

/* ==== SCENE ==== */
const SQ = 1.5, SIZE = .96, scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(34, 1, .5, 160);
const R = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }), cv = R.domElement; let ratio = Math.min(devicePixelRatio, 2); R.setPixelRatio(ratio);
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; cv.tabIndex = 0; cv.setAttribute('aria-label', 'Chess board. Use the arrow keys and Enter to move.'); document.body.prepend(cv);
scene.add(new THREE.HemisphereLight('#b4bcff', '#3a2f7a', 1.5));
const sun = new THREE.DirectionalLight('#fff0e2', 2.4); sun.position.set(-9, 17, 9); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -9.5, right: 9.5, top: 9.5, bottom: -9.5, near: 4, far: 42 }); sun.shadow.normalBias = .04; scene.add(sun);
const cool = new THREE.DirectionalLight('#6aa8ff', 1.5); cool.position.set(8, 7, -12); scene.add(cool);
const pos = i => V((i % 8 - 3.5) * SQ, 0, ((i >> 3) - 3.5) * SQ);
const flat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .55, flatShading: true, ...o }), glow = (c, o = 1) => new THREE.MeshBasicMaterial({ color: c, transparent: o < 1, opacity: o, depthWrite: o === 1 });
{ // board: cool squares on the blue side, warm on the red side
  const n = new THREE.InstancedMesh(new THREE.BoxGeometry(SQ * .955, .3, SQ * .955), new THREE.MeshStandardMaterial({ roughness: .4 }), 64), m = new THREE.Matrix4(), a = new THREE.Color(), b = new THREE.Color(); n.receiveShadow = true;
  for (let i = 0; i < 64; i++) { const t = (i >> 3) / 7, light = (i % 8 + (i >> 3)) % 2 === 0, p = pos(i); n.setMatrixAt(i, m.makeTranslation(p.x, -.15, p.z)); n.setColorAt(i, a.set(light ? '#e08a86' : '#4a1526').lerp(b.set(light ? '#8fb0f2' : '#1b2659'), t)) } scene.add(n);
  const seam = (z, c) => { const s = new THREE.Mesh(new THREE.BoxGeometry(SQ * 8 + .12, .2, SQ * 4 + .06), glow(c)); s.position.set(0, -.14, z); scene.add(s) }; seam(SQ * 2, '#7fdcff'); seam(-SQ * 2, '#ff8a4a');
  const f = new THREE.Mesh(new THREE.BoxGeometry(SQ * 8 + 1, .5, SQ * 8 + 1), flat('#2a2a66')); f.position.y = -.44; f.receiveShadow = true; scene.add(f);
  const g = new THREE.CylinderGeometry(9.6, 1.2, 8, 11, 4), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < 3.9) { const k = 1 + .16 * Math.sin(i * 12.9); p.setXYZ(i, p.getX(i) * k, p.getY(i) + .5 * Math.sin(i * 7.3), p.getZ(i) * k) }
  g.computeVertexNormals(); const isle = new THREE.Mesh(g, flat('#34307a')); isle.position.y = -4.7; scene.add(isle);
}
const sky = new THREE.Group(); scene.add(sky);
{ // floating rocks and a far castle on each side
  const rock = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), flat('#3d3a86'), 26), o = new THREE.Object3D(); for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 14 + (i * 7 % 13); o.position.set(Math.cos(a) * r, -7 + (i * 5 % 11), Math.sin(a) * r); o.rotation.set(i, i * 2, i * 3); o.scale.set(.5 + i % 4 * .4, .4 + i % 3 * .35, .5 + i % 5 * .3); o.updateMatrix(); rock.setMatrixAt(i, o.matrix) } sky.add(rock);
  for (const [s, wall, lit] of [[1, '#2c3f97', '#8fe6ff'], [-1, '#5a2350', '#ffb46a']]) {
    const c = new THREE.Group(), w = flat(wall), l = glow(lit), base = new THREE.Mesh(new THREE.ConeGeometry(7, 2.6, 8), flat(s > 0 ? '#28307a' : '#4a1d48')); base.rotation.x = Math.PI; base.position.y = -1.3; c.add(base);
    for (const [x, z, h, r] of [[0, 0, 7, 1.3], [-2.4, .6, 5, 1], [2.4, .6, 5, 1], [-4, 1.4, 3.2, .9], [4, 1.4, 3.2, .9], [-1.1, -1.6, 9, .7], [1.6, -1.4, 6.4, .7]]) {
      const t = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.12, h, 8), w); t.position.set(x, h / 2, z); const k = new THREE.Mesh(new THREE.ConeGeometry(r * 1.35, r * 2.6, 8), w); k.position.set(x, h + r * 1.3, z); const q = new THREE.Mesh(new THREE.BoxGeometry(r * .45, r * .9, .1), l); q.position.set(x, h * .66, z + r * 1.02); c.add(t, k, q) }
    c.position.set(0, -2, s * 30); c.rotation.y = s > 0 ? Math.PI : 0; sky.add(c);
  }
}

/* ==== PIECES ==== */
const NAMES = { k: 'king', q: 'queen', b: 'bishop', n: 'knight', r: 'rook', p: 'pawn' };
// reach: how far away the attack starts. hit: when it lands, 0-1. v: walking speed. top: height for tapping
const INFO = { k: { reach: 1.3, hit: .49, v: 1.0, top: 2.1 }, q: { reach: 2.3, hit: .56, v: 1.0, top: 2 }, b: { reach: 2.6, hit: .60, v: .75, top: 2 }, n: { reach: 1.25, hit: .53, v: 1.7, top: 1.9 }, r: { reach: 1.0, hit: .50, v: .8, top: 1.7 }, p: { reach: 1.05, hit: .47, v: 1.2, top: 1.25 } };
// colors in the order the models use, then whether they shine and whether they get the bright edge
const PAL = [['#e9e1e6', '#d11f2f'], ['#262540', '#1d1520'], ['#26336e', '#2f2230'], ['#1f45c4', '#e8263a'], ['#f2b04a', '#ffa030'], ['#22b8ff', '#ff7a14', 1], ['#58d2ff', '#ff6a1c', 1], ['#d8f8ff', '#ffe09a', 1], ['#e79a82', '#e79a82', 0, 1], ['#ffffff', '#ffffff', .35, 1], ['#2a55c8', '#d8281e', 0, 1], ['#14122a', '#14122a', 0, 1], ['#1d1b42', '#1f1220'], ['#d2374a', '#d2374a', 0, 1], ['#f0b9a6', '#f0b9a6', 0, 1], ['#6f9bf0', '#8e1f33'], ['#2a48b4', '#7d1228'], ['#ffb514', '#ffb514', 1], ['#1b2350', '#351a30'], ['#f6d9ac', '#f6d9ac'], ['#40303f', '#40303f']];
const skin = {}; for (const [t, k] of [['w', 0], ['b', 1]]) {
  const a = new Uint8Array(128), e = new Uint8Array(128); PAL.forEach((p, i) => { const n = parseInt(p[k].slice(1), 16), c = [n >> 16, n >> 8 & 255, n & 255], s = p[2] || 0; a.set([...c, p[3] || s ? 0 : 255], i * 4); e.set([...c.map(x => x * s), 255], i * 4) });
  const tex = d => { const x = new THREE.DataTexture(d, 32, 1); x.colorSpace = THREE.SRGBColorSpace; x.needsUpdate = true; return x };
  const m = skin[t] = new THREE.MeshStandardMaterial({ map: tex(a), emissiveMap: tex(e), emissive: '#ffffff', emissiveIntensity: 1.1, roughness: .5 });
  m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
    float rim = smoothstep(.60, .84, 1. - abs(dot(normalize(vViewPosition), normal))) * smoothstep(-.3, .6, dot(normal, normalize((viewMatrix * vec4(0., .8, 0., 0.)).xyz) + vec3(0., 0., -.3))) * texture2D(map, vMapUv).a;
    totalEmissiveRadiance += ${k ? 'vec3(1., .42, .22)' : 'vec3(.32, .75, 1.)'} * rim * .75;`) }; m.customProgramCacheKey = () => 'piece' + t;
}
const model = {}; let done = 0;
try { await Promise.all(Object.entries(NAMES).flatMap(([l, n]) => [['w' + l, n], ['b' + l, 'red-' + n]]).map(async ([l, n]) => { const r = await fetch(`models/${n}.glb?v=29a27335`); if (!r.ok) throw Error(n + ' ' + r.status); model[l] = await new GLTFLoader().parseAsync(await r.arrayBuffer(), ''); $('load').style.setProperty('--p', ++done / 12 * 100 + '%') })) } catch (e) { boom(e); throw e }
const men = new Set(), tapBox = new THREE.CylinderGeometry(.5, .55, 1, 8), tapMat = new THREE.MeshBasicMaterial();
function man(p, i) {
  const l = p.toLowerCase(), t = side(p), g = model[t + l], o = new THREE.Group(), body = clone(g.scene), k = SIZE * (l === 'p' ? 1.12 : l === 'r' ? .9 : 1); body.scale.setScalar(k); o.add(body);
  body.traverse(m => { if (m.isMesh) { m.material = skin[t]; m.castShadow = true; m.frustumCulled = false } });
  const hit = new THREE.Mesh(tapBox, tapMat); hit.scale.y = INFO[l].top; hit.position.y = INFO[l].top / 2; hit.visible = false; o.add(hit);
  const mix = new THREE.AnimationMixer(body), act = {}; for (const c of g.animations) act[c.name] = mix.clipAction(c); act.attack.setLoop(THREE.LoopOnce); act.attack.clampWhenFinished = true;
  const a = { p, l, t, i, o, body, hit, mix, act, now: 'idle', face: t === 'w' ? Math.PI : 0, turn: null, skip: 0, n: men.size, play(n, f = .2, speed = 1) { const x = act[a.now], y = act[n]; y.timeScale = speed; if (x === y && n !== 'attack') return; y.reset().play(); if (x !== y) y.crossFadeFrom(x, f, false); a.now = n } };
  act.idle.play(); mix.setTime(men.size * .43 % 2); o.position.copy(pos(i)); o.rotation.y = a.face; hit.userData.a = a; men.add(a); scene.add(o); return a;
}
const drop = a => { a.mix.stopAllAction(); a.mix.uncacheRoot(a.body); scene.remove(a.o); men.delete(a) }, on = i => { for (const a of men) if (a.i === i && !a.out) return a };

/* ==== MARKERS AND SPARKS ==== */
const marks = new THREE.Group(); scene.add(marks); const ringG = new THREE.RingGeometry(.52, .66, 32).rotateX(-Math.PI / 2), dotG = new THREE.CircleGeometry(.24, 24).rotateX(-Math.PI / 2), padG = new THREE.PlaneGeometry(SQ * .93, SQ * .93).rotateX(-Math.PI / 2);
const MK = { pick: [ringG, '#ffe07a'], move: [dotG, '#fff2a8'], take: [ringG, '#ffffff'], last: [padG, '#ffc94a', .42], check: [padG, '#ff2f2f', .6], bad: [padG, '#ff2f2f', .55], good: [padG, '#7dffb0', .6], hint: [padG, '#7dffb0', .55] }, mm = {}; for (const k in MK) mm[k] = glow(MK[k][1], MK[k][2] || .95);
const mark = (i, k) => { const m = new THREE.Mesh(MK[k][0], mm[k]); m.position.copy(pos(i)); m.position.y = MK[k][2] ? .012 : .03; m.renderOrder = 1; m.userData = { i, k }; marks.add(m) };
const starG = (() => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, r = i % 2 ? .15 : .34; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r) } return new THREE.ExtrudeGeometry(s, { depth: .08, bevelSize: .025, bevelThickness: .025, bevelSegments: 1 }).translate(0, 0, -.04) })(), stars = new THREE.Group(); scene.add(stars);
const cursor = new THREE.Mesh(new THREE.RingGeometry(.92, 1.03, 4, 1, Math.PI / 4).rotateX(-Math.PI / 2), glow('#ffd24a')); cursor.position.y = .04; cursor.visible = false; scene.add(cursor); let cur = 52;
const bits = new THREE.InstancedMesh(new THREE.OctahedronGeometry(.09, 0), new THREE.MeshBasicMaterial(), 120), bit = Array.from({ length: 120 }, () => ({ life: 0, p: V(0, 0, 0), v: V(0, 0, 0) })), O3 = new THREE.Object3D(); bits.frustumCulled = false; let bi = 0; scene.add(bits);
for (let i = 0; i < 120; i++) bits.setColorAt(i, new THREE.Color('#fff'));
function burst(at, col, n = 34, up = 3.4) { const c = new THREE.Color(col); for (let i = 0; i < n; i++) { const b = bit[bi]; b.life = .7 + Math.random() * .5; b.p.copy(at).add(V(0, .3 + Math.random() * 1.1, 0)); const a = Math.random() * 6.28, r = .8 + Math.random() * 2.4; b.v.set(Math.cos(a) * r, up * Math.random(), Math.sin(a) * r); bits.setColorAt(bi, c); bi = (bi + 1) % 120 } bits.instanceColor.needsUpdate = true }

/* ==== SOUND, made in the browser ==== */
let ac; function tone(f, len, vol) { if (set.snd !== '1' || !ac) return; const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len) }
// recorded effects. sounds.js lists them; a sound that has not arrived yet is skipped rather than played late
const clips = {}, ready = {}, clip = f => clips[f] ??= fetch(f + '.mp3?v=29a27335').then(r => { if (!r.ok) throw Error(f); return r.arrayBuffer() }).then(b => ac.decodeAudioData(b)).then(b => ready[f] = b).catch(() => { delete clips[f] });
function sfx(n, rate = 1, vol = 1) { const b = ready['sound/' + n]; if (set.snd !== '1' || ac?.state !== 'running') return; if (!b) return void clip('sound/' + n); const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.playbackRate.value = rate * (.96 + Math.random() * .08); g.gain.value = vol; s.connect(g).connect(ac.destination); s.start() }
const ARM = { wk: 'sword', bk: 'axe', n: 'sword', r: 'fist', p: 'spear' }, melee = a => ARM[a.t + a.l] || ARM[a.l], arm = a => melee(a) || (a.t === 'w' ? 'light' : 'fire'), strike = a => (melee(a) ? 'swing-' : 'cast-') + arm(a);
const wind = a => melee(a) ? SOUND[strike(a)] + .06 : .55; // seconds the swing sound starts before the blow
const FX = { pick: () => tone(520, .09, .07), step: a => 'rk'.includes(a.l) ? sfx('stomp', a.l === 'k' ? 1.25 : 1) : sfx('step', a.l === 'p' ? 1.25 : 1), leap: () => sfx('leap'), land: () => sfx('stomp', 1.15), swing: a => sfx(strike(a)), hit: a => sfx('hit-' + arm(a)), fall: v => sfx('fall', { p: 1.25, r: .85 }[v.l] || 1), check: () => sfx('check'), win: () => sfx('win'), lose: () => sfx('lose'), rise: () => sfx('rise'), star: () => sfx('star') };
const wake = () => { try { ac ??= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume(); music(); gather() } catch {} };
for (const e of ['pointerdown', 'pointerup', 'keydown']) addEventListener(e, wake, true); // browsers allow sound only after a tap or a key
let asked = false; async function gather() { if (asked) return; asked = true; await Promise.all(Object.keys(SOUND).map(n => clip('sound/' + n))); for (const k in SHOUT) await Promise.all(SHOUT[k].map(([f]) => clip('voice/' + f))) }

/* ==== MUSIC. music.js lists where each song loops. The title song also plays in lessons ==== */
const LEVEL = { title: .6, battle: .42 }, HUSH = .35; let song = null, again = 0, asking; // the playing song: name, source, volume knob, level now
function music() {
  if (ac?.state !== 'running') return; const want = set.mus === '1' ? title || lesson ? 'title' : 'battle' : null, t = ac.currentTime;
  if (song && song.n !== want) { const { g, s } = song; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, .35); s.stop(t + 2); song = null }
  if (!want) return; if (want !== asking) { asking = want; again = 0 } const f = 'music/' + want, b = ready[f]; if (!b) { if (performance.now() > again) { again = performance.now() + 8000; clip(f) } return }
  if (!song) { const s = ac.createBufferSource(), g = ac.createGain(), [a, z] = MUSIC[want]; s.buffer = b; s.loop = true; s.loopStart = a; s.loopEnd = z; g.gain.value = 0; s.connect(g).connect(ac.destination); s.start(t, a); song = { n: want, s, g, v: 0 } }
  const v = LEVEL[want] * (performance.now() < Math.max(until, low) ? HUSH : 1); if (v !== song.v) { song.g.gain.setTargetAtTime(v, t, song.v > v ? .12 : .5); song.v = v } // quieter while someone speaks
}

/* ==== VOICE. voices.js lists every spoken line: words on screen -> [file, seconds] ==== */
let mouth = null, talk = 0, until = 0, low = 0, cry = null; const said = {};
function hush() { talk++; until = low = 0; for (const s of [mouth, cry]) try { s?.stop() } catch {} mouth = cry = null }
const voiced = () => set.voc === '1' && ac?.state === 'running', warm = t => { if (voiced() && VO[t]) clip('voice/' + VO[t][0]) };
// says a line and returns how many seconds it takes, or 0 when it stays silent
function speak(t) { hush(); const v = VO[t], my = talk; if (!v || !voiced()) return 0; until = performance.now() + v[1] * 1000 + 200; clip('voice/' + v[0]).then(b => { if (!b || my !== talk || !voiced()) return; mouth = ac.createBufferSource(); mouth.buffer = b; mouth.connect(ac.destination); mouth.start() }); return v[1] }
// a hero's battle shout, never the same one twice in a row. Silent while the narrator speaks. Returns its seconds, or 0
function shout(a, last = false) { const k = a.t + '-' + a.l, all = SHOUT[k], i = last ? 3 : (said[k] = said[k] == null ? Math.random() * 3 | 0 : (said[k] + 1 + (Math.random() * 2 | 0)) % 3), [f, sec] = all[i], b = ready['voice/' + f]; if (!voiced() || performance.now() < until) return 0; if (!b) { clip('voice/' + f); return 0 } try { cry?.stop() } catch {} cry = ac.createBufferSource(); cry.buffer = b; cry.connect(ac.destination); cry.start(); low = performance.now() + sec * 1000; return sec }
const real = s => rest(s * pace()); // voices play at normal speed, also when the game is set to fast

/* ==== CAMERA: drag to turn, pinch or wheel to zoom ==== */
let view = { az: 0, el: .9, zoom: 1 }, fight = null, mixCam = 0, shake = 0; const eye = V(0, 20, 20), look = V(0, 0, 0), tall = () => innerWidth / innerHeight < .8;
function home() { view = { az: seat() === 'b' ? Math.PI : 0, el: tall() ? 1.0 : .72, zoom: 1 } }
function size() { R.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix() } addEventListener('resize', size); size();
const fit = () => { const t = Math.tan(cam.fov * Math.PI / 360); return Math.max(6.9 / (t * cam.aspect) + (tall() ? 3.5 : 5), 7.2 / t) }, A = V(0, 0, 0), B = V(0, 0, 0), C = V(0, 0, 0), D = V(0, 0, 0);
function shoot(d) {
  { const s = Math.sin(view.az), c = Math.cos(view.az); sun.position.set(-9 * c + 9 * s, 17, 9 * c + 9 * s); cool.position.set(8 * c - 12 * s, 7, -8 * s - 12 * c) } // light follows the player's side
  const r = fit() * view.zoom; A.set(Math.sin(view.az) * Math.cos(view.el), Math.sin(view.el), Math.cos(view.az) * Math.cos(view.el)).multiplyScalar(r); B.set(view.x || 0, -.2, view.z || 0); A.add(B);
  mixCam = clamp(mixCam + (fight ? d * 2.2 : -d * 2.6), 0, 1); if (fight) { C.copy(fight.eye); D.copy(fight.look) } const k = ease(mixCam); eye.copy(A).lerp(C, k); look.copy(B).lerp(D, k);
  if (title) { swoop = 1; view.az = 0 } else if (swoop > 0) swoop = Math.max(0, swoop - d * 1.1); if (swoop > 0) { const w = cam.aspect > 1.15, x = w ? -.78 * cam.aspect : 0, q = ease(swoop); eye.lerp(C.set(x, .5, 7.1), q); look.lerp(D.set(x, .98, 0), q) }
  cam.position.copy(eye); if (shake > 0) { shake -= d; cam.position.x += Math.sin(shake * 90) * shake * .25; cam.position.y += Math.sin(shake * 70) * shake * .25 } cam.lookAt(look);
}
function closeUp(a, from, to) { // side view of a battle; pieces standing in the way step out of sight
  const m = from.clone().add(to).multiplyScalar(.5), d = to.clone().sub(from).setY(0).normalize(), s = V(-d.z, 0, d.x), w = V(Math.sin(view.az), 0, Math.cos(view.az)); if (s.dot(w) < 0) s.negate(); s.addScaledVector(w, .35).normalize();
  const far = (tall() ? 9.5 : 7) + from.distanceTo(to) * (tall() ? 1.1 : .5); fight = { eye: m.clone().addScaledVector(s, far).add(V(0, 2.6, 0)), look: m.clone().add(V(0, .75, 0)) };
  for (const x of men) { if (x === a || x.i === a.goal) continue; const q = x.o.position.clone().sub(m), along = q.dot(s), off = q.addScaledVector(s, -along).setY(0).length(); if (along > .5 && off < 2.6 - along * .08) x.o.visible = false }
}
const wide = () => { fight = null; for (const x of men) x.o.visible = true };

/* ==== MOVING AND FIGHTING ==== */
let run = 0; const jobs = new Set(), pace = () => (calm ? 2.2 : set.fast === '1' ? 1.8 : 1);
// promises from a cancelled game never finish, on purpose
const tween = (sec, f = () => {}) => new Promise(ok => jobs.add({ t: 0, sec: sec / pace(), f, ok })), rest = s => tween(s);
const heading = (a, p) => Math.atan2(p.x - a.o.position.x, p.z - a.o.position.z);
function turnTo(a, r, sec = .22) { const s = a.o.rotation.y; let d = (r - s) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return Math.abs(d) < .05 ? Promise.resolve() : tween(sec, t => a.o.rotation.y = s + d * ease(t)) }
async function walk(a, to, hop = 0) {
  const from = a.o.position.clone(), far = from.distanceTo(to); if (far < .05) return; await turnTo(a, heading(a, to));
  const v = INFO[a.l].v * SIZE, sec = hop ? .75 : clamp(far / 3.1, .5, 2.1); a.play(hop ? 'idle' : 'walk', .15, clamp(far / sec / v, 1, 2.4) * pace()); let n = 0; if (hop) FX.leap();
  await tween(sec, t => { a.o.position.lerpVectors(from, to, hop ? ease(t) : t); a.o.position.y = hop * 4 * t * (1 - t); const k = t * sec / .3 | 0; if (k > n && !hop) { n = k; FX.step(a) } }); a.o.position.copy(to); if (hop) { FX.land(); burst(to, '#cfd6ff', 8, 1) }
}
async function settle(a) { a.play('idle', .25); await turnTo(a, a.face) }
function fall(v, dir) { v.out = true; const s = v.o.position.clone(), ax = V(dir.z, 0, -dir.x), q = v.o.quaternion.clone(), r = new THREE.Quaternion(); burst(s, v.t === 'w' ? '#8fe6ff' : '#ffa25a'); let down = 0; return tween(.75, t => { if (t > .45 && !down) { down = 1; FX.fall(v) } v.o.position.copy(s).addScaledVector(dir, 1.1 * ease(t)); v.o.position.y = Math.sin(Math.min(1, t * 1.5) * Math.PI) * .5; v.o.quaternion.copy(r.setFromAxisAngle(ax, 1.5 * ease(Math.min(1, t * 1.6)))).multiply(q); v.o.scale.setScalar(t > .6 ? Math.max(.001, 1 - (t - .6) / .4) : 1) }).then(() => { burst(v.o.position, v.t === 'w' ? '#8fe6ff' : '#ffa25a', 16); drop(v) }) }
async function battle(a, v, to) {
  const I = INFO[a.l], near = I.reach + (v.l === 'p' ? 0 : .3), q = v.o.position.clone(), dir = q.clone().sub(a.o.position).setY(0), far = dir.length(); dir.normalize(); const spot = far > near ? q.clone().addScaledVector(dir, -near) : a.o.position.clone();
  a.goal = v.i; if (set.cine === '1' && !calm) closeUp(a, spot, q); shout(a);
  if (a.l === 'n' && far > near + .3) await walk(a, spot, 1.6); else await walk(a, spot); turnTo(v, heading(v, spot), .3); await turnTo(a, heading(a, q)); await rest(.12);
  const c = a.act.attack.getClip().duration, sp = pace(); a.play('attack', .1, sp); let swung = 0; const lead = wind(a); await tween(c * I.hit, t => { if (!swung && (1 - t) * c * I.hit / sp < lead) { swung = 1; FX.swing(a) } }); FX.hit(a); shake = calm ? 0 : .3; fall(v, dir); await tween(c * (1 - I.hit) * .85); await walk(a, to); wide();
}
async function act(m) {
  const a = on(m.f), v = on(m.ep ? m.to + (S.t === 'w' ? 8 : -8) : m.to), my = run, to = pos(m.to); S = apply(S, m); last = [m.f, m.to]; keep(); paint();
  if (v) await battle(a, v, to); else if (a.l === 'n') await walk(a, to, 1.7); else await walk(a, to); if (my !== run) return; a.i = m.to;
  if (m.cs) { const k = m.cs === 'k', r = on(m.f + (k ? 3 : -4)), x = m.f + (k ? 1 : -1); settle(a); const p = pos(x), s = r.o.position.clone(); r.play('walk', .15, 1.8); await turnTo(r, heading(r, p)); await tween(.9, t => { r.o.position.lerpVectors(s, p, t); r.o.position.z += (a.t === 'w' ? 1 : -1) * Math.sin(t * Math.PI) * 1.1 }); r.o.position.copy(p); r.i = x; settle(r) }
  if (m.pr) { FX.rise(); burst(to, a.t === 'w' ? '#8fe6ff' : '#ffa25a', 50, 5); await tween(.35, t => a.o.scale.setScalar(1 - .95 * t)); drop(a); const b = man(S.b[m.to], m.to); await tween(.45, t => b.o.scale.setScalar(.05 + .95 * ease(t))); return }
  await settle(a);
}

/* ==== THE GAME ==== */
let S = load(START), hist = [], seen = {}, last = null, sel = null, busy = true, over = '', game = { foe: '0', side: 'w' }, brain, ask = 0, lesson = null, stash = null, notes = [];
const two = () => game.foe === 'two', seat = () => two() ? 'w' : game.side, mine = () => two() || S.t === game.side, TEAM = { w: 'Blue', b: 'Red' };
const say = t => $('say').textContent = t;
function paint(extra = []) {
  marks.clear(); if (last) last.forEach(i => mark(i, 'last')); if (inCheck(S)) mark(king(S.b, S.t), 'check'); if (sel != null) { mark(sel, 'pick'); const got = new Set(); for (const m of moves(S, sel)) if (!got.has(m.to)) { got.add(m.to); mark(m.to, S.b[m.to] || m.ep ? 'take' : 'move') } } [...notes, ...extra].forEach(([i, k]) => mark(i, k));
  const all = { p: 8, n: 2, b: 2, r: 2, q: 1 }, G = { q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' }, W = { q: 9, r: 5, b: 3, n: 3, p: 1 }; let pts = 0; const lost = t => { let s = ''; for (const l of 'qrbnp') { const n = S.b.filter(p => p === (t === 'w' ? l.toUpperCase() : l)).length; s += (G[l] + '\uFE0E').repeat(Math.max(0, all[l] - n)) } return s };
  for (const p of S.b) if (p) pts += (W[p.toLowerCase()] || 0) * (side(p) === 'w' ? 1 : -1); $('took').replaceChildren(); for (const [t, c] of [['w', 'tb'], ['b', 'tr']]) { const d = document.createElement('div'), n = lost(other(t)), lead = t === 'w' ? pts : -pts; if (!n) continue; d.className = c; d.append(n + ' '); d.setAttribute('aria-label', TEAM[t] + ' has captured ' + n.length / 2 + ' pieces'); if (lead > 0) { const b = document.createElement('b'); b.textContent = '+' + lead; d.append(b) } $('took').append(d) }
}
const buttons = () => { if (lesson) return lessonButtons(); $('menu').disabled = false; $('undo').disabled = !hist.length || (busy && !over); $('hint').disabled = busy || !!over };
function sync() { hush(); run++; jobs.clear(); stars.clear(); wide(); mixCam = 0; for (const a of [...men]) drop(a); S.b.forEach((p, i) => p && man(p, i)); sel = null; paint() }
function status(note = '') { document.body.className = (two() ? S.t : seat()) === 'b' ? 'red' : ''; const c = inCheck(S) ? (two() ? TEAM[S.t] + ' is in check! ' : mine() ? 'You are in check! ' : 'Check! ') : ''; say(note + c + (two() ? TEAM[S.t] + ' to move.' : mine() ? 'Your turn.' : 'The enemy is thinking…')) }
async function topple(w, my) { // the losing king falls and the winners cheer
  const k = on(king(S.b, S.t)); if (set.cine === '1' && !calm) { const p = k.o.position; closeUp(k, p.clone().add(V(-.8, 0, 0)), p.clone().add(V(.8, 0, 0))) }
  const s = k.o.rotation.x; await tween(1.4, t => { k.body.rotation.x = s + 1.5 * ease(clamp(t * 1.6 - .6, 0, 1)); k.body.position.y = .12 * ease(t) }); if (my !== run) return; burst(k.o.position, k.t === 'w' ? '#8fe6ff' : '#ffa25a', 40); for (const a of men) if (a.t === w) a.play('attack', .2, .9); { const n = shout(on(king(S.b, w)), true); await (n ? real(Math.max(1.8, n)) : rest(1.8)) } if (my !== run) return; wide(); for (const a of men) if (a.t === w) a.play('idle');
}
async function finish() {
  over = ending(S, seen); if (!over) return false; busy = true; sel = null; paint(); keep(); buttons(); const my = run;
  if (over === 'mate') {
    const w = other(S.t), k = on(king(S.b, S.t)), won = two() || w === game.side; say(two() ? `Checkmate! ${TEAM[w]} wins!` : won ? 'Checkmate! You win!' : 'Checkmate. The enemy wins this time.'); won ? FX.win() : FX.lose(); if (set.cine === '1' && !calm) { const p = k.o.position; closeUp(k, p.clone().add(V(-.8, 0, 0)), p.clone().add(V(.8, 0, 0))) }
    const s = k.o.rotation.x; await tween(1.4, t => { k.body.rotation.x = s + 1.5 * ease(clamp(t * 1.6 - .6, 0, 1)); k.body.position.y = .12 * ease(t) }); if (my !== run) return true; burst(k.o.position, k.t === 'w' ? '#8fe6ff' : '#ffa25a', 40); for (const a of men) if (a.t === w) a.play('attack', .2, .9); { const n = shout(on(king(S.b, w)), true); await (n ? real(Math.max(1.8, n)) : rest(1.8)) } if (my !== run) return true; wide(); for (const a of men) if (a.t === w) a.play('idle');
  } else { say('It is a draw. ' + { stale: 'Nobody can move, but there is no check.', few: 'Too few pieces are left to win.', fifty: 'Fifty moves without a capture or a pawn move.', three: 'The same position came up three times.' }[over]); await rest(1.5); if (my !== run) return true }
  openMenu(); return true;
}
async function play(m) {
  if (lesson) return attempt(m);
  const my = run; hist.push({ S, seen: { ...seen }, last }); busy = true; sel = null; buttons(); { const w = NAMES[S.b[m.f].toLowerCase()], hit = S.b[m.to] || m.ep; say((two() ? TEAM[S.t] + ' ' : mine() ? 'Your ' : 'The enemy ') + w + (hit ? ' attacks!' : ' moves.')) } await act(m); if (my !== run) return; seen[key(S)] = (seen[key(S)] || 0) + 1; paint(); if (await finish()) return; if (inCheck(S)) FX.check(); keep(); next(m);
}
async function next(m) {
  let note = ''; if (m && mine() && !two()) { const p = S.b[m.to]; note = m.cs ? 'The enemy castled. ' : `Enemy ${NAMES[p.toLowerCase()]} to ${nm(m.to)}. ` } status(note);
  if (two() && !calm) { const to = S.t === 'b' ? Math.PI : 0, s = view.az; if (Math.abs(to - s) > .1) await tween(.8, t => view.az = s + (to - s) * ease(t)) } else if (two()) view.az = S.t === 'b' ? Math.PI : 0;
  if (mine()) { busy = false; buttons(); return } busy = true; buttons(); const my = run, t = performance.now(), c = await consider(S, +game.foe); if (my !== run) return; await rest(Math.max(.05, .5 - (performance.now() - t) / 1000)); if (my === run) play(c);
}
// the computer thinks in a worker; if that is not possible, it thinks here
function consider(s, level) {
  const id = ++ask, here = () => new Promise(ok => setTimeout(() => ok(AI.think(s, level, seen, 700)), 60)); if (brain === 0) return here();
  return new Promise(ok => { const plan = () => { clearTimeout(late); brain = 0; here().then(ok) }; const late = setTimeout(plan, 7000); try { brain ??= new Worker(new URL('ai.js?v=29a27335', import.meta.url), { type: 'module' }); brain.onerror = plan; brain.onmessage = e => { if (e.data.id === id) { clearTimeout(late); ok(e.data.m) } }; brain.postMessage({ id, s, level, seen }) } catch { plan() } });
}
function start(old) {
  leave(); lesson = null; notes = []; over = ''; if (old) { S = old.S; hist = old.hist; seen = old.seen; last = old.last; game = old.game } else { S = load(START); hist = []; seen = { [key(S)]: 1 }; last = null; game = { foe: set.foe, side: set.side } }
  sync(); home(); if (two() && S.t === 'b') view.az = Math.PI; busy = false; keep(); if (ending(S, seen)) { over = ending(S, seen); busy = true; buttons(); say('This game is over.'); openMenu(); return } next();
}
function undo() { if (!hist.length || (busy && !over)) return; let h = hist.pop(); if (!two()) while (h.S.t !== game.side && hist.length) h = hist.pop(); ({ S, seen, last } = h); over = ''; sync(); keep(); busy = false; if (two()) view.az = S.t === 'b' ? Math.PI : 0; status('Took that back. '); if (!mine()) next(); buttons() }
async function hint() { if (busy) return; busy = true; buttons(); say('Looking for a good move…'); const my = run, m = await consider(S, 2); if (my !== run) return; busy = false; buttons(); sel = null; paint([[m.f, 'hint'], [m.to, 'hint']]); say(`Try your ${NAMES[S.b[m.f].toLowerCase()]}: ${nm(m.f)} to ${nm(m.to)}.`) }
function choose(ms) { return new Promise(ok => { $('o-prom').replaceChildren(...'qrbn'.split('').map(l => { const b = document.createElement('button'); b.textContent = NAMES[l][0].toUpperCase() + NAMES[l].slice(1); b.onclick = () => { $('prom').close(); ok(ms.find(m => m.pr === l)) }; return b })); $('prom').oncancel = e => { e.preventDefault(); $('prom').close(); ok(null) }; $('prom').showModal() }) }
const tell = t => lesson ? $('tip').textContent = t : say(t);
async function tap(i) {
  if (busy || over) return; const p = S.b[i]; if (sel != null) { const ms = moves(S, sel).filter(m => m.to === i); if (ms.length) { const m = ms[0].pr ? await choose(ms) : ms[0]; if (m) play(m); return } }
  if (p && side(p) === S.t) { sel = sel === i ? null : i; if (sel != null) { FX.pick(); const n = moves(S, i).length; tell(n ? `${NAMES[p.toLowerCase()][0].toUpperCase() + NAMES[p.toLowerCase()].slice(1)} selected. Tap a marked square.` : inCheck(S) ? 'That piece can’t stop the check. Try another.' : 'That piece can’t move right now.') } else lesson ? tell('') : status() } else if (sel != null) { sel = null; lesson ? tell('') : status() } paint();
}

/* ==== LESSONS. The steps are in lessons.js ==== */
const here = () => LS.LESSONS[lesson.n].s[lesson.i];
function lessonButtons() { const x = here(), end = lesson.i === LS.LESSONS[lesson.n].s.length - 1; $('menu2').disabled = false; $('prev').disabled = !lesson.i; $('aid').textContent = x.go && !lesson.done ? 'Hint' : 'Replay'; $('aid').disabled = !!x.go && !lesson.done && busy; $('next').textContent = x.go && !lesson.done ? 'Skip' : end ? 'Finish' : 'Next'; $('next').className = lesson.done ? 'go' : '' }
async function openStep(n, i, note = '') {
  leave(); if (!lesson) stash = kept || { S, hist: [], seen, last, game }; const x = LS.LESSONS[n].s[i], cam0 = !lesson; lesson = { n, i, done: false, left: x.stars?.slice(), moves: x.in }; document.body.className = 'lesson'; game = { foe: '0', side: 'w' }; over = ''; hist = []; last = null; seen = {}; notes = []; busy = true;
  const same = !jobs.size && men.size === x.start.b.filter(Boolean).length && [...men].every(a => a.p === x.start.b[a.i] && a.now === 'idle' && !a.body.rotation.x); S = x.start; if (same) { run++; sel = null; stars.clear(); paint() } else sync();
  $('lt').textContent = `${LS.LESSONS[n].n}: ${i + 1} of ${LS.LESSONS[n].s.length}`; say(x.t); tell(note); lessonButtons(); const my = run; if (!note) hush(); const len = note ? 0 : speak(x.t); for (const y of [x, LS.LESSONS[n].s[i + 1]]) if (y) [y.t, y.why, y.ok].forEach(warm);
  let j = i; while (j && !LS.LESSONS[n].s[j].cam) j--; const [q, zoom] = LS.LESSONS[n].s[j].cam, p = pos(RL.sq(q)), full = zoom >= .8, to = { az: 0, el: tall() ? 1 : .74, zoom: full ? 1 : zoom, x: full ? 0 : p.x, z: full ? -.5 : p.z } /* wide views show the whole board */, from = { ...to, x: view.x || 0, z: view.z || 0, zoom: view.zoom, el: view.el, az: Math.atan2(Math.sin(view.az), Math.cos(view.az)) };
  if (cam0 || calm) view = to; else tween(.7, t => { for (const k in to) view[k] = from[k] + (to[k] - from[k]) * ease(t) });
  for (const s of lesson.left || []) { const m = new THREE.Mesh(starG, glow('#ffd84a')); m.position.copy(pos(RL.sq(s))); m.userData.s = s; stars.add(m) }
  if (x.go) { busy = false; lessonButtons(); return } if (len) await real(x.do?.startsWith('tip') ? len + .3 : len * .45); if (my !== run) return; if (await act2(x.do, my)) { lesson.done = true; lessonButtons() }
}
// plays the actions of a demonstration; false if the player moved on meanwhile
async function act2(list, my) {
  for (const a of (list || '').split(';').filter(Boolean)) {
    const [c, ...r] = a.split(' ');
    if (c === 'wait') await rest(+r[0]); else if (c === 'tip') { tell(r.join(' ')); speak(r.join(' ')) } else if (c === 'show') { sel = RL.sq(r[0]); S = { ...S, t: side(S.b[sel]) }; paint() }
    else if (c === 'hl') { const k = r.pop(); notes.push(...r.map(s => [RL.sq(s), k])); paint() } else if (c === 'back') { S = here().start; last = null; notes = []; sync(); my = run }
    else if (c === 'mv') { const [z, m] = LS.findMove(S, r[0]); S = z; sel = null; notes = []; paint(); await act(m); if (my !== run) return false; paint(); if (inCheck(S)) FX.check() }
    if (my !== run) return false;
  } return true;
}
async function attempt(m) {
  const x = here(), my = run, took = S.b[m.to]; busy = true; sel = null; notes = []; tell(''); lessonButtons(); await act(m); if (my !== run) return; paint(); let good = false, bad = false;
  if (x.go === 'capture') { good = !!took; bad = !good } else if (x.go === 'at') { good = nm(m.to) === x.sq && (!x.from || nm(m.f) === x.from); bad = !good } else if (x.go === 'safe') { good = LS.safe(S); bad = !good } else if (x.go === 'promote') good = !!m.pr;
  else if (x.go === 'stars') { const s = nm(m.to); if (lesson.left.includes(s)) { lesson.left = lesson.left.filter(q => q !== s); stars.remove(stars.children.find(q => q.userData.s === s)); burst(pos(m.to), '#ffd84a', 24); FX.star() } good = !lesson.left.length }
  else if (LS.mated(S)) good = true; else { lesson.moves--; const r = moves(S); bad = !r.length || !lesson.moves || !r.every(q => LS.mateIn(apply(S, q), lesson.moves)) }
  if (!good && !bad && x.go !== 'mate') { S = { ...S, t: 'w', e: -1 }; bad = !LS.solve(x, S, lesson.left) }
  if (good) { x.go === 'mate' ? FX.win() : FX.star(); tell(x.ok || 'Nice.'); speak(x.ok); lesson.done = true; lessonButtons(); if (x.go === 'mate') await topple('w', my); else if (x.then) { await rest(.8); if (my === run) await act2(x.then, my) } return }
  if (bad) { const w = x.why || 'Not quite. Try again.'; tell(w); await real(Math.max(2.2, speak(w) + .3)); if (my === run) openStep(lesson.n, lesson.i, x.why || 'Not quite. Try again.'); return }
  if (x.go === 'mate') { tell('Good. Red answers…'); const len = speak('Good. Red answers…'), c = await consider(S, 2); if (my !== run) return; await real(Math.max(.5, len)); if (my !== run) return; await act(c); if (my !== run) return; paint(); tell('Now finish it.'); speak('Now finish it.') } busy = false; lessonButtons();
}
$('next').onclick = () => { const L = LS.LESSONS[lesson.n]; if (lesson.i < L.s.length - 1) return openStep(lesson.n, lesson.i + 1); if (lesson.done && !learned.includes(L.n)) learned.push(L.n); keep(); openMenu(lesson.done ? L.n + ': complete' : '') };
$('prev').onclick = () => openStep(lesson.n, lesson.i - 1); $('menu2').onclick = () => openMenu();
$('aid').onclick = () => { const x = here(); if (!x.go || lesson.done) return openStep(lesson.n, lesson.i); const m = LS.solve(x, S, lesson.left, lesson.moves); if (!m) return; sel = null; paint([[m.f, 'hint'], [m.to, 'hint']]); tell(`Try ${nm(m.f)} to ${nm(m.to)}.`) };

/* ==== TITLE SCREEN AND ITS PAGES: main, learn, new, set ==== */
// the heroes on the title screen: piece, x, z, turn, pause before idling
const CAST = [['P', 0, 1.2, .35], ['Q', -1.15, -2.6, .25], ['N', 1.2, -2.6, -.45], ['R', -2.75, -4.4, .35], ['B', 2.75, -4.4, -.35]], cast = new Set(); let title = false, swoop = 0;
const unfinished = () => kept?.hist.length && !ending(kept.S, kept.seen), pressed = () => { for (const k in OPT) for (const b of $('o-' + k).children) b.setAttribute('aria-pressed', b.value === set[k]) };
// on a wide screen the camera stands to the left, so the knight and bishop step aside to stay clear of the pawn
function spread() {
  const A = innerWidth / innerHeight, front = .132 * A, edge = Math.tan(cam.fov * Math.PI / 360) * A - .07, queen = (.78 * A - 1.15) / 9.7;
  const at = A <= 1.15 ? {} : { N: Math.min(front + .14, edge), B: edge > front + .22 ? Math.min(front + .235, edge) : (front + queen) / 2 };    // no room at the edge: the bishop stands between queen and pawn
  for (const a of cast) { const [p, x, z] = CAST.find(c => c[0] === a.p); a.o.position.x = p in at ? at[p] * (7.1 - z) - .78 * A : x }
} addEventListener('resize', spread);
function openTitle(page = 'main') {
  hush(); if ($('dlg').open) $('dlg').close();
  if (!title) { title = true; run++; jobs.clear(); fight = null; mixCam = 0; if (kept) ({ S, hist, seen, last, game } = kept); lesson = null; notes = []; sel = null; busy = true; marks.clear(); stars.clear(); cursor.visible = sky.visible = false; for (const a of [...men]) drop(a); for (const [p, x, z, r] of CAST) { const a = man(p, 0); men.delete(a); cast.add(a); a.o.position.set(x, 0, z); a.o.rotation.y = r; a.n = 0 } spread(); cv.tabIndex = -1; $('home').hidden = false }
  document.body.className = 'title'; for (const k of ['main', 'learn', 'new', 'set']) $('s-' + k).hidden = k !== page;
  if (page === 'main') { const u = unfinished(), n = learned.filter(x => LS.LESSONS.some(L => L.n === x)).length, i = document.createElement('i'), s = document.createElement('small'); s.textContent = !u ? 'Trap the enemy king' : kept.game.foe === 'two' ? `Two players, ${TEAM[kept.S.t].toLowerCase()} to move` : `You’re ${TEAM[kept.game.side].toLowerCase()}, against ${OPT.foe[kept.game.foe][1]}`; $('go').replaceChildren(u ? 'Continue your battle' : 'Play', s); $('new').hidden = !u; i.textContent = `${n} of ${LS.LESSONS.length}`; $('learn').replaceChildren(u ? 'Learn ' : 'Learn the heroes ', i) }
  if (page === 'learn') list(); if (page === 'new') heroes(); if (page === 'set') $('s-set').append($('opts')); pressed(); if (page !== 'main') $('s-' + page).querySelector('.bk').focus({ focusVisible: false });
}
function leave() { if (!title) return; title = false; swoop = calm ? 0 : 1; for (const a of cast) drop(a); cast.clear(); sky.visible = true; cv.tabIndex = 0; $('home').hidden = true; document.body.className = ''; home() }
const art = n => { const i = new Image(); i.src = `art/${n}.webp?v=29a27335`; i.alt = ''; return i };
function list() { const next = LS.LESSONS.findIndex(L => !learned.includes(L.n)); $('p-learn').replaceChildren(...LS.LESSONS.map((L, n) => { const b = document.createElement('button'), t = document.createElement('span'), s = document.createElement('small'); b.className = 'les' + (n === next ? ' go' : ''); t.textContent = L.n; s.textContent = L.d; b.append(art(L.pic || L.n.slice(4)), t, s); if (learned.includes(L.n)) { const d = document.createElement('b'); d.textContent = 'Done'; b.append(d) } b.onclick = () => openStep(n, 0); return b })) }
// you see the faces of the army you will fight
function heroes() { const foe = set.side === 'w' ? 'red-' : '', F = { 0: [foe + 'pawn'], 1: [foe + 'knight'], 2: [foe + 'king'], two: ['king', 'red-king'], w: ['king'], b: ['red-king'] }; for (const b of [...$('o-foe').children, ...$('o-side').children]) b.firstChild.replaceChildren(...F[b.value].map(art)); $('f-side').hidden = set.foe === 'two' }
for (const k in OPT) { $('o-' + k).setAttribute('role', 'group'); $('o-' + k).append(...OPT[k].map(([v, n]) => { const b = document.createElement('button'); b.type = 'button'; b.value = v; if (k === 'foe' || k === 'side') b.append(document.createElement('span')); b.append(n); b.onclick = () => { set[k] = v; if (k === 'voc') hush(); pressed(); if (k === 'foe' || k === 'side') heroes(); store() }; return b })) }
$('go').onclick = () => unfinished() ? start(kept) : openTitle('new'); $('new').onclick = () => openTitle('new'); $('learn').onclick = () => openTitle('learn'); $('gear').onclick = () => openTitle('set'); $('start').onclick = () => start(); for (const b of document.querySelectorAll('.bk')) b.onclick = () => openTitle();
addEventListener('keydown', e => { if (e.key === 'Escape' && title && $('s-main').hidden) openTitle() });
// tap a hero on the title screen and it shows its attack
function greet(x, y) { ray.setFromCamera(new THREE.Vector2(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2), cam); const a = ray.intersectObjects([...cast].map(c => c.hit), false)[0]?.object.userData.a; if (!a || a.now === 'attack') return; a.play('attack', .15); shout(a); const my = run, len = a.act.attack.getClip().duration; tween(Math.max(.05, len * INFO[a.l].hit - wind(a) * pace())).then(() => { if (my === run) FX.swing(a) }); tween(len * pace()).then(() => { if (my === run) a.play('idle', .3) }) }

/* ==== DONATE: a sum for grown-ups comes before the PayPal link, as on the owner's science site ==== */
let sum = 0; const newSum = () => { const a = 13 + Math.random() * 6 | 0, b = 6 + Math.random() * 4 | 0; sum = a * b; $('ask').textContent = `Grown-ups only: what is ${a} times ${b}?`; $('sum').value = '' };
$('give').onclick = () => { newSum(); $('gate').hidden = false; $('pays').hidden = true; $('gmsg').textContent = ''; $('don').showModal() }; $('nx').onclick = () => $('don').close();
$('gate').onsubmit = e => { e.preventDefault(); if (+$('sum').value === sum) { $('gate').hidden = true; $('pays').hidden = false; $('pay').focus({ focusVisible: false }) } else { newSum(); $('gmsg').textContent = 'Not quite. Please ask a grown-up to help.'; $('sum').focus() } };

/* ==== PAUSE AND RESULTS, over the board ==== */
function openMenu(heading) {
  hush(); const won = typeof heading === 'string' && heading, n = lesson && won ? lesson.n + 1 : 0, L = LS.LESSONS[n]; $('dt').textContent = won || (over ? $('say').textContent.split(/[.!]/)[0] + '!' : 'Paused');
  $('dp').textContent = n ? L ? `Up next: ${L.n[0].toLowerCase() + L.n.slice(1)}.` : 'That was the last lesson. You’re ready for battle.' : lesson ? LS.LESSONS[lesson.n].n : over ? 'Ready for another battle?' : two() ? 'Two players' : `You’re ${TEAM[game.side].toLowerCase()}, against ${OPT.foe[game.foe][1]}`;
  $('back').textContent = n ? L ? 'Next lesson' : 'Play a match' : lesson ? 'Back to the lesson' : over ? 'Look at the board' : 'Keep playing'; $('back').className = over ? '' : 'go'; $('again').hidden = !over; $('back').onclick = () => { $('dlg').close(); if (n) L ? openStep(n, 0) : openTitle('new') };
  $('dlg').insertBefore($('again'), $('back')); if (over || n) $('s-set').append($('opts')); else $('dlg').append($('opts')); pressed(); if (!$('dlg').open) $('dlg').showModal();
}
$('again').onclick = () => { $('dlg').close(); set.foe = game.foe; set.side = game.side; start() }; $('main').onclick = () => openTitle(); $('menu').onclick = () => openMenu(); $('undo').onclick = undo; $('hint').onclick = hint;

/* ==== TOUCH, MOUSE AND KEYS ==== */
const ray = new THREE.Raycaster(), floor = new THREE.Plane(V(0, 1, 0), 0);
function pick(x, y) {
  ray.setFromCamera(new THREE.Vector2(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2), cam); const p = ray.ray.intersectPlane(floor, V(0, 0, 0)); let tile = -1; if (p) { const c = Math.floor(p.x / SQ + 4), r = Math.floor(p.z / SQ + 4); if (c >= 0 && c < 8 && r >= 0 && r < 8) tile = r * 8 + c }
  const own = [], foe = []; for (const h of ray.intersectObjects([...men].map(a => a.hit), false)) (h.object.userData.a.t === S.t ? own : foe).push(h.object.userData.a.i); const legal = sel != null ? new Set(moves(S, sel).map(m => m.to)) : new Set();
  if (legal.has(tile)) return tile; const t = foe.find(i => legal.has(i)); if (t != null) return t; const o = on(tile); if (o && o.t === S.t) { return own.length && own[0] !== tile && sel === tile ? own[0] : tile } return own.length ? own[0] : tile;
}
const fingers = new Map(); let far = 0, span = 0;
cv.addEventListener('pointerdown', e => { fingers.set(e.pointerId, [e.clientX, e.clientY]); try { cv.setPointerCapture(e.pointerId) } catch {} if (fingers.size === 1) far = 0; else { far = 99; span = 0 } });
cv.addEventListener('pointermove', e => { if (title) return; const f = fingers.get(e.pointerId); if (!f) return; const dx = e.clientX - f[0], dy = e.clientY - f[1]; if (fingers.size === 1) { far += Math.hypot(dx, dy); if (far > 9) { view.az -= dx * .006; view.el = clamp(view.el + dy * .005, .22, 1.45) } } f[0] = e.clientX; f[1] = e.clientY; if (fingers.size === 2) { const [a, b] = [...fingers.values()], s = Math.hypot(a[0] - b[0], a[1] - b[1]); if (span) view.zoom = clamp(view.zoom * span / s, .35, 1.4); span = s } });
cv.addEventListener('pointerup', e => { const one = fingers.size === 1; fingers.delete(e.pointerId); if (title) return one && greet(e.clientX, e.clientY); if (one && far <= 9) { cursor.visible = false; const i = pick(e.clientX, e.clientY); if (i >= 0) tap(i) } }); cv.addEventListener('pointercancel', e => fingers.delete(e.pointerId));
cv.addEventListener('wheel', e => { e.preventDefault(); if (title) return; view.zoom = clamp(view.zoom * Math.exp(e.deltaY * .001), .35, 1.4) }, { passive: false });
cv.addEventListener('keydown', e => { if (title) return; const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (d) { e.preventDefault(); const k = Math.cos(view.az) < 0 ? -1 : 1, j = at(cur, d[0] * k, d[1] * k); if (j >= 0) cur = j; cursor.visible = true; cursor.position.copy(pos(cur)).setY(.04) } else if ((e.key === 'Enter' || e.key === ' ') && cursor.visible) { e.preventDefault(); tap(cur) } });

/* ==== DRAW LOOP ==== */
let then = performance.now(), tick = 0, slow = 0, cnt = 0, mark0 = then; const X = new THREE.Color();
function frame(t) {
  music();
  const real = Math.max(0, (t - then) / 1000), d = Math.min(.05, real); then = t; tick++;
  for (const j of [...jobs]) { if (!jobs.has(j)) continue; j.t += d; const k = Math.min(1, j.t / j.sec); j.f(k); if (k === 1) { jobs.delete(j); j.ok() } }
  for (const a of men) { a.skip += d; if (a.now === 'idle' && (calm || (tick + a.n) % 2)) continue; a.mix.update(a.skip); a.skip = 0 } // resting pieces move every other frame
  for (const a of cast) a.mix.update(calm && a.now === 'idle' ? 0 : d);
  let live = 0; bit.forEach((b, i) => { if (b.life > 0) { b.life -= d; b.v.y -= 6 * d; b.p.addScaledVector(b.v, d); if (b.p.y < .05) { b.p.y = .05; b.v.y *= -.4 } live++ } O3.position.copy(b.p); O3.rotation.set(b.life * 6, b.life * 5, 0); O3.scale.setScalar(Math.max(0, Math.min(1, b.life * 2))); O3.updateMatrix(); bits.setMatrixAt(i, O3.matrix) }); bits.visible = live > 0; bits.instanceMatrix.needsUpdate = true;
  for (const s of stars.children) { s.rotation.x = -view.el; s.rotation.y = calm ? 0 : .7 * Math.sin(t * .002 + s.position.x); s.position.y = .75 + (calm ? 0 : .1 * Math.sin(t * .004 + s.position.x)) } mm.check.opacity = .45 + .2 * Math.sin(t * .006); sky.position.y = calm ? 0 : Math.sin(t * .0005) * .3; shoot(d); R.render(scene, cam);
  // on slower devices, draw fewer pixels, then drop the shadows
  cnt++; if (t - mark0 > 1500) { const fps = cnt * 1000 / (t - mark0); slow = fps < 32 ? slow + 1 : 0; cnt = 0; mark0 = t; if (slow === 2) { slow = 0; if (ratio > 1.01) { ratio = Math.max(1, ratio - .5); R.setPixelRatio(ratio); size() } else if (R.shadowMap.enabled) { R.shadowMap.enabled = false; sun.castShadow = false; for (const k in skin) skin[k].needsUpdate = true; scene.traverse(o => { if (o.material && o.receiveShadow) o.material.needsUpdate = true }) } } }
}
document.addEventListener('visibilitychange', () => { if (document.hidden) { hush(); ac?.suspend() } else ac?.resume(); then = mark0 = performance.now(); cnt = 0 });
$('load').hidden = true; $('home').classList.remove('wait');
if (saved?.S?.b?.length === 64 && Array.isArray(saved.hist) && saved.hist.length && saved.game) kept = { S: saved.S, hist: saved.hist, seen: saved.seen || {}, last: saved.last, game: saved.game }; openTitle();
R.setAnimationLoop(frame);
window.pawn = { get title() { return title }, get cast() { return cast }, openTitle, get S() { return S }, get busy() { return busy }, get sel() { return sel }, get lesson() { return lesson }, openStep, get mouth() { return mouth }, get talk() { return talk }, get song() { return song }, get ac() { return ac }, cam, get men() { return men }, get jobs() { return jobs }, tap, start, R, load, view: () => view, put(fen, g) { leave(); lesson = null; S = load(fen); hist = []; seen = {}; last = null; over = ''; if (g) game = g; sync(); home(); busy = false; buttons(); status() } };
