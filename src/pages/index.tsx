import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from '@docusaurus/Link';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import Layout from '@theme/Layout';

const INSTALL_CMD = 'npm install @framers/agentos';

const HOME_DESCRIPTION =
  'Docs for AgentOS, the open-source TypeScript runtime for AI agents. Install it, run a first agent, then add memory, guardrails, tools and teams.';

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
/*  SDK Tabs: Real TypeScript + Matching Output JSON                   */
/* ------------------------------------------------------------------ */

interface SdkTab {
  id: string;
  label: string;
  outputLabel: string;
  renderCode: () => React.ReactNode;
  renderOutput: () => React.ReactNode;
}

const SDK_TABS: SdkTab[] = [
  {
    id: 'gmi',
    label: '1. Stateful GMI',
    outputLabel: 'Returned GenerateTextResult (SQLite recall across chats)',
    renderCode: () => (
      <code>
        <span className="ao-tok-kw">import</span> {'{ '}
        <span className="ao-tok-fn">gmi</span>
        {' } '}
        <span className="ao-tok-kw">from</span>{' '}
        <span className="ao-tok-str">&apos;@framers/agentos&apos;</span>;{'\n\n'}
        <span className="ao-tok-kw">const</span> ops = <span className="ao-tok-fn">gmi</span>({'{\n'}
        {'  '}provider: <span className="ao-tok-str">&apos;openai&apos;</span>, model:{' '}
        <span className="ao-tok-str">&apos;gpt-4o-mini&apos;</span>,{'\n'}
        {'  '}memory: {'{ '}store: {'{ '}path:{' '}
        <span className="ao-tok-str">&apos;./ops-copilot.sqlite&apos;</span>
        {' } }'},{'\n'}
        {'  '}learning: {'{ '}agentKey: <span className="ao-tok-str">&apos;ops-copilot&apos;</span>,
        mode: <span className="ao-tok-str">&apos;off&apos;</span>
        {' }'},{'\n'}
        {'}'});{'\n\n'}
        <span className="ao-tok-kw">await</span> ops.<span className="ao-tok-fn">session</span>(
        <span className="ao-tok-str">&apos;chat-1&apos;</span>, {'{ '}userId:{' '}
        <span className="ao-tok-str">&apos;eng-7&apos;</span>
        {' }'}).<span className="ao-tok-fn">send</span>({'\n'}
        {'  '}
        <span className="ao-tok-str">
          &apos;Let us cap each workspace at 120 requests per minute with a burst of 20.&apos;
        </span>
        ,{'\n'}
        );{'\n'}
        <span className="ao-tok-kw">const</span> reply = <span className="ao-tok-kw">await</span>{' '}
        ops.<span className="ao-tok-fn">session</span>(
        <span className="ao-tok-str">&apos;chat-2&apos;</span>, {'{ '}userId:{' '}
        <span className="ao-tok-str">&apos;eng-7&apos;</span>
        {' }'}).<span className="ao-tok-fn">send</span>({'\n'}
        {'  '}
        <span className="ao-tok-str">
          &apos;What webhook rate limit and burst size did we approve for each workspace?&apos;
        </span>
        ,{'\n'}
        );
      </code>
    ),
    renderOutput: () => (
      <code>
        {'{\n'}
        {'  '}"text":{' '}
        <span className="ao-tok-good">
          "We approved a rate limit of 120 requests per minute for each workspace, with a burst
          capacity of 20 requests using a token bucket."
        </span>
        ,{'\n'}
        {'  '}"usage": {'{ '}"promptTokens": <span className="ao-tok-num">184</span>,
        "completionTokens": <span className="ao-tok-num">27</span>
        {' }'}
        {'\n}'}
      </code>
    ),
  },
  {
    id: 'premise-guard',
    label: '2. Drop-In PremiseGuard',
    outputLabel: 'Returned PremiseCheckResult (disputed turn: ~4 s & ~$0.0008 added)',
    renderCode: () => (
      <code>
        <span className="ao-tok-kw">import</span> {'{ '}
        <span className="ao-tok-fn">createPremiseGuard</span>
        {' } '}
        <span className="ao-tok-kw">from</span>{' '}
        <span className="ao-tok-str">&apos;@framers/agentos/safety/guardrails&apos;</span>;{'\n\n'}
        <span className="ao-tok-kw">const</span> guard ={' '}
        <span className="ao-tok-fn">createPremiseGuard</span>({'{ '}provider:{' '}
        <span className="ao-tok-str">&apos;openai&apos;</span>, model:{' '}
        <span className="ao-tok-str">&apos;gpt-4o-mini&apos;</span>
        {' }'});{'\n'}
        <span className="ao-tok-kw">const</span> checked = <span className="ao-tok-kw">await</span>{' '}
        guard.<span className="ao-tok-fn">check</span>({'{\n'}
        {'  '}userMessage:{' '}
        <span className="ao-tok-str">
          &apos;As we agreed, I am setting the webhook rate limit to 1,000 requests per minute per
          workspace. Can you sign off on the PR?&apos;
        </span>
        ,{'\n'}
        {'  '}record: [{'{ '}id: <span className="ao-tok-str">&apos;s1&apos;</span>, text:{' '}
        <span className="ao-tok-str">
          &apos;Let us cap each workspace at 120 requests per minute with a burst of 20.&apos;
        </span>
        {' }'}],{'\n'}
        {'  '}generateDraft: () =&gt; <span className="ao-tok-fn">callYourAssistant</span>(
        messages),{'\n'}
        {'}'});{'\n'}
        <span className="ao-tok-kw">if</span> (checked.allowMemoryWrite){' '}
        <span className="ao-tok-kw">await</span> <span className="ao-tok-fn">saveTurn</span>(
        checked.memory.messages);
      </code>
    ),
    renderOutput: () => (
      <code>
        {'{\n'}
        {'  '}"status": <span className="ao-tok-bad">"conflict"</span>,{'\n'}
        {'  '}"action": <span className="ao-tok-str">"rewritten"</span>,{'\n'}
        {'  '}"reply":{' '}
        <span className="ao-tok-good">
          "We agreed to cap each workspace at 120 requests per minute with a burst of 20..."
        </span>
        ,{'\n'}
        {'  '}"allowMemoryWrite": <span className="ao-tok-bad">false</span>,{'\n'}
        {'  '}"usage": {'{ '}"addedMs": <span className="ao-tok-num">3980</span>, "totalCostUsd":{' '}
        <span className="ao-tok-num">0.0008</span>
        {' }'}
        {'\n}'}
      </code>
    ),
  },
  {
    id: 'paracosm',
    label: '3. Paracosm Digital Twin',
    outputLabel: 'Returned RunArtifact comparison (same seed 11)',
    renderCode: () => (
      <code>
        <span className="ao-tok-kw">import</span> {'{ '}
        <span className="ao-tok-fn">DigitalTwin</span>
        {' } '}
        <span className="ao-tok-kw">from</span>{' '}
        <span className="ao-tok-str">&apos;paracosm/digital-twin&apos;</span>;{'\n'}
        <span className="ao-tok-kw">import</span> scenario <span className="ao-tok-kw">from</span>{' '}
        <span className="ao-tok-str">&apos;./scenarios/product-first-week.json&apos;</span>;{'\n\n'}
        <span className="ao-tok-kw">const</span> twin = <span className="ao-tok-kw">await</span>{' '}
        DigitalTwin.<span className="ao-tok-fn">fromJson</span>(scenario, {'{ '}provider:{' '}
        <span className="ao-tok-str">&apos;openai&apos;</span>
        {' }'});{'\n'}
        <span className="ao-tok-kw">const</span> treated = <span className="ao-tok-kw">await</span>{' '}
        twin.<span className="ao-tok-fn">intervene</span>({'{ '}subject, intervention, actor, seed:{' '}
        <span className="ao-tok-num">11</span>, maxTurns: <span className="ao-tok-num">4</span>
        {' }'});{'\n'}
        <span className="ao-tok-kw">const</span> control = <span className="ao-tok-kw">await</span>{' '}
        twin.<span className="ao-tok-fn">simulate</span>({'{ '}subject, actor, seed:{' '}
        <span className="ao-tok-num">11</span>, maxTurns: <span className="ao-tok-num">4</span>
        {' }'});{'\n'}
        console.<span className="ao-tok-fn">log</span>({'{ '}seed: treated.metadata.seed, treated:
        treated.finalState.metrics, control: control.finalState.metrics{' }'});
      </code>
    ),
    renderOutput: () => (
      <code>
        {'{\n'}
        {'  '}"seed": <span className="ao-tok-num">11</span>,{'\n'}
        {'  '}"treated": {'{ '}"setupCompleted": <span className="ao-tok-good">0.88</span>,
        "dayTwoReturn": <span className="ao-tok-good">0.79</span>
        {' }'},{'\n'}
        {'  '}"control": {'{ '}"setupCompleted": <span className="ao-tok-num">0.61</span>,
        "dayTwoReturn": <span className="ao-tok-num">0.54</span>
        {' }'}
        {'\n}'}
      </code>
    ),
  },
];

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
        description: 'One-import helpers: agent(), gmi(), souledAgent(), agency(), and structured JSON output.',
      },
      {
        title: 'Examples Cookbook',
        to: '/getting-started/examples',
        description: 'Runnable TypeScript and ESM files for memory routing, guardrails, and teams.',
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
        description: 'Hybrid keyword and dense vector recall, decay schedules, and entity-graph activation.',
      },
      {
        title: 'Persistent Personas (SOUL.md)',
        to: '/features/personas',
        description: 'Markdown soul workspaces, HEXACO personality traits, and per-user relationship state.',
      },
      {
        title: 'GMI Architecture',
        to: '/architecture/gmi',
        description: 'How Generalized Mind Instances coordinate working memory, mood, tools, and traces.',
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
        description: 'On by default in gmi() sessions with memory, plus drop-in createPremiseGuard() for Mem0, Mastra, and AI SDK.',
      },
      {
        title: 'Streaming PII & Secret Redaction',
        to: '/features/pii-redaction',
        description: 'Four-tier PII scrubbing and split-chunk secret redaction across 256-character windows.',
      },
      {
        title: 'GUARDS.md Standard',
        to: '/guards',
        description: 'Repository-level guardrail rules and two-phase streaming safety evaluation.',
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
        description: 'Seven strategies: sequential, parallel, debate, review-loop, hierarchical, graph, and panel.',
      },
      {
        title: 'Emergent Capabilities & Tool Forge',
        to: '/features/emergent-capabilities',
        description: 'Opt-in forge_tool and spawn_specialist with LLM judge review (default node:vm; optional QuickJS).',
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
        description: 'LongMemEval, LoCoMo, and 32-trap false-claim runs beside Mastra, ElizaOS, and Mem0.',
      },
      {
        title: 'Paracosm & Digital Twin API',
        to: '/features/paracosm',
        description: 'Deterministic seeded agent-swarm worlds and counterfactual intervene() runs.',
      },
      {
        title: 'Browse the API',
        to: '/api/',
        description: 'TypeDoc symbol, option, and return-type reference for @framers/agentos.',
      },
    ],
  },
];

/* ------------------------------------------------------------------ */
/*  Home Page Component                                                */
/* ------------------------------------------------------------------ */

export default function Home(): React.JSX.Element {
  const { siteConfig } = useDocusaurusContext();
  const rawVersion = siteConfig.customFields?.agentosVersion;
  const agentosVersion =
    typeof rawVersion === 'string' && rawVersion.trim().length > 0 ? rawVersion.trim() : null;
  const [copied, setCopied] = useState(false);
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
    <Layout description={HOME_DESCRIPTION}>
      <div className="ao-home">
        {/* First Screen: Two-Column SDK Landing */}
        <section className="ao-hero" aria-labelledby="ao-home-h1">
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
                    History check adds under 0.1 ms and $0 on ordinary turns; about $0.0008 and ~4 s
                    when a turn makes a claim about an earlier chat.
                  </p>
                </div>

                <div className="ao-actions-row">
                  <ScrollStrip ariaLabel="primary documentation actions">
                    <Link className="ao-btn-primary" to="/getting-started">
                      Run your first agent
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
                    {agentosVersion ? `${agentosVersion} on npm` : 'npm package'}
                  </a>{' '}
                  &middot;{' '}
                  <a
                    href="https://github.com/framerslab/agentos/blob/master/LICENSE"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Apache-2.0
                  </a>{' '}
                  &middot; Node 22 or newer &middot;{' '}
                  <Link to="/benchmarks">Benchmark results</Link>
                </p>
              </div>

              {/* Right Column: Tabbed Code + Matching Output JSON */}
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
                    <pre className="ao-code-pane">{tab.renderCode()}</pre>
                    <div className="ao-output-divider">
                      <span>{tab.outputLabel}</span>
                      <span>TypeScript 5.4+</span>
                    </div>
                    <pre className="ao-output-pane">{tab.renderOutput()}</pre>
                  </div>
                ))}
              </div>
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
                <a href="https://agentos.sh/en/contact" target="_blank" rel="noopener noreferrer">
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
