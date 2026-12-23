import { useCallback, useEffect, useRef, useState } from 'react';

export const prefersReduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// true once the element has scrolled into view
export function useInView(threshold = 0.15) {
  const ref = useRef(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        setInView(true);
        io.disconnect();
      },
      { threshold }
    );
    io.observe(ref.current);
    return () => io.disconnect();
  }, [threshold]);
  return [ref, inView];
}

// Canvas plumbing shared by every sketch: DPR sizing, pause when offscreen, single frame on reduced motion.
// make() returns { resize(w, h), draw(ctx, now, dt) -> keepGoing }. Returns a ref plus wake() to restart a settled sketch.
export function useSketch(make) {
  const canvasRef = useRef(null);
  const wakeRef = useRef(() => {});
  const sketchRef = useRef(null);
  const wake = useCallback(() => wakeRef.current(), []);
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const reduced = prefersReduced();
    const sketch = make(canvas, reduced);
    sketchRef.current = sketch;
    let raf = null,
      visible = false,
      last = 0,
      w = 0,
      h = 0;
    const tick = now => {
      raf = null;
      if (!w || !h) return;
      const dt = Math.min(32, now - (last || now - 16));
      last = now;
      ctx.clearRect(0, 0, w, h);
      if (sketch.draw(ctx, now, dt) && visible && !reduced) raf = requestAnimationFrame(tick);
      else last = 0;
    };
    const restart = () => {
      if (raf === null && (visible || reduced)) raf = requestAnimationFrame(tick);
    };
    wakeRef.current = restart;
    const ro = new ResizeObserver(() => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!w || !h) return;
      sketch.resize(w, h);
      tick(performance.now());
    });
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) {
        sketch.enter?.(performance.now());
        restart();
      }
    });
    io.observe(canvas);
    return () => {
      ro.disconnect();
      io.disconnect();
      if (raf !== null) cancelAnimationFrame(raf);
    };
    // make is only read on mount; sketches take live values through sketchRef
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return [canvasRef, wake, sketchRef];
}
