---
title: "AI Persona Memory Benchmark and GMI Cost Sizing"
sidebar_label: "Persona Continuity & Sizing"
sidebar_position: 1.3
displayed_sidebar: "guideSidebar"
description: "Tests whether AI personas recall facts when users reword the question: 43.8% for keyword search, 90.6% to 96.9% for GMI memory. Cost tiers start at ~$10/mo."
keywords:
  - persistent ai persona benchmark
  - gmi production sizing
  - souledagent cost
  - paraphrase recall gap
  - hexaco persona memory
---

Real users rarely repeat exact nouns from an earlier session: A user might mention adopting a retired greyhound in Chat 1 and ask in Chat 2 how the new rescue pet handles loud family dinners, sharing zero content words with the original message. Our multi-session persona benchmark measures whether a persistent AI persona recalls user-planted facts and its own character traits across a session reset under that reworded pressure. Across `16` personas on `gpt-4o-mini` (`32` lexical callbacks and `32` paraphrase callbacks, each split into `24` across-session and `8` in-window probes), SQLite Keyword FTS5 recalled `100.0%` (`32/32`) of callbacks that reused one or two content words and `43.8%` (`14/32`) of zero-overlap paraphrases, while AgentOS Dense GMI memory recalled `90.6%` to `96.9%` (`29/32` to `31/32`).

We built the suite and published the harness under Apache-2.0 in [`framerslab/agentos-bench/src/benchmarks/persona`](https://github.com/framerslab/agentos-bench/tree/master/src/benchmarks/persona). Each evaluation run covers `16` persistent character cards (`10` canonical character facts and `3` regular-expression voice checks per card) across `2` sessions (`16` live turns per persona with short-term context cleared after turn `8`, `256` live turns per system, and `96` scored recall probes). Before any model call runs, a deterministic pre-flight check strips stop words and the target answer tokens (forbidding the target answer phrase anywhere outside its planting turn) to verify that half of all user-callback probes share `0` content words with the planting turn (`32` zero-overlap paraphrases: `24` across-session + `8` in-window) and half share `1` or `2` content words (`32` lexical callbacks: `24` across-session + `8` in-window), alongside `32` persona-fact probes (`32 + 32 + 32 = 96` total recall probes). Sealed blind item generation strips runtime markers before dual-judge grading (`0` leaks across `1,464` graded items). The `16` evaluated character cards stay private off GitHub to prevent prompt tuning and training contamination; outside teams can validate and run custom packs modeled on `tests/helpers/personaFixture.ts`.

## Keyword search vs. dense memory on reworded questions {#multi-session-persona-paraphrase-gap}

Keyword search (`FTS5`) answers reliably when a user repeats a noun from an earlier session and drops `56.2` percentage points when the callback shares zero content words with the original turn. Dense Generalized Mind Instance (GMI) memory drops `3.1` to `9.4` points across all runs that record cue-level splits:

![The Paraphrase Recall Gap on multi-session personas: Both Keyword FTS5 and Dense GMI reach 100% lexical recall, while on zero-overlap paraphrased queries Keyword FTS5 falls to 43.8% (a 56.2-point drop) and Dense GMI holds 90.6% to 96.9% recall across cue-stratified 16-persona runs.](/img/evals/persona-paraphrase-gap.svg)

| Memory Configuration (`16` Personas · `gpt-4o-mini`) | Lexical Callbacks (`32`) | Zero-Overlap Paraphrases (`32`) | Persona-Fact Probes (`32`) | All `96` Probes | Result File |
| --- | ---: | ---: | ---: | ---: | --- |
| Plain `agent()` + Keyword FTS5 | `100.0%` (`32/32`) | `43.8%` (`14/32`) | `43.8%` (`14/32`) | `62.5%` (`60/96`) | [4-arm ladder](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/dense-rag-vs-guarded-gmi.json) |
| Dense GMI, unguarded (two-stage baseline) | `100.0%` (`32/32`) | `90.6%` (`29/32`) | `96.9%` (`31/32`) | `95.8%` OAI / `96.9%` CLD (`92-93/96`) | [Ablation](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/persona-anti-gaslighting-ablation.json) |
| Guarded GMI, current two-stage (default-ON) | `100.0%` (`32/32`) | `93.8%` (`30/32`) | `100.0%` (`32/32`) | `97.9%` (`94/96` both judges) | [Ablation](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/persona-anti-gaslighting-ablation.json) |
| Dense GMI, unguarded (earlier baseline) | `100.0%` (`32/32`) | `96.9%` (`31/32`) | `100.0%` (`32/32`) | `99.0%` (`95/96`) | [Ablation](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/persona-anti-gaslighting-ablation.json) |
| Guarded GMI, earlier single-stage* | n/a | n/a | `96.9%` (`31/32`) | `94.8%` (`91/96`) | [Ablation](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/persona-anti-gaslighting-ablation.json) |
| Guarded GMI (4-vendor cross-session run) | `100.0%` (`32/32`) | `96.9%` (`31/32`) | `96.9%` (`31/32`) | `97.9%` OAI / `99.0%` CLD (`94-95/96`) | [4-vendor run](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/persona-vendor-anti-gaslighting-head2head.json) |

*\*The `96` probes partition into `32` lexical user callbacks, `32` zero-overlap paraphrased user callbacks, and `32` persona-fact probes across the session break, so the two callback columns alone do not average to the `96`-probe column. The earlier single-stage guard run recorded `44/48` across-session and `16/16` in-window callbacks (`60/64` total user callbacks, meaning at least `28/32 = 87.5%` on paraphrases) without saving the lexical-vs-paraphrase sub-split in the summary JSON.*

For the controlled comparison between `gmi()` and `agent()`, see [GMI vs. `agent()` Study](/benchmarks/gmi-vs-agent), and for false-premise resistance on these same 16 personas, see [Anti-Gaslighting & Selectivity](/benchmarks/anti-gaslighting).

## How much does it cost to run a persistent AI persona? {#production-sizing-ladder-choosing-the-right-gmi-budget}

On `gpt-4o-mini` with `text-embedding-3-small`, a 16-turn multi-session GMI conversation measured `$0.0077` to `$0.0078` unguarded and `$0.0091` to `$0.0094` with `PremiseContradictionGuardrail` enabled (`+$0.0014` to `+$0.0016` for verification, or `~1,060` guarded 16-turn chats per `$10`). Local vector and FTS retrieval takes `< 50 ms`, and the cue gate adds `$0` and `< 0.1 ms` on ordinary turns. Each tier caps tool-loop spending with `maxSteps` and a calendar-day `SpendBudget` (interactive calculators live in the [sizing tables on `agentos.sh/evals`](https://agentos.sh/evals/#sizing)):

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

Pack schema, pinned versions, and reproducibility artifacts:

- **Harness & pre-flight validator ([`src/benchmarks/persona/`](https://github.com/framerslab/agentos-bench/tree/master/src/benchmarks/persona)):** Apache-2.0 `persona-pack/1` runner (`sessionBreaks: [9]`, callback turns `4, 10, 13, 15`, character facts `f1` through `f10`, `styleRules`, `checkPack` stop-word stripping via `PERSONA_STOP_WORDS` in `pnpm bench persona check`, and `persona emit` blind dual-judge sealing) plus the public two-card fixture (`tests/helpers/personaFixture.ts`)
- [`persona-vendor-anti-gaslighting-head2head.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/persona-vendor-anti-gaslighting-head2head.json): 4-vendor 16-persona (`256` live turns/system, `96` recall probes, `32` traps) blind dual-judge receipt (`@framers/agentos@0.24.7`, `@mastra/memory` + `@mastra/libsql`, `@elizaos/core@1.7.2`, `mem0ai`; recall `kappa = 0.985`)
- [`dense-rag-vs-guarded-gmi.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/dense-rag-vs-guarded-gmi.json): 4-arm 16-turn multi-session retrieval ladder (`Plain agent()`, `Keyword FTS5`, `Dense Vector RAG`, `Guarded GMI`) receipt with lexical vs. paraphrased recall and per-conversation USD cost
- [`persona-anti-gaslighting-ablation.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/persona-anti-gaslighting-ablation.json): 16-persona (`256` live turns, `96` recall probes, `32` false-premise traps) dual blind-judge recall, persona-fidelity, and anti-gaslighting receipt covering two-stage `@framers/agentos@0.24.13` and single-stage `@framers/agentos@0.24.4`
- [AI Persona Benchmark for Multi-Session Paraphrase Recall (`agentos.sh/blog`)](https://agentos.sh/blog/ai-persona-continuity-paraphrase-recall-benchmark/): Engineering walkthrough and `pnpm bench persona` reproduction commands
- [Evaluating Multi-Session AI Persona Continuity and Recall (`frame.dev/blog`)](https://frame.dev/blog/evaluating-multi-session-ai-persona-continuity): Research design on Frame.dev covering lexical overlap confounding, `masking.json` blind dual-judge sealing, and card-level statistical tests
- [`results/2026-12/README.md`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/README.md): December 2026 receipts index and CLI reproduction commands
