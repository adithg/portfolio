# adithg.com

Personal site. Vite + React, prerendered to static HTML, deployed by Vercel from `main`.

```sh
npm install
npm run dev
npm run build   # client build, then prerender into dist/index.html
npm run check   # market math self-check
```

- Copy lives in `src/data.js`. The inject-bench scene's numbers are in `src/components/InjectBench.jsx`.
- `src/episodes.json` holds recorded inject-bench runs. Rebuild it with `python3 scripts/episodes.py <path to inject-bench>`, which also checks every number on the page against the raw logs.
- `public/og.png` is the link preview: a screenshot of the hero at 1200x630.
