---
title: "Persona Continuity & Sizing"
sidebar_position: 1.3
displayed_sidebar: guideSidebar
description: Multi-session persona paraphrase recall benchmarks and 3-tier monthly GMI production budget sizing recipes (~$10/mo Indie, $100-$200/mo Studio, $500+/mo Deep Autonomous).
keywords:
  - persistent ai persona benchmark
  - gmi production sizing
  - souledagent cost
  - paraphrase recall gap
  - hexaco persona memory
---

Stateful AI personas—companions, tutors, support specialists, and simulation cast members—fail in production when users refer back to earlier conversations in different words or when unbounded tool loops blow through monthly token budgets.

This page covers our multi-session persona recall measurements and the three-tier production sizing recipes for [`souledAgent()`](/features/personas) and [`gmi()`](/architecture/gmi).

## Multi-Session Persona Paraphrase Gap

Lexical keyword search (`FTS5`) works when a user repeats the exact nouns from an earlier session, but breaks down as soon as they paraphrase. Across multi-session persona recall benchmarks, Keyword FTS5 drops **`56.2` points** from `100.0%` lexical accuracy to **`43.8%`** on paraphrased callbacks, whereas Dense & Hybrid GMI memory holds **`97.9%–100.0%`**:

![The Paraphrase Recall Gap on multi-session personas: both Keyword FTS5 and Dense GMI reach 100% lexical recall, but on paraphrased queries Keyword FTS5 falls to 43.8% (a 56.2-point drop) while Dense GMI maintains 97.9% to 100% recall.](/img/evals/persona-paraphrase-gap.svg)

| Retrieval Mode on Multi-Session Personas | Exact Lexical Callbacks | Paraphrased Callbacks | Drop Under Paraphrase | Overall Multi-Session Recall |
| --- | ---: | ---: | ---: | ---: |
| Plain `agent()` + Keyword FTS5 | `100.0%` | `43.8%` | `-56.2` points | `62.5%` |
| **AgentOS Dense / Hybrid GMI** | **`100.0%`** | **`97.9%–100.0%`** | **`0.0` to `-2.1` points** | **`96.9%–99.0%`** |

For the full multi-leg controlled comparison between `gmi()` and `agent()`, see **[GMI versus `agent()` Study](/benchmarks/gmi-vs-agent)**, and for false-premise resistance on these same 16 personas, see **[Anti-Gaslighting & Selectivity](/benchmarks/anti-gaslighting)**.

## Production Sizing Ladder: Choosing the Right GMI Budget

Runaway production agent bills come from **unbounded multi-step tool loops** (`maxSteps > 1`), not from GMI cognitive memory (`+$0.0006–$0.0014` per 16-turn conversation; `< 50 ms` live local retrieval; `$0` and `< 0.1 ms` guardrail overhead on normal turns). Pick the tier that matches your monthly spend envelope:

| Tier | Monthly LLM & Embedding API Spend | Typical Workloads | Cognition & Memory | Tool Loop (`maxSteps`) | Guardrails & Budget Enforcement |
| --- | --- | --- | --- | --- | --- |
| **1. Indie / Always-On Multi-Agent** | `~$10/mo` | Live cast / NPC pools, scheduled feeds, lightweight assistants | `souledAgent({ cognition: 'light' })` + structured SQL timeline | `maxSteps: 1` (single-pass turns, zero tool loops) | `PremiseContradictionGuardrail` (`premiseGuard: {}`) + calendar-day `SpendBudget` (`CostGuard`, resets at local midnight) |
| **2. Studio / Flagship** | `$100–$200/mo` | Support desks, companion studios, interactive tutoring | `cognition: 'full'` + dense & hybrid cognitive memory (`memory.embedding` + `graphActivation: true`) | `maxSteps: 1–3` + optional tiered `router` (`IModelRouter`, fast default + frontier peaks) | Default-ON `PremiseContradictionGuardrail` + calendar-day `SpendBudget` (`CostGuard`, resets at local midnight) |
| **3. Deep Autonomous** | `$500+/mo` | Autonomous research & multi-step execution agents | `cognition: 'full'` on frontier models | `maxSteps: 6+` with explicit `tools` | Default-ON `PremiseContradictionGuardrail` + per-turn child `SpendBudget` (`parent: dailyBudget`) |

### Tier 1: Indie / Always-On Multi-Agent (`~$10/mo`)

```typescript
import { souledAgent, SpendBudget, CostGuard } from '@framers/agentos';

const dailyGuard = new CostGuard({
  maxDailyCostUsd: 0.35,                  // ~$10/mo calendar-day cap (resets at local midnight)
  maxSingleOperationCostUsd: 0.05,
});

const poolBudget = new SpendBudget({
  maxCostUSD: Number.POSITIVE_INFINITY,   // CostGuard enforces maxDailyCostUsd across days
  guard: dailyGuard,
  budgetId: 'live-cast-pool',
  onLimitReached: 'throw',
});

const castMember = await souledAgent({
  soul: './agents/live-cast-host',
  provider: 'openai',
  model: 'gpt-4o-mini',
  cognition: 'light',
  maxSteps: 1,
  maxTokens: 512,
  premiseGuard: {},
  budget: poolBudget,
});

const session = castMember.session('channel-main', { userId: 'viewer-42' });
const reply = await session.send('Recap what changed over the last hour.');
console.log(reply.text);

await castMember.close();
```

### Tier 2: Studio / Flagship (`$100–$200/mo`)

```typescript
import { souledAgent, SpendBudget, CostGuard, type IModelRouter } from '@framers/agentos';

const studioGuard = new CostGuard({
  maxDailyCostUsd: 6.0,                   // ~$180/mo calendar-day cap (resets at local midnight)
  maxSingleOperationCostUsd: 0.25,
});

const studioBudget = new SpendBudget({
  maxCostUSD: Number.POSITIVE_INFINITY,
  guard: studioGuard,
  budgetId: 'studio-flagship',
  onLimitReached: 'throw',
});

// Optional: supply your own IModelRouter implementation here to escalate complex
// or high-stakes turns from `model` ('gpt-4o-mini') to a frontier model.
const tieredRouter: IModelRouter | undefined = undefined;

const companion = await souledAgent({
  soul: './agents/studio-companion',
  provider: 'openai',
  model: 'gpt-4o-mini',
  ...(tieredRouter ? { router: tieredRouter } : {}),
  cognition: 'full',
  memory: {
    embedding: { provider: 'openai', model: 'text-embedding-3-small' },
    graphActivation: true,
  },
  maxSteps: 2,
  maxTokens: 1024,
  // PremiseContradictionGuardrail is enabled by default on cognitive-memory GMI sessions.
  budget: studioBudget,
});

const session = companion.session('desk-7', { userId: 'member-108' });
const reply = await session.send('Continue our architecture review from yesterday.');
console.log(reply.text);

await companion.close();
```

> **Embedding spend note:** `SpendBudget` tracks LLM completion and guardrail verifier calls; cognitive-memory embedding calls (`memory.embedding`) are billed separately on your embedding provider account.

### Tier 3: Deep Autonomous (`$500+/mo`)

```typescript
import { gmi, SpendBudget, CostGuard } from '@framers/agentos';

const dailyGuard = new CostGuard({
  maxDailyCostUsd: 20.0,                  // ~$600/mo calendar-day cap (resets at local midnight)
  maxSingleOperationCostUsd: 2.0,
});

const dailyBudget = new SpendBudget({
  maxCostUSD: Number.POSITIVE_INFINITY,
  guard: dailyGuard,
  budgetId: 'autonomous-research',
  onLimitReached: 'throw',
});

const researcher = gmi({
  provider: 'anthropic',
  model: 'claude-sonnet-4-6',
  instructions: 'Investigate the user query thoroughly using available tools and cite every source.',
  cognition: 'full',
  memory: {
    embedding: { provider: 'openai', model: 'text-embedding-3-small' },
    graphActivation: true,
  },
  tools: {
    fetchReleaseMetrics: {
      description: 'Fetch p50 and p95 latency metrics for a release tag.',
      parameters: {
        type: 'object',
        properties: { release: { type: 'string' } },
        required: ['release'],
      },
      execute: async ({ release }: { release: string }) => ({
        release,
        // Sample stub values — replace with your telemetry or APM query:
        sample: true,
        p50Ms: 142,
        p95Ms: 410,
      }),
    },
  },
  maxSteps: 8,
  maxTokens: 4096,
  // PremiseContradictionGuardrail is enabled by default on cognitive-memory gmi() sessions.
  budget: dailyBudget,
});

const session = researcher.session('brief-2026-q4', { userId: 'analyst-9' });

// Per-turn child budget draws from dailyBudget and caps any single autonomous turn at $0.75.
const turnBudget = new SpendBudget({
  maxCostUSD: 0.75,
  parent: dailyBudget,
  onLimitReached: 'throw',
});

const report = await session.send(
  'Compare quarterly latency regressions across the last three releases and summarize root causes.',
  { budget: turnBudget },
);
console.log(report.text);

await researcher.close();
```

See [Defining & Loading Personas](/features/personas), [Soul Files & Markdown Memory Wiki](/features/soul-files), and [Generalized Mind Instances (GMI)](/architecture/gmi) for full persona configuration options.

## Result Receipts & Harness Source

- [`dense-rag-vs-guarded-gmi.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/dense-rag-vs-guarded-gmi.json) — 4-arm 16-turn multi-session retrieval ladder (`Plain agent()`, `Keyword FTS5`, `Dense Vector RAG`, `Guarded GMI`) receipt with lexical vs. paraphrased recall and per-conversation USD cost
- [`persona-anti-gaslighting-ablation.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/persona-anti-gaslighting-ablation.json) — 16-persona (`256` live turns, `96` recall probes, `32` false-premise traps) dual blind-judge recall, persona-fidelity, and anti-gaslighting receipt
- [`src/benchmarks/persona/`](https://github.com/framerslab/agentos-bench/tree/master/src/benchmarks/persona) — Multi-session persona recall and guardrail benchmark harness source in `framerslab/agentos-bench`
- [`results/2026-12/README.md`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/README.md) — December 2026 receipts index and CLI reproduction commands
