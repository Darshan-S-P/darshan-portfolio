import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import '@fontsource/big-shoulders-display/900';
import '@fontsource/jetbrains-mono/400';
import '@fontsource/jetbrains-mono/700';
import './style.css';

// The rally is four rendered clips of an original 3D player (Blender, Cycles).
// Scrolling into a part of the rally plays its clip once; the text rides on top.
{
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = id => document.getElementById(id);
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const seg = (p, a, b) => cl((p - a) / (b - a));
const eOut = t => 1 - (1 - t) ** 3;

// ---------- clips: [name, scroll start, scroll end, hit time in seconds, flash spot] ----------
const BASE = import.meta.env.BASE_URL + 'rally/';
const CLIPS = [
  { name: 'serve', a: 0, b: .22, hit: 3.25, at: [.62, .3], slate: 'Sc 01 · Jump serve' },
  { name: 'receive', a: .22, b: .41, hit: 1.83, at: [.5, .45], slate: 'Sc 02 · Receive' },
  { name: 'set', a: .41, b: .63, hit: 1.58, at: [.5, .3], slate: 'Sc 03 · Set' },
  { name: 'spike', a: .63, b: 1.01, hit: 2.54, at: [.45, .3], slate: 'Sc 04 · Spike' },
];
const RAIL = [0, 1, 3, 2]; // data-s of each rail item, in clip order
const film = $('film');
CLIPS.forEach(c => {
  const v = document.createElement('video');
  v.muted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.setAttribute('muted', '');
  v.preload = 'auto'; // all four clips are 1.8 MB together, so each part starts at once
  v.poster = BASE + c.name + '.jpg';
  v.setAttribute('aria-hidden', 'true');
  // H.264 first (Safari, iOS, Chrome); VP9 for browsers without H.264
  v.innerHTML = `<source src="${BASE + c.name}.mp4" type="video/mp4"><source src="${BASE + c.name}.webm" type="video/webm">`;
  film.appendChild(v);
  c.v = v;
});

function play(c) {
  c.fired = false;
  if (RM) { c.v.currentTime = c.hit; return; } // still frame at the hit, no motion
  c.v.currentTime = 0;
  const pr = c.v.play(); if (pr) pr.catch(() => {});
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
const lenis = new Lenis({ lerp: RM ? 1 : .12 });
lenis.on('scroll', ScrollTrigger.update);
let target = 0;
ScrollTrigger.create({ trigger: '#track', start: 'top top', end: 'bottom bottom', onUpdate: s => { target = s.progress; } });

let cur = -1, card = -1;
function frame(now) {
  lenis.raf(now);
  const p = target;
  const ix = CLIPS.findIndex(c => p >= c.a && p < c.b);
  const c = CLIPS[ix];

  // switch clips as the scroll crosses into a new part of the rally
  if (ix !== cur) {
    CLIPS.forEach((k, i) => { k.v.classList.toggle('on', i === ix); if (i !== ix) k.v.pause(); });
    if (ix > 0 || p > .015) play(c); else { c.v.pause(); c.v.currentTime = 0; c.fired = false; }
    cur = ix;
    document.querySelectorAll('#rail i').forEach(i => i.classList.toggle('on', +i.dataset.s === RAIL[ix]));
    if ($('cut').textContent !== c.slate) $('cut').textContent = c.slate;
  }
  // first clip waits at its first frame until the visitor starts scrolling
  if (ix === 0 && p > .015 && c.v.paused && !c.v.ended && c.v.currentTime === 0) play(c);
  if (!c.fired && !RM && c.v.currentTime >= c.hit && c.v.currentTime < c.hit + .25) {
    c.fired = true; flash(c.at[0] * innerWidth, c.at[1] * innerHeight, ix === 3 ? 125 : 84);
  }

  $('hint').style.opacity = 1 - seg(p, 0, .02);

  // serve: the role line types itself in
  const role = seg(p, .03, .15);
  $('role').style.opacity = ix === 0 ? Math.min(1, role * 4) * (1 - seg(p, .19, .22)) : 0;
  const n = Math.round(role * roleFull.length);
  if (n !== roleN) { $('roleTxt').textContent = roleFull.slice(0, n); roleN = n; }

  // receive: the stack, one label at a time, then the tools land
  labels.forEach((l, i) => {
    const t = ix === 1 ? eOut(seg(p, .235 + i * .035, .255 + i * .035)) : 0;
    l.style.opacity = t;
    l.style.transform = `translate(max(18px,5vw), ${innerHeight * (.2 + i * .1)}px) translateX(${(1 - t) * -24}px)`;
  });
  chips.forEach((ch, i) => {
    const on = ix === 1 && p >= .34 + i * .012;
    if (on !== ch.classList.contains('on')) ch.classList.toggle('on', on);
  });

  // plays: three projects, each with its own set
  const k = ix === 2 ? Math.min(2, Math.floor(seg(p, .41, .63) * 3)) : -1;
  if (k !== card) { if (k >= 0 && card >= 0) play(c); card = k; }
  cards.forEach((el, i) => {
    const w0 = .41 + i * (.22 / 3), w1 = w0 + .22 / 3;
    const t = i === k ? eOut(seg(p, w0, w0 + .015)) * (1 - seg(p, w1 - .008, w1)) : 0;
    el.style.opacity = t;
    el.style.transform = `translateY(${(1 - t) * 30}px)`;
    const lit = Math.floor(seg(p, w0 + .01, w1 - .012) * archNodes[i].length + .001);
    archNodes[i].forEach((s, j) => s.classList.toggle('on', i === k && j < lit));
  });

  // spike: letterbox in, the problems line up on the other side, then the hit
  const lb = seg(p, .63, .66) * (1 - seg(p, .88, .91));
  $('lb').style.setProperty('--h', `${lb * 11}vh`);
  $('stage').classList.toggle('cine', lb > .5);
  const smashed = ix === 3 && (RM || c.fired || c.v.ended || c.v.currentTime > c.hit);
  tags.forEach((tg, i) => {
    const show = ix === 3 && p >= .645 + i * .012 && p < .9;
    const t = show ? 1 : 0;
    tg.style.opacity = smashed && show ? .35 : t;
    tg.style.textDecoration = smashed ? 'line-through' : 'none';
    tg.style.transform = `translate(calc(100vw - max(18px,5vw) - 100%), ${innerHeight * (.2 + i * .075)}px)`;
  });

  // contact panel
  $('panel').style.transform = `translateY(${(1 - eOut(seg(p, .9, .97))) * 110}%)`;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
}
