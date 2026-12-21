import { useEffect, useRef } from 'react';
import { colors } from '../theme.js';

// Hero background: a dot grid lit by the cursor. Ripples roll through it on a timer and on click,
// and are broadcast as `hero-ripple` events so the particle name gets hit by the same wave.
export const RIPPLE_SPEED = 0.9; // px per ms, shared with ParticleName

export default function PixelField() {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    const host = canvas.parentElement;
    const ctx = canvas.getContext('2d');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let w = 0,
      h = 0,
      gap = 16,
      raf = null,
      visible = true,
      lastRipple = 0;
    const mouse = { x: -9999, y: -9999, on: 0, target: 0 };
    let ripples = [];

    function resize() {
      const r = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = Math.round(r.width);
      h = Math.round(r.height);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      gap = w < 600 ? 14 : 16;
      if (reduced) draw(performance.now());
    }

    function ripple(cx, cy, now) {
      // client coords go out on the event so ParticleName can map them onto its own canvas
      const r = canvas.getBoundingClientRect();
      ripples.push({ x: cx - r.left, y: cy - r.top, t0: now });
      lastRipple = now;
      window.dispatchEvent(new CustomEvent('hero-ripple', { detail: { x: cx, y: cy, t0: now } }));
    }

    function draw(now) {
      ctx.clearRect(0, 0, w, h);
      const c = colors();
      mouse.on += (mouse.target - mouse.on) * 0.08;
      const R = Math.max(180, w * 0.16);
      ripples = ripples.filter(rp => (now - rp.t0) * RIPPLE_SPEED < Math.hypot(w, h));
      const lit = [];
      ctx.fillStyle = c.line;
      const off = gap / 2;
      for (let y = off; y < h; y += gap) {
        for (let x = off; x < w; x += gap) {
          let k = 0;
          if (mouse.on > 0.01) {
            const d = Math.hypot(x - mouse.x, y - mouse.y);
            if (d < R) k = (1 - d / R) ** 2 * mouse.on;
          }
          let wave = 0;
          for (const rp of ripples) {
            const age = now - rp.t0;
            const band = Math.abs(Math.hypot(x - rp.x, y - rp.y) - age * RIPPLE_SPEED);
            if (band < 36) wave = Math.max(wave, (1 - band / 36) * Math.max(0, 1 - age / 2600));
          }
          if (k > 0.04 || wave > 0.04) lit.push(x, y, k, wave);
          else ctx.fillRect(x - 1, y - 1, 2, 2);
        }
      }
      // bucket by colour and quantised alpha: one style change per bucket, not per dot
      const LV = 5;
      const buckets = Array.from({ length: LV * 2 }, () => []);
      for (let i = 0; i < lit.length; i += 4) {
        const k = lit[i + 2],
          wave = lit[i + 3];
        const lv = Math.min(LV - 1, Math.floor(Math.min(1, 0.35 + k + wave) * LV));
        buckets[(wave > k ? LV : 0) + lv].push(lit[i], lit[i + 1], 2 + k * 2.5 + wave * 3);
      }
      buckets.forEach((b, i) => {
        if (!b.length) return;
        const a = ((i % LV) + 1) / LV;
        ctx.fillStyle = `rgb(${i >= LV ? c.accentRgb : c.hiRgb} / ${i >= LV ? a : a * 0.6})`;
        for (let j = 0; j < b.length; j += 3) ctx.fillRect(b[j] - b[j + 2] / 2, b[j + 1] - b[j + 2] / 2, b[j + 2], b[j + 2]);
      });
    }

    function frame(now) {
      // idle wave so the hero moves on phones and when nobody is touching it
      if (now - lastRipple > 4200) {
        const top = canvas.getBoundingClientRect().top;
        ripple(Math.random() * innerWidth, top + h * (0.3 + Math.random() * 0.4), now);
      }
      draw(now);
      raf = visible ? requestAnimationFrame(frame) : null;
    }

    const onMove = e => {
      const r = canvas.getBoundingClientRect();
      mouse.x = e.clientX - r.left;
      mouse.y = e.clientY - r.top;
      mouse.target = e.pointerType === 'mouse' && mouse.y > 0 && mouse.y < h ? 1 : 0;
    };
    const onDown = e => {
      if (e.target.closest('a, button')) return;
      ripple(e.clientX, e.clientY, performance.now());
    };

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    let io;
    if (!reduced) {
      lastRipple = performance.now() - 2400; // first idle wave right after the name lands
      io = new IntersectionObserver(([e]) => {
        visible = e.isIntersecting;
        if (visible && raf === null) raf = requestAnimationFrame(frame);
      });
      io.observe(canvas);
      window.addEventListener('pointermove', onMove, { passive: true });
      host.addEventListener('pointerdown', onDown);
    }
    return () => {
      ro.disconnect();
      io?.disconnect();
      if (raf !== null) cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
      host.removeEventListener('pointerdown', onDown);
    };
  }, []);

  return <canvas ref={ref} className="pixel-field" aria-hidden="true" />;
}
