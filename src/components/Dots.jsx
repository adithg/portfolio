import { useSketch } from '../hooks';

// n squares that fill in as a wave the first time they're seen, and lift under the cursor.
export default function Dots({ n, hotLast = false, className = '' }) {
  const [ref, wake] = useSketch((canvas, reduced) => {
    let w = 0,
      h = 0,
      cols = 1,
      cell = 10,
      t0 = null;
    const mouse = { x: -999, y: -999, on: 0, target: 0 };
    canvas.addEventListener('pointermove', e => {
      const r = canvas.getBoundingClientRect();
      Object.assign(mouse, { x: e.clientX - r.left, y: e.clientY - r.top, target: 1 });
      wake();
    });
    canvas.addEventListener('pointerleave', () => {
      mouse.target = 0;
      wake();
    });
    return {
      enter: now => (t0 ??= now),
      resize(nw, nh) {
        w = nw;
        h = nh;
        // largest square cell that still fits all n
        cell = Math.sqrt((w * h) / n);
        while (Math.floor(w / cell) * Math.floor(h / cell) < n) cell *= 0.995;
        cols = Math.floor(w / cell);
      },
      draw(ctx, now) {
        const cs = getComputedStyle(canvas);
        const ink = cs.getPropertyValue('--ink'),
          hot = cs.getPropertyValue('--hot');
        const t = reduced ? 1e9 : now - (t0 ?? now);
        mouse.on += (mouse.target - mouse.on) * 0.14;
        const cw = w / cols;
        let done = true;
        for (let i = 0; i < n; i++) {
          const k = Math.min(1, Math.max(0, (t - (i / n) * 1500) / 420));
          if (k < 1) done = false;
          if (!k) continue;
          const x = (i % cols) * cw + cw / 2,
            y = Math.floor(i / cols) * cell + cell / 2;
          const near = Math.max(0, 1 - Math.hypot(x - mouse.x, y - mouse.y) / 110) * mouse.on;
          const s = cell * (0.5 + near * 0.42) * (1 + Math.sin(k * Math.PI) * 0.7);
          ctx.fillStyle = k < 1 || near > 0.3 || (hotLast && i === n - 1) ? hot : ink;
          ctx.fillRect(x - s / 2, y - s / 2, s, s);
        }
        return !done || Math.abs(mouse.target - mouse.on) > 0.01;
      },
    };
  });
  return <canvas ref={ref} className={`dots ${className}`} aria-hidden="true" />;
}
