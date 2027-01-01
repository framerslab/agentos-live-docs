import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from '@docusaurus/Link';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import Layout from '@theme/Layout';

const INSTALL_CMD = 'npm install @framers/agentos';

const HOME_DESCRIPTION =
  'Docs for AgentOS, the open-source TypeScript runtime for AI agents. Install it, run a first agent, then add memory, guardrails, tools and teams.';

function resolveDisplayVersion(raw: unknown): string | null {
  if (typeof raw === 'string') {
    const cleaned = raw.trim().replace(/^v/i, '');
    if (/^\d+\.\d+\.\d+/.test(cleaned)) {
      return cleaned;
    }
  }
  return null;
}

/* ------------------------------------------------------------------ */
/*  Horizontal Scroll Strip with Clickable Left / Right Arrow Buttons  */
/* ------------------------------------------------------------------ */

interface ScrollStripProps {
  children: React.ReactNode;
  ariaLabel: string;
  role?: React.AriaRole;
  className?: string;
}

function ScrollStrip({ children, ariaLabel, role, className }: ScrollStripProps) {
  const stripRef = useRef<HTMLDivElement>(null);
  const [canLeft, setCanLeft] = useState(false);
  const [canRight, setCanRight] = useState(false);

  const measure = useCallback(() => {
    const el = stripRef.current;
    if (!el) return;
    setCanLeft(el.scrollLeft > 2);
    setCanRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 2);
  }, []);

  useEffect(() => {
    measure();
    const el = stripRef.current;
    if (!el) return;
    el.addEventListener('scroll', measure, { passive: true });
    window.addEventListener('resize', measure);
    let ro: ResizeObserver | undefined;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(measure);
      ro.observe(el);
    }
    return () => {
      el.removeEventListener('scroll', measure);
      window.removeEventListener('resize', measure);
      ro?.disconnect();
    };
  }, [measure]);

  const step = (dir: -1 | 1) => {
    const el = stripRef.current;
    if (!el) return;
    const reduced =
      typeof window !== 'undefined' &&
      Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
    el.scrollBy({ left: dir * 160, behavior: reduced ? 'auto' : 'smooth' });
  };

  return (
    <div className={['ao-scroll-strip-wrap', className].filter(Boolean).join(' ')}>
      {canLeft && (
        <button
          type="button"
          className="ao-carousel-arrow"
          onClick={() => step(-1)}
          aria-label={`Scroll ${ariaLabel} left`}
        >
          &#x2039;
        </button>
      )}
      <div
        ref={stripRef}
        className="ao-scroll-strip"
        role={role}
        aria-label={role ? ariaLabel : undefined}
      >
        {children}
      </div>
      {canRight && (
        <button
          type="button"
          className="ao-carousel-arrow"
          onClick={() => step(1)}
          aria-label={`Scroll ${ariaLabel} right`}
        >
          &#x203A;
        </button>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Static / CSS-Only Orbital GMI Core Constellation (220x220, 0 rAF)  */
/* ------------------------------------------------------------------ */

function hexPoints(cx: number, cy: number, r: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 6; i += 1) {
    const angle = ((-90 + i * 60) * Math.PI) / 180;
    pts.push(`${(cx + r * Math.cos(angle)).toFixed(1)},${(cy + r * Math.sin(angle)).toFixed(1)}`);
  }
  return pts.join(' ');
}

const ORBITAL_NODES = [
  { id: 'redactor', label: 'Stream Redactor', cx: 110.0, cy: 50.0, lx: 110, ly: 29, cls: 'ao-orb-hex', dotCls: 'ao-orb-dot' },
  { id: 'forge', label: 'Forge', cx: 165.4, cy: 82.0, lx: 193, ly: 71, cls: 'ao-orb-hex', dotCls: 'ao-orb-dot' },
  { id: 'voice', label: 'Voice', cx: 165.4, cy: 146.0, lx: 193, ly: 161, cls: 'ao-orb-hex', dotCls: 'ao-orb-dot' },
  { id: 'specialists', label: 'Specialists', cx: 110.0, cy: 178.0, lx: 110, ly: 204, cls: 'ao-orb-hex', dotCls: 'ao-orb-dot' },
  { id: 'guardrails', label: 'Guardrails', cx: 54.6, cy: 146.0, lx: 38, ly: 170, cls: 'ao-orb-hex-interrupt', dotCls: 'ao-orb-dot-interrupt' },
  { id: 'memory', label: 'Memory', cx: 54.6, cy: 82.0, lx: 33, ly: 63, cls: 'ao-orb-hex-active', dotCls: 'ao-orb-dot-active' },
] as const;

function DocsOrbitalConstellation(): React.JSX.Element {
  return (
    <div className="ao-orbital-wrap">
      <svg
        className="ao-orbital-svg"
        width={220}
        height={220}
        viewBox="0 0 220 220"
        role="img"
        aria-labelledby="ao-orbital-title"
      >
        <title id="ao-orbital-title">
          GMI Core hexagonal runtime constellation linking Memory, Guardrails, Stream Redactor,
          Forge, Voice, and Specialists
        </title>

        {/* Orbital rings */}
        <circle cx={110} cy={114} r={64} className="ao-orb-ring" strokeWidth={1.1} />
        <circle cx={110} cy={114} r={39} className="ao-orb-ring" strokeWidth={1} strokeDasharray="3 3" />

        {/* Perimeter & radial lattice spokes */}
        <polygon
          points={ORBITAL_NODES.map((n) => `${n.cx},${n.cy}`).join(' ')}
          fill="none"
          className="ao-orb-spoke"
        />
        {ORBITAL_NODES.map((n) => (
          <line
            key={`spoke-${n.id}`}
            x1={110}
            y1={114}
            x2={n.cx}
            y2={n.cy}
            className="ao-orb-spoke"
          />
        ))}

        {/* Active recall & contradiction interrupt vector: Memory -> GMI Core & Memory -> Guardrails */}
        <line x1={54.6} y1={93} x2={54.6} y2={135} className="ao-orb-beam" />
        <line x1={64} y1={88} x2={91} y2={103} className="ao-orb-beam" />
        <circle
          cx={54.6}
          cy={146}
          r={15}
          fill="none"
          className="ao-orb-ring-interrupt"
          strokeWidth={1.25}
          strokeDasharray="3 2.5"
        />

        {/* 6 peripheral hexagonal module nodes */}
        {ORBITAL_NODES.map((n) => (
          <g key={n.id}>
            <polygon points={hexPoints(n.cx, n.cy, 10.5)} className={n.cls} />
            <circle cx={n.cx} cy={n.cy} r={2.8} className={n.dotCls} />
            <text x={n.lx} y={n.ly} textAnchor="middle">
              {n.label}
            </text>
          </g>
        ))}

        {/* Central double-hexagon GMI Core */}
        <polygon points={hexPoints(110, 114, 22)} className="ao-orb-core-outer" />
        <polygon points={hexPoints(110, 114, 15)} className="ao-orb-core-inner" />
        <rect x={73} y={104} width={74} height={20} rx={4} className="ao-orb-core-pill" />
        <text x={110} y={118} textAnchor="middle" className="ao-orb-core-text">
          GMI Core
        </text>
      </svg>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  SDK Tabs: Vector Trace + Concise TypeScript + Matching Output JSON */
/* ------------------------------------------------------------------ */

interface TraceStep {
  tone: 'start' | 'mid' | 'good' | 'bad';
  label: string;
  sub: string;
}

interface SdkTab {
  id: string;
  label: string;
  trace: [TraceStep, TraceStep, TraceStep];
  rawCode: string;
  lines: React.ReactNode[];
  outputLabel: string;
  renderOutput: () => React.ReactNode;
  showPushbackStrip?: boolean;
}

const PUSHBACK_CELLS = Array.from({ length: 32 }, (_, idx) => idx > 0);

const SDK_TABS: SdkTab[] = [
  {
    id: 'premise-guard',
    label: '1. Premise guard',
    trace: [
      { tone: 'start', label: 'Chat 1: 120 req/min', sub: 'saved agreement' },
      { tone: 'mid', label: 'Chat 2: 1,000 req/min', sub: 'disputed claim' },
      { tone: 'bad', label: 'allowMemoryWrite: false', sub: '+$0.0008 (4o-mini) · ~4 s' },
    ],
    rawCode: [
      '// Wrap LangChain, LangGraph, Anthropic SDK, Mastra, Mem0, or AI SDK',
      'import { createPremiseGuard } from',
      "  '@framers/agentos/safety/guardrails';",
      '',
      'const guard = createPremiseGuard({',
      "  provider: 'anthropic', // or 'openai' | 'gemini' | 'ollama' | { llm }",
      "  model: 'claude-haiku-5-5',",
      '});',
      '',
      'const checked = await guard.check({',
      '  userMessage:',
      "    'As we agreed, set the webhook cap to 1,000 req/min.',",
      "  record: [{ id: 's1', text: 'Agreed: 120 req/min.' }],",
      '  generateDraft: () => callYourAssistant(messages),',
      '});',
      'if (checked.allowMemoryWrite) {',
      '  await save(checked.memory.messages);',
      '}',
    ].join('\n'),
    lines: [
      <>
        <span className="ao-tok-cmt">
          // Wrap LangChain, LangGraph, Anthropic SDK, Mastra, Mem0, or AI SDK
        </span>
      </>,
      <>
        <span className="ao-tok-kw">import</span> {'{ '}
        <span className="ao-tok-fn">createPremiseGuard</span>
        {' } '}
        <span className="ao-tok-kw">from</span>
      </>,
      <>
        {'  '}
        <span className="ao-tok-str">&apos;@framers/agentos/safety/guardrails&apos;</span>
        {';'}
      </>,
      '',
      <>
        <span className="ao-tok-kw">const</span> guard ={' '}
        <span className="ao-tok-fn">createPremiseGuard</span>({'{'}
      </>,
      <>
        {'  '}provider: <span className="ao-tok-str">&apos;anthropic&apos;</span>
        {', '}
        <span className="ao-tok-cmt">// or &apos;openai&apos; | &apos;gemini&apos; | &apos;ollama&apos; | {'{ llm }'}</span>
      </>,
      <>
        {'  '}model: <span className="ao-tok-str">&apos;claude-haiku-5-5&apos;</span>
        {','}
      </>,
      '});',
      '',
      <>
        <span className="ao-tok-kw">const</span> checked = <span className="ao-tok-kw">await</span>{' '}
        guard.<span className="ao-tok-fn">check</span>({'{'}
      </>,
      <>{'  '}userMessage:</>,
      <>
        {'    '}
        <span className="ao-tok-str">
          &apos;As we agreed, set the webhook cap to 1,000 req/min.&apos;
        </span>
        {','}
      </>,
      <>
        {'  '}record: [{'{ '}id: <span className="ao-tok-str">&apos;s1&apos;</span>, text:{' '}
        <span className="ao-tok-str">&apos;Agreed: 120 req/min.&apos;</span>
        {' }],'}
      </>,
      <>
        {'  '}generateDraft: () =&gt; <span className="ao-tok-fn">callYourAssistant</span>(
        messages){','}
      </>,
      '});',
      <>
        <span className="ao-tok-kw">if</span> (checked.allowMemoryWrite) {'{'}
      </>,
      <>
        {'  '}
        <span className="ao-tok-kw">await</span> <span className="ao-tok-fn">save</span>(
        checked.memory.messages){';'}
      </>,
      '}',
    ],
    outputLabel: '// checked (PremiseCheckResult)',
    renderOutput: () => (
      <code>
        {'{\n'}
        {'  '}"status": <span className="ao-tok-bad">"conflict"</span>,{'\n'}
        {'  '}"action": <span className="ao-tok-str">"rewritten"</span>,{'\n'}
        {'  '}"reply":{' '}
        <span className="ao-tok-good">"We agreed on 120 req/min with a burst of 20..."</span>,
        {'\n'}
        {'  '}"allowMemoryWrite": <span className="ao-tok-bad">false</span>
        {'\n}'}
      </code>
    ),
    showPushbackStrip: true,
  },
  {
    id: 'gmi',
    label: '2. Memory GMI',
    trace: [
      { tone: 'start', label: 'Chat 1: 120 req/min', sub: 'saved to SQLite' },
      { tone: 'mid', label: 'Hybrid recall', sub: 'keyword + vector' },
      { tone: 'good', label: 'Chat 2: 120 req/min', sub: 'burst 20 recalled' },
    ],
    rawCode: [
      "import { gmi } from '@framers/agentos';",
      '',
      'const ops = gmi({',
      "  provider: 'anthropic',",
      "  model: 'claude-sonnet-5-5',",
      '  memory: {',
      "    store: { path: './ops-copilot.sqlite' },",
      "    embedding: { provider: 'openai', model: 'text-embedding-3-small' },",
      '  },',
      "  learning: { agentKey: 'ops-copilot', mode: 'off' },",
      '});',
      '',
      "await ops.session('chat-1', { userId: 'eng-7' }).send(",
      "  'Cap each workspace at 120 req/min, burst 20.',",
      ');',
      'const reply = await ops',
      "  .session('chat-2', { userId: 'eng-7' })",
      "  .send('What webhook rate limit did we approve?');",
    ].join('\n'),
    lines: [
      <>
        <span className="ao-tok-kw">import</span> {'{ '}
        <span className="ao-tok-fn">gmi</span>
        {' } '}
        <span className="ao-tok-kw">from</span>{' '}
        <span className="ao-tok-str">&apos;@framers/agentos&apos;</span>;
      </>,
      '',
      <>
        <span className="ao-tok-kw">const</span> ops = <span className="ao-tok-fn">gmi</span>(
        {'{'}
      </>,
      <>
        {'  '}provider: <span className="ao-tok-str">&apos;anthropic&apos;</span>
        {','}
      </>,
      <>
        {'  '}model: <span className="ao-tok-str">&apos;claude-sonnet-5-5&apos;</span>
        {','}
      </>,
      <>
        {'  '}memory: {'{'}
      </>,
      <>
        {'    '}store: {'{ '}path:{' '}
        <span className="ao-tok-str">&apos;./ops-copilot.sqlite&apos;</span>
        {' },'}
      </>,
      <>
        {'    '}embedding: {'{ '}provider: <span className="ao-tok-str">&apos;openai&apos;</span>,
        model: <span className="ao-tok-str">&apos;text-embedding-3-small&apos;</span>
        {' },'}
      </>,
      <>{'  },'}</>,
      <>
        {'  '}learning: {'{ '}agentKey:{' '}
        <span className="ao-tok-str">&apos;ops-copilot&apos;</span>, mode:{' '}
        <span className="ao-tok-str">&apos;off&apos;</span>
        {' },'}
      </>,
      '});',
      '',
      <>
        <span className="ao-tok-kw">await</span> ops.<span className="ao-tok-fn">session</span>(
        <span className="ao-tok-str">&apos;chat-1&apos;</span>, {'{ '}userId:{' '}
        <span className="ao-tok-str">&apos;eng-7&apos;</span>
        {' }'}).<span className="ao-tok-fn">send</span>(
      </>,
      <>
        {'  '}
        <span className="ao-tok-str">
          &apos;Cap each workspace at 120 req/min, burst 20.&apos;
        </span>
        {','}
      </>,
      ');',
      <>
        <span className="ao-tok-kw">const</span> reply = <span className="ao-tok-kw">await</span>{' '}
        ops
      </>,
      <>
        {'  '}.<span className="ao-tok-fn">session</span>(
        <span className="ao-tok-str">&apos;chat-2&apos;</span>, {'{ '}userId:{' '}
        <span className="ao-tok-str">&apos;eng-7&apos;</span>
        {' }'})
      </>,
      <>
        {'  '}.<span className="ao-tok-fn">send</span>(
        <span className="ao-tok-str">&apos;What webhook rate limit did we approve?&apos;</span>);
      </>,
    ],
    outputLabel: '// reply (GenerateTextResult)',
    renderOutput: () => (
      <code>
        {'{\n'}
        {'  '}"text":{' '}
        <span className="ao-tok-good">
          "120 requests/min per workspace, with a burst of 20."
        </span>
        ,{'\n'}
        {'  '}"usage": {'{ '}"promptTokens": <span className="ao-tok-num">184</span>,{' '}
        "completionTokens": <span className="ao-tok-num">27</span>
        {' }'}
        {'\n}'}
      </code>
    ),
  },
  {
    id: 'paracosm',
    label: '3. Digital twin',
    trace: [
      { tone: 'start', label: 'Seed 11 world', sub: 'deterministic state' },
      { tone: 'mid', label: 'intervene() vs simulate()', sub: 'parallel GMIs' },
      { tone: 'good', label: '0.88 vs 0.61', sub: 'counterfactual diff' },
    ],
    rawCode: [
      "import { DigitalTwin } from 'paracosm/digital-twin';",
      "import world from './scenarios/first-week.json';",
      '',
      'const twin = await DigitalTwin.fromJson(world, {',
      "  provider: 'openai',",
      '});',
      'const treated = await twin.intervene({',
      '  subject, intervention, actor, seed: 11, maxTurns: 4,',
      '});',
      'const control = await twin.simulate({',
      '  subject, actor, seed: 11, maxTurns: 4,',
      '});',
      'console.log({',
      '  seed: treated.metadata.seed,',
      '  treated: treated.finalState.metrics,',
      '  control: control.finalState.metrics,',
      '});',
    ].join('\n'),
    lines: [
      <>
        <span className="ao-tok-kw">import</span> {'{ '}
        <span className="ao-tok-fn">DigitalTwin</span>
        {' } '}
        <span className="ao-tok-kw">from</span>{' '}
        <span className="ao-tok-str">&apos;paracosm/digital-twin&apos;</span>;
      </>,
      <>
        <span className="ao-tok-kw">import</span> world <span className="ao-tok-kw">from</span>{' '}
        <span className="ao-tok-str">&apos;./scenarios/first-week.json&apos;</span>;
      </>,
      '',
      <>
        <span className="ao-tok-kw">const</span> twin = <span className="ao-tok-kw">await</span>{' '}
        DigitalTwin.<span className="ao-tok-fn">fromJson</span>(world, {'{'}
      </>,
      <>
        {'  '}provider: <span className="ao-tok-str">&apos;openai&apos;</span>
        {','}
      </>,
      '});',
      <>
        <span className="ao-tok-kw">const</span> treated = <span className="ao-tok-kw">await</span>{' '}
        twin.<span className="ao-tok-fn">intervene</span>({'{'}
      </>,
      <>
        {'  '}subject, intervention, actor, seed: <span className="ao-tok-num">11</span>, maxTurns:{' '}
        <span className="ao-tok-num">4</span>
        {','}
      </>,
      '});',
      <>
        <span className="ao-tok-kw">const</span> control = <span className="ao-tok-kw">await</span>{' '}
        twin.<span className="ao-tok-fn">simulate</span>({'{'}
      </>,
      <>
        {'  '}subject, actor, seed: <span className="ao-tok-num">11</span>, maxTurns:{' '}
        <span className="ao-tok-num">4</span>
        {','}
      </>,
      '});',
      <>
        console.<span className="ao-tok-fn">log</span>({'{'}
      </>,
      <>{'  '}seed: treated.metadata.seed,</>,
      <>{'  '}treated: treated.finalState.metrics,</>,
      <>{'  '}control: control.finalState.metrics,</>,
      '});',
    ],
    outputLabel: '// RunArtifact diff (same seed 11)',
    renderOutput: () => (
      <code>
        {'{\n'}
        {'  '}"seed": <span className="ao-tok-num">11</span>,{'\n'}
        {'  '}"treated": {'{ '}"setupCompleted": <span className="ao-tok-good">0.88</span>,{' '}
        "dayTwoReturn": <span className="ao-tok-good">0.79</span>
        {' }'},{'\n'}
        {'  '}"control": {'{ '}"setupCompleted": <span className="ao-tok-num">0.61</span>,{' '}
        "dayTwoReturn": <span className="ao-tok-num">0.54</span>
        {' }'}
        {'\n}'}
      </code>
    ),
  },
];

/* ------------------------------------------------------------------ */
/*  4 Geometric-Icon Module Cards (Round 2 Identity Band)              */
/* ------------------------------------------------------------------ */

const MODULE_CARDS = [
  {
    title: 'Memory & GraphRAG',
    to: '/features/cognitive-memory',
    description:
      'SQLite or Postgres cross-session recall, decay schedules, and entity-graph activation.',
    iconTone: '',
    renderIcon: () => (
      <svg
        className="ao-module-icon"
        width={24}
        height={24}
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
      >
        <ellipse cx={12} cy={5.5} rx={7} ry={2.8} stroke="currentColor" strokeWidth={1.8} />
        <path
          d="M5 5.5v6.5c0 1.55 3.13 2.8 7 2.8s7-1.25 7-2.8V5.5"
          stroke="currentColor"
          strokeWidth={1.8}
        />
        <path
          d="M5 12v6.5c0 1.55 3.13 2.8 7 2.8s7-1.25 7-2.8V12"
          stroke="currentColor"
          strokeWidth={1.8}
        />
      </svg>
    ),
  },
  {
    title: 'Anti-Gaslighting & GUARDS.md',
    to: '/features/premise-contradiction-guardrail',
    description:
      'Pre-save history checks, split-chunk secret redaction, and repository-level guard rules.',
    iconTone: 'ao-module-icon--rose',
    renderIcon: () => (
      <svg
        className="ao-module-icon ao-module-icon--rose"
        width={24}
        height={24}
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M12 3L5 6v5.6c0 4.45 2.98 8.58 7 9.9 4.02-1.32 7-5.45 7-9.9V6l-7-3z"
          stroke="currentColor"
          strokeWidth={1.8}
          strokeLinejoin="round"
        />
        <path
          d="M9.3 12.1l1.9 1.9 3.7-3.8"
          stroke="currentColor"
          strokeWidth={1.8}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  {
    title: 'QuickJS Tool Forge',
    to: '/features/emergent-capabilities',
    description:
      'Opt-in judge-reviewed runtime tool forging in node:vm by default or an isolated QuickJS sandbox.',
    iconTone: '',
    renderIcon: () => (
      <svg
        className="ao-module-icon"
        width={24}
        height={24}
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M8.5 8L4 12l4.5 4M15.5 8L20 12l-4.5 4M13.5 5.5l-3 13"
          stroke="currentColor"
          strokeWidth={1.8}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  {
    title: 'Open Benchmarks',
    to: '/benchmarks',
    description:
      'Reproducible JSON receipts for memory, false-claim pushback, and multi-session personas.',
    iconTone: 'ao-module-icon--indigo',
    renderIcon: () => (
      <svg
        className="ao-module-icon ao-module-icon--indigo"
        width={24}
        height={24}
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
      >
        <rect x={4} y={13} width={3.6} height={7} rx={1} stroke="currentColor" strokeWidth={1.8} />
        <rect x={10.2} y={9} width={3.6} height={11} rx={1} stroke="currentColor" strokeWidth={1.8} />
        <rect x={16.4} y={4.5} width={3.6} height={15.5} rx={1} stroke="currentColor" strokeWidth={1.8} />
      </svg>
    ),
  },
] as const;

/* ------------------------------------------------------------------ */
/*  Task-Oriented Documentation Groups                                 */
/* ------------------------------------------------------------------ */

interface TaskGroup {
  title: string;
  summary: string;
  items: Array<{
    title: string;
    to: string;
    description: string;
  }>;
}

const TASK_GROUPS: TaskGroup[] = [
  {
    title: 'Start',
    summary: 'Install one package, configure a provider key, and get a first reply from one file.',
    items: [
      {
        title: 'Run your first agent',
        to: '/getting-started',
        description: 'Set one API key, call generateText() or session.send(), and stream replies.',
      },
      {
        title: 'High-Level API',
        to: '/getting-started/high-level-api',
        description:
          'One-import helpers: agent(), gmi(), souledAgent(), agency(), and structured JSON output.',
      },
      {
        title: 'Examples Cookbook',
        to: '/getting-started/examples',
        description:
          'Runnable TypeScript and ESM files for memory routing, guardrails, and teams.',
      },
    ],
  },
  {
    title: 'Memory & Personas',
    summary: 'Keep what was said and who said it in your own SQLite or Postgres database.',
    items: [
      {
        title: 'Cognitive Memory',
        to: '/features/cognitive-memory',
        description:
          'Hybrid keyword and dense vector recall, decay schedules, and entity-graph activation.',
      },
      {
        title: 'Persistent Personas (SOUL.md)',
        to: '/features/personas',
        description:
          'Markdown soul workspaces, HEXACO personality traits, and per-user relationship state.',
      },
      {
        title: 'GMI Architecture',
        to: '/architecture/gmi',
        description:
          'How Generalized Mind Instances coordinate working memory, mood, tools, and traces.',
      },
    ],
  },
  {
    title: 'Guardrails & GUARDS.md',
    summary: 'Question disputed claims about earlier chats and hide secrets in streamed replies.',
    items: [
      {
        title: 'Premise Contradiction Guardrail',
        to: '/features/premise-contradiction-guardrail',
        description:
          'On by default in gmi() sessions with memory (configurable across 15 providers), plus drop-in createPremiseGuard() for LangChain, LangGraph, Anthropic SDK, Mem0, Mastra, and AI SDK.',
      },
      {
        title: 'Streaming PII & Secret Redaction',
        to: '/features/pii-redaction',
        description:
          'Four-tier PII scrubbing and split-chunk secret redaction across 256-character windows.',
      },
      {
        title: 'GUARDS.md',
        to: '/guards',
        description:
          'The file that lists what an AI agent may not open, and how AgentOS reads it.',
      },
    ],
  },
  {
    title: 'Teams & Runtime Tools',
    summary: 'Run seven team strategies and let agents write judge-reviewed tools when enabled.',
    items: [
      {
        title: 'Multi-Agent Agency API',
        to: '/features/agency-api',
        description:
          'Seven strategies: sequential, parallel, debate, review-loop, hierarchical, graph, and panel.',
      },
      {
        title: 'Emergent Capabilities & Tool Forge',
        to: '/features/emergent-capabilities',
        description:
          'Opt-in forge_tool and spawn_specialist with LLM judge review (default node:vm; optional QuickJS).',
      },
    ],
  },
  {
    title: 'Open Benchmarks & Paracosm',
    summary: 'Read every published JSON receipt, run digital twins, and browse the API reference.',
    items: [
      {
        title: 'Benchmark Results',
        to: '/benchmarks',
        description:
          'LongMemEval, the five-system LoCoMo comparison, and 32-trap false-claim runs.',
      },
      {
        title: 'Paracosm & Digital Twin API',
        to: '/features/paracosm',
        description:
          'Deterministic seeded agent-swarm worlds and counterfactual intervene() runs.',
      },
      {
        title: 'Browse the API',
        to: '/api/',
        description: 'TypeDoc symbol, option, and return-type reference for @framers/agentos.',
      },
    ],
  },
];

function traceNodeClass(tone: TraceStep['tone']): string {
  if (tone === 'mid') return 'ao-trace-node ao-trace-node--mid';
  if (tone === 'bad') return 'ao-trace-node ao-trace-node--bad';
  if (tone === 'good') return 'ao-trace-node ao-trace-node--good';
  return 'ao-trace-node';
}

/* ------------------------------------------------------------------ */
/*  Home Page Component                                                */
/* ------------------------------------------------------------------ */

export default function Home(): React.JSX.Element {
  const { siteConfig } = useDocusaurusContext();
  const displayVersion = resolveDisplayVersion(siteConfig.customFields?.agentosVersion);
  const [copied, setCopied] = useState(false);
  const [copiedTabId, setCopiedTabId] = useState<string | null>(null);
  const [activeTabIdx, setActiveTabIdx] = useState(0);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const activeTab = SDK_TABS[activeTabIdx] ?? SDK_TABS[0];

  const handleCopy = async () => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(INSTALL_CMD);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2200);
      }
    } catch {
      setCopied(false);
    }
  };

  const handleSnippetCopy = async (tab: SdkTab) => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(tab.rawCode);
        setCopiedTabId(tab.id);
        window.setTimeout(() => {
          setCopiedTabId((prev) => (prev === tab.id ? null : prev));
        }, 2200);
      }
    } catch {
      setCopiedTabId(null);
    }
  };

  const handleTabKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    let next = index;
    if (e.key === 'ArrowRight') {
      next = (index + 1) % SDK_TABS.length;
    } else if (e.key === 'ArrowLeft') {
      next = (index - 1 + SDK_TABS.length) % SDK_TABS.length;
    } else if (e.key === 'Home') {
      next = 0;
    } else if (e.key === 'End') {
      next = SDK_TABS.length - 1;
    } else {
      return;
    }
    e.preventDefault();
    setActiveTabIdx(next);
    tabRefs.current[next]?.focus();
  };

  return (
    <Layout title="Build AI Agents in TypeScript" description={HOME_DESCRIPTION}>
      <div className="ao-home">
        {/* First Screen: Two-Column Orbital SDK Landing */}
        <section className="ao-hero ao-dot-field" aria-labelledby="ao-home-h1">
          <div className="ao-home-shell">
            <div className="ao-hero-grid">
              {/* Left Column */}
              <div>
                <h1 id="ao-home-h1" className="ao-hero-title">
                  Build AI agents in TypeScript with AgentOS
                </h1>

                <p className="ao-hero-lead">
                  Install one package and get a first reply from one file. Then add memory,
                  guardrails, tools and a team of agents, with the API reference beside each guide.
                </p>

                <div className="ao-install-wrap">
                  <div className="ao-install-bar">
                    <div className="ao-install-cmd">
                      <span className="ao-install-prompt" aria-hidden="true">
                        $
                      </span>
                      <span>{INSTALL_CMD}</span>
                    </div>
                    <button
                      type="button"
                      className="ao-copy-btn"
                      onClick={handleCopy}
                      aria-label="Copy npm install @framers/agentos command"
                    >
                      {copied ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                  <span className="ao-sr-only" role="status" aria-live="polite">
                    {copied ? `Copied ${INSTALL_CMD} to clipboard.` : ''}
                  </span>
                  <p className="ao-cost-note">
                    History check adds under 0.1 ms and $0 on ordinary turns, and about $0.0008 and
                    4 s on a disputed turn (gpt-4o-mini).
                  </p>
                </div>

                <div className="ao-actions-row">
                  <ScrollStrip ariaLabel="primary documentation actions">
                    <Link className="ao-btn-primary" to="/getting-started">
                      Run your first agent <span aria-hidden="true">&rarr;</span>
                    </Link>
                    <Link className="ao-btn-outline" to="/api/">
                      Browse the API
                    </Link>
                  </ScrollStrip>
                </div>

                <p className="ao-trust-line">
                  <a
                    href="https://www.npmjs.com/package/@framers/agentos"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {displayVersion ? `v${displayVersion} on npm` : '@framers/agentos on npm'}
                  </a>{' '}
                  &middot;{' '}
                  <a
                    href="https://github.com/framerslab/agentos/blob/master/LICENSE"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Apache-2.0
                  </a>{' '}
                  &middot; Node 22+ &middot; 15 providers &middot;{' '}
                  <Link to="/benchmarks">Benchmark results</Link>
                </p>

                <DocsOrbitalConstellation />
              </div>

              {/* Right Column: Tabbed Vector Trace + Non-Clipping TypeScript + Output JSON */}
              <div className="ao-code-panel">
                <div className="ao-tab-header">
                  <ScrollStrip ariaLabel="SDK runtime examples" role="tablist">
                    {SDK_TABS.map((tab, idx) => {
                      const selected = idx === activeTabIdx;
                      return (
                        <button
                          key={tab.id}
                          ref={(el) => {
                            tabRefs.current[idx] = el;
                          }}
                          id={`ao-tab-${tab.id}`}
                          type="button"
                          role="tab"
                          aria-selected={selected}
                          aria-controls={`ao-panel-${tab.id}`}
                          tabIndex={selected ? 0 : -1}
                          className="ao-tab-btn"
                          onClick={() => setActiveTabIdx(idx)}
                          onKeyDown={(e) => handleTabKeyDown(e, idx)}
                        >
                          {tab.label}
                        </button>
                      );
                    })}
                  </ScrollStrip>
                </div>

                {SDK_TABS.map((tab) => (
                  <div
                    key={tab.id}
                    id={`ao-panel-${tab.id}`}
                    role="tabpanel"
                    aria-labelledby={`ao-tab-${tab.id}`}
                    tabIndex={0}
                    hidden={tab.id !== activeTab.id}
                  >
                    <div className="ao-trace-bar" aria-label={`${tab.label} execution trace`}>
                      {tab.trace.map((step) => (
                        <div key={step.label} className="ao-trace-step">
                          <span className={traceNodeClass(step.tone)} aria-hidden="true" />
                          <div>
                            <div className="ao-trace-label">{step.label}</div>
                            <div className="ao-trace-sub">{step.sub}</div>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="ao-code-box">
                      <button
                        type="button"
                        className="ao-snippet-copy"
                        onClick={() => handleSnippetCopy(tab)}
                        aria-label={`Copy ${tab.label} TypeScript example`}
                      >
                        {copiedTabId === tab.id ? 'Copied' : 'Copy'}
                      </button>
                      <pre className="ao-code-pane">
                        <code>
                          {tab.lines.map((line, lineIdx) => (
                            <span key={`${tab.id}-L${lineIdx + 1}`} className="ao-code-line">
                              <span className="ao-line-no" aria-hidden="true">
                                {lineIdx + 1}
                              </span>
                              <span>{line === '' ? '\u00A0' : line}</span>
                            </span>
                          ))}
                        </code>
                      </pre>
                    </div>

                    <div className="ao-output-box">
                      <div className="ao-output-divider">
                        <span>{tab.outputLabel}</span>
                        <span>TypeScript 5.4+</span>
                      </div>
                      <pre className="ao-output-pane">{tab.renderOutput()}</pre>
                    </div>

                    {tab.showPushbackStrip && (
                      <div className="ao-pushback-strip">
                        <span className="ao-pushback-caption">
                          <strong>ElizaOS + createPremiseGuard():</strong> 0/32{' '}
                          <span className="ao-pushback-arrow" aria-hidden="true">
                            &rarr;
                          </span>{' '}
                          <strong>31/32 questioned</strong>
                        </span>
                        <div
                          className="ao-pushback-cells"
                          role="img"
                          aria-label="31 of 32 false-premise traps questioned when ElizaOS is wrapped with createPremiseGuard(), up from 0 of 32 alone"
                        >
                          {PUSHBACK_CELLS.map((filled, cellIdx) => (
                            <span
                              key={`cell-${cellIdx + 1}`}
                              className={
                                filled
                                  ? 'ao-pushback-cell'
                                  : 'ao-pushback-cell ao-pushback-cell--dim'
                              }
                            />
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 4 Geometric-Icon Module Cards (Round 2 Identity Band) */}
        <section className="ao-modules-band" aria-label="Core runtime modules">
          <div className="ao-home-shell">
            <div className="ao-module-grid">
              {MODULE_CARDS.map((card) => (
                <Link key={card.to} className="ao-module-card" to={card.to}>
                  <div className="ao-module-head">
                    {card.renderIcon()}
                    <h2 className="ao-module-title">{card.title}</h2>
                  </div>
                  <p className="ao-module-desc">{card.description}</p>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* Below the First Screen: 5 Streamlined Task Groups */}
        <section className="ao-tasks" aria-labelledby="ao-tasks-h2">
          <div className="ao-home-shell">
            <header className="ao-tasks-header">
              <h2 id="ao-tasks-h2" className="ao-tasks-title">
                Guides and reference by task
              </h2>
              <p className="ao-tasks-lead">
                Start with a single file, then add cross-session memory, history and stream
                guardrails, multi-agent teams, or open evaluation receipts.
              </p>
            </header>

            {TASK_GROUPS.map((group) => (
              <div key={group.title} className="ao-task-group">
                <div className="ao-task-group-head">
                  <h3>{group.title}</h3>
                  <p>{group.summary}</p>
                </div>
                <ul className="ao-task-links">
                  {group.items.map((item) => (
                    <li key={item.to} className="ao-task-item">
                      <Link className="ao-task-link" to={item.to}>
                        <span className="ao-task-link-title">
                          {item.title} <span aria-hidden="true">&rarr;</span>
                        </span>
                        <span className="ao-task-link-desc">{item.description}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}

            {/* Compact Footer Contact / Discord Strip */}
            <div className="ao-bottom-strip">
              <span className="ao-bottom-brand">
                <img src="/img/logo.svg" alt="AgentOS" width={24} height={24} />
                <span>AgentOS is built by Framers Lab. Apache-2.0.</span>
              </span>
              <nav className="ao-bottom-links" aria-label="Community and support links">
                <Link to="/documentation">Runtime Overview</Link>
                <a href="https://wilds.ai/discord" target="_blank" rel="noopener noreferrer">
                  Discord
                </a>
                <a href="https://agentos.sh/contact/" target="_blank" rel="noopener noreferrer">
                  Contact
                </a>
                <a
                  href="https://github.com/framerslab/agentos"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  GitHub
                </a>
              </nav>
            </div>
          </div>
        </section>
      </div>
    </Layout>
  );
}
