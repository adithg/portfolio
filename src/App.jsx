import { useEffect, useState } from 'react';
import InjectBench from './components/InjectBench';
import ParticleName from './components/ParticleName';
import PixelField from './components/PixelField';
import Projects from './components/Projects';
import Reveal from './components/Reveal';
import './components/hero.css';
import './work.css';
import { PROFILE, EXPERIENCE, SKILLS, ABOUT } from './data';

function Clock() {
  const fmt = () =>
    new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date());
  const [t, setT] = useState('');
  useEffect(() => {
    setT(fmt());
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

function SecHead({ children }) {
  return (
    <Reveal className="sec-head">
      <h2>{children}</h2>
    </Reveal>
  );
}

const NOW = [
  ['building', 'Shake', 'social prediction markets on iOS'],
  ['research', 'inject-bench', 'prompt-injection benchmark for browser agents'],
  ['built', 'Agent harness', 'an agent loop I steered over Telegram'],
  ['shipped', 'Kalshi bot + FluxServe', 'market making, multi-LoRA inference'],
];

function Hero() {
  return (
    <header className="hero">
      <PixelField />
      <div className="wrap hero-top">
        <p className="kicker hero-kicker">
          {PROFILE.role}
        </p>
        <p className="kicker hero-hint">move / click anywhere</p>
      </div>
      <h1 className="hero-name">
        <span className="sr-only">Adith Gangalakunta</span>
        <ParticleName lines={PROFILE.name} narrow={PROFILE.nameNarrow} />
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

function Experience() {
  return (
    <section id="experience">
      <div className="wrap">
        <SecHead>
          Where I&apos;ve worked.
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
        <SecHead>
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

const CLOSER = ['LET’S BUILD', 'SOMETHING'];
const CLOSER_NARROW = ['LET’S', 'BUILD', 'SOMETHING'];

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
      <PixelField />
      <h2 className="contact-h">
        <span className="sr-only">Let&apos;s build something.</span>
        <ParticleName lines={CLOSER} narrow={CLOSER_NARROW} />
      </h2>
      <div className="wrap">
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
      <a className="skip" href="#work">Skip to work</a>
      <Nav />
      <main id="top">
        <Hero />
        <InjectBench />
        <Projects />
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
