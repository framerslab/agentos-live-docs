---
title: "AI Persona Memory Benchmark and GMI Cost Sizing"
sidebar_label: "Persona Continuity & Sizing"
sidebar_position: 1.3
displayed_sidebar: "guideSidebar"
description: "Can an AI persona recall a fact when the question is fully reworded? Keyword search found 43.8%, GMI memory 90.6% to 96.9%. With three monthly cost tiers."
keywords:
  - persistent ai persona benchmark
  - gmi production sizing
  - souledagent cost
  - paraphrase recall gap
  - hexaco persona memory
---

People often reword what they said before. Someone tells a persona in one chat that they adopted a retired greyhound, and in the next chat asks how the new rescue pet handles loud family dinners. The two messages share no content word. On fully reworded questions across `16` personas on `gpt-4o-mini`, keyword search recalled `43.8%` and AgentOS memory recalled `90.6%` to `96.9%`. ElizaOS and Mastra scored in the same range as AgentOS; the [benchmarks overview](/benchmarks) lists their counts.

[Open-Source Persona Suite (`src/benchmarks/persona/`)](https://github.com/framerslab/agentos-bench/tree/master/src/benchmarks/persona) · [Public Two-Card Fixture (`personaFixture.ts`)](https://github.com/framerslab/agentos-bench/blob/master/tests/helpers/personaFixture.ts) · [Engineering Guide (`agentos.sh`)](https://agentos.sh/blog/ai-persona-continuity-paraphrase-recall-benchmark/) · [Research Study (`frame.dev`)](https://frame.dev/blog/evaluating-multi-session-ai-persona-continuity)

Each run evaluates `16` persistent personas across two 8-turn sessions with the short-term context cleared between them, then scores `96` recall questions. We publish the Apache-2.0 runner and a two-card sample fixture on GitHub while keeping the `16` evaluated persona cards private off GitHub to prevent prompt tuning and training contamination.

<details>
<summary>How this was measured (intervals, judges, and JSON receipts)</summary>

- **Protocol & zero-overlap verification:** Each system runs `256` live turns (`16` personas × two 8-turn sessions) plus `96` scored recall probes (`32` lexical callbacks, `32` zero-overlap paraphrases, and `32` persona-fact questions). Before any model call runs, an automated check (`pnpm bench persona check`) strips common stop words and target answer phrases to confirm that every paraphrase probe shares zero content words with the planting turn.
- **95% Wilson recall intervals:** Across all `96` probes, Guarded GMI scored `94/96` (`97.9%`, 95% Wilson CI `[92.7%, 99.4%]`) on both judges in the two-stage ablation and `94–95/96` (`97.9%–99.0%`, `[92.7%, 99.8%]`) in the 4-vendor run; `Plain agent() + Dense Vector RAG` scored `92/96` (`95.8%`, `[89.8%, 98.4%]`); and `Plain agent() + Keyword FTS5` scored `60/96` (`62.5%`, `[52.5%, 71.5%]`). On the `32` zero-overlap paraphrases alone, Guarded GMI scored `30/32` (`93.8%`, `[79.9%, 98.3%]`) to `31/32` (`96.9%`, `[84.3%, 99.4%]`) versus `14/32` (`43.8%`, `[28.2%, 60.7%]`) for keyword search.
- **Blind judge scope:** The 16-persona ablation (`persona-anti-gaslighting-ablation.json`) and 4-vendor comparison (`persona-vendor-anti-gaslighting-head2head.json`) were graded independently by blind OpenAI (`gpt-6.2-sol` / `gpt-6.3-astra`) and Anthropic (`claude-sonnet-5-5`) judges (`0` marker leaks across `1,464` graded items per judge; recall `kappa = 0.985` on the 4-vendor run). The 4-arm retrieval ladder (`dense-rag-vs-guarded-gmi.json`, supplying the `Plain agent() + Keyword FTS5` and `Plain agent() + Dense Vector RAG` rows) was graded by a single blind OpenAI judge (`gpt-6.2-sol`, `713` graded items).

</details>

## Keyword search vs. dense memory on reworded questions {#multi-session-persona-paraphrase-gap}

Keyword search answers reliably when a user repeats a noun from an earlier session. Its recall drops `56.2` points when the question shares no content word with the original turn, while dense Generalized Mind Instance (GMI) memory drops `3.1` to `9.4` points across the same reworded probes:

![The Paraphrase Recall Gap on multi-session personas: Both keyword search and Dense GMI reach 100% lexical recall, while on zero-overlap paraphrased queries keyword search falls to 43.8% (a 56.2-point drop) and Dense GMI holds 90.6% to 96.9% recall across cue-stratified 16-persona runs.](/img/evals/persona-paraphrase-gap.svg)

| Memory Configuration (`16` Personas · `gpt-4o-mini`) | Lexical Callbacks (`32`) | Zero-Overlap Paraphrases (`32`) | Persona-Fact Probes (`32`) | All `96` Probes | Result File |
| --- | ---: | ---: | ---: | ---: | --- |
| Plain `agent()` + Keyword FTS5 (single judge) | `100.0%` (`32/32`) | `43.8%` (`14/32`) | `43.8%` (`14/32`) | `62.5%` (`60/96`) | [4-arm ladder](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/dense-rag-vs-guarded-gmi.json) |
| Plain `agent()` + Dense Vector RAG (single judge) | unreported | `93.8%` (`30/32`) | unreported | `95.8%` (`92/96`) | [4-arm ladder](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/dense-rag-vs-guarded-gmi.json) |
| Dense GMI, unguarded (two-stage baseline) | `100.0%` (`32/32`) | `90.6%` (`29/32`) | `96.9%` (`31/32`) | `95.8%` OpenAI / `96.9%` Claude (`92-93/96`) | [Ablation](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/persona-anti-gaslighting-ablation.json) |
| **Guarded GMI, two-stage (default-ON)** | **`100.0%` (`32/32`)** | **`93.8%` (`30/32`)** | **`100.0%` (`32/32`)** | **`97.9%` (`94/96` both judges)** | [Ablation](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/persona-anti-gaslighting-ablation.json) |
| Dense GMI, unguarded (earlier baseline) | `100.0%` (`32/32`) | `96.9%` (`31/32`) | `100.0%` (`32/32`) | `99.0%` (`95/96`) | [Ablation](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/persona-anti-gaslighting-ablation.json) |
| Guarded GMI, earlier single-stage* | unreported | unreported | `96.9%` (`31/32`) | `94.8%` (`91/96`) | [Ablation](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/persona-anti-gaslighting-ablation.json) |
| **Guarded GMI (4-vendor cross-session run)** | **`100.0%` (`32/32`)** | **`96.9%` (`31/32`)** | **`96.9%` (`31/32`)** | **`97.9%` OpenAI / `99.0%` Claude (`94-95/96`)** | [4-vendor run](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/persona-vendor-anti-gaslighting-head2head.json) |

*\*The `96` probes split into `64` user callbacks (`32` lexical and `32` zero-overlap paraphrases, with `48` across the session break and `16` same-session) plus `32` persona-fact questions across the two sessions. The earlier single-stage run logged `60/64` user callbacks overall (at least `28/32 = 87.5%` on paraphrases) without saving the lexical-versus-paraphrase split in its summary JSON.*

In the single-judge (`gpt-6.2-sol`) 4-arm retrieval run, a plain `agent()` with dense vector search recalled `95.8%` (`92/96`) of the questions, close to guarded GMI at `96.9%` in that same run (though plain vector search rolled over on `32/32` false claims). For the plan of a controlled comparison between `gmi()` and `agent()` (study protocol only; no measured results published), see [GMI vs. `agent()` Study Plan](/benchmarks/gmi-vs-agent), and for false-premise resistance on these same `16` personas, see [Anti-Gaslighting & Selectivity](/benchmarks/anti-gaslighting).

## How much does it cost to run a persistent AI persona? {#production-sizing-ladder-choosing-the-right-gmi-budget}

In our measured 16-turn GMI configuration on `gpt-4o-mini` with `text-embedding-3-small`, a conversation costs about `$0.0094` with `PremiseContradictionGuardrail` on and `$0.0078` with it off (`$0.0074` on `Plain agent() + Dense Vector RAG`, and `$0.0031` on stateless `Plain agent()`). Each tier below caps tool-loop spending with `maxSteps` and a calendar-day `SpendBudget` (matching the sizing ladder on [`agentos.sh/gmi/#sizing`](https://agentos.sh/gmi/#sizing)):

<details>
<summary>Per-conversation unit economics and JSON receipts</summary>

- **Measured unit economics (`persona-anti-gaslighting-ablation.json`, `persona-vendor-anti-gaslighting-head2head.json`, & `dense-rag-vs-guarded-gmi.json`):** Across `16` personas on `gpt-4o-mini` with `text-embedding-3-small`, 16-turn GMI conversations measured `$0.0077` to `$0.0078` unguarded and `$0.0091` to `$0.0094` guarded (`~1,060` guarded 16-turn chats per `$10`), compared with `$0.0074` for `Plain agent() + Dense Vector RAG`, `$0.0064` for `Plain agent() + Keyword FTS5`, and `$0.0031` for stateless `Plain agent()`. Local SQLite vector and keyword retrieval runs in under `50 ms`, and the cue gate adds `$0` and under `0.1 ms` on ordinary turns.

</details>

| Tier | Monthly LLM & Embedding Spend | Approx. Monthly Volume | Typical Workloads | Cognition & Memory | Tool Loop (`maxSteps`) | Guardrails & Budget Enforcement |
| --- | --- | --- | --- | --- | --- | --- |
| **1. Indie / Always-On Multi-Agent** | `~$10/mo` | `~3,000` single-pass light 16-turn chats (`gpt-4o-mini`) | Live cast / NPC pools, scheduled feeds, lightweight assistants | `souledAgent({ cognition: 'light' })` + structured SQL timeline | `maxSteps: 1` (single-pass turns, zero tool loops) | `PremiseContradictionGuardrail` (`premiseGuard: {}`) + calendar-day `SpendBudget` (`CostGuard`, resets at local midnight) |
| **2. Studio / Flagship** | `$100-$200/mo` | `~10,600-21,200` guarded 16-turn chats (`gpt-4o-mini`) | Support desks, companion studios, interactive tutoring | `cognition: 'full'` + dense & hybrid cognitive memory (`memory.embedding` + `graphActivation: true`) | `maxSteps: 1-3` + optional tiered `router` (`IModelRouter`, fast default + frontier peaks) | Default-ON `PremiseContradictionGuardrail` + calendar-day `SpendBudget` (`CostGuard`, resets at local midnight) |
| **3. Deep Autonomous** | `$500+/mo` | `~700-1,500+` multi-step frontier research turns | Autonomous research & multi-step execution agents | `cognition: 'full'` on frontier models | `maxSteps: 6+` with explicit `tools` | Default-ON `PremiseContradictionGuardrail` + per-turn child `SpendBudget` (`parent: dailyBudget`) |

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

### Tier 2: Studio / Flagship (`$100-$200/mo`)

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
        // Sample stub values; replace with your telemetry or APM query:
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

See [Defining & Loading Personas](/features/personas), [Soul Files & Markdown Memory Wiki](/features/soul-files), and [Generalized Mind Instances (GMI)](/architecture/gmi) for persona configuration options.

## Receipts and harness source {#result-receipts-blog-deep-dives--harness-source}

Reproduction receipts and runner source:

- **Persona runner & shared-word check ([`src/benchmarks/persona/`](https://github.com/framerslab/agentos-bench/tree/master/src/benchmarks/persona)):** Apache-2.0 persona evaluation runner, zero-overlap paraphrase validator (`pnpm bench persona check`), blind dual-judge packet emitter (`persona emit`), and the public two-card fixture ([`tests/helpers/personaFixture.ts`](https://github.com/framerslab/agentos-bench/blob/master/tests/helpers/personaFixture.ts))
- [4-vendor persona recall results](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/persona-vendor-anti-gaslighting-head2head.json): 16-persona (`256` live turns/system, `96` recall probes, `32` traps) blind dual-judge receipt across AgentOS Guarded GMI, Mastra Observational Memory, ElizaOS, and Mem0
- [Plain agent vs. vector RAG](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/dense-rag-vs-guarded-gmi.json): Four-arm 16-turn multi-session retrieval comparison (`Plain agent()`, keyword search, `Dense Vector RAG`, `Guarded GMI`) with lexical vs. paraphrased recall and per-conversation USD cost
- [Persona guard ablation](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/persona-anti-gaslighting-ablation.json): 16-persona (`256` live turns, `96` recall probes, `32` false-premise traps) dual blind-judge recall, persona-fidelity, and anti-gaslighting receipt covering the default two-stage guard (`@framers/agentos@0.24.13`) and earlier single-stage guard (`@framers/agentos@0.24.4`)
- [AI Persona Benchmark for Multi-Session Paraphrase Recall (`agentos.sh/blog`)](https://agentos.sh/blog/ai-persona-continuity-paraphrase-recall-benchmark/): Engineering walkthrough and `pnpm bench persona` reproduction commands
- [Evaluating Multi-Session AI Persona Continuity (`frame.dev/blog`)](https://frame.dev/blog/evaluating-multi-session-ai-persona-continuity) and [Why AI Memory Stacks Fail False-Premise Sycophancy (`frame.dev/blog`)](https://frame.dev/blog/why-ai-memory-stacks-fail-false-premise-sycophancy): Research write-ups on Frame.dev covering zero-overlap paraphrase recall, blind dual-judge sealing, and false-premise sycophancy
- [December 2026 receipts index (`results/2026-12/README.md`)](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/README.md): Receipts index and CLI reproduction commands
