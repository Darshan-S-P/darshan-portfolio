# Darshan SP · portfolio

A scroll-driven portfolio opening. A toon-shaded 3D player serves, receives,
plays three projects and spikes, with impact frames, speed lines and big type.

Built with Vite, Three.js, GSAP (ScrollTrigger) and Lenis. Fonts are Big Shoulders
Display and JetBrains Mono, both under the SIL Open Font License, served locally
through Fontsource. Every character, model and graphic is drawn in code.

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
  and `chipNames` lines in `src/main.js`.
- Giant words: the `W = { ... }` line in `src/main.js`.
- Colours: the `--paper`, `--ink` and `--acid` variables at the top of
  `src/style.css`, and the matching `PAPER`, `INK` and `ACID` constants in
  `src/main.js`.
- Scroll length: the height of `#track` in `src/style.css`.

Visitors who ask their system for reduced motion get the same scenes with the
shake, flashes and smears turned off.
