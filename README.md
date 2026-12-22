# Darshan SP · portfolio

A scroll-driven portfolio opening. An original, realistic 3D volleyball player,
built and rendered in Blender (Cycles), plays one continuous rally: a jump serve, a
receive, a set, and a spike through a three-man block. The scroll position picks the
film frame, so every move plays fully at the visitor's own pace, and the role line,
the stack, the three projects and the contact panel are timed to the hits.

Built with Vite, GSAP (ScrollTrigger) and Lenis. Fonts are Big Shoulders Display
and JetBrains Mono, both under the SIL Open Font License, served locally through
Fontsource. The film is in `public/rally/` (H.264 MP4 and VP9 WebM, a full and a
phone size, every frame a keyframe, so scrolling never waits on a decode). `src/rally.json` holds
the frame counts, the contact frames and where the blockers' hands are on screen,
exported from the Blender scenes.

## Run it

You need Node.js 20 or newer.

```bash
npm install
npm run dev
```

Then open the address Vite prints, usually http://localhost:5173.

## Build

```bash
npm run build      # writes the site to dist/
npm run preview    # serves dist/ to check the build
```

## Put it live on Vercel (free plan)

1. Sign in at vercel.com with your GitHub account.
2. Choose Add New > Project and import this repo. Vercel can import a private repo.
3. Vercel reads `vercel.json` and builds with `npm run build`. Press Deploy.
4. Every push to `main` deploys again. Vercel gives the site a free
   `.vercel.app` address, and you can add your own domain later.

## Where to change things

- Copy: `index.html` (labels, project cards, contact panel) and the `roleFull`
  and `chipNames` lines in `src/film.js`.
- Timing: the `PARTS` list in `src/film.js` (which stretch of the scroll each
  move owns).
- Colours: the `--paper`, `--ink` and `--acid` variables at the top of
  `src/style.css`.
- Scroll length: the height of `#track` in `src/style.css`.

Visitors who ask their system for reduced motion still scroll through the film,
with the hit flashes and smooth-scroll easing turned off.
