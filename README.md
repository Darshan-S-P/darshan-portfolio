# Darshan SP · portfolio

A scroll-driven portfolio opening. An original, realistic 3D volleyball player,
built and rendered in Blender (Cycles), plays a jump serve, a receive, a set and a
spike. Each clip plays as you scroll into its part of the rally, with the role
line, the stack, three projects and the contact panel on top.

Built with Vite, GSAP (ScrollTrigger) and Lenis. Fonts are Big Shoulders Display
and JetBrains Mono, both under the SIL Open Font License, served locally through
Fontsource. The clips are in `public/rally/` as H.264 MP4 with a VP9 WebM copy,
plus a poster frame each.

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
- Clips and timing: the `CLIPS` list in `src/film.js` (which part of the scroll
  each clip owns, and the second of each hit for the flash).
- Colours: the `--paper`, `--ink` and `--acid` variables at the top of
  `src/style.css`.
- Scroll length: the height of `#track` in `src/style.css`.

Visitors who ask their system for reduced motion get a still frame of each hit
instead of the clips, with the flashes turned off.
