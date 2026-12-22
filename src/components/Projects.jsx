import Dots from './Dots';
import LoraSwap from './LoraSwap';
import Market from './Market';
import { PROJECTS } from '../data';

function Links({ links }) {
  return (
    <p className="pj-links">
      {links.map(l => (
        <a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer">
          {l.label} <span aria-hidden="true">↗</span>
        </a>
      ))}
    </p>
  );
}

function Copy({ p }) {
  return (
    <div className="pj-copy">
      <h2>{p.name}</h2>
      <p>{p.desc}</p>
      <p className="pj-stack">{p.stack}</p>
      {p.links && <Links links={p.links} />}
    </div>
  );
}

export default function Projects() {
  const { shake, kalshi, flux, harness } = PROJECTS;
  return (
    <>
      <section className="pj pj--shake">
        <div className="wrap pj-split">
          <Copy p={shake} />
          <Market />
        </div>
      </section>

      <section className="pj pj--trio">
        <div className="wrap pj-trio">
          <article>
            <div className="pj-viz">
              <Dots n={1142} />
            </div>
            <p className="pj-cap">1,142 settled trades. Up 20%.</p>
            <Copy p={kalshi} />
          </article>
          <article>
            <LoraSwap />
            <Copy p={flux} />
          </article>
          <article>
            <div className="pj-viz">
              <Dots n={89} hotLast />
            </div>
            <p className="pj-cap">89 runs. On the last one I texted it to stop, and it switched itself off.</p>
            <Copy p={harness} />
          </article>
        </div>
      </section>
    </>
  );
}
