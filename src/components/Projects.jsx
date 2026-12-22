import Dots from './Dots';
import LoraSwap from './LoraSwap';
import Market from './Market';
import Reveal from './Reveal';
import { AWARDS, PROJECTS } from '../data';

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

      <section className="pj pj--kalshi">
        <div className="wrap">
          <Reveal className="pj-count">
            <span>1,142</span> settled trades. Up 20%.
          </Reveal>
        </div>
        <Dots n={1142} className="dots--wide" />
        <div className="wrap">
          <Copy p={kalshi} />
        </div>
      </section>

      <section className="pj pj--pair">
        <div className="wrap pj-pair">
          <article>
            <LoraSwap />
            <Copy p={flux} />
          </article>
          <article>
            <div className="beats">
              <Dots n={89} hotLast />
              <p>89 runs on its own. The last one is where I texted it to stop, and it switched itself off.</p>
            </div>
            <Copy p={harness} />
          </article>
        </div>
      </section>

      <section className="pj pj--awards">
        <div className="wrap">
          <h2>Hackathons</h2>
          <ul className="aw">
            {AWARDS.map(a => (
              <Reveal as="li" key={a.name}>
                <h3>{a.name}</h3>
                <p>{a.desc}</p>
                <p className="aw-won">{a.won}</p>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
