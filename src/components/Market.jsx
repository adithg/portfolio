import { useEffect, useState } from 'react';
import { buy, priceYes } from '../lmsr';
import { useSketch } from '../hooks';

const B = 40,
  SHARES = 10,
  START = { yes: 0, no: 0 };

// price history as pixel columns; the newest one is hot
function makeChart(canvas, reduced) {
  let w = 0,
    h = 0,
    hist = [0.5],
    shown = [];
  return {
    set: next => (hist = next),
    resize(nw, nh) {
      w = nw;
      h = nh;
    },
    draw(ctx) {
      const cs = getComputedStyle(canvas);
      const px = Math.max(8, Math.round(w / 56));
      const cols = Math.floor(w / px),
        rows = Math.floor(h / px);
      const vals = Array.from({ length: cols }, (_, i) => hist[Math.max(0, hist.length - cols + i)] ?? hist.at(-1));
      // the line sits still until trades arrive, then steps; each column eases to its value
      const from = Math.max(0, cols - hist.length);
      let moving = false;
      for (let c = 0; c < cols; c++) {
        const target = c < from ? hist[0] : vals[c];
        shown[c] = (shown[c] ?? 0) + (target - (shown[c] ?? 0)) * (reduced ? 1 : 0.2);
        if (Math.abs(target - shown[c]) > 0.002) moving = true;
        const top = Math.round(shown[c] * rows);
        for (let r = 0; r < rows; r++) {
          const on = r < top;
          ctx.fillStyle = cs.getPropertyValue(on && (r === top - 1 || c === cols - 1) ? '--hot' : '--ink');
          ctx.globalAlpha = on ? (r === top - 1 || c === cols - 1 ? 1 : 0.22) : 0.06;
          ctx.fillRect(c * px, h - (r + 1) * px, px * 0.78, px * 0.78);
        }
      }
      ctx.globalAlpha = 1;
      return moving;
    },
  };
}

export default function Market() {
  const [q, setQ] = useState(START);
  const [hist, setHist] = useState([0.5]);
  const [ref, wake, sketch] = useSketch(makeChart);
  const p = priceYes(q, B);
  useEffect(() => {
    sketch.current.set(hist);
    wake();
  }, [hist, sketch, wake]);

  const trade = side => {
    const next = buy(q, side, SHARES);
    setQ(next);
    setHist(h => [...h, priceYes(next, B)].slice(-80));
  };
  const pct = Math.round(p * 100);
  const odds = { yes: pct, no: 100 - pct };

  return (
    <div className="mk">
      <p className="mk-q">Will you email Adith after reading this?</p>
      <p className="mk-p" aria-live="polite">
        {pct}% <span>say yes</span>
      </p>
      <canvas ref={ref} className="mk-chart" aria-hidden="true" />
      <div className="mk-btns">
        <button onClick={() => trade('yes')} aria-label={`Bet yes at ${odds.yes} percent`}>
          Yes <span>{odds.yes}%</span>
        </button>
        <button onClick={() => trade('no')} aria-label={`Bet no at ${odds.no} percent`}>
          No <span>{odds.no}%</span>
        </button>
      </div>
      <p className="mk-note">
        {hist.length === 1
          ? 'Go on, pick a side. Every bet moves the odds.'
          : 'Each bet costs a bit more than the last, so the odds settle where people stop pushing.'}
      </p>
    </div>
  );
}
