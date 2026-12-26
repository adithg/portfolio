// Content sourced from Resume 2026
export const PROFILE = {
  name: ['ADITH', 'GANGALAKUNTA'],
  nameNarrow: ['ADITH', 'GANGA', 'LAKUNTA'], // 12 letters across a phone is unreadably small
  role: 'software engineer / ai agents',
  sub: 'I build AI agents, production RAG, and trading systems.',
  email: 'adithg@gmail.com',
  links: {
    github: 'https://github.com/adithg',
    linkedin: 'https://linkedin.com/in/adithg',
    devpost: 'https://devpost.com/adithg',
  },
  resume: '/resume.pdf',
};

const GH = 'https://github.com/adithg';

export const PROJECTS = {
  shake: {
    name: 'Shake',
    desc: 'An iOS app where friend groups make markets on each other. I co-founded it and built the pricing engine, so the odds move with every bet, the same way this one does. 200 people used the alpha.',
    stack: 'Swift, SwiftUI, Supabase, LMSR',
    links: [{ label: 'getshake.app', href: 'https://getshake.app' }],
  },
  kalshi: {
    name: 'Kalshi trading bot',
    desc: 'Quotes both sides of daily weather markets on a CFTC-regulated exchange. A second strategy trades hourly BTC markets and wins 75% of the time.',
    stack: 'Python, TypeScript, SciPy, Supabase',
  },
  flux: {
    name: 'FluxServe',
    desc: 'An inference server for FLUX image models that swaps style adapters while it runs, with no recompile and no restart.',
    stack: 'Python, PyTorch, FastAPI, torchao, PEFT',
    links: [{ label: 'github', href: `${GH}/fluxserve` }],
  },
  seg: {
    name: 'Room segmentation',
    desc: 'A vision model that labels every pixel of a room as wall, floor, desk or chair. I trained a UNet with a 373-image indoor dataset and exported it to ONNX for an NVIDIA Jetson.',
    stack: 'Python, PyTorch, UNet, ONNX',
    links: [{ label: 'github', href: `${GH}/JetsonSemanticSegmentation` }],
  },
};

export const AWARDS = [
  {
    name: 'TrendSent',
    desc: 'Turns SEC filings into sentiment scores and DCF projections, so you can compare companies side by side.',
    won: '3rd place, Goldman Sachs Challenge, HackUTD (1,200 people)',
  },
  {
    name: 'Midas',
    desc: 'Reads your face and the market at the same time to inform crypto trades.',
    won: '3rd place, Infiniti Challenge, Cal Hacks at UC Berkeley (1,600+ people)',
  },
];

export const EXPERIENCE = [
  {
    co: 'Shake',
    yr: '2025–now',
    role: 'co-founder + engineer',
    points: [
      'Building a social prediction-markets iOS app for friend groups in Swift/SwiftUI: markets priced by a custom LMSR automated market maker, friend bets, and live price charts.',
      'Designed the Supabase backend (row-level security, settlement RPCs, For-You feed, deep-link invites) and shipped 8+ schema migrations through a 200-user alpha.',
    ],
  },
  {
    co: 'The Way & True Ventures',
    yr: 'summer 2025',
    role: 'software developer + vc fellow',
    points: [
      'Owned the production RAG pipeline behind Archive Assistant (15,000+ users): corpus chunking, Pinecone index tuning, retrieval reranking, LangChain orchestration.',
      'Tracked latency, throughput, and retrieval recall; tuned batch vs. streaming for cost and p99; built observability tooling for silent retrieval degradation.',
      'Assessed True Ventures portfolio companies for AI implementation opportunities.',
    ],
  },
  {
    co: 'GGWP',
    yr: '2024',
    role: 'software engineer + founder',
    points: [
      'Designed and built a full-stack social app: Django REST API, Supabase data layer, React Native client.',
      'Beta-tested with 150+ users and selected for the a16z-backed BuildSpace S5 cohort.',
    ],
  },
  {
    co: 'Portages Health',
    yr: '2024',
    role: 'product developer',
    points: [
      'Built a mental-health tracking app in React Native and Firebase.',
      'Ran 40 customer discovery interviews and owned the mobile product lifecycle from design to deployment.',
    ],
  },
  {
    co: 'HelloAppt',
    yr: '2023',
    role: 'full stack developer',
    points: [
      'Designed the data model and Django REST API for a scheduling platform supporting 30+ service providers.',
      'Delivered the full stack (backend, API, and React frontend) from scratch.',
    ],
  },
];

export const SKILLS = [
  { group: 'languages', items: ['Python', 'TypeScript', 'JavaScript', 'C/C++', 'Go', 'Java', 'Swift', 'SQL', 'Rust'] },
  {
    group: 'ai / ml',
    items: ['Agent harnesses', 'Claude Code skills + subagents', 'MCP', 'Playwright', 'Prompt-injection evals', 'PyTorch', 'LangChain', 'Pinecone', 'RAG pipelines', 'LLM evaluation'],
  },
  {
    group: 'infra / systems',
    items: ['AWS', 'GCP', 'Docker', 'Kubernetes', 'PostgreSQL', 'MongoDB', 'Supabase', 'Firebase', 'Linux', 'Bash', 'Git'],
  },
  { group: 'web / mobile', items: ['React', 'React Native', 'SwiftUI', 'Node.js', 'Django', 'Express', 'REST APIs'] },
];

export const ABOUT = {
  bio2: 'I graduated in computer science from UT Dallas in 2026. Right now I am focused on AI agents: building them, attacking them, and measuring when they can be trusted to act on their own. I also like the seam where software meets markets: pricing engines, retrieval systems, and trading bots.',
};

