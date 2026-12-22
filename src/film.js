import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import MARKS from './rally.json';
import '@fontsource/big-shoulders-display/900';
import '@fontsource/jetbrains-mono/400';
import '@fontsource/jetbrains-mono/700';
import './style.css';

// The rally is one continuous film of an original 3D player (Blender, Cycles):
// jump serve, receive, set, then a spike through a three-man block.
// The scroll position picks the frame, so every move plays fully, at the visitor's pace.
{
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = id => document.getElementById(id);
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const seg = (p, a, b) => cl((p - a) / (b - a));
const eOut = t => 1 - (1 - t) ** 3;
const FPS = 24, W0 = 1280, H0 = 720;

// ---------- the edit: each move owns a stretch of the scroll ----------
const PARTS = [
  { key: 'SERVE', a: .03, b: .22, rail: 0, slate: 'Sc 01 · Jump serve' },
  { key: 'RECEIVE', a: .22, b: .40, rail: 1, slate: 'Sc 02 · Receive' },
  { key: 'SET', a: .40, b: .62, rail: 3, slate: 'Sc 03 · Set' },
  { key: 'SPIKEB', a: .62, b: .88, rail: 2, slate: 'Sc 04 · Spike' },
];
// Slow-motion frames get less scroll than normal ones, so the motion keeps a steady
// pace under the finger instead of crawling (which reads as stuck) around each hit.
const SLOW_W = .4;
let off = 0;
PARTS.forEach(s => {
  const m = MARKS[s.key];
  s.n = m.frames; s.off = off; off += m.frames;
  s.cum = [0];                                          // scroll weight up to each frame
  for (let i = 1; i < s.n; i++) s.cum.push(s.cum[i - 1] + (i - 1 >= m.slow[0] && i - 1 < m.slow[1] ? SLOW_W : 1));
  s.W = s.cum[s.n - 1];
  s.hit = s.off + m.hit; s.hitXY = m.hit_xy;
  s.pHit = s.a + (s.b - s.a) * s.cum[m.hit] / s.W;     // scroll point of the contact
});
const TOTAL = off;
const SPK = PARTS[3], TAGS = MARKS.SPIKEB.tags;

function local(s, t) {                                  // 0..1 of a part's scroll -> fractional frame
  const u = t * s.W, c = s.cum;
  let lo = 0, hi = s.n - 1;
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (c[mid] <= u) lo = mid; else hi = mid; }
  return lo + (u - c[lo]) / Math.max(1e-6, c[hi] - c[lo]);
}
function frameAt(p) {
  if (p <= PARTS[0].a) return 0;
  for (const s of PARTS) if (p < s.b) return s.off + local(s, seg(p, s.a, s.b));
  return TOTAL - 1;
}
function partAt(p) { const i = PARTS.findIndex(s => p < s.b); return i < 0 ? 3 : i; }

// ---------- the film ----------
const small = innerWidth < 700;
const BASE = import.meta.env.BASE_URL + 'rally/';
const v = document.createElement('video');
v.muted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.setAttribute('muted', '');
v.preload = 'auto';
v.poster = BASE + 'poster.jpg';
v.setAttribute('aria-hidden', 'true');
const q = small ? '-sm' : '';
v.innerHTML = `<source src="${BASE}rally${q}.mp4" type="video/mp4"><source src="${BASE}rally${q}.webm" type="video/webm">`;
$('film').appendChild(v);
// some mobile browsers only paint seeks after the video has played once
v.addEventListener('loadeddata', () => { const pr = v.play(); if (pr) pr.then(() => v.pause()).catch(() => {}); }, { once: true });

let wantT = 0, busy = false;
function seek(t) {
  wantT = t;
  if (busy || v.readyState < 1 || Math.abs(v.currentTime - t) < .4 / FPS) return;
  busy = true; v.currentTime = t;
}
v.addEventListener('seeked', () => { busy = false; seek(wantT); });

// where a point of the 16:9 frame lands on screen (object-fit cover or contain)
function toScreen(nx, ny) {
  const fit = getComputedStyle(v).objectFit;
  const s = fit === 'contain' ? Math.min(innerWidth / W0, innerHeight / H0) : Math.max(innerWidth / W0, innerHeight / H0);
  return [(innerWidth - W0 * s) / 2 + nx * W0 * s, (innerHeight - H0 * s) / 2 + ny * H0 * s];
}

// ---------- hit flash: two frames of an inked burst at the contact ----------
function flash(cx, cy, ms = 84) {
  if (RM) return;
  const el = $('flash'), svg = $('burst');
  let s = '';
  for (let i = 0; i < 46; i++) {
    const a = i / 46 * Math.PI * 2 + Math.random() * .1, a2 = a + .03 + Math.random() * .05, r0 = 40 + Math.random() * 120, r1 = 2400;
    s += `<polygon points="${cx + Math.cos(a) * r0},${cy + Math.sin(a) * r0} ${cx + Math.cos(a2) * r1},${cy + Math.sin(a2) * r1} ${cx + Math.cos(a) * r1},${cy + Math.sin(a) * r1}" fill="#000"/>`;
  }
  svg.innerHTML = s; el.style.display = 'block';
  setTimeout(() => { el.style.display = 'none'; }, ms);
}

// ---------- DOM bits ----------
const chipNames = ['Python', 'FastAPI', 'PostgreSQL', 'PyTorch', 'Docker'];
$('chips').innerHTML = chipNames.map(n => `<span class="chip">${n}</span>`).join('');
const chips = [...document.querySelectorAll('.chip')];
const labels = [$('l0'), $('l1'), $('l2')];
const cards = [0, 1, 2].map(i => $('play' + i));
const archNodes = cards.map(c => [...c.querySelectorAll('.arch span')]);
const tags = [0, 1, 2].map(i => $('bt' + i));
const roleFull = 'Backend and AI engineer. Retrieval, LLM pipelines and vision, built to hold up.';
let roleN = -1;

// ---------- scroll ----------
gsap.registerPlugin(ScrollTrigger);
const lenis = new Lenis({ lerp: RM ? 1 : .1 });
lenis.on('scroll', ScrollTrigger.update);
let target = 0;
ScrollTrigger.create({ trigger: '#track', start: 'top top', end: 'bottom bottom', onUpdate: s => { target = s.progress; } });

let lastF = 0, lastIx = -1, shown = 0;
function frame(now) {
  lenis.raf(now);
  const p = target;
  const want = frameAt(p);
  // ease the shown frame towards the scroll, so a fast flick steps through frames instead of jumping
  shown = RM ? want : shown + (want - shown) * .35;
  if (Math.abs(want - shown) < .05) shown = want;
  const fi = Math.round(shown);
  seek((fi + .5) / FPS);
  const ix = partAt(p), part = PARTS[ix];

  if (ix !== lastIx) {
    document.querySelectorAll('#rail i').forEach(i => i.classList.toggle('on', +i.dataset.s === part.rail));
    $('cut').textContent = part.slate;
    lastIx = ix;
  }
  // flash once when the scroll carries a contact frame forward
  PARTS.forEach(s => {
    if (lastF < s.hit && fi >= s.hit && fi - lastF < 12) { const [x, y] = toScreen(...s.hitXY); flash(x, y, s === SPK ? 125 : 84); }
  });
  lastF = fi;

  $('hint').style.opacity = 1 - seg(p, 0, .02);

  // serve: the role line types in and finishes on the contact
  const role = seg(p, .035, PARTS[0].pHit);
  $('role').style.opacity = seg(p, .03, .05) * (1 - seg(p, .2, .22));
  const n = Math.round(role * roleFull.length);
  if (n !== roleN) { $('roleTxt').textContent = roleFull.slice(0, n); roleN = n; }

  // receive: the stack, one label at a time, then the tools land after the pass
  let ly = Math.max(64, innerHeight * .14);           // stacked by their real heights, so they never overlap
  labels.forEach((l, i) => {
    const t = eOut(seg(p, .225 + i * .03, .24 + i * .03)) * (1 - seg(p, .385, .40));
    l.style.opacity = t;
    l.style.transform = `translate(max(18px,5vw), ${ly}px) translateX(${(1 - t) * -24}px)`;
    ly += l.offsetHeight + 10;
  });
  $('chips').style.top = `${ly + 14}px`;
  const rcv = PARTS[1];
  chips.forEach((ch, i) => {
    const on = p >= rcv.pHit + .006 + i * .008 && p < .40;
    if (on !== ch.classList.contains('on')) ch.classList.toggle('on', on);
  });

  // plays: three projects while the set happens once
  const k = ix === 2 ? Math.min(2, Math.floor(seg(p, .40, .62) * 3)) : -1;
  cards.forEach((el, i) => {
    const w0 = .40 + i * (.22 / 3), w1 = w0 + .22 / 3;
    const t = i === k ? eOut(seg(p, w0, w0 + .012)) * (1 - seg(p, w1 - .006, w1)) : 0;
    el.style.opacity = t;
    el.style.transform = `translateY(${(1 - t) * 30}px)`;
    const lit = Math.floor(seg(p, w0 + .008, w1 - .01) * archNodes[i].length + .001);
    archNodes[i].forEach((s, j) => s.classList.toggle('on', i === k && j < lit));
  });

  // spike: letterbox in, the problems ride on the blockers' hands, the hit goes through
  const lb = seg(p, .62, .65) * (1 - seg(p, .88, .91));
  $('lb').style.setProperty('--h', `${lb * 11}vh`);
  $('stage').classList.toggle('cine', lb > .5);
  const row = ix === 3 ? TAGS[fi - SPK.off] : null;
  const through = fi >= SPK.hit;
  tags.forEach((tg, i) => {
    if (!row) { tg.style.opacity = 0; return; }
    const [x, y] = toScreen(...row[i]);
    tg.style.opacity = through ? .4 : 1;
    tg.style.textDecoration = through ? 'line-through' : 'none';
    tg.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`;
  });

  // contact panel
  $('panel').style.transform = `translateY(${(1 - eOut(seg(p, .9, .97))) * 110}%)`;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
}
