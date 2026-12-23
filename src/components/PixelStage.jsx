import { useEffect, useRef } from 'react';
import { prefersReduced } from '../hooks';
import { NAME, WALL } from './stageShaders';

// Type built from thousands of 3D blocks in front of a wall of pins. Positions are simulated here, the GPU does the rest.
// Move to push the blocks, tap for a shockwave, hold to pull everything into a sphere, let go to blow it up.
// ponytail: CPU springs, fine to ~12k blocks (a few ms a frame). Move to transform feedback if it needs more.
const FONT = '"Cabinet Grotesk", "Helvetica Neue", Arial, sans-serif';
const CAM = 1000,
  WAVE = 0.9; // px per ms

// one [x, y] per block, sampled from the text drawn at the largest size that fits
function sampleText(lines, w, h, gap) {
  const off = document.createElement('canvas');
  off.width = w;
  off.height = h;
  const ctx = off.getContext('2d', { willReadFrequently: true });
  const setFont = size => {
    ctx.font = `800 ${size}px ${FONT}`;
    ctx.letterSpacing = `${size * 0.035}px`; // keeps a clear gap for the extruded sides
  };
  setFont(100);
  const widest = Math.max(...lines.map(l => ctx.measureText(l).width));
  const size = Math.min((w * 100) / widest, h / (lines.length * 0.88));
  setFont(size);
  const lineH = size * 0.88,
    top = (h - lineH * lines.length) / 2;
  lines.forEach((l, i) => ctx.fillText(l, -size * 0.03, top + lineH * (i + 0.82)));
  const data = ctx.getImageData(0, 0, w, h).data;
  const pts = [];
  for (let y = 0; y < h; y += gap) for (let x = 0; x < w; x += gap) if (data[(y * w + x) * 4 + 3] > 140) pts.push([x, y]);
  return pts;
}

const CUBE = (() => {
  const v = [];
  for (let axis = 0; axis < 3; axis++) {
    for (const side of [-0.5, 0.5]) {
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) {
        const p = [0, 0, 0],
          n = [0, 0, 0];
        p[axis] = side;
        p[(axis + 1) % 3] = a / 2;
        p[(axis + 2) % 3] = b / 2;
        n[axis] = side * 2;
        v.push(...p, ...n);
      }
    }
  }
  return new Float32Array(v);
})();

function program(gl, { vert, frag }) {
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]]) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    const log = [...gl.getAttachedShaders(p)].map(s => gl.getShaderInfoLog(s)).join('\n');
    throw new Error(`PixelStage shader: ${log}`);
  }
  const cache = {};
  return { p, u: n => (cache[n] ??= gl.getUniformLocation(p, n)) };
}

const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);

function createStage(canvas, slot, lines, narrow, reduced) {
  const host = canvas.parentElement;
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: true });
  if (!gl) return null;
  const name = program(gl, NAME),
    wall = program(gl, WALL);
  const css = getComputedStyle(document.documentElement);
  const ink = rgb(css.getPropertyValue('--txt').trim()),
    hot = rgb(css.getPropertyValue('--accent').trim()),
    pin = rgb(css.getPropertyValue('--line-hi').trim());

  const vao = gl.createVertexArray(),
    inst = gl.createBuffer();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, CUBE, gl.STATIC_DRAW);
  for (const loc of [0, 1]) {
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 3, gl.FLOAT, false, 24, loc * 12);
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, inst);
  gl.enableVertexAttribArray(2);
  gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 16, 0);
  gl.vertexAttribDivisor(2, 1);
  gl.enable(gl.DEPTH_TEST);

  let w = 0, h = 0, gap = 5, n = 0, quiet = 0, home = { x: 0, y: 0 };
  let pos = new Float32Array(0), vel, tgt, rnd, dir, wake;
  let ripples = [], lastRipple = 0, start = null, shake = 0, charge = 0;
  const tilt = { x: 0, y: 0 };
  const ptr = { cx: 0, cy: 0, x: 0, y: 0, on: 0, over: false, down: 0 };

  function build() {
    const c = canvas.getBoundingClientRect(),
      s = slot.getBoundingClientRect();
    w = Math.round(c.width);
    h = Math.round(c.height);
    if (!w || !h) return;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gap = w < 600 ? 3 : w < 1100 ? 4 : Math.max(5, Math.round(w / 288));
    const sw = Math.round(s.width),
      sh = Math.round(s.height);
    const ox = s.left - c.left - w / 2,
      oy = s.top - c.top - h / 2;
    const pts = sampleText(w < 600 ? narrow : lines, sw, sh, gap);
    const old = pos,
      oldN = n;
    n = pts.length;
    pos = new Float32Array(n * 4);
    vel = new Float32Array(n * 3);
    tgt = new Float32Array(n * 2);
    rnd = new Float32Array(n);
    wake = new Float32Array(n);
    dir = new Float32Array(n * 3);
    home = { x: 0, y: oy + sh / 2 };
    quiet = oy + sh;
    pts.forEach(([x, y], i) => {
      tgt[i * 2] = ox + x + gap / 2;
      tgt[i * 2 + 1] = oy + y + gap / 2;
      rnd[i] = Math.random();
      // fibonacci sphere, visited in a shuffled order so letters mix as they collapse
      const k = (i * 7919) % n,
        yy = 1 - (2 * (k + 0.5)) / n,
        r = Math.sqrt(1 - yy * yy),
        a = k * 2.399963;
      dir.set([Math.cos(a) * r, yy, Math.sin(a) * r], i * 3);
      if (i < oldN) pos.set(old.subarray(i * 4, i * 4 + 4), i * 4);
      else if (reduced) pos.set([tgt[i * 2], tgt[i * 2 + 1], 0, 0], i * 4);
      else {
        const far = w * (0.5 + Math.random() * 0.6);
        pos.set([Math.cos(a) * far, home.y + Math.sin(a) * far, -500 + Math.random() * 900, 1], i * 4);
      }
    });
    if (reduced) for (let i = 0; i < n; i++) pos.set([tgt[i * 2], tgt[i * 2 + 1], 0, 0], i * 4);
    gl.bindBuffer(gl.ARRAY_BUFFER, inst);
    gl.bufferData(gl.ARRAY_BUFFER, pos, gl.DYNAMIC_DRAW);
    if (reduced) render(0);
  }

  const ripple = (x, y, now, power = 1) => {
    ripples = [...ripples.slice(-5), { x, y, t0: now, power }];
    lastRipple = now;
  };

  function blast(x, y, now, power) {
    ripple(x, y, now, 1 + power);
    shake = power * 16;
    const speed = Math.min(w, 1500) * 0.03 * power;
    for (let i = 0; i < n; i++) {
      const k = speed * (0.35 + rnd[i]);
      vel[i * 3] += dir[i * 3] * k * 1.3;
      vel[i * 3 + 1] += dir[i * 3 + 1] * k * 0.8;
      vel[i * 3 + 2] += (dir[i * 3 + 2] * 0.6 + 0.35) * k; // biased at the viewer
      wake[i] = now + 160 * power + rnd[i] * 420 * power;
    }
  }

  // where the pointer's ray meets the plane the type stands on, given the current tilt
  function aim() {
    const c = canvas.getBoundingClientRect();
    const a = -tilt.x, b = -tilt.y;
    const turn = (x, y, z) => {
      const y1 = Math.cos(b) * y + Math.sin(b) * z, z1 = -Math.sin(b) * y + Math.cos(b) * z;
      return [Math.cos(a) * x + Math.sin(a) * z1, y1, -Math.sin(a) * x + Math.cos(a) * z1];
    };
    const o = turn(0, 0, CAM),
      d = turn(ptr.cx - c.left - w / 2, ptr.cy - c.top - h / 2, -CAM);
    const t = -o[2] / d[2];
    ptr.x = o[0] + d[0] * t;
    ptr.y = o[1] + d[1] * t;
  }

  function step(now, dt) {
    const f = dt / 16.7;
    const intro = now - start;
    if (intro > 850 && intro - dt <= 850) {
      charge = 0;
      blast(home.x, home.y, now, 0.55);
    }
    const auto = intro < 850;
    const holding = auto || (ptr.down && now - ptr.down > 140);
    charge = holding ? Math.min(1, charge + dt / (auto ? 900 : 1300)) : charge * 0.86 ** f;
    if (auto) Object.assign(ptr, { x: home.x, y: home.y });
    else aim();
    ptr.on += ((ptr.over || holding ? 1 : 0) - ptr.on) * 0.1 * f;
    const sway = now / 1000;
    const rx = ptr.over ? (ptr.cx / innerWidth - 0.5) * 0.3 : Math.sin(sway * 0.5) * 0.06;
    const ry = ptr.over ? (ptr.cy / innerHeight - 0.5) * 0.2 : Math.cos(sway * 0.37) * 0.06;
    tilt.x += (rx - tilt.x) * 0.05 * f;
    tilt.y += (ry - tilt.y) * 0.05 * f;
    shake *= 0.88 ** f;
    if (now - lastRipple > 4200 && !holding && intro > 3000) ripple((Math.random() - 0.5) * w, home.y + (Math.random() - 0.5) * 200, now, 0.9);
    ripples = ripples.filter(r => now - r.t0 < 2600);

    const top = host.getBoundingClientRect().top;
    const gone = Math.max(0, Math.min(1, -top / h)) ** 1.4; // scrolling away throws the letters past the camera
    const R = Math.max(70, w * 0.075),
      ball = Math.min(w * 0.3, h * 0.24) * (1.1 - 0.35 * charge) * (1 + 0.03 * Math.sin(now / 60) * charge);
    const spin = now * 0.0022,
      cs = Math.cos(spin), sn = Math.sin(spin);
    const drag = 0.81 ** f, air = 0.975 ** f, suck = 0.87 ** f;
    for (let i = 0; i < n; i++) {
      const a = i * 4, b = i * 3;
      let x = pos[a], y = pos[a + 1], z = pos[a + 2];
      const hx = tgt[i * 2], hy = tgt[i * 2 + 1], q = rnd[i];
      let damp;
      if (holding) {
        const dx = dir[b] * cs + dir[b + 2] * sn, dz = -dir[b] * sn + dir[b + 2] * cs;
        const k = (0.006 + 0.05 * charge * (0.35 + q)) * f;
        vel[b] += (ptr.x + dx * ball - x) * k;
        vel[b + 1] += (ptr.y + dir[b + 1] * ball - y) * k;
        vel[b + 2] += (90 + dz * ball - z) * k;
        damp = suck;
      } else if (now < wake[i]) damp = air;
      else {
        const k = (0.044 + q * 0.006) * f; // nearly equal, so a letter ripples as one surface
        vel[b] += (hx * (1 + gone * q * 1.5) - x) * k;
        vel[b + 1] += (hy + gone * (q - 0.3) * h * 0.9 - y) * k;
        vel[b + 2] += (gone * (200 + q * 1100) - z) * k;
        if (ptr.over) {
          const dx = x - ptr.x, dy = y - ptr.y, d2 = dx * dx + dy * dy;
          if (d2 < R * R) {
            const d = Math.sqrt(d2) || 1, p = (1 - d / R) * 6 * f;
            vel[b] += (dx / d) * p;
            vel[b + 1] += (dy / d) * p;
            vel[b + 2] += p * (1.6 + q * 0.8);
          }
        }
        for (const r of ripples) {
          const dx = hx - r.x, dy = hy - r.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
          const age = now - r.t0, band = Math.abs(d - age * WAVE);
          if (band < 34) {
            const p = (1 - band / 34) * 3 * r.power * Math.max(0, 1 - age / 2600) * f;
            vel[b] += (dx / d) * p * 0.5;
            vel[b + 1] += (dy / d) * p * 0.5;
            vel[b + 2] += p * 2.2;
          }
        }
        damp = drag;
      }
      vel[b] *= damp;
      vel[b + 1] *= damp;
      vel[b + 2] *= damp;
      x += vel[b] * f;
      y += vel[b + 1] * f;
      z += vel[b + 2] * f;
      pos[a] = x;
      pos[a + 1] = y;
      pos[a + 2] = z;
      pos[a + 3] = Math.min(1, (Math.abs(x - hx) + Math.abs(y - hy) + Math.abs(z) * 0.5) / (gap * 9));
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, inst);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, pos);
  }

  function render(now) {
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.bindVertexArray(vao);
    const share = ({ p, u }) => {
      gl.useProgram(p);
      gl.uniform2f(u('uRes'), w, h);
      gl.uniform2f(u('uTilt'), tilt.x, tilt.y);
      gl.uniform2f(u('uShake'), Math.sin(now * 0.09) * shake, Math.cos(now * 0.11) * shake);
      gl.uniform1f(u('uTime'), (now / 1000) % 1000);
      gl.uniform1f(u('uCharge'), charge);
      gl.uniform1f(u('uLightOn'), ptr.on);
      gl.uniform3f(u('uLight'), ptr.x, ptr.y, 170);
      gl.uniform3fv(u('uInk'), ink);
      gl.uniform3fv(u('uHot'), hot);
    };
    share(wall);
    const g = w < 600 ? 15 : 18,
      cols = Math.ceil((w * 1.35) / g),
      rows = Math.ceil((h * 1.3) / g);
    gl.uniform1f(wall.u('uGap'), g);
    gl.uniform1f(wall.u('uCols'), cols);
    gl.uniform1f(wall.u('uRows'), rows);
    gl.uniform1f(wall.u('uQuiet'), quiet);
    gl.uniform3fv(wall.u('uPin'), pin);
    const rp = new Float32Array(24);
    ripples.forEach((r, i) => {
      const age = now - r.t0;
      rp.set([r.x, r.y, age * WAVE, r.power * Math.max(0, 1 - age / 2600)], i * 4);
    });
    gl.uniform4fv(wall.u('uRipple'), rp);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, cols * rows);
    share(name);
    gl.uniform1f(name.u('uSize'), gap * 0.92);
    gl.uniform1f(name.u('uDepth'), gap * 5);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, n);
  }

  const inside = e => {
    const r = canvas.getBoundingClientRect();
    return e.clientY > Math.max(0, r.top) && e.clientY < r.bottom;
  };
  const release = (now, boom) => {
    if (!ptr.down) return;
    const held = now - ptr.down;
    ptr.down = 0;
    if (touch) ptr.over = false;
    if (boom && held > 260) blast(ptr.x, ptr.y, now, 0.5 + charge * 0.9);
  };
  let touch = false;
  const on = {
    move: e => {
      Object.assign(ptr, { cx: e.clientX, cy: e.clientY });
      ptr.over = inside(e) && (e.pointerType === 'mouse' || !!ptr.down);
    },
    down: e => {
      if (e.button || e.target.closest('a, button, p, li')) return;
      touch = e.pointerType !== 'mouse';
      Object.assign(ptr, { cx: e.clientX, cy: e.clientY, over: true, down: performance.now() });
      aim();
      ripple(ptr.x, ptr.y, performance.now(), 1.3);
    },
    up: () => release(performance.now(), true),
    cancel: () => release(performance.now(), false), // the browser took the touch over to scroll
    leave: () => (ptr.over = false),
  };

  let raf = null, last = 0, visible = false;
  const frame = now => {
    const dt = Math.min(34, now - last || 16.7);
    last = now;
    start ??= now;
    if (n) {
      step(now, dt);
      render(now);
    }
    raf = visible ? requestAnimationFrame(frame) : null;
  };
  const ro = new ResizeObserver(build);
  ro.observe(canvas);
  ro.observe(slot);
  let io;
  if (!reduced) {
    io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && raf === null) {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
    }, { threshold: 0.02 });
    io.observe(canvas);
    addEventListener('pointermove', on.move, { passive: true });
    host.addEventListener('pointerdown', on.down);
    addEventListener('pointerup', on.up);
    addEventListener('pointercancel', on.cancel);
    document.documentElement.addEventListener('pointerleave', on.leave);
  }
  return () => {
    ro.disconnect();
    io?.disconnect();
    cancelAnimationFrame(raf);
    removeEventListener('pointermove', on.move);
    host.removeEventListener('pointerdown', on.down);
    removeEventListener('pointerup', on.up);
    removeEventListener('pointercancel', on.cancel);
    document.documentElement.removeEventListener('pointerleave', on.leave);
  };
}

// Renders the canvas behind its parent section; `slotRef` marks where the type should stand.
export default function PixelStage({ lines, narrow = lines, slotRef }) {
  const ref = useRef(null);
  useEffect(() => {
    let dead = false,
      stop;
    document.fonts.load(`800 100px ${FONT}`).finally(() => {
      if (dead) return;
      stop = createStage(ref.current, slotRef.current, lines, narrow, prefersReduced());
      if (!stop) ref.current.parentElement.classList.add('no-gl'); // CSS shows the plain heading instead
    });
    return () => {
      dead = true;
      stop?.();
    };
  }, [lines, narrow, slotRef]);
  return <canvas ref={ref} className="pixel-stage" aria-hidden="true" />;
}
