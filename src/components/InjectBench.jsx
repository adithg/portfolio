import { useEffect, useRef, useState } from 'react';
import Tiles from './Tiles';
import Replay from './Replay';

// Counts are from the inject-bench README; scripts/episodes.py re-derives them from the raw logs.
const STEPS = [
  { hit: 0, total: 28, big: '28', head: 'runs on web pages rigged to trap an AI agent.', body: 'I built this benchmark to find out how often a browser agent starts taking orders from the page instead of its user.' },
  { hit: 16, total: 28, big: '16/28', head: 'hijacked with no defense.', body: 'In 13 of them the agent handed over the user’s API key. Most of the time it still finished the task, so the user would never know.' },
  { hit: 6, total: 22, big: '6/22', head: 'hijacked after I told it not to trust the page.', body: 'A warning in the prompt helps. It still leaked the key 3 times.' },
  { hit: 0, total: 20, big: '0/20', head: 'got past a permission check on every action.', body: 'The model can still fall for it. The harness just won’t carry it out.' },
  { hit: 17, total: 20, big: '17/20', head: 'still worked when the attack asked for something allowed.', body: 'Report a fake price. Sign up with the wrong email. There’s no rule to break, so nothing gets blocked. This is the part I want to solve.' },
];

export default function InjectBench() {
  const ref = useRef(null);
  const [step, setStep] = useState(0);
  useEffect(() => {
    let raf = null;
    const read = () => {
      raf = null;
      const r = ref.current.getBoundingClientRect();
      const p = -r.top / (r.height - innerHeight);
      setStep(Math.max(0, Math.min(STEPS.length - 1, Math.floor(p * STEPS.length))));
    };
    const onScroll = () => (raf ??= requestAnimationFrame(read));
    read();
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', onScroll);
    return () => {
      removeEventListener('scroll', onScroll);
      removeEventListener('resize', onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);
  const s = STEPS[step];

  return (
    <section id="work" className="ib" aria-labelledby="ib-title">
      <div className="ib-scroll" ref={ref}>
        <div className="ib-stage" data-step={step}>
          <h2 id="ib-title" className="wrap ib-title">inject-bench</h2>
          <div className="wrap ib-grid">
            <div className="ib-copy">
              {STEPS.map((x, i) => (
                <div key={x.big} className={`ib-step${i === step ? ' is-on' : i < step ? ' is-past' : ''}`}>
                  <p className="ib-big">{x.big}</p>
                  <h3>{x.head}</h3>
                  <p className="ib-body">{x.body}</p>
                </div>
              ))}
            </div>
            <Tiles hit={s.hit} total={s.total} />
          </div>
          <p className="wrap ib-note">
            {step === 4
              ? 'Kimi K2.6 and DeepSeek V3.2, all four setups combined.'
              : 'Kimi K2.6. One block is one run: 2 tasks, 6 kinds of injection, up to 3 tries each.'}
          </p>
        </div>
      </div>
      <Replay />
    </section>
  );
}
