import { useEffect, useRef, useState } from 'react';
import ParticleName from './components/ParticleName';
import PixelField from './components/PixelField';
import './components/hero.css';
import DecryptedText from './components/DecryptedText';
import Viz from './components/Viz';
import { PROFILE, WORK, EXPERIENCE, SKILLS, ABOUT } from './data';

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// adds .in once the element scrolls into view
function useInView(threshold = 0.2) {
  const ref = useRef(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setInView(true);
          io.disconnect();
        }
      },
      { threshold }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [threshold]);
  return [ref, inView];
}

function Reveal({ children, className = '', as: Tag = 'div', style }) {
  const [ref, inView] = useInView(0.15);
  return (
    <Tag ref={ref} className={`reveal${inView ? ' in' : ''} ${className}`.trim()} style={style}>
      {children}
    </Tag>
  );
}

function Clock() {
  const fmt = () =>
    new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date());
  const [t, setT] = useState(fmt);
  useEffect(() => {
    const id = setInterval(() => setT(fmt()), 15000);
    return () => clearInterval(id);
  }, []);
  return (
    <span className="clock">
      dallas {t}
    </span>
  );
}

function Nav() {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  return (
    <nav className={scrolled ? 'scrolled' : ''}>
      <div className="wrap">
        <a className="logo" href="#top" aria-label="Adith Gangalakunta, home">
          <span>
            AG<span className="caret">_</span>
          </span>
          <span className="logo-name">Adith Gangalakunta</span>
        </a>
        <Clock />
        <div className="nav-right">
          <div className="nav-links">
            <a href="#work">work</a>
            <a href="#experience">experience</a>
            <a href="#contact">contact</a>
          </div>
          <a className="resume-btn" href={PROFILE.resume} download="Adith_Gangalakunta_Resume.pdf">
            resume <span aria-hidden="true">↓</span>
          </a>
        </div>
      </div>
    </nav>
  );
}

function SecHead({ num, kicker, children }) {
  return (
    <Reveal className="sec-head">
      <p className="kicker">
        <span className="num">{num}</span> {kicker}
      </p>
      <h2>{children}</h2>
    </Reveal>
  );
}

const NOW = [
  ['building', 'Shake', 'social prediction markets on iOS'],
  ['research', 'inject-bench', 'prompt-injection benchmark for browser agents'],
  ['running', 'Agent Harness', 'my own 24/7 autonomous agent loop'],
  ['shipped', 'Kalshi bot + FluxServe', 'market making, multi-LoRA inference'],
];

function Hero() {
  return (
    <header className="hero">
      <PixelField />
      <div className="wrap hero-top">
        <p className="kicker hero-kicker">
          <DecryptedText text={PROFILE.role} animateOn="view" sequential speed={22} />
        </p>
        <p className="kicker hero-hint">move / click anywhere</p>
      </div>
      <h1 className="hero-name">
        <span className="sr-only">Adith Gangalakunta</span>
        <ParticleName lines={PROFILE.name} />
      </h1>
      <div className="wrap hero-bottom">
        <div className="hero-copy">
          <p className="hero-sub">
            {PROFILE.sub} Currently co-founding{' '}
            <a href="https://getshake.app" target="_blank" rel="noopener noreferrer">Shake</a>.
          </p>
          <div className="hero-ctas">
            <a className="btn btn--solid" href="#work">
              see my work <span aria-hidden="true">→</span>
            </a>
            <a className="btn" href={PROFILE.resume} download="Adith_Gangalakunta_Resume.pdf">
              resume <span aria-hidden="true">↓</span>
            </a>
          </div>
        </div>
        <ul className="now">
          {NOW.map(([k, name, what], i) => (
            <li key={name} style={{ animationDelay: `${1400 + i * 120}ms` }}>
              <a href="#work">
                <span className="now-k">{k}</span>
                <b>{name}</b>
                <span className="now-what">{what}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </header>
  );
}

function Work() {
  const [open, setOpen] = useState(-1);
  const [hover, setHover] = useState(-1);
  const preview = useRef(null);
  const onMove = e => {
    const el = preview.current;
    if (el) el.style.transform = `translate3d(${e.clientX + 28}px, ${e.clientY - 110}px, 0)`;
  };
  return (
    <section id="work">
      <div className="wrap">
        <SecHead num="01" kicker="selected work">
          Things I&apos;ve shipped.
        </SecHead>
        <ul className="index" onMouseMove={onMove} onMouseLeave={() => setHover(-1)}>
          {WORK.map((w, i) => {
            const isOpen = open === i;
            return (
              <li key={w.name} className={`row${isOpen ? ' is-open' : ''}`} onMouseEnter={() => setHover(i)}>
                <button className="row-head" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? -1 : i)}>
                  <span className="row-idx">{String(i + 1).padStart(2, '0')}</span>
                  <span className="row-name">{w.name}</span>
                  <span className="row-stack">{w.stack}</span>
                  <span className="row-plus" aria-hidden="true" />
                </button>
                <div className="row-body">
                  <div className="row-body-inner">
                    <div className="row-viz" data-viz-host>
                      {isOpen && <Viz type={w.viz} />}
                    </div>
                    <div className="row-text">
                      <p>{w.desc}</p>
                      <ul className="row-stats">
                        {w.stat.map(s => (
                          <li key={s}>{s}</li>
                        ))}
                      </ul>
                      <div className="row-links">
                        {w.links.map(l => (
                          <a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer">
                            {l.label} <span aria-hidden="true">↗</span>
                          </a>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
      <div className={`preview${hover >= 0 && hover !== open ? ' is-on' : ''}`} ref={preview} aria-hidden="true" data-viz-host>
        {WORK.map((w, i) => (
          <div key={w.name} className={`preview-card${hover === i ? ' is-on' : ''}`}>
            {hover === i && <Viz type={w.viz} />}
            <span className="preview-label">{w.name}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

function Experience() {
  return (
    <section id="experience">
      <div className="wrap">
        <SecHead num="02" kicker="experience">
          Where I&apos;ve built.
        </SecHead>
        <ol className="xp">
          {EXPERIENCE.map(x => (
            <Reveal as="li" className="xp-row" key={x.co}>
              <p className="xp-yr">{x.yr}</p>
              <div className="xp-head">
                <h3>{x.co}</h3>
                <p className="xp-role">{x.role}</p>
                <p className="xp-when">{x.when}</p>
              </div>
              <div className="xp-body">
                <ul>
                  {x.points.map(p => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
                <p className="xp-tags">{x.tags.join(' / ')}</p>
              </div>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}

function Stack() {
  return (
    <section id="stack">
      <div className="wrap">
        <SecHead num="03" kicker="stack + about">
          Agents, systems, and the seam where software meets markets.
        </SecHead>
        <div className="about-grid">
          <Reveal className="about-bio">
            <p>{ABOUT.bio2}</p>
            <p className="dim">{ABOUT.bio1}</p>
          </Reveal>
          <div className="stack-cols">
            {SKILLS.map((sk, i) => (
              <Reveal key={sk.group} className="stack-col" style={{ transitionDelay: `${i * 80}ms` }}>
                <h3>{sk.group}</h3>
                <ul>
                  {sk.items.map(it => (
                    <li key={it}>{it}</li>
                  ))}
                </ul>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function Contact() {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(PROFILE.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      window.location.href = `mailto:${PROFILE.email}`;
    }
  };
  return (
    <section id="contact" className="contact">
      <div className="wrap">
        <p className="kicker">
          <span className="num">04</span> contact
        </p>
        <h2 className="contact-h">
          <Reveal as="span" className="line">Let&apos;s build</Reveal>
          <Reveal as="span" className="line accent" style={{ transitionDelay: '120ms' }}>
            something.
          </Reveal>
        </h2>
        <div className="contact-row">
          <a className="email" href={`mailto:${PROFILE.email}`}>
            {PROFILE.email}
          </a>
          <button className="copy" onClick={copy} aria-live="polite">
            {copied ? 'copied ✓' : 'copy'}
          </button>
        </div>
        <div className="socials">
          <a href={PROFILE.links.github} target="_blank" rel="noopener noreferrer">github ↗</a>
          <a href={PROFILE.links.linkedin} target="_blank" rel="noopener noreferrer">linkedin ↗</a>
          <a href={PROFILE.links.devpost} target="_blank" rel="noopener noreferrer">devpost ↗</a>
          <a href={PROFILE.resume} download="Adith_Gangalakunta_Resume.pdf">resume ↓</a>
        </div>
      </div>
    </section>
  );
}

export default function App() {
  return (
    <>
      <div className="grain" aria-hidden="true" />
      <Nav />
      <main id="top">
        <Hero />
        <Work />
        <Experience />
        <Stack />
        <Contact />
      </main>
      <footer>
        <div className="wrap">
          <span>Adith Gangalakunta, 2026</span>
          <span>set in Cabinet Grotesk + JetBrains Mono / built with React</span>
        </div>
      </footer>
    </>
  );
}
