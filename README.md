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

## Put it live on GitHub Pages

1. Push this folder to a GitHub repo, on the `main` branch.
2. In the repo, open Settings > Pages and set Source to GitHub Actions.
3. The workflow in `.github/workflows/deploy.yml` builds and publishes the site on
   every push to `main`. The address shows on the Pages settings screen.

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
