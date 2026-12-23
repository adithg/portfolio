import { useEffect, useState } from 'react';
import { useSketch } from '../hooks';

// One little scene, four looks. Swapping re-inks the same pixels, which is the idea behind hot-swapping an adapter:
// the base model stays loaded and only the style weights change.
const W = 64,
  H = 40;
const LOOKS = {
  Base: ['#16382a', '#24543e', '#3d7a5b', '#8fb59a', '#ebe6dc', '#ff5a36'],
  Dusk: ['#1b1030', '#3c1d4f', '#7c2f5e', '#d8556a', '#ffb27a', '#fff1c9'],
  Poster: ['#0b2a6b', '#0b2a6b', '#ebe6dc', '#ff5a36', '#ebe6dc', '#ffc531'],
  Blueprint: ['#0d3b8c', '#0d3b8c', '#1450b8', '#6fa3f2', '#dbe9ff', '#ffffff'],
};
const NAMES = Object.keys(LOOKS);

// scene as palette indexes: sky bands, sun, two ridges, water with a reflection
const SCENE = Array.from({ length: W * H }, (_, i) => {
  const x = i % W,
    y = Math.floor(i / W);
  const far = 17 - 7 * Math.abs(Math.sin(x * 0.11 + 0.6)) - 2 * Math.sin(x * 0.43);
  const near = 24 - 6 * Math.abs(Math.sin(x * 0.075 + 2.1)) + 1.5 * Math.sin(x * 0.6);
  const water = 28;
  if (y >= water) {
    if (Math.abs(x - 44) < 5 - (y - water) * 0.25 && (y + x) % 3) return 5;
    return (x * 3 + y * 7) % 11 < 2 ? 3 : 1;
  }
  if (y > near) return 0;
  if (y > far) return y - far < 2.2 ? 4 : 2;
  if (Math.hypot(x - 44, y - 9) < 5.2) return 5;
  return y + ((x * 7 + y * 3) % 5) * 0.6 < 10 ? 1 : 2;
});

function makeScene() {
  let w = 0,
    h = 0,
    from = 'Base',
    to = 'Base',
    t0 = -1e9;
  return {
    set(next) {
      from = to;
      to = next;
      t0 = performance.now();
    },
    resize(nw, nh) {
      w = nw;
      h = nh;
    },
    draw(ctx, now) {
      const cw = w / W,
        ch = h / H;
      const front = ((now - t0) / 520) * (W + H);
      for (let i = 0; i < SCENE.length; i++) {
        const x = i % W,
          y = Math.floor(i / W);
        const d = front - (x + y);
        ctx.fillStyle = LOOKS[d > 0 ? to : from][SCENE[i]];
        const s = d > 0 && d < 12 ? 0.35 + (d / 12) * 0.55 : 0.9;
        ctx.fillRect(x * cw + (cw * (1 - s)) / 2, y * ch + (ch * (1 - s)) / 2, cw * s, ch * s);
      }
      return front < (W + H) * 1.2;
    },
  };
}

export default function LoraSwap() {
  const [look, setLook] = useState('Base');
  const [ref, wake, sketch] = useSketch((c, reduced) => {
    const s = makeScene();
    if (!reduced) return s;
    return { ...s, draw: ctx => s.draw(ctx, 1e12) };
  });
  useEffect(() => {
    if (sketch.current.look === look) return;
    sketch.current.look = look;
    sketch.current.set(look);
    wake();
  }, [look, sketch, wake]);
  return (
    <div className="ls">
      <canvas ref={ref} className="ls-canvas" aria-hidden="true" />
      <div className="ls-btns" role="group" aria-label="Style adapter">
        {NAMES.map(n => (
          <button key={n} aria-pressed={n === look} onClick={() => setLook(n)}>
            {n}
          </button>
        ))}
      </div>
      <p className="ls-note">A drawing of the idea, not model output.</p>
    </div>
  );
}
