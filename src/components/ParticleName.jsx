import { useEffect, useRef } from 'react';
import { colors } from '../theme.js';
import { RIPPLE_SPEED } from './PixelField.jsx';

// Name rendered as pixel particles. They assemble in a left-to-right wave, scatter from the cursor,
// spring home, brighten under a cursor spotlight, and get shoved by `hero-ripple` waves from PixelField.
// ponytail: canvas 2D with fillRect batching; ~10k particles max. Move to WebGL (ogl is installed) if it ever needs more.
const FONT = '"Cabinet Grotesk", "Helvetica Neue", Arial, sans-serif';

function sampleTargets(lines, w, h, gap) {
  const off = document.createElement('canvas');
  off.width = w;
  off.height = h;
  const ctx = off.getContext('2d');
  const setFont = size => {
    ctx.font = `800 ${size}px ${FONT}`;
    // a hair of tracking keeps a clear pixel column between letters (I and T fuse at Cabinet's default)
    ctx.letterSpacing = `${size * 0.02}px`;
  };
  // fit the widest line to the width, and both lines to the height
  let size = 100;
  setFont(size);
  const widest = Math.max(...lines.map(l => ctx.measureText(l).width));
  size = Math.min((w * 0.995 * size) / widest, h / (lines.length * 0.86));
  setFont(size);
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#fff';
  const lineH = size * 0.86;
  const top = (h - lineH * lines.length) / 2;
  lines.forEach((l, i) => ctx.fillText(l, -size * 0.04, top + lineH * (i + 0.82)));
  const data = ctx.getImageData(0, 0, w, h).data;
  const pts = [];
  for (let y = 0; y < h; y += gap) {
    for (let x = 0; x < w; x += gap) {
      if (data[(y * w + x) * 4 + 3] > 140) pts.push([x, y]);
    }
  }
  return pts;
}

export default function ParticleName({ lines, narrow = lines }) {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas.getContext('2d');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let w = 0,
      h = 0,
      gap = 5,
      ps = [],
      raf = null,
      visible = false,
      t0 = null, // set when first seen, so names further down the page still assemble on screen
      light = 0;
    const mouse = { x: -9999, y: -9999, active: false };
    let ripples = [];

    function build() {
      const r = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = Math.round(r.width);
      h = Math.round(r.height);
      if (!w || !h) return; // not laid out yet; the ResizeObserver calls back once it is
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // pixel size grows with width so particle count stays near the 1440 budget on big screens
      gap = w < 600 ? 3 : w < 1100 ? 4 : Math.max(5, Math.round(w / 288));
      const targets = sampleTargets(w < 600 ? narrow : lines, w, h, gap);
      const old = ps;
      ps = targets.map(([tx, ty], i) => {
        const p = old[i];
        if (p) return { ...p, tx, ty };
        // start scattered below and to the sides, arrive in a left-to-right wave
        return {
          x: tx + (Math.random() - 0.5) * w * 0.6,
          y: h + 40 + Math.random() * h,
          vx: 0,
          vy: 0,
          tx,
          ty,
          delay: (tx / w) * 700 + Math.random() * 350,
          heat: 0,
        };
      });
      if (reduced) {
        ps.forEach(p => {
          p.x = p.tx;
          p.y = p.ty;
          p.heat = 0;
        });
        draw();
      }
    }

    function draw() {
      ctx.clearRect(0, 0, w, h);
      const s = gap * 0.72;
      const c = colors();
      const L = Math.max(160, w * 0.14);
      const hot = [],
        lit = [];
      ctx.fillStyle = c.txt;
      ctx.globalAlpha = 1 - 0.32 * light;
      for (const p of ps) {
        if (p.heat > 0.35) {
          hot.push(p);
          continue;
        }
        if (light > 0.02) {
          const d = Math.abs(p.x - mouse.x) + Math.abs(p.y - mouse.y);
          if (d < L) {
            lit.push(p, 1 - d / L);
            continue;
          }
        }
        ctx.fillRect(p.x, p.y, s, s);
      }
      // the spotlight: full-strength ink and slightly fatter pixels under the cursor
      // bucketed into 4 strength levels so alpha changes 4 times a frame, not once per pixel
      const LV = 4;
      for (let lv = 0; lv < LV; lv++) {
        const k = ((lv + 1) / LV) * light;
        const sz = s * (1 + 0.3 * k),
          o = (sz - s) / 2;
        ctx.globalAlpha = 1 - 0.32 * light * (1 - k);
        for (let i = 0; i < lit.length; i += 2) {
          if (Math.min(LV - 1, Math.floor(lit[i + 1] * LV)) === lv) ctx.fillRect(lit[i].x - o, lit[i].y - o, sz, sz);
        }
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = c.accent;
      for (const p of hot) ctx.fillRect(p.x, p.y, s, s);
    }

    function frame(now) {
      const elapsed = now - t0;
      ripples = ripples.filter(rp => (now - rp.t0) * RIPPLE_SPEED < w * 1.6);
      light += ((mouse.active ? 1 : 0) - light) * 0.08;
      const R = Math.max(70, w * 0.07);
      for (const p of ps) {
        if (elapsed < p.delay) continue;
        // spring toward home
        p.vx += (p.tx - p.x) * 0.055;
        p.vy += (p.ty - p.y) * 0.055;
        // cursor repulsion
        if (mouse.active) {
          const dx = p.x - mouse.x,
            dy = p.y - mouse.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < R * R) {
            const d = Math.sqrt(d2) || 1;
            const f = (1 - d / R) * 7;
            p.vx += (dx / d) * f;
            p.vy += (dy / d) * f;
          }
        }
        // ripple fronts shove pixels outward as they pass
        for (const rp of ripples) {
          const age = now - rp.t0;
          const dx = p.tx - rp.x,
            dy = p.ty - rp.y;
          const d = Math.sqrt(dx * dx + dy * dy) || 1;
          const band = Math.abs(d - age * RIPPLE_SPEED);
          if (band < 28) {
            const f = (1 - band / 28) * 2.6 * Math.max(0, 1 - age / 2600);
            p.vx += (dx / d) * f;
            p.vy += (dy / d) * f;
          }
        }
        p.vx *= 0.8;
        p.vy *= 0.8;
        p.x += p.vx;
        p.y += p.vy;
        const off = Math.abs(p.x - p.tx) + Math.abs(p.y - p.ty);
        p.heat = Math.min(1, off / 18);
      }
      draw();
      raf = visible ? requestAnimationFrame(frame) : null;
    }

    const onMove = e => {
      const r = canvas.getBoundingClientRect();
      mouse.x = e.clientX - r.left;
      mouse.y = e.clientY - r.top;
      const pad = 40;
      mouse.active = mouse.x > -pad && mouse.x < w + pad && mouse.y > -pad && mouse.y < h + pad;
    };
    const onUp = e => {
      if (e.pointerType !== 'mouse') mouse.active = false;
    };
    const onDown = e => {
      onMove(e);
      for (const p of ps) {
        const dx = p.x - mouse.x,
          dy = p.y - mouse.y;
        const d = Math.sqrt(dx * dx + dy * dy) || 1;
        const f = Math.max(0, 1 - d / (w * 0.45)) * 38;
        p.vx += (dx / d) * f;
        p.vy += (dy / d) * f;
      }
    };
    const onRipple = e => {
      if (!visible) return;
      const r = canvas.getBoundingClientRect();
      ripples.push({ x: e.detail.x - r.left, y: e.detail.y - r.top, t0: e.detail.t0 });
    };

    let ro,
      io,
      dead = false;
    document.fonts.load(`800 100px ${FONT}`).finally(() => {
      if (dead) return; // unmounted while fonts loaded (StrictMode does this in dev)
      build();
      if (reduced) return;
      ro = new ResizeObserver(() => build());
      ro.observe(canvas);
      io = new IntersectionObserver(([e]) => {
        visible = e.isIntersecting;
        if (visible) t0 ??= performance.now();
        if (visible && raf === null) raf = requestAnimationFrame(frame);
      });
      io.observe(canvas);
      window.addEventListener('pointermove', onMove, { passive: true });
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);
      window.addEventListener('hero-ripple', onRipple);
      canvas.addEventListener('pointerdown', onDown);
    });

    return () => {
      dead = true;
      if (raf !== null) cancelAnimationFrame(raf);
      ro?.disconnect();
      io?.disconnect();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      window.removeEventListener('hero-ripple', onRipple);
      canvas.removeEventListener('pointerdown', onDown);
    };
  }, [lines, narrow]);

  return <canvas ref={ref} className="particle-name" aria-hidden="true" />;
}
