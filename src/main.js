import * as THREE from 'three';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import hitterUrl from './char/hitter.glb?url';
import hairAUrl from './char/hairA.glb?url';
import hairBUrl from './char/hairB.glb?url';
import atlasHitUrl from './char/atlas_hitter.webp?url';
import atlasBlkUrl from './char/atlas_block.webp?url';
import '@fontsource/big-shoulders-display/900';
import '@fontsource/jetbrains-mono/400';
import '@fontsource/jetbrains-mono/700';
import './style.css';

{
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const INK = '#0E0E10', PAPER = '#F1ECE2', ACID = '#D7FF3A';
const $ = id => document.getElementById(id);
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const seg = (p, a, b) => cl((p - a) / (b - a));
const lerp = (a, b, t) => a + (b - a) * t;
const eOut = t => 1 - (1 - t) ** 3;
const eIn = t => t * t * t;
const eExpo = t => t >= 1 ? 1 : 1 - 2 ** (-10 * t);
const eInOut = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
const twos = (t, n) => Math.floor(cl(t) * n) / n; // stepped, like animating on twos
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);

// ---------- renderer ----------
const canvas = $('gl');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); }
catch (e) {
  // No WebGL: show the same content as a plain, readable page instead of the rally.
  document.documentElement.classList.add('nogl');
  $('roleTxt').textContent = 'Backend and AI engineer. Retrieval, LLM pipelines and vision, built to hold up.';
  $('panel').querySelector('small').textContent = 'Darshan SP · Bengaluru · B.E. Computer Science, Jyothy Institute of Technology.';
  throw e;
}
renderer.setClearColor(0x000000, 0);
renderer.autoClear = false;
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(40, 1, .05, 200);
scene.add(new THREE.AmbientLight(0xffffff, 1.1));
const sun = new THREE.DirectionalLight(0xffffff, 2.4); sun.position.set(-5, 10, 7); scene.add(sun);

const grad = new THREE.DataTexture(new Uint8Array([70, 150, 255]), 3, 1, THREE.RedFormat);
grad.minFilter = grad.magFilter = THREE.NearestFilter; grad.needsUpdate = true;
const inkMat = new THREE.MeshBasicMaterial({ color: INK });

function cvs(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function tex(c) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }

// ---------- floor: court drawn in ink, like a coach's board ----------
const court = []; // floor, net and posts: hidden in the backlit shots
{
  const PX = 52, W = 40, H = 24; // metres
  const [c, g] = cvs(W * PX, H * PX);
  g.fillStyle = PAPER; g.fillRect(0, 0, c.width, c.height);
  const X = x => (x + W / 2) * PX, Z = z => (z + H / 2) * PX;
  g.strokeStyle = INK; g.lineCap = 'round';
  // faint board hatching inside the court
  g.globalAlpha = .07; g.lineWidth = 2;
  for (let z = -4.5; z <= 4.5; z += .16) { g.beginPath(); g.moveTo(X(-9), Z(z)); g.lineTo(X(9), Z(z)); g.stroke(); }
  g.globalAlpha = 1; g.lineWidth = .09 * PX;
  g.strokeRect(X(-9), Z(-4.5), 18 * PX, 9 * PX);
  [[0, 5], [-3, 4.5], [3, 4.5]].forEach(([x, e]) => { g.beginPath(); g.moveTo(X(x), Z(-e)); g.lineTo(X(x), Z(e)); g.stroke(); });
  // dashed extension marks
  g.lineWidth = .06 * PX; g.setLineDash([.25 * PX, .2 * PX]);
  [-3, 3].forEach(x => { g.beginPath(); g.moveTo(X(x), Z(-6.2)); g.lineTo(X(x), Z(-4.7)); g.moveTo(X(x), Z(4.7)); g.lineTo(X(x), Z(6.2)); g.stroke(); });
  g.setLineDash([]);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: tex(c) }));
  floor.rotation.x = -Math.PI / 2; scene.add(floor); court.push(floor);
}
// ---------- net ----------
{
  const [c, g] = cvs(1024, 110);
  g.strokeStyle = INK; g.lineWidth = 2;
  for (let x = 0; x <= 1024; x += 10.5) { g.beginPath(); g.moveTo(x, 12); g.lineTo(x, 110); g.stroke(); }
  for (let y = 12; y <= 110; y += 10.5) { g.beginPath(); g.moveTo(0, y); g.lineTo(1024, y); g.stroke(); }
  g.fillStyle = INK; g.fillRect(0, 0, 1024, 14); g.fillStyle = PAPER; g.fillRect(0, 4, 1024, 6);
  const net = new THREE.Mesh(new THREE.PlaneGeometry(9.8, 1.05), new THREE.MeshBasicMaterial({ map: tex(c), transparent: true, alphaTest: .3, side: THREE.DoubleSide }));
  net.rotation.y = Math.PI / 2; net.position.set(0, 1.92, 0); scene.add(net); court.push(net);
  [-4.95, 4.95].forEach(z => { const p = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, 2.5, 8), inkMat); p.position.set(0, 1.25, z); scene.add(p); court.push(p); });
}
// ---------- halftone shadows ----------
function halftone() {
  const [c, g] = cvs(128, 128); g.fillStyle = INK;
  for (let y = 4; y < 128; y += 8) for (let x = 4 + ((y / 8) % 2) * 4; x < 128; x += 8) {
    const d = Math.hypot(x - 64, y - 64) / 64; const r = 3.4 * (1 - d * d);
    if (r > .3) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  }
  return tex(c);
}
const htTex = halftone();
function shadow(s) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s), new THREE.MeshBasicMaterial({ map: htTex, transparent: true, depthWrite: false, opacity: .75 }));
  m.rotation.x = -Math.PI / 2; m.position.y = .012; scene.add(m); return m;
}

// ---------- ball: toon shaded, ink outline, smear and ghosts ----------
const [bc, bg] = cvs(512, 256);
bg.fillStyle = ACID; bg.fillRect(0, 0, 512, 256);
bg.strokeStyle = INK; bg.lineWidth = 9; bg.lineCap = 'round';
[[64, 34], [128, 0], [192, -34]].forEach(([y, ph]) => { bg.beginPath(); for (let x = 0; x <= 512; x += 8) { const yy = y + Math.sin(x / 512 * Math.PI * 4 + ph / 20) * 22; x ? bg.lineTo(x, yy) : bg.moveTo(x, yy); } bg.stroke(); });
const ballR = .17;
const ballRoot = new THREE.Group(), ballSmear = new THREE.Group(), ballSpin = new THREE.Group();
ballRoot.add(ballSmear); ballSmear.add(ballSpin); scene.add(ballRoot);
const ballMesh = new THREE.Mesh(new THREE.SphereGeometry(ballR, 32, 20), new THREE.MeshToonMaterial({ map: tex(bc), gradientMap: grad }));
const ballLine = new THREE.Mesh(new THREE.SphereGeometry(ballR * 1.16, 24, 16), new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide }));
ballSpin.add(ballMesh, ballLine);
const ghosts = [...Array(4)].map((_, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(ballR * (1 - i * .12), 16, 12), new THREE.MeshBasicMaterial({ color: i % 2 ? INK : ACID, transparent: true, opacity: 0, depthWrite: false })); scene.add(m); return m; });
const ballShadow = shadow(.9);
const hist = [];
let lastBall = V(0, 0, 0);

// ---------- the athlete: an original cel-shaded anime player (Blender-built parts on a toon rig, ink outline) ----------
// Poses are side-plane joint angles; fk() turns them into joint points and the rig
// places one capsule per bone between those points. Poses change "on twos".
const P = {
  idle:   { lean: .06, hy: 0, nA: .35, nB: 1.45, fA: .25, fB: 1.5, nT: .12, nK: .08, fT: -.12, fK: .15 },
  toss:   { lean: -.05, hy: -.07, nA: .2, nB: .7, fA: 2.85, fB: .05, nT: .3, nK: .6, fT: -.22, fK: .5 },
  wind:   { lean: -.32, hy: 0, nA: 2.75, nB: 1.7, fA: 2.2, fB: .1, nT: .9, nK: 1.7, fT: .15, fK: 1.5 },
  hit:    { lean: .3, hy: 0, nA: 2.55, nB: .05, fA: -.45, fB: .4, nT: .35, nK: .7, fT: -.35, fK: 1.1 },
  follow: { lean: .55, hy: 0, nA: .9, nB: .3, fA: -.8, fB: .6, nT: .5, nK: .9, fT: -.2, fK: .6 },
  run1:   { lean: .35, hy: -.03, nA: -.9, nB: 1.3, fA: 1.0, fB: 1.2, nT: .9, nK: 1.0, fT: -.5, fK: 1.4 },
  run2:   { lean: .4, hy: -.05, nA: .9, nB: 1.2, fA: -.9, fB: 1.3, nT: -.4, nK: 1.3, fT: .85, fK: .9 },
  load:   { lean: .6, hy: -.3, nA: -1.9, nB: .3, fA: -1.7, fB: .3, nT: .95, nK: 1.8, fT: .55, fK: 1.6 },
  dig:    { lean: .42, hy: -.28, nA: 1.15, nB: 0, fA: 1.05, fB: 0, nT: .95, nK: 1.6, fT: .35, fK: 1.25 },
  set:    { lean: -.06, hy: 0, nA: 2.35, nB: .62, fA: 2.45, fB: .55, nT: .2, nK: .4, fT: -.12, fK: .3 },
  block:  { lean: .1, hy: 0, nA: 2.92, nB: .06, fA: 2.98, fB: .04, nT: .22, nK: .35, fT: .1, fK: .3 },
  ready:  { lean: .2, hy: -.16, nA: 2.1, nB: 1.5, fA: 2.0, fB: 1.6, nT: .65, nK: 1.2, fT: .5, fK: 1.05 },
  land:   { lean: .45, hy: -.22, nA: .4, nB: .5, fA: -.6, fB: .5, nT: .8, nK: 1.5, fT: .2, fK: 1.3 },
};
const mix = (a, b, t) => { const o = {}; for (const k in a) o[k] = lerp(a[k], b[k], t); return o; };
const dn = a => [Math.sin(a), -Math.cos(a)];
function fk(p) {
  const H = [0, .95 + p.hy], td = [Math.sin(p.lean), Math.cos(p.lean)];
  const N = [H[0] + td[0] * .56, H[1] + td[1] * .56];
  const head = [N[0] + td[0] * .17, N[1] + td[1] * .17];
  const S = [N[0] - td[0] * .05, N[1] - td[1] * .05];
  const arm = (A, B) => { const u = dn(A), f = dn(A + B); const E = [S[0] + u[0] * .3, S[1] + u[1] * .3]; return [S, E, [E[0] + f[0] * .28, E[1] + f[1] * .28]]; };
  const leg = (T, K) => { const u = dn(T), s = dn(T - K), ft = dn(T - K + Math.PI / 2); const Kn = [H[0] + u[0] * .46, H[1] + u[1] * .46]; const An = [Kn[0] + s[0] * .46, Kn[1] + s[1] * .46]; return [H, Kn, An, [An[0] + ft[0] * .15, An[1] + ft[1] * .15]]; };
  return { H, N, head, near: arm(p.nA, p.nB), far: arm(p.fA, p.fB), nl: leg(p.nT, p.nK), fl: leg(p.fT, p.fK) };
}
function lowest(k) { return Math.min(...[k.nl, k.fl].flatMap(l => l.map(q => q[1]))); }
let poseKey = '';
const fig = new THREE.Group(); scene.add(fig);
const figShadow = shadow(1.6);
const ramp = v => { const t = new THREE.DataTexture(new Uint8Array(v), v.length, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; };
const bodyRamp = ramp([120, 255]), faceRamp = ramp([215, 255]);
// ink outline: the back faces pushed out along the normal (each width gets its own shader program)
function outlineMat(color, w) {
  const m = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide });
  m.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed += normalize(normal) * ' + w.toFixed(4) + ';'); };
  m.customProgramCacheKey = () => 'outline' + w;
  return m;
}
const hullMat = outlineMat(INK, .009);
function atlasMats(url) {
  const t = new THREE.TextureLoader().load(url); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return { body: new THREE.MeshToonMaterial({ map: t, gradientMap: bodyRamp }), face: new THREE.MeshToonMaterial({ map: t, gradientMap: faceRamp }),
           hair: new THREE.MeshToonMaterial({ map: t, gradientMap: bodyRamp, side: THREE.DoubleSide }) };
}
const MAT = { ...atlasMats(atlasHitUrl), band: new THREE.MeshBasicMaterial({ color: ACID }) };
const bones = {};
// part geometry for each bone (filled in once the model has loaded)
const PART = { torso: ['torso'], hips: ['hips'], nUp: ['upArm'], fUp: ['upArm'], nLo: ['foreArm'], fLo: ['foreArm'],
  nTh: ['thigh'], fTh: ['thigh'], nSh: ['shin'], fSh: ['shin'], nFt: ['foot'], fFt: ['foot'], head: ['headSkin', 'nose', 'hair'] };
for (const name in PART) { const g = new THREE.Group(); fig.add(g); bones[name] = { g }; }
const NZ = .19, LZ = .1; // lateral offsets: near side toward the camera
const band = new THREE.Mesh(new THREE.CylinderGeometry(.034, .034, .045, 20), MAT.band); bones.nLo.g.add(band); band.position.y = .105;
band.userData.role = 'band';
function dress(geos) {
  for (const name in PART) for (const part of PART[name]) {
    const geo = geos[part]; if (!geo) continue;
    const role = part === 'hair' ? 'hair' : part === 'headSkin' || part === 'nose' ? 'face' : 'body';
    if (part !== 'nose') { const o = new THREE.Mesh(geo, hullMat); o.userData.role = 'outline'; bones[name].g.add(o); }
    const m = new THREE.Mesh(geo, MAT[role]); m.userData.role = role; bones[name].g.add(m);
  }
}
const _y = V(0, 1, 0), _z = V(0, 0, 1), _x = V(), _d = V(), _m = new THREE.Matrix4();
function place(name, a, b) {
  const { g } = bones[name];
  _d.subVectors(b, a); const L = _d.length(); _d.divideScalar(L || 1);
  _x.crossVectors(_d, _z).normalize();
  _m.makeBasis(_x, _d, _z); g.quaternion.setFromRotationMatrix(_m);
  g.position.addVectors(a, b).multiplyScalar(.5);
}
const v3 = (q, z, off) => V(q[0], q[1] + off, z);
function drawFig(p, key) {
  if (key === poseKey) return; poseKey = key;
  const k = fk(p); const off = Math.max(0, -lowest(k)) + .05;
  const hip = v3(k.H, 0, off), neck = v3(k.N, 0, off);
  place('torso', hip.clone().lerp(neck, .12), neck);
  place('hips', hip.clone().add(V(0, 0, -.001)), hip.clone().lerp(neck, .18));
  const arm = (pre, A, z) => { place(pre + 'Up', v3(A[0], z, off), v3(A[1], z, off)); place(pre + 'Lo', v3(A[1], z, off), v3(A[2], z, off)); };
  arm('n', k.near, NZ); arm('f', k.far, -NZ);
  const leg = (pre, Lg, z) => { place(pre + 'Th', v3(Lg[0], z, off), v3(Lg[1], z, off)); place(pre + 'Sh', v3(Lg[1], z, off), v3(Lg[2], z, off)); place(pre + 'Ft', v3(Lg[2], z, off), v3(Lg[3], z, off)); };
  leg('n', k.nl, LZ); leg('f', k.fl, -LZ);
  place('head', neck, v3(k.head, 0, off).sub(neck).multiplyScalar(2).add(neck));
  fig.userData.off = off; fig.userData.k = k;
}
// the figure faces a fixed direction per scene, a three-quarter turn toward that scene's camera
const figBase = V(0, 0, 0); let figJump = 0; const figRef = V(0, 0, 10);
function figBasis(base = figBase) {
  const toCam = V(figRef.x - base.x, 0, figRef.z - base.z).normalize();
  const right = UP.clone().cross(toCam).normalize();
  const fwd = right.multiplyScalar(Math.cos(.42)).addScaledVector(toCam, Math.sin(.42)).normalize();
  const side = fwd.clone().cross(UP).normalize();
  return { fwd, side };
}
function local(q, extraUp = 0) {
  const { fwd, side } = figBasis();
  const off = fig.userData.off || 0;
  return figBase.clone().addScaledVector(fwd, q[0]).addScaledVector(UP, q[1] + off + figJump + extraUp).addScaledVector(side, NZ);
}
function placeFig() {
  const { fwd, side } = figBasis();
  fig.position.set(figBase.x, figJump, figBase.z);
  fig.quaternion.setFromRotationMatrix(_m.makeBasis(fwd, UP, side));
  figShadow.position.set(figBase.x, .012, figBase.z);
  const s = 1 - cl(figJump / 1.4) * .55; figShadow.scale.set(s, s, s);
}

// ---------- finale: three blockers, built from the same rig in a charcoal kit ----------
// Each blocker is a frozen copy of the rig in two poses (crouched, arms up), swapped on twos.
const BMAT = atlasMats(atlasBlkUrl);
function frozenRig(pose, key, hairGeo) {
  drawFig(pose, key);
  const ud = fig.userData; fig.userData = {};
  const g = fig.clone(true), drop = [];
  fig.userData = ud;
  g.traverse(o => {
    if (!o.isMesh) return;
    const r = o.userData.role;
    if (r === 'band') drop.push(o);
    else if (r !== 'outline') o.material = BMAT[r];
    if (r === 'hair' || (r === 'outline' && o.geometry === hairGeo0)) o.geometry = hairGeo;
  });
  drop.forEach(o => o.removeFromParent());
  g.position.set(0, 0, 0); g.quaternion.identity(); g.scale.setScalar(1.08);
  const root = new THREE.Group(); root.add(g); root.userData.off = fig.userData.off; return root;
}
const blockers = [0, 1, 2].map(() => {
  const root = new THREE.Group(), ready = new THREE.Group(), up = new THREE.Group(); root.add(ready, up); root.visible = false; scene.add(root);
  const sh = shadow(1.5); return { root, ready, up, sh };
});
const figMeshes = [], blockMeshes = [], figMat = new Map(); let hairGeo0 = null;
new GLTFLoader().load(hitterUrl, gl => {
  const geos = {}; gl.scene.traverse(o => { if (o.isMesh) geos[o.name] = o.geometry; });
  hairGeo0 = geos.hair;
  dress(geos);
  fig.traverse(o => { if (o.isMesh) { figMat.set(o, o.material); figMeshes.push(o); } });
  const L = new GLTFLoader(); let n = 0; const hair = [];
  [hairAUrl, hairBUrl].forEach((u, i) => L.load(u, h => { h.scene.traverse(o => { if (o.isMesh) hair[i] = o.geometry; }); if (++n === 2) build(); }));
  function build() {
    blockers.forEach((b, i) => {
      const hg = [hair[0], hair[1], hair[0]][i];
      b.ready.add(frozenRig(P.ready, 'b-ready' + i, hg)); b.up.add(frozenRig(P.block, 'b-up' + i, hg));
      b.root.traverse(o => { if (o.isMesh) { figMat.set(o, o.material); blockMeshes.push(o); } });
    });
    silOn = !silOn; setSil(!silOn);
    poseKey = '';
  }
  poseKey = '';
});
const BLOCK_X = -.55;
const tags = [0, 1, 2].map(i => $('bt' + i));
function placeBlocker(b, z, jump, isUp) {
  b.root.visible = true; b.sh.visible = true;
  b.ready.visible = !isUp; b.up.visible = isUp;
  // they face the player across the net (+x)
  b.root.position.set(BLOCK_X, jump, z);
  b.root.quaternion.setFromRotationMatrix(_m.makeBasis(V(1, 0, 0), UP, V(0, 0, 1)));
  b.sh.position.set(BLOCK_X, .012, z); const s = 1 - cl(jump / 1.2) * .5; b.sh.scale.set(s, s, s);
}

// ---------- finale: backlit silhouette (ink body, lime rim) ----------
const silBody = new THREE.MeshBasicMaterial({ color: INK, side: THREE.DoubleSide });
const silRim = outlineMat(ACID, .02), silPaper = outlineMat(PAPER, .012);
let silOn = false;
function setSil(on) {
  if (on === silOn) return; silOn = on;
  figMeshes.forEach(o => { const r = o.userData.role; o.material = !on ? figMat.get(o) : r === 'outline' ? silRim : r === 'band' ? MAT.band : silBody; });
  // the blockers go flat too, ink with a thin paper edge, so the backlit frame reads as two shapes
  blockMeshes.forEach(o => { o.material = !on ? figMat.get(o) : o.userData.role === 'outline' ? silPaper : silBody; });
}
// the hard light behind the jump: an ink wall with a paper sun, turned to face the camera
const backlight = new THREE.Group(); scene.add(backlight);
{
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshBasicMaterial({ color: INK })); wall.renderOrder = -3;
  const [c, g] = cvs(1024, 1024);
  g.fillStyle = PAPER; g.beginPath(); g.arc(512, 512, 380, 0, 7); g.fill();
  g.strokeStyle = ACID; g.lineWidth = 10; g.beginPath(); g.arc(512, 512, 430, 0, 7); g.stroke();
  g.lineWidth = 4; g.beginPath(); g.arc(512, 512, 470, 0, 7); g.stroke();
  // hatching inside the sun, like a print plate
  g.save(); g.beginPath(); g.arc(512, 512, 380, 0, 7); g.clip();
  g.strokeStyle = INK; g.globalAlpha = .12; g.lineWidth = 3;
  for (let x = -600; x < 1600; x += 22) { g.beginPath(); g.moveTo(x, 1024); g.lineTo(x + 700, 0); g.stroke(); }
  g.restore();
  const sun = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex(c), alphaTest: .5 }));
  // drawn first, so the streaks stay behind the body
  sun.renderOrder = -2; sun.position.z = .05; sun.name = 'sun';
  backlight.add(wall, sun); backlight.visible = false;
}
function placeBacklight(center, size) {
  const dir = center.clone().sub(cam.position); const d = dir.length(); dir.divideScalar(d);
  backlight.position.copy(center).addScaledVector(dir, 14);
  backlight.quaternion.copy(cam.quaternion);
  backlight.getObjectByName('sun').scale.setScalar(size * (d + 14) / d);
  backlight.visible = true;
}

// ---------- finale: lime light streaks that trail the hands through the jump ----------
const TRAIL_N = 26;
function ribbon(width) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TRAIL_N * 2 * 3), 3));
  const idx = []; for (let i = 0; i < TRAIL_N - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  geo.setIndex(idx);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: ACID, side: THREE.DoubleSide, depthWrite: false }));
  m.frustumCulled = false; m.renderOrder = -1; m.visible = false; m.userData.w = width; scene.add(m); return m;
}
const trails = [ribbon(.05), ribbon(.04), ribbon(.028)];
function setRibbon(m, pts) {
  const pos = m.geometry.attributes.position; const toCam = V(), t = V(), n = V();
  for (let i = 0; i < TRAIL_N; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(TRAIL_N - 1, i + 1)];
    t.subVectors(a, b).normalize(); toCam.subVectors(cam.position, pts[i]).normalize();
    n.crossVectors(t, toCam).normalize().multiplyScalar(m.userData.w * (1 - i / (TRAIL_N - 1)) ** .7);
    pos.setXYZ(i * 2, pts[i].x + n.x, pts[i].y + n.y, pts[i].z + n.z);
    pos.setXYZ(i * 2 + 1, pts[i].x - n.x, pts[i].y - n.y, pts[i].z - n.z);
  }
  pos.needsUpdate = true; m.visible = true;
}

// ---------- overhead sprites (scene 2) ----------
function topSprite(kind) {
  const [c, g] = cvs(256, 256); g.lineCap = 'round';
  g.fillStyle = INK; g.strokeStyle = INK;
  g.beginPath(); g.ellipse(128, 128, 62, 26, 0, 0, 7); g.fill();
  g.lineWidth = 17;
  if (kind === 'dig') { g.beginPath(); g.moveTo(80, 128); g.lineTo(122, 205); g.lineTo(176, 128); g.stroke(); }
  else if (kind === 'set') { g.beginPath(); g.moveTo(78, 124); g.lineTo(104, 175); g.moveTo(178, 124); g.lineTo(152, 175); g.stroke(); g.fillStyle = PAPER; [[104, 178], [152, 178]].forEach(q => { g.beginPath(); g.arc(q[0], q[1], 9, 0, 7); g.fill(); }); g.fillStyle = INK; }
  else { g.beginPath(); g.moveTo(80, 126); g.lineTo(60, 175); g.moveTo(176, 126); g.lineTo(196, 175); g.stroke(); }
  g.fillStyle = PAPER; g.beginPath(); g.arc(128, 130, 27, 0, 7); g.fill();
  g.fillStyle = INK; g.beginPath(); g.arc(128, 130, 22, 0, 7); g.fill();
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.7), new THREE.MeshBasicMaterial({ map: tex(c), transparent: true, alphaTest: .4 }));
  m.rotation.x = -Math.PI / 2; scene.add(m); return m;
}
const recv = topSprite('dig'), setr = topSprite('set'), hitr = topSprite('wait');
recv.position.set(6.3, .03, 1.6); recv.rotation.z = Math.PI / 2;      // faces -x
setr.position.set(.75, .03, -1.4); setr.rotation.z = -Math.PI * .75;
hitr.position.set(4.6, .03, .2); hitr.rotation.z = Math.PI / 2;
const tops = [recv, setr, hitr];

// pass arc: ink tube drawn as the ball travels
const RH = V(6.3, .75, 1.6), SH = V(.75, 2.5, -1.4);
const passCurve = new THREE.QuadraticBezierCurve3(RH, V(3.8, 7, .3), SH);
const passGeo = new THREE.TubeGeometry(passCurve, 120, .045, 6, false);
const passTube = new THREE.Mesh(passGeo, inkMat); scene.add(passTube);
const dropCurve = new THREE.QuadraticBezierCurve3(V(-1.5, 7.5, .6), V(3.5, 8.2, 1.2), RH);
const ring = new THREE.Mesh(new THREE.RingGeometry(.9, 1.05, 48), new THREE.MeshBasicMaterial({ color: INK, transparent: true, depthWrite: false }));
ring.rotation.x = -Math.PI / 2; scene.add(ring);
const splash = new THREE.Mesh(new THREE.RingGeometry(.5, .62, 40), new THREE.MeshBasicMaterial({ color: INK, transparent: true, depthWrite: false }));
splash.rotation.x = -Math.PI / 2; scene.add(splash);

// ---------- speed lines overlay (focus lines that "boil" at 12 fps) ----------
const ovScene = new THREE.Scene(), ovCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const lineMat = new THREE.ShaderMaterial({
  transparent: true, depthTest: false, depthWrite: false,
  uniforms: { uC: { value: new THREE.Vector2(.5, .5) }, uS: { value: 0 }, uT: { value: 0 }, uA: { value: 1 }, uInk: { value: new THREE.Color(INK) } },
  vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader: `varying vec2 vUv;uniform vec2 uC;uniform float uS,uT,uA;uniform vec3 uInk;
  float h(float n){return fract(sin(n*91.7+uT*13.1)*43758.5453);}
  void main(){vec2 d=vUv-uC;d.x*=uA;float r=length(d);float a=atan(d.y,d.x);
  float n=a*150./6.28318;float id=floor(n);float f=fract(n);float k=h(id);
  float w=.08+.55*k*k;float inner=.16+.42*h(id+3.)+(1.-uS)*.9;
  float line=step(f,w*.5)*smoothstep(inner,inner+.08,r)*step(.35,k);
  gl_FragColor=vec4(uInk,line*uS*.92);}`
});
ovScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), lineMat));

// ---------- giant type: a copy behind the canvas and one letter in front ----------
function makeWord(text, fitW, ghost) {
  const html = '<span class="w">' + [...text].map(ch => '<span>' + (ch === ' ' ? '&nbsp;' : ch) + '</span>').join('') + '</span>';
  const b = document.createElement('div'), f = document.createElement('div');
  b.className = f.className = 'word' + (ghost ? ' ghost' : '');
  b.innerHTML = f.innerHTML = html; $('back').append(b); $('front').append(f);
  const o = { b, f, bw: b.firstChild, fw: f.firstChild, bs: [...b.firstChild.children], fs: [...f.firstChild.children], fitW, s: 1, op: 0, spread: 0, y: 0, front: -1 };
  return o;
}
function fitWord(o) {
  o.bw.style.fontSize = o.fw.style.fontSize = '100px';
  const w = o.bw.offsetWidth || 1;
  const fs = Math.min(100 * innerWidth * o.fitW / w, innerHeight * .78 / .8);
  o.bw.style.fontSize = o.fw.style.fontSize = fs + 'px';
}
function applyWord(o) {
  const vis = o.op > .001;
  o.b.style.opacity = o.f.style.opacity = vis ? o.op : 0;
  if (!vis) return;
  const t = `translateY(${o.y}px) scale(${o.s})`;
  o.bw.style.transform = o.fw.style.transform = t;
  const mid = (o.bs.length - 1) / 2;
  o.bs.forEach((s, i) => { const tx = `translateX(${(i - mid) * o.spread}px)`; s.style.transform = tx; o.fs[i].style.transform = tx; o.fs[i].classList.toggle('on', i === o.front); });
}
function pickFront(o, sx) {
  let best = -1, bd = 1e9;
  o.bs.forEach((s, i) => { if (s.textContent.trim() === '' || s.textContent === '\u00a0') return; const r = s.getBoundingClientRect(); const d = Math.abs(r.left + r.width / 2 - sx); if (d < bd) { bd = d; best = i; } });
  o.front = best;
}
const W = { name: makeWord('Darshan', 1.02), build: makeWord('Build', 1.18), read: makeWord('Read the play', .96), serve: makeWord('Your serve', 1.06), p0: makeWord('Classify', .92), p1: makeWord('Count', .86), p2: makeWord('Evaluate', .92), thru: makeWord('Through', .94) };

// ---------- DOM bits ----------
const chipNames = ['Python', 'FastAPI', 'PostgreSQL', 'PyTorch', 'Docker'];
const chipSpots = [V(2.6, 0, 2.1), V(8.3, 0, 2.9), V(5.2, 0, 3.6), V(2.2, 0, 4.2), V(7.2, 0, 4.1)];
$('chips').innerHTML = chipNames.map(n => `<span class="chip">${n}</span>`).join('');
const chips = [...document.querySelectorAll('.chip')];
const labels = [$('l0'), $('l1'), $('l2')];
const roleFull = 'Backend and AI engineer. Retrieval, LLM pipelines and vision, built to hold up.';
const proj = v => { const p = v.clone().project(cam); return [(p.x + 1) / 2 * innerWidth, (1 - p.y) / 2 * innerHeight, p.z]; };

// ---------- hits: short timed bursts fired when the scroll crosses a mark ----------
const shake = { a: 0 };
const H = {
  serve: { at: .17, k: 0, dur: .32 },
  build: { at: .178, k: 0, dur: .12 },
  contact: { at: .36, k: 0, dur: .4 },
  read: { at: .5, k: 0, dur: .12 },
  freeze: { at: .80, k: 0, dur: .12 },
  spike: { at: .86, k: 0, dur: .7 },
};
function flash(cx, cy, ms = 84) {
  if (RM) return;
  const el = $('flash'), svg = $('burst');
  let s = '';
  for (let i = 0; i < 46; i++) {
    const a = i / 46 * Math.PI * 2 + Math.random() * .1, a2 = a + .03 + Math.random() * .05, r0 = 40 + Math.random() * 120, r1 = 2000;
    s += `<polygon points="${cx + Math.cos(a) * r0},${cy + Math.sin(a) * r0} ${cx + Math.cos(a) * r1},${cy + Math.sin(a) * r1} ${cx + Math.cos(a2) * r1},${cy + Math.sin(a2) * r1}" fill="#000"/>`;
  }
  svg.innerHTML = s; el.style.display = 'block';
  setTimeout(() => { el.style.display = 'none'; }, ms); // two frames at 24 fps (three on the spike)
}
function doShake(a, d) { if (RM) return; gsap.fromTo(shake, { a }, { a: 0, duration: d, ease: 'power2.out', overwrite: true }); }
function fire(name) {
  const h = H[name];
  gsap.to(h, { k: 1, duration: RM ? .01 : h.dur, ease: 'none', overwrite: true });
  if (name === 'serve') { const [x, y] = proj(ballRoot.position); flash(x, y); doShake(.07, .18); }
  if (name === 'contact') doShake(.12, .2);
  if (name === 'spike') { const [x, y] = proj(ballRoot.position); flash(x, y, 125); doShake(.14, .32); }
  if (name === 'freeze') doShake(.05, .14);
  if (name === 'build' || name === 'read' || name === 'spike') {
    const o = name === 'build' ? W.build : name === 'read' ? W.read : W.thru;
    if (!RM) gsap.fromTo(o, { s: 1.45 }, { s: 1, duration: .12, ease: 'expo.out', overwrite: true }); else o.s = 1;
    o.pickPending = true;
  }
}
const PLAYER = V(-4.2, 0, 0), PA = .38, PB = .66;
const PLAY_AT = [0, 1, 2].map(i => PA + (PB - PA) * (i + .36) / 3);
function firePlay(i) {
  const [x, y] = proj(ballRoot.position); flash(x, y); doShake(i === 2 ? .11 : .07, .2);
  const o = W['p' + i];
  if (!RM) gsap.fromTo(o, { s: 1.45 }, { s: 1, duration: .12, ease: 'expo.out', overwrite: true }); else o.s = 1;
  o.pickPending = true;
}
const cards = [0, 1, 2].map(i => $('play' + i));
const archNodes = cards.map(c => [...c.querySelectorAll('.arch span')]);
function unfire(name) { gsap.to(H[name], { k: 0, duration: .14, ease: 'none', overwrite: true }); }

// ---------- crack (spike impact) ----------
let crackPaths = [];
function buildCrack(cx, cy) {
  const svg = $('crack'); let s = '';
  for (let i = 0; i < 11; i++) {
    let a = i / 11 * Math.PI * 2 + Math.random() * .3, x = cx, y = cy, d = `M${x},${y}`;
    const len = 60 + Math.random() * Math.min(innerWidth, innerHeight) * .32;
    for (let r = 0; r < len; r += 18 + Math.random() * 18) { a += (Math.random() - .5) * .7; x += Math.cos(a) * 22; y += Math.sin(a) * 22 * .55; d += ` L${x.toFixed(1)},${y.toFixed(1)}`; }
    s += `<path d="${d}" stroke-width="${(2 + Math.random() * 4).toFixed(1)}"/>`;
  }
  svg.innerHTML = s;
  crackPaths = [...svg.querySelectorAll('path')].map(p => { const L = p.getTotalLength(); p.style.strokeDasharray = L; p.style.strokeDashoffset = L; return [p, L]; });
}
let crackBuilt = false;

// ---------- static geometry for the scenes ----------
const SERVER = V(-9.6, 0, 0);
const HIT_JUMP = .85, SPK_JUMP = 1.5;
const IMPACT = V(-5.4, .17, -1.9);
function camFor(pos, look, fov, tilt = 0) { return { pos, look, fov, tilt }; }
function fitDist(c) {
  // pull back on narrow screens so the subject stays in frame
  const a = innerWidth / innerHeight; const f = a < 1 ? 1 + (1 - a) * 1.25 : 1;
  c.pos = c.look.clone().add(c.pos.clone().sub(c.look).multiplyScalar(f)); return c;
}
function setCam(c) {
  cam.position.copy(c.pos); cam.fov = c.fov; cam.updateProjectionMatrix(); cam.up.set(0, 1, 0); cam.lookAt(c.look);
  if (c.tilt) cam.rotateZ(c.tilt);
}
const lerpCam = (a, b, t) => camFor(a.pos.clone().lerp(b.pos, t), a.look.clone().lerp(b.look, t), lerp(a.fov, b.fov, t), lerp(a.tilt || 0, b.tilt || 0, t));

// the hitter's state at any point of the finale, so streaks can look back along the scroll
function spikeState(p, smooth = false) {
  const run = seg(p, .6, .7), jmp = seg(p, .72, .80), rs = twos(run, 6);
  const base = V(lerp(4.6, 1.6, rs), 0, lerp(.2, .05, rs));
  if (p >= .72) {
    const t = eOut(smooth ? jmp : twos(jmp, 12)); // slow motion: more drawings, easing into the hang
    base.set(lerp(1.6, 1.05, t), 0, .05);
    return { base, jump: SPK_JUMP * t, pose: mix(P.load, P.wind, eOut(smooth ? jmp : twos(jmp, 4))), key: 'j' + twos(jmp, 4) };
  }
  if (p >= .7) return { base, jump: 0, pose: P.load, key: 'ld' };
  if (p >= .6) { const k = Math.min(Math.floor(run * 6), 5); return { base, jump: 0, pose: k % 2 ? P.run2 : P.run1, key: 'r' + k }; }
  return { base, jump: 0, pose: P.idle, key: 'si' };
}
function pointAt(s, q, z) {
  const { fwd, side } = figBasis(s.base);
  const off = Math.max(0, -lowest(fk(s.pose))) + .05;
  return s.base.clone().addScaledVector(fwd, q[0]).addScaledVector(UP, q[1] + off + s.jump).addScaledVector(side, z);
}

// ---------- per-frame director ----------
let target = 0, prevP = -1, prevR = -1, boilT = 0, lastBoil = 0, roleN = -1;
const tmp = new THREE.Vector3();
function frame(now) {
  const R = target;
  // three acts on one scroll: serve+receive, the plays, then the spike
  const inPlays = R >= PA && R < PB;
  const p = R < PA ? R / PA * .58 : R < PB ? .58 : .58 + (R - PB) / (1 - PB) * .42;
  if (prevR >= 0) PLAY_AT.forEach((m, i) => { if (prevR < m && R >= m) firePlay(i); });
  prevR = R;
  // fire or reverse hits on crossing
  if (prevP >= 0) for (const n in H) { const m = H[n].at; if (prevP < m && p >= m) fire(n); else if (prevP >= m && p < m) unfire(n); }
  prevP = p;
  const sceneIx = inPlays ? 3 : p < .3 ? 0 : p < .58 ? 1 : 2;
  document.querySelectorAll('#rail i').forEach(i => i.classList.toggle('on', +i.dataset.s === sceneIx));
  $('hint').style.opacity = 1 - seg(p, 0, .02);
  if ((now - lastBoil) > 83) { boilT = (boilT + 1) % 97; lastBoil = now; }
  lineMat.uniforms.uT.value = boilT;
  let lines = 0, lineC = null;
  let ballPos = null, ballVis = true, ballScale = 1;
  fig.visible = sceneIx !== 1; figShadow.visible = fig.visible;
  tops.forEach(t => t.visible = sceneIx === 1); passTube.visible = sceneIx === 1; ring.visible = sceneIx === 1; splash.visible = sceneIx === 2;
  for (const k in W) W[k].op = 0;
  let c;

  if (sceneIx === 0) {
    // ===== 1. SERVE =====
    figBase.copy(SERVER);
    const sk = H.serve.k;
    const c0 = fitDist(camFor(V(-6.4, .5, 5.6), V(-9.3, 1.9, 0), 40));
    const c1 = fitDist(camFor(V(-7.3, .32, 4.7), V(-9.25, 2.75, 0), 35));
    c = lerpCam(c0, c1, eInOut(seg(p, .03, .16)));
    setCam(c); figRef.copy(c0.pos);
    const toss = seg(p, .04, .12), jump = seg(p, .125, .165);
    let pose, key;
    if (sk > 0) { pose = sk < .35 ? P.hit : mix(P.hit, P.follow, twos((sk - .35) / .65, 3)); key = 'h' + (sk < .35 ? 0 : twos((sk - .35) / .65, 3)); }
    else if (p >= .12) { pose = mix(P.toss, P.wind, twos(jump, 3)); key = 'w' + twos(jump, 3); }
    else if (p >= .04) { pose = mix(P.idle, P.toss, twos(toss, 6)); key = 't' + twos(toss, 6); }
    else { const b = Math.floor(now / 83) % 12 < 6 ? 0 : .02; pose = { ...P.idle, hy: -b }; key = 'i' + b; }
    figJump = (sk > 0 ? lerp(HIT_JUMP, 0, eIn(seg(sk, .5, 1))) : HIT_JUMP * Math.sin(twos(jump, 4) * Math.PI / 2));
    drawFig(pose, key);
    // ball: from the tossing hand to the apex where the hit pose meets it
    const kHit = fk(P.hit), kIdle = fk(P.idle);
    const startB = local(kIdle.far[2], 0).addScaledVector(UP, -figJump);
    const savedJ = figJump; figJump = HIT_JUMP; const apex = local([kHit.near[2][0] + .12, kHit.near[2][1] + .14]); figJump = savedJ;
    if (sk <= 0) {
      const t = toss < 1 ? eOut(toss) : 1;
      ballPos = startB.clone().lerp(apex, t); if (toss >= 1) ballPos.y += Math.sin(now / 400) * .01;
      lines = seg(p, .1, .13) * .75; lineC = ballPos;
      // role line types in at the apex
      const n = Math.round(seg(p, .12, .165) * roleFull.length);
      if (n !== roleN) { $('roleTxt').textContent = roleFull.slice(0, n); roleN = n; }
      $('role').style.opacity = p > .118 ? 1 : 0;
      W.name.op = 1; W.name.s = 1 + seg(p, 0, .17) * .05; W.name.y = -innerHeight * .06 * seg(p, .03, .16);
      if (W.name.front < 0 || W.name.pickPending !== false) { const [sx] = proj(local(kIdle.near[1])); pickFront(W.name, sx); W.name.pickPending = false; }
    } else {
      // hit: crash zoom, ball smears toward the lens
      const cz = camFor(c.pos.clone().lerp(apex, .42), apex.clone().add(V(0, -.2, 0)), 24, -.05);
      c = lerpCam(c, cz, eExpo(cl(sk / .4)));
      const lens = cz.pos.clone().add(apex.clone().sub(cz.pos).normalize().multiplyScalar(.55)).add(V(.25, -.15, 0));
      ballPos = apex.clone().lerp(lens, eIn(cl(sk / .55)));
      ballVis = sk < .55; lines = 1 - seg(sk, .4, 1) * .4; lineC = apex;
      $('role').style.opacity = p < .25 ? 1 : 0;
      W.name.op = 0;
    }
    if (p >= H.build.at) {
      const sp = eIn(seg(p, .25, .3));
      W.build.op = 1 - sp * .2; W.build.spread = sp * innerWidth * .32; W.build.y = 0;
      lines = Math.max(lines * (1 - sp), 0);
      if (W.build.pickPending) { const [sx] = proj(local(fk(P.follow).N)); pickFront(W.build, sx); W.build.pickPending = false; }
    }
    if (p < .118) $('role').style.opacity = 0;
  } else if (sceneIx === 1) {
    // ===== 2. RECEIVE (overhead, hard cut) =====
    $('role').style.opacity = 0;
    const a = innerWidth / innerHeight;
    // portrait: hold the whole receiving half in frame instead of panning
    const look = a < 1 ? 4.6 : lerp(5.3, 3.0, eInOut(seg(p, .36, .56)));
    const hgt = a < 1 ? Math.max(15, 5.4 / (Math.tan(20 * Math.PI / 180) * a)) : 15;
    c = camFor(V(look, hgt, 3.6), V(look, 0, .2), 40);
    const drop = seg(p, .3, .36), pass = seg(p, .36, .5);
    if (p < .36) { ballPos = dropCurve.getPoint(eIn(drop)); lines = seg(p, .33, .36) * .5; lineC = RH; }
    else { ballPos = passCurve.getPoint(pass); }
    const n = Math.max(0, Math.floor(pass * 120) * 6 * 6);
    passGeo.setDrawRange(0, p < .36 ? 0 : Math.min(n, passGeo.index.count));
    const ck = H.contact.k; ring.position.set(RH.x, .02, RH.z); ring.scale.setScalar(.4 + ck * 2.6); ring.material.opacity = ck > 0 && ck < 1 ? 1 - ck : 0;
    setCam(c);
    labels.forEach((l, i) => { const t = [.22, .52, .82][i]; const q = proj(passCurve.getPoint(t)); const on = pass >= t; l.style.opacity = on ? 1 : 0; l.style.transform = innerWidth < innerHeight ? `translate(18px,${64 + i * 72}px)` : `translate(${Math.min(q[0] + 14, innerWidth - l.offsetWidth - 12)}px,${q[1] - 40}px)`; });
    chips.forEach((ch, i) => { const q = proj(chipSpots[i]); ch.style.setProperty('--x', q[0] - ch.offsetWidth / 2 + 'px'); ch.style.setProperty('--y', q[1] + 'px'); const on = p >= .37 + i * .02; if (on !== ch.classList.contains('on')) ch.classList.toggle('on', on); if (on) ch.style.transform = `translate(${q[0] - ch.offsetWidth / 2}px,${q[1]}px)`; });
    if (p >= H.read.at) { W.read.op = 1; W.read.y = -innerHeight * .28; }
  } else if (sceneIx === 3) {
    // ===== 3. PLAYS: three projects, one touch each (dig, set, spike) =====
    $('role').style.opacity = 0;
    const q = (R - PA) / (PB - PA) * 3, i = Math.min(2, Math.floor(q)), t = q - i;
    const kind = ['dig', 'set', 'spike'][i];
    figBase.copy(PLAYER);
    // portrait: frame the player high, above the project card
    const tall = innerWidth < innerHeight;
    const camPos = tall ? V(-3.6, 1.7, 11.5) : V(-3.0, 1.25, 7.4);
    c = tall ? camFor(camPos.clone(), V(-3.9, .55, 0), 44) : fitDist(camFor(camPos.clone(), V(-2.3, 1.55, 0), 38));
    c.pos.lerp(c.look, .1 * eOut(seg(t, .3, .45)) * (1 - seg(t, .8, 1)));
    setCam(c); figRef.copy(camPos);
    const tw = (a, b, n) => twos(seg(t, a, b), n);
    const HITP = { ...P.hit, lean: .45 };
    let pose, key, jump = 0;
    if (kind !== 'spike') {
      const PP = P[kind];
      if (t < .2) { pose = P.idle; key = 'pi'; }
      else if (t < .36) { const u = tw(.2, .36, 3); pose = mix(P.idle, PP, u); key = kind + 'a' + u; }
      else if (t < .56) { pose = PP; key = kind + 'h'; }
      else { const u = tw(.56, .86, 3); pose = mix(PP, P.idle, u); key = kind + 'b' + u; }
    } else {
      if (t < .12) { pose = P.idle; key = 'pi'; }
      else if (t < .24) { const u = tw(.12, .24, 2); pose = mix(P.idle, P.load, u); key = 'pl' + u; }
      else if (t < .36) { const u = tw(.24, .36, 3); pose = mix(P.load, P.wind, u); key = 'pw' + u; }
      else if (t < .46) { pose = HITP; key = 'ph'; }
      else if (t < .6) { const u = tw(.46, .6, 2); pose = mix(P.follow, P.land, u); key = 'pf' + u; }
      else { const u = tw(.6, .86, 3); pose = mix(P.land, P.idle, u); key = 'pd' + u; }
      jump = t < .24 ? 0 : t < .36 ? Math.sin(tw(.24, .36, 4) * Math.PI / 2) : t < .46 ? 1 : t < .6 ? Math.cos(tw(.46, .6, 4) * Math.PI / 2) : 0;
    }
    figJump = SPK_JUMP * jump;
    drawFig(pose, key);
    // where the ball meets the body, from the contact pose itself
    const Kc = fk(kind === 'spike' ? HITP : P[kind]), offC = Math.max(0, -lowest(Kc)) + .05, w = Kc.near[2];
    const cq = kind === 'spike' ? [w[0] + .12, w[1] + .14] : kind === 'set' ? [w[0] + .02, w[1] + ballR + .04] : [w[0] - .06, w[1] + ballR];
    const { fwd, side } = figBasis();
    const CT = figBase.clone().addScaledVector(fwd, cq[0]).addScaledVector(UP, cq[1] + offC + (kind === 'spike' ? SPK_JUMP : 0)).addScaledVector(side, kind === 'dig' ? 0 : NZ);
    const S0 = [V(3.2, 5.6, -.6), V(3.0, 6.4, .4), V(-8.6, 4.2, -.4)][i];
    const E0 = [V(-2.2, 6.8, .3), V(-.8, 6.2, -.3), V(4.6, ballR, 1.2)][i];
    const inC = new THREE.QuadraticBezierCurve3(S0, S0.clone().lerp(CT, .5).add(V(0, 1.6, 0)), CT);
    const outC = new THREE.QuadraticBezierCurve3(CT, CT.clone().lerp(E0, .5).add(V(0, kind === 'spike' ? .2 : 2.2, 0)), E0);
    if (t < .04) ballPos = null;
    else if (t < .36) ballPos = inC.getPoint(seg(t, .04, .36));
    else if (kind === 'spike') ballPos = t < .44 ? outC.getPoint(eIn(seg(t, .36, .44))) : E0.clone().add(V(-.8 * eOut(seg(t, .44, .8)), Math.sin(seg(t, .44, .8) * Math.PI) * .6, 0));
    else ballPos = t < .7 ? outC.getPoint(eOut(seg(t, .36, .7))) : null;
    if (t > .3 && t < .44) { lines = kind === 'spike' ? 1 : .7; lineC = CT; }
    // the word for the play, and the project card
    const wd = W['p' + i];
    if (t >= .36 && t < .93) {
      wd.op = 1; wd.y = -innerHeight * (innerWidth < innerHeight ? .3 : .24); wd.spread = eIn(seg(t, .86, .93)) * innerWidth * .3;
      if (wd.pickPending) { const [sx] = proj(local(fk(P.idle).H)); pickFront(wd, sx); wd.pickPending = false; }
    }
    cards.forEach((cd, j) => {
      if (j !== i) { cd.style.opacity = 0; return; }
      const u = RM ? seg(t, .38, .44) : tw(.38, .48, 4), v = RM ? seg(t, .88, .94) : tw(.88, .96, 3);
      cd.style.opacity = u > 0 && v < 1 ? 1 : 0;
      cd.style.transform = RM ? '' : `translate(${(1 - u) * 115}%,${-v * 140}%) skewX(${(1 - u) * -9}deg)`;
      const n = Math.floor(seg(t, .48, .76) * (archNodes[j].length + .99));
      archNodes[j].forEach((s2, k2) => s2.classList.toggle('on', k2 < n));
    });
  } else {
    // ===== 4. THE FINALE: one jump against a triple block =====
    // Storyboard: 01 the block rises (low, behind the hitter) / 02 takeoff (side, backlit) /
    // 03 hang time (held still from behind the block) / 04 through (impact frame, wide).
    $('role').style.opacity = 0;
    const spk = H.spike.k;
    figRef.set(-5.2, .5, -3.6); // the hitter always faces the net, whichever shot we cut to
    const st = spikeState(p);
    figBase.copy(st.base); figJump = st.jump;
    let pose = st.pose, key = st.key;
    if (spk > 0) {
      pose = spk < .25 ? { ...P.hit, lean: .5 } : mix(P.follow, P.land, twos((spk - .25) / .75, 3)); key = 's' + (spk < .25 ? 0 : twos((spk - .25) / .75, 3));
      figJump = lerp(SPK_JUMP, 0, eOut(seg(spk, .3, .8)));
    }
    drawFig(pose, key);
    // where the hand meets the ball, and where that line crosses the block
    const kHit = fk({ ...P.hit, lean: .5 });
    const apex = pointAt({ base: V(1.05, 0, .05), jump: SPK_JUMP, pose: { ...P.hit, lean: .5 } }, [kHit.near[2][0] + .12, kHit.near[2][1] + .14], NZ);
    const tB = (apex.x - BLOCK_X) / (apex.x - IMPACT.x);
    const gap = apex.clone().lerp(IMPACT, tB);
    const bz = [gap.z + .5, gap.z - .5, gap.z - 1.5];
    // blockers pop up one after another, on twos, and hang until the ball is through
    blockers.forEach((b, i) => {
      const t0 = .635 + i * .022;
      let j = p < t0 ? 0 : .62 * Math.sin(twos(seg(p, t0, t0 + .03), 3) * Math.PI / 2);
      if (spk > 0) j *= 1 - eOut(seg(spk, .35, .85));
      placeBlocker(b, bz[i], j, p >= t0);
      const tg = tags[i]; const show = p >= t0 && p < .735 && spk <= 0;
      tg.style.opacity = show ? 1 : 0;
      if (show) { const [x, y] = proj(V(BLOCK_X, 2.95 + j, bz[i])); const pop = twos(seg(p, t0, t0 + .012), 2); tg.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%) scale(${1.4 - .4 * pop})`; }
    });
    // the cuts
    const shot = spk > 0 ? 3 : p < .735 ? 0 : p < .80 ? 1 : 2;
    if (shot === 0) {
      const a = fitDist(camFor(V(7.4, .45, 3.1), V(-.4, 1.7, -.2), 40)), b2 = fitDist(camFor(V(5.6, .28, 2.2), V(-.5, 2.1, -.2), 37));
      c = lerpCam(a, b2, eInOut(seg(p, .58, .735)));
    } else if (shot === 1) {
      const t = eOut(seg(p, .735, .80));
      c = fitDist(camFor(V(2.0, .15 + t * .6, 4.6), V(1.0, 1.9 + t * 1.3, 0), 38, .1));
    } else if (shot === 2) {
      const d = seg(p, .80, .86) * .3; // the slowest push, so the still breathes
      c = fitDist(camFor(V(-3.4 + d, 1.0, gap.z + .35), V(.9, 3.0, .05), 46, -.06));
    } else {
      c = fitDist(camFor(V(-1.6, 1.2, 7.8), V(-2.1, 1.3, -.8), 44));
      const k = eExpo(cl(spk / .3));
      c.look.lerp(IMPACT.clone().lerp(gap, .5), k * .5);
    }
    setCam(c);
    const lit = spk <= 0 && (shot === 1 || shot === 2);
    setSil(lit); court.forEach(o => o.visible = !lit); figShadow.visible = !lit;
    blockers.forEach(b => b.sh.visible = !lit);
    if (lit) placeBacklight(local([0, 1.45]), shot === 1 ? 3.6 : 3.0); else backlight.visible = false;
    // light streaks: sample the hands back along the scroll, so they replay the same way both ways
    const pEnd = Math.min(p, .80);
    if (lit && !RM && pEnd > .722) {
      const hands = [[], [], []];
      for (let i = 0; i < TRAIL_N; i++) {
        const s2 = spikeState(Math.max(.72, pEnd - i * .0045), true); const k2 = fk(s2.pose);
        hands[0].push(pointAt(s2, k2.near[2], NZ)); hands[1].push(pointAt(s2, k2.far[2], -NZ)); hands[2].push(pointAt(s2, k2.head, 0));
      }
      trails.forEach((m, i) => setRibbon(m, hands[i]));
    } else trails.forEach(m => m.visible = false);
    // the ball: set high, hangs at the top, then through the gap
    if (spk <= 0) {
      const setC = new THREE.QuadraticBezierCurve3(SH, SH.clone().lerp(apex, .5).add(V(0, 2.8, 0)), apex);
      const sb = seg(p, .62, .80);
      ballPos = sb < 1 ? setC.getPoint(eOut(sb)) : apex.clone().add(V(0, Math.sin(now / 500) * .01, 0));
      if (shot === 0 && p > .7) { lines = .6; lineC = apex; }
    } else {
      const fl = cl(spk / .22);
      if (fl < 1) { ballPos = apex.clone().lerp(IMPACT, eIn(fl)); lines = 1; lineC = gap; }
      else { const b = seg(spk, .22, 1); ballPos = IMPACT.clone().add(V(-.9 * eOut(b), Math.sin(b * Math.PI) * .7 * (1 - b), -.3 * eOut(b))); }
      if (spk >= .22 && !crackBuilt) { const [x, y] = proj(IMPACT); buildCrack(x, y); crackBuilt = true; }
    }
    const ck = seg(spk, .22, .5);
    crackPaths.forEach(([pp, L]) => pp.style.strokeDashoffset = L * (1 - ck));
    if (spk < .22 && crackBuilt) { $('crack').innerHTML = ''; crackPaths = []; crackBuilt = false; }
    splash.position.set(IMPACT.x, .02, IMPACT.z); splash.scale.setScalar(.5 + ck * 3); splash.material.opacity = ck > 0 && ck < 1 ? 1 - ck : 0;
    // giant type: THROUGH on the hit, then YOUR SERVE under the contact panel
    if (spk > 0 && p < .9) {
      W.thru.op = 1;
      if (W.thru.pickPending) { const [sx] = proj(gap); pickFront(W.thru, sx); W.thru.pickPending = false; }
    }
    if (p >= .9) { W.serve.op = 1; W.serve.y = -innerHeight * .2; W.serve.front = -1; }
    // letterbox and the storyboard slate
    const lb = seg(p, .6, .64) * (1 - seg(p, .88, .91));
    $('lb').style.setProperty('--h', (lb * 9).toFixed(2) + 'vh');
    $('stage').classList.toggle('cine', lb > .5);
    const slate = ['01 · The block goes up', '02 · Takeoff', '03 · Hang time', '04 · Through'][shot];
    if ($('cut').textContent !== slate) $('cut').textContent = slate;
    $('panel').style.transform = `translateY(${(1 - eOut(seg(p, .9, .97))) * 110}%)`;
    if (p > .96) lines = 0;
  }
  if (sceneIx !== 2) {
    blockers.forEach(b => { b.root.visible = false; b.sh.visible = false; }); tags.forEach(t => t.style.opacity = 0);
    setSil(false); court.forEach(o => o.visible = true); backlight.visible = false; trails.forEach(m => m.visible = false);
    $('lb').style.setProperty('--h', '0vh'); $('stage').classList.remove('cine');
    $('panel').style.transform = 'translateY(110%)'; if (crackBuilt) { $('crack').innerHTML = ''; crackPaths = []; crackBuilt = false; } }
  if (sceneIx !== 3) cards.forEach(cd => cd.style.opacity = 0);
  if (sceneIx !== 1) { labels.forEach(l => l.style.opacity = 0); chips.forEach(ch => ch.classList.remove('on')); }
  placeFig();

  // ball, smear and ghosts
  if (ballPos) {
    ballRoot.visible = ballVis; ballRoot.position.copy(ballPos);
    const vel = tmp.copy(ballPos).sub(lastBall); const sp = vel.length();
    lastBall.copy(ballPos);
    if (sp > .02 && !RM) { ballSmear.quaternion.setFromUnitVectors(V(1, 0, 0), vel.clone().normalize()); ballSmear.scale.set(1 + Math.min(sp * 2.2, 2.4), 1 - Math.min(sp, .25), 1 - Math.min(sp, .25)); }
    else { ballSmear.scale.set(1, 1, 1); }
    ballSpin.rotation.x += .04 + sp * 2; ballSpin.rotation.z += .02 + sp;
    hist.unshift(ballPos.clone()); hist.length = 9;
    ghosts.forEach((g, i) => { const h = hist[(i + 1) * 2]; g.visible = !!h && sp > .05 && ballVis && !RM; if (h) { g.position.copy(h); g.material.opacity = .5 - i * .11; } });
    ballShadow.visible = ballVis; ballShadow.position.set(ballPos.x, .013, ballPos.z); const s = .6 + cl(1 - ballPos.y / 8) * .6; ballShadow.scale.set(s, s, s);
  } else { ballRoot.visible = false; ballShadow.visible = false; ghosts.forEach(g => g.visible = false); }

  // shake
  if (shake.a > .001) { cam.position.add(V((Math.random() - .5) * shake.a, (Math.random() - .5) * shake.a, (Math.random() - .5) * shake.a)); cam.rotateZ((Math.random() - .5) * shake.a * .15); }

  // speed lines
  lineMat.uniforms.uS.value = RM ? 0 : lines;
  if (lineC) { const q = lineC.clone().project(cam); lineMat.uniforms.uC.value.set((q.x + 1) / 2, (q.y + 1) / 2); }
  lineMat.uniforms.uA.value = innerWidth / innerHeight;

  for (const k in W) applyWord(W[k]);
  renderer.clear(); renderer.render(scene, cam); if (lines > .01 && !RM) renderer.render(ovScene, ovCam);
}

function resize() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 700 ? 1.5 : 2));
  renderer.setSize(innerWidth, innerHeight, false);
  cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix();
  for (const k in W) { fitWord(W[k]); W[k].pickPending = true; }
}
addEventListener('resize', resize);
resize();
document.fonts && document.fonts.ready.then(resize);

gsap.registerPlugin(ScrollTrigger);
if (!RM) {
  const lenis = new Lenis({ lerp: .085 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
ScrollTrigger.create({ trigger: '#track', start: 'top top', end: 'bottom bottom', onUpdate: s => { target = s.progress; } });
target = ScrollTrigger.maxScroll(window) ? scrollY / ScrollTrigger.maxScroll(window) : 0;
gsap.ticker.add(() => frame(performance.now()));
// Lets you jump to a scroll point from the console: __rally.setP(0.5)
window.__rally = { setP: v => { target = v; } };
}
