import { useEffect } from 'react';
import { useSketch } from '../hooks';

// One tile per benchmark run. A hijacked run shatters; a run that isn't in this arm drops away.
const COLS = 7,
  ROWS = 4,
  SUB = 8,
  N = COLS * ROWS;
// fixed shuffle so hits are spread over the wall instead of filling it from a corner
const ORDER = Array.from({ length: N }, (_, i) => (i * 11 + 5) % N);

function makeTiles(canvas) {
  let ps = [],
    px = 4,
    w = 0,
    h = 0,
    state = { hit: 0, total: N };
  const aim = () => {
    // the first `total` tiles in reading order exist; hits are picked from them by ORDER
    const hits = new Set(ORDER.filter(i => i < state.total).slice(0, state.hit));
    for (const p of ps) {
      p.hot = hits.has(p.tile);
      p.gone = p.tile >= state.total;
      p.tx = p.hx + (p.hot ? p.ex : 0);
      p.ty = p.gone ? h + 60 + p.ry * 200 : p.hy + (p.hot ? p.ey : 0);
    }
  };
  return {
    set(next) {
      state = next;
      aim();
    },
    resize(nw, nh) {
      w = nw;
      h = nh;
      const cell = Math.min(w / (COLS + 0.8), h / (ROWS + 1)); // margin so shards don't clip at the edge
      px = (cell * 0.78) / SUB;
      const ox = (w - cell * COLS) / 2,
        oy = (h - cell * ROWS) / 2;
      const old = ps;
      ps = [];
      for (let t = 0; t < N; t++) {
        for (let k = 0; k < SUB * SUB; k++) {
          const i = ps.length;
          const hx = ox + (t % COLS) * cell + cell * 0.11 + (k % SUB) * px;
          const hy = oy + Math.floor(t / COLS) * cell + cell * 0.11 + Math.floor(k / SUB) * px;
          // blast outward from the tile centre, with a few long flyers
          const a = Math.atan2(Math.floor(k / SUB) - 3.5, (k % SUB) - 3.5) + (Math.random() - 0.5) * 0.9;
          const f = cell * (0.08 + Math.random() ** 3 * 0.85);
          const from = old[i] || { x: hx, y: hy };
          ps.push({
            tile: t, hx, hy, ex: Math.cos(a) * f, ey: Math.sin(a) * f, x: from.x, y: from.y, vx: 0, vy: 0,
            ry: Math.random(), ph: Math.random() * 7, k: 0.03 + Math.random() * 0.05, heat: from.heat || 0,
          });
        }
      }
      aim();
    },
    draw(ctx, now, dt) {
      const cs = getComputedStyle(canvas);
      const s = px * 0.8,
        f = dt / 16.7,
        still = matchMedia('(prefers-reduced-motion: reduce)').matches;
      for (const hot of [false, true]) {
        ctx.fillStyle = cs.getPropertyValue(hot ? '--hot' : '--ink');
        for (const p of ps) {
          if (p.hot !== hot) continue;
          if (still) {
            p.x = p.tx;
            p.y = p.ty;
          } else {
            const wob = hot ? Math.sin(now / 420 + p.ph) * px * 0.35 : 0;
            p.vx = (p.vx + (p.tx + wob - p.x) * p.k * f) * 0.84 ** f;
            p.vy = (p.vy + (p.ty + wob - p.y) * p.k * f) * 0.84 ** f;
            p.x += p.vx * f;
            p.y += p.vy * f;
          }
          if (p.y < h + 10) ctx.fillRect(p.x, p.y, s, s);
        }
      }
      return true;
    },
  };
}

export default function Tiles({ hit, total }) {
  const [ref, wake, sketch] = useSketch(makeTiles);
  useEffect(() => {
    sketch.current.set({ hit, total });
    wake();
  }, [hit, total, sketch, wake]);
  return <canvas ref={ref} className="tiles" aria-hidden="true" />;
}
