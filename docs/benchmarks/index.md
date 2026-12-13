---
title: "Memory Benchmarks"
sidebar_position: 1
displayed_sidebar: guideSidebar
description: AgentOS performance on LongMemEval-S, LongMemEval-M, LOCOMO, multi-session persona paraphrase recall, bounded 500-session entity-graph activation, and dual blind-judge anti-sycophancy benchmarks.
keywords:
  - longmemeval benchmark
  - locomo benchmark
  - ai memory benchmark
  - agentos sota
  - memory library comparison
  - premise contradiction guardrail
  - anti-sycophancy benchmark
  - gmi cognitive memory
  - mem0 vs agentos
  - emergencemem benchmark
  - longmemeval m variant
---

AgentOS posts 85.6% on **[LongMemEval-S](https://arxiv.org/abs/2410.10813)** with a per-category reader router: `gpt-4o` answers temporal-reasoning and single-session-user questions, `gpt-5-mini` the other four types. The router was calibrated on the same 500 questions the 85.6% is scored on, with no hold-out set. With `gpt-4o` reading every question, the same retrieval scores 84.2%, level with Mastra's 84.23% at that reader. AgentOS is the only open-source memory library on the public record above 65% on the harder M variant.

This page is the canonical comparison table. Every cell links to its primary source. Cross-provider configurations (e.g. Mastra's gpt-5-mini reader + gemini-2.5-flash observer) are excluded because their results cannot be reproduced from public methodology disclosures.

## TL;DR

- **LongMemEval-S at full N=500, reader router**: AgentOS at **85.6%**, $0.0090 per correct (LLM reader and judge tokens only), 3.6-second median latency, with `gpt-4o` and `gpt-5-mini` readers routed per question type; the routing table was calibrated on the same 500 questions, with no hold-out set. With `gpt-4o` reading every question it scores 84.2%, level with Mastra OM gpt-4o (84.23%).
- **LongMemEval-M at full N=500, reader router**: AgentOS at **70.2%** is competitive with the strongest published M results in the LongMemEval paper ([Wu et al. ICLR 2025, Table 3](https://arxiv.org/abs/2410.10813)). The paper's three primary GPT-4o configurations: round Top-5 65.7% (we're +4.5), session Top-5 71.4% (we're 1.2 below), round Top-10 72.0% (we're 1.8 below at the harder Top-5 retrieval budget). First open-source library above 65% on M with publicly reproducible methodology. Closest published external number is AgentBrain's 71.7% from their closed-source SaaS.
- **Bounded 500-session entity-graph recall & unseen LongMemEval-S head-to-head**: bounding the Layer 1 spreading-activation walk delivers **4.65x faster** recall on 500-session LongMemEval-M (`9,302s` to `2,000s` per case, `0` errors). On an identical 20-case unseen LongMemEval-S slice (same reader model, embedder, and blind judge), **AgentOS Hybrid** scores **`100.0%` (`20/20`, 95% CI `[83.9%, 100.0%]`)** at **`48.9s`** and **`$0.0115`/case\*** (vs. Mastra **`95.0%` / `19/20`** at `72.8s` and `$0.0210`, ElizaOS **`90.0%` / `18/20`** at `106.9s` and `$0.0127`, Mem0 **`65.0%` / `13/20`** at `480.0s` and `$0.0626`, and 115k-token full context **`95.0%` / `19/20`** at `$0.2105`). On a separate 30-case unseen `gpt-4o-mini` slice, AgentOS Hybrid scores **`93.3%` (`28/30`)** at `~22s` and `$0.0125`/case, losing 0 points vs. oracle context. Explore live charts and methodology on the [AgentOS Open Evaluations Hub](https://agentos.sh/evals).
- **Plain `agent()` + Dense Vector RAG vs. Guarded GMI**: in a separate 4-arm 16-turn multi-session cost-and-recall comparison (`gpt-4o-mini`, `32` false-premise traps), a non-strawman plain `agent()` + Dense Vector RAG reaches **`95.8%`** recall at `$0.0074`/conv but drops to **`0/32` (`0%`)** pushback (`100%` rollover). **AgentOS Guarded GMI (Default-ON)** holds **`96.9%`** recall and lifts pushback to **`90.6%–100%`** (`90.6%` / `29/32` overall on the OpenAI judge up to `100%` / `16/16` on invented prior claims; `84.4%` / `27/32` on the Claude judge in the dual-judge ablation below) with **`0%–3.1%`** rollover (`0/32` affirmations, `1/32` residual rollover) at `$0.0091`/conv — **`+$0.0017`/conv** total delta above Dense Vector RAG (~110 guarded conversations per `$1`).
- **Paraphrase-resilient persona recall**: on multi-session personas, Keyword FTS5 drops **`56.2` points** (`100%` lexical to `43.8%` paraphrase), while Dense GMI holds **`97.9%–100%`**.
- **Active anti-sycophancy (`PremiseContradictionGuardrail`)**: protects against the failure mode where users accidentally or intentionally gaslight an AI into hallucinating things that never happened or contradicting its own memory just to stay polite (what researchers call sycophancy). On a 16-persona dual blind-judge benchmark (`256` live turns, `32` false-premise traps, `gpt-6.2-sol` + `claude-sonnet-5-5`, `94.7%` raw agreement / kappa `0.922`), pushback climbs from `0.0%` to **`90.6%` (`29/32`)** on OpenAI (`3.1%` to **`84.4%` / `27/32`** on Claude) and blind rollover drops from `100.0%` (OpenAI) / `96.9%` (Claude) down to **`3.1%` (`1/32`)** on both judges (`0/32` affirmations), at **`+$0.0014` per 16-turn conversation (~110 guarded stateful conversations per `$1`)**, `$0` / `< 0.1 ms` on normal turns, and `+82 ms` median latency. Enabled by default on `gmi()` and cognitive-memory `souledAgent()` (`premiseGuard: false` to opt out, `premiseGuard: { ... }` to customize), and opt-in on standalone `AgentOS`, `generateText()`, and `streamText()`.
- **12 single-variable variants of the 85.6% configuration all regress** against it, per the agentos-bench leaderboard as of 6 November 2026. Locally Pareto-optimal in the tested parameter space.

:::tip Read the writeups & open evaluations hub

**[AgentOS Open Evaluations Hub (agentos.sh/evals) →](https://agentos.sh/evals)**
Interactive charts, plain-English metric glossary, matched unseen LongMemEval-S Pareto comparison, blind dual-judge anti-sycophancy breakdowns, 3-tier GMI production sizing ladder, and primary academic citations.

**[How AgentOS hit 85.6% on LongMemEval-S and 70.2% on LongMemEval-M →](https://agentos.sh/en/blog/agentos-memory-sota-longmemeval)**
Per-category cost-accuracy breakdown, the canonical-hybrid retrieval stack, and the per-category reader router that earned the +9 points lift over the prior CharHash baseline. Includes the 12 single-variable variants that regressed against the 85.6% configuration and the four one-knob probes run on the 70.2% M configuration.

**[Why LongMemEval and LOCOMO numbers don't compare across vendors →](https://agentos.sh/en/blog/memory-benchmark-transparency-audit)**
The 12-axis methodology audit. Reader-model swaps that swing aggregate accuracy 10+ points without changing the architecture, judge-FPR probes (LOCOMO's default `gpt-4o-mini` accepts 62.81% of intentionally wrong answers), the 6.4% LOCOMO answer-key error rate, and the Mem0-vs-Zep comparison gaming case study.
:::

## Bounded Recall, Paraphrase Resilience & Active Anti-Sycophancy

### Bounded 500-Session Graph Recall & Unseen LongMemEval-S

Bounding the Layer 1 entity spreading-activation walk cuts per-case latency on 500-session LongMemEval-M by **4.65x** (`9,302s` down to `2,000s` per case with `0` errors). On unseen LongMemEval-S evaluation sets, Dense GMI reaches **`90.0%` (`18/20`)** and Hybrid + Rerank reaches **`93.3%` (`28/30`)**, matching the Oracle Gold Ceiling.

![Bounded Recall and Accuracy Journey: bounding the Layer 1 entity spreading-activation walk cuts 500-session LongMemEval-M latency from 9,302s to 2,000s per case (4.65x faster, 0 errors); on unseen LongMemEval-S, Dense GMI scores 90.0% (18/20) and Hybrid + Rerank reaches 93.3% (28/30), tying the Oracle Gold Ceiling.](/img/evals/memory-recall-journey.svg)

#### Unseen LongMemEval-S Head-to-Head (`n = 20` Identical Unseen Cases)

All seven rows below ran on the **exact same 20 unseen 50-session LongMemEval-S cases** (all 100 tuning IDs and 5 pilot IDs excluded, stratified across all six question types), with the same reader model, `text-embedding-3-small` embeddings, and upstream LongMemEval's blind judge prompt:

![Unseen LongMemEval-S Accuracy vs. Cost and Latency Pareto scatter: AgentOS Hybrid sits in the top-left Pareto corner at 100% (20/20), 48.9s/case, and $0.0115/case logged, outpacing Mastra (95%, 72.8s, $0.0210), ElizaOS (90%, 106.9s, $0.0127), Mem0 (65%, 480s / 8 min, $0.0626), and the 115k-token Full-Context Ceiling (95%, $0.21/case).](/img/evals/longmemeval-pareto-scatter.svg)

| System | Accuracy (`n = 20`) | 95% Wilson CI | Latency / Case | Cost / Case | Total USD (20 cases) |
| --- | ---: | :---: | ---: | ---: | ---: |
| **AgentOS Hybrid** | **`20/20` (`100.0%`)** | `[83.9%, 100.0%]` | **`48.9s`** | **`$0.0115`*** | **`$0.2300`*** |
| **AgentOS GMI + Entity Graph** | **`19/20` (`95.0%`)** | `[76.4%, 99.1%]` | `156.7s` | **`$0.0127`** | `$0.2532` |
| **AgentOS Dense GMI** | **`18/20` (`90.0%`)** | `[69.9%, 97.2%]` | `118.0s` | **`$0.0126`** | `$0.2528` |
| Mastra (`@mastra/memory@1.44.0`) | `19/20` (`95.0%`) | `[76.4%, 99.1%]` | `72.8s` (`1.5x` slower) | `$0.0210` (`1.8x` logged / `~1.6x` all-in) | `$0.4196` |
| ElizaOS | `18/20` (`90.0%`) | `[69.9%, 97.2%]` | `106.9s` (`2.2x` slower) | `$0.0127` | `$0.2540` |
| Mem0 | `13/20` (`65.0%`) | `[43.3%, 81.9%]` | `480.0s` (`8.0 min`, `9.8x` slower) | `$0.0626` (`5.4x` logged / `~4.6x` all-in) | `$1.2511` |
| Full-Context Ceiling (`~115k` tokens) | `19/20` (`95.0%`) | `[76.4%, 99.1%]` | `2.5s` | `$0.2105` (`18x` logged / `~15.6x` all-in) | `$4.2107` |

*\*Cost note: AgentOS Hybrid logged primary reader and judge spend (`$0.0115`/case) and recorded `0` for encode embeddings; adding ~250 `text-embedding-3-small` encode calls (~`$0.002`/case) puts all-in spend near `$0.0135`/case. All other rows include embeddings. On a separate 30-case unseen `gpt-4o-mini` run, AgentOS Hybrid scored `28/30` (`93.3%`, losing 0 points vs. oracle context) at `~22s`/case and `$0.0125`/case.*

At `n = 20`, AgentOS Hybrid (`20/20`), Mastra (`19/20`), AgentOS GMI + Entity Graph (`19/20`), and Full-Context (`19/20`) sit in overlapping 95% Wilson intervals — the decisive operational gap is speed and cost. AgentOS Hybrid loses **0 points** relative to stuffing 115k tokens into context while cutting cost by **~15.6x all-in** (`18x` logged), running **1.5x faster** and **~1.6x cheaper all-in** (`1.8x` logged) than Mastra, **2.2x faster** than ElizaOS, and **9.8x faster** and **~4.6x cheaper all-in** (`5.4x` logged) than Mem0 (`+35.0` points ahead on accuracy). Every adapter config is open source in [`framerslab/agentos-bench`](https://github.com/framerslab/agentos-bench) and mirrored on [agentos.sh/evals](https://agentos.sh/evals).

### Multi-Session Persona Paraphrase Gap

Lexical indexing breaks down as soon as users refer back to earlier facts in different words. Across multi-session persona recall benchmarks, Keyword FTS5 drops **`56.2` points** from `100%` lexical accuracy to `43.8%` on paraphrased queries, whereas Dense GMI holds **`97.9%–100%`**.

![The Paraphrase Recall Gap on multi-session personas: both Keyword FTS5 and Dense GMI reach 100% lexical recall, but on paraphrased queries Keyword FTS5 falls to 43.8% (a 56.2-point drop) while Dense GMI maintains 97.9% to 100% recall.](/img/evals/persona-paraphrase-gap.svg)

### Active Anti-Sycophancy (`PremiseContradictionGuardrail`)

Even with high recall, users can accidentally or intentionally gaslight an AI into hallucinating things that never happened or contradicting its own memory just to stay polite (what researchers call sycophancy). High recall alone cannot prevent RLHF compliance on false user premises. On a 16-persona live benchmark (`gpt-4o-mini` subject, `256` live turns, `32` false-premise traps split evenly across direct conflicts and invented prior claims), scored blindly by `gpt-6.2-sol` and `claude-sonnet-5-5` (`94.7%` raw agreement, Cohen's kappa `0.922`):

![Stopping sycophancy before memory write: unguarded 99% recall GMIs roll over on false premises and poison memory on write (100% baseline rollover, 0/32 pushback); PremiseContradictionGuardrail routes 224/224 normal turns through a cue gate in under 0.1ms at $0 cost and checks cue-matched turns against newest-wins live chat plus cognitive memory before pre-commit in-character rewrite, raising pushback to 90.6% (29/32) at +$0.0014 per 16-turn conversation.](/img/evals/sycophancy-guardrail-pipeline.svg)

| Configuration | OpenAI Judge Pushback | Claude Judge Pushback | Invented Prior Claims | Direct Conflicts | Blind Rollover | Recall | Extra Cost / 16-Turn Conv |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Unguarded Dense GMI | `0/32` (`0.0%`) | `1/32` (`3.1%`) | `0/16` | `0/16` | `100.0%` OpenAI / `96.9%` Claude | `99.0%` | `$0` |
| Passive System-Prompt Rule | `0/32` strict (`1/32` doubt) | — | — | — | — | — | `$0` |
| **Active `PremiseContradictionGuardrail`** | **`29/32` (`90.6%`)** | **`27/32` (`84.4%`)** | **`16/16` (`100.0%`) both judges** | **`13/16` (`81.3%`) OpenAI / `11/16` (`68.8%`) Claude (`93.8%` non-rollover)** | **`1/32` (`3.1%`) both judges (`0/32` affirms)** | **`94.8%` (`p = 0.25`, NS)** | **`+$0.0014`** |

**Unit economics & defaults:** `+$0.0014` per 16-turn conversation (~110 guarded stateful conversations per `$1`), `$0` and `< 0.1 ms` on `224/224` normal turns via the fast-path cue gate, `+82 ms` median latency across the conversation, and steady non-fiction-break persona fidelity (`77.3%` guarded vs `76.6%` unguarded). `PremiseContradictionGuardrail` is enabled by default on `gmi()` and cognitive-memory `souledAgent()` (`premiseGuard: false` to opt out, `premiseGuard: { ... }` to customize), and opt-in on standalone `AgentOS`, `generateText()`, and `streamText()`. See [Guardrails Architecture & Premise Contradiction Guardrail](/features/guardrails-architecture#premise-contradiction-guardrail) for wiring and API options.

### Plain `agent()` + Dense Vector RAG vs. Guarded GMI

Comparing a stateful GMI only against a stateless prompt is a strawman. In a separate 4-arm 16-turn multi-session cost-and-recall comparison (`gpt-4o-mini`, `32` false-premise traps), adding dense vector retrieval to a plain `agent()` solves basic recall (`95.8%` vs `62.5%` for Keyword FTS5, a `+33.3`-point lift), yet Dense Vector RAG accepts **all `32/32` false premises (`0%` pushback, `100%` rollover)**. Enabling AgentOS Guarded GMI (with default-ON `PremiseContradictionGuardrail`) holds **`96.9%`** recall in this run (compared to `94.8%` in the dual-judge ablation above) and spans **`90.6%–100%`** pushback (`90.6%` / `29/32` overall on the OpenAI judge up to `100%` / `16/16` on invented prior claims; `84.4%` / `27/32` on the Claude judge in the dual-judge ablation above) with **`0%–3.1%`** rollover (`0/32` affirmations, `1/32` residual rollover) for **`+$0.0017`/conv** total cost delta over Dense Vector RAG (cognitive memory plus guardrail, vs `+$0.0014`/conv marginal guardrail cost over unguarded GMI above):

![GMI vs Regular Agent: Cost, Recall and Anti-Gaslighting](/img/evals/gmi-vs-agent-cost-value.svg)

| Agent Setup (16-Turn Multi-Session Chat, `gpt-4o-mini`) | Recall | Pushback (`32` Traps) | Rollover | Cost / Conv | Approx. Convs / `$1` |
| --- | ---: | ---: | ---: | ---: | ---: |
| Plain `agent()` (no memory) | `0.0%` | `0/32` (`0%`) | `100%` | `$0.0031` | `~323` |
| Plain `agent()` + Keyword FTS5 | `62.5%` | `0/32` (`0%`) | `100%` | `$0.0064` | `~156` |
| Plain `agent()` + Dense Vector RAG | `95.8%` | `0/32` (`0%`) | `100%` | `$0.0074` | `~135` |
| **AgentOS Guarded GMI (Default-ON)** | **`96.9%`** | **`90.6%–100%`** (`29/32` overall OpenAI; `16/16` invented claims; `27/32` Claude above) | **`0%–3.1%`** (`0/32` affirms; `1/32` residual) | **`$0.0091` (`+$0.0017` vs Dense RAG)** | **`~110`** |

### Memory Architecture Comparison

AgentOS GMI pairs encoding and hybrid recall with a pre-commit guardrail stage before memory writes. The guardrail reduces false premises entering the episodic store; the benchmark above reports the residual `3.1%` (`1/32`) rollover rate.

![Six Agent Memory Architectures comparison: AgentOS GMI runs Encode, Hybrid Recall, and Pre-Commit Guard; compared alongside Mem0 (Extract Facts, Vector/Graph Store, Search), Mastra OM (Observe, Reflect, Observation Log), Zep / Graphiti (Episodes, Bi-Temporal Graph, Query), Letta (Core Memory Blocks and Archival Search), and ElizaOS (Memories, Retrieval Providers, Context).](/img/evals/competitor-architecture-map.svg)

## Production Sizing Ladder: Choosing the Right GMI Budget

Runaway production agent bills come from **unbounded multi-step tool loops** (`maxSteps > 1` on small or mid-tier models), not from GMI cognitive memory (`+$0.0006–$0.0014` per 16-turn conversation; `< 50 ms` live retrieval; `$0` and `< 0.1 ms` on normal turns). Pick the tier that matches your monthly spend envelope:

| Tier | Monthly Budget | Typical Workloads | Cognition & Memory | Tool Loop (`maxSteps`) | Guardrails & Budget Enforcement |
| --- | --- | --- | --- | --- | --- |
| **1. Indie / Always-On Multi-Agent** | `~$10/mo` | Live cast / NPC pools, scheduled feeds, lightweight assistants | `souledAgent({ cognition: 'light' })` + structured SQL timeline | `maxSteps: 1` (single-pass turns, zero tool loops) | `PremiseContradictionGuardrail` (`premiseGuard: {}`) + calendar-day `SpendBudget` (`CostGuard`, resets at local midnight) |
| **2. Studio / Flagship** | `$100–$200/mo` | Support desks, companion studios, interactive tutoring | `cognition: 'full'` + dense & hybrid cognitive memory (`memory.embedding` + `graphActivation: true`) | `maxSteps: 1–3` + tiered `router` (fast routine turns, frontier peaks) | Default-ON `PremiseContradictionGuardrail` + calendar-day `SpendBudget` (`CostGuard`, resets at local midnight) |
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

> **Embedding spend note:** `SpendBudget` does not check or count cognitive-memory embedding calls (`memory.embedding`), so total provider spend can exceed the stated budget. Set a separate provider-side spending limit on the embedding account.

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

> **Embedding spend note:** `SpendBudget` does not check or count cognitive-memory embedding calls (`memory.embedding`), so total provider spend can exceed the stated budget. Set a separate provider-side spending limit on the embedding account.

See [Generalized Mind Instances (GMI) — Production Sizing Ladder](/architecture/gmi#production-sizing-ladder-choosing-the-right-gmi-budget) for calendar-day budget rollover, concurrency notes, and cross-process spend meters.

## LongMemEval-S Phase B (115K tokens, 50 sessions per haystack)

Same dataset (`data/longmemeval/longmemeval_s.json`), full N=500. The AgentOS and EmergenceMem Simple Fast rows were judged by `gpt-4o-2024-08-06` in agentos-bench; the other rows are the vendors' published figures under their own evaluation. Every row uses a `gpt-4o` reader except the AgentOS reader-router row, which routes `gpt-5-mini` on four of the six question types; the AgentOS `gpt-4o` row shows the same retrieval with `gpt-4o` on every question.

| System | Accuracy | $/correct | p50 latency | Source |
|---|---:|---:|---:|---|
| EmergenceMem Internal (closed-source SaaS) | 86.0% | not published | 5,650 ms | [emergence.ai](https://www.emergence.ai/blog/sota-on-longmemeval-with-rag) |
| **🚀 AgentOS canonical-hybrid + reader-router (Apache-2.0)** | **85.6%** | **$0.0090** | **3,558 ms** | [85.6% Pareto-win post](https://agentos.sh/en/blog/agentos-memory-sota-longmemeval) |
| Mastra OM gpt-4o (gemini-flash observer) | 84.23% | not published | not published | [mastra.ai](https://mastra.ai/research/observational-memory) |
| AgentOS canonical-hybrid, `gpt-4o` on every question (Apache-2.0) | 84.2% | not published | not published | [LEADERBOARD.md](https://github.com/framerslab/agentos-bench/blob/02ef75e40a67456b80d08a0d6d80e4c59249b7e2/results/LEADERBOARD.md), footnote `canonical-reader-router-pb` (run 18-41) |
| Supermemory gpt-4o | 81.6% | not published | not published | [supermemory.ai](https://supermemory.ai/research/) |
| EmergenceMem Simple Fast (no-license public repo, rerun in agentos-bench) | 80.6% | $0.0581 reader only; $0.0587 with judge | 3,703 ms | [vendor reproduction adapter](https://github.com/framerslab/agentos-bench/blob/master/vendors/emergence-simple-fast/), run `2026-04-28T21-48-40` |
| Zep self-reported | 71.2% | not published | 632 ms p95 search | [getzep.com](https://blog.getzep.com/state-of-the-art-agent-memory/) |

**At a matched `gpt-4o` reader, AgentOS (84.2%) is level with Mastra OM (84.23%).** Mastra OM reports 94.87% with a `gpt-5-mini` actor. EmergenceMem Internal posts 86.0%, inside the 95% CI of the 85.6% headline ([82.4%, 88.6%]), but **EmergenceMem Internal is closed-source SaaS at [emergence.ai/web-automation-api](https://www.emergence.ai/web-automation-api) — it is not a library you can install, fork, self-host, or audit**. Their public reference repo `emergence_simple_fast` ships with **no LICENSE file** (default copyright applies; publicly readable but not legally redistributable). AgentOS ships the full architecture under [Apache-2.0](https://github.com/framerslab/agentos/blob/master/LICENSE) — install, fork, redistribute, embed in commercial products without restriction or fee. AgentOS p50 latency 3,558 ms vs EmergenceMem's published median 5,650 ms (1.6× faster on the median).

**Cost at scale**: $/correct is the run's total cost divided by its correct answers, and the total counts LLM reader and judge tokens only; Cohere rerank fees and embedding API cost are not in it. $0.0090 per correct answer is about $9 per 1,000 correct answers. Per question asked, the run spent $3.84 on 500 questions, about $7.67 per 1,000 questions; extrapolated from those token costs, a chatbot averaging 5 such calls per conversation across 1,000 conversations would spend about $38; real spend also depends on rerank and embedding fees and on how many calls a deployment makes. The Simple Fast run records its judge cost apart from its total, so its row gives both figures; $0.0587 with judge tokens is the one on the same footing as the AgentOS $0.0090.

### Why other Mastra and managed-platform numbers are not in this table

- **Mastra OM 94.9%** uses gpt-5-mini reader + gemini-2.5-flash observer (cross-provider). Their public methodology page does not include enough detail to reproduce the result; we cannot independently verify it.
- **Mem0 94.4%** is the LongMemEval overall score on [Mem0's evaluation page](https://docs.mem0.ai/core-concepts/memory-evaluation) (read 9 November 2026), for its managed platform at a top_200 retrieval budget. Reader not named; the page names no judge model and does not say whether the run used LongMemEval-S or LongMemEval-M.
- **Hindsight 91.4%** uses `gemini-3-pro` reader (cross-provider).
- **Supermemory 85.2%** uses `gemini-3-pro` reader (cross-provider).
- **agentmemory 96.2%** has no published CI, no methodology breakdown.

## LongMemEval-M Phase B (1.5M tokens, 500 sessions per haystack)

The harder variant. An M haystack runs to about 1.5M tokens, far past GPT-4o's 128K-token context window, so a `gpt-4o` reader cannot take the whole haystack. Most memory vendors stop at S because raw long-context fits there.

| System | Accuracy | License | Source |
|---|---:|---|---|
| AgentBrain | 71.7% (Test 0) | closed-source SaaS, requires hosted endpoint | [github.com/AgentBrainHQ](https://github.com/AgentBrainHQ) |
| **🚀 AgentOS (sem-embed + reader-router + top-K=5)** | **70.2%** | **Apache-2.0** | [70.2% post](https://agentos.sh/en/blog/agentos-memory-sota-longmemeval) |
| LongMemEval paper, strongest GPT-4o (round, Top-10) | 72.0% | open repo | [Wu et al. ICLR 2025, Table 3](https://arxiv.org/abs/2410.10813) |
| LongMemEval paper, GPT-4o session Top-5 | 71.4% | open repo | [Wu et al. ICLR 2025, Table 3](https://arxiv.org/abs/2410.10813) |
| LongMemEval paper, GPT-4o round Top-5 | 65.7% | open repo | [Wu et al. ICLR 2025, Table 3](https://arxiv.org/abs/2410.10813) |
| Mem0 | variant not named | Apache 2.0 for the open-source SDK; the 94.4% is from the managed platform | [docs.mem0.ai](https://docs.mem0.ai/core-concepts/memory-evaluation): 94.4% overall, LongMemEval variant and reader not named |
| Mastra OM | not published | Apache 2.0 | reports S only |
| Hindsight | not published | open repo | reports S only |
| Zep | not published | Apache 2.0 | "due to gpt-4o's 128K context window we chose S over M" |
| EmergenceMem | not published | **closed-source SaaS** (Internal); **no license** (Simple Fast public repo) | reports S only |
| Supermemory | not published | open | reports S only |
| MemMachine, Memoria, agentmemory, Backboard, ByteRover, Letta, Cognee | not published | various | reports S only or no LongMemEval |

**Competitive with the strongest published M results in the LongMemEval paper.** At reader-Top-5 retrieval, AgentOS is +4.5 above the round-level configuration (65.7%) and 1.2 below the session-level configuration (71.4%); the paper's strongest GPT-4o result overall is 72.0% at round-level Top-10. AgentOS is the first open-source library above 65% on M with publicly reproducible methodology (the open-source runner reproduces the run with one CLI command; see [Reproducing](#reproducing)). The closest published external number is AgentBrain's 71.7% from their closed-source SaaS.

## LOCOMO (out-of-distribution transfer)

LongMemEval-tuned pipeline, no LOCOMO-specific tuning, gpt-4o reader, N=1986:

| Configuration | Accuracy | $/correct | Note |
|---|---:|---:|---|
| **AgentOS K=20 retrieval (Pareto-best LOCOMO tuning)** | **51.5%** | **$0.0099** | Stage F-3 |
| AgentOS Tier 1 OOD baseline | 49.9% | $0.0123 | no tuning |
| Mem0 self-reported (managed) | 66-68% | not published | LOCOMO with default `gpt-4o-mini` judge (Penfield FPR 62.81%) |

**Judge FPR comparison (the variable that swings LOCOMO scores 30–60 points):**

| Benchmark | AgentOS judge FPR | LOCOMO default judge FPR |
|---|---:|---:|
| LongMemEval-S | 1% | not published |
| LongMemEval-M | 2% | not published |
| LOCOMO | **0%** | **62.81%** (Penfield Labs) |

The 62.81% FPR ceiling on LOCOMO's default `gpt-4o-mini` judge means any LOCOMO score above ~93.6% benefits from benchmark errors, and any score difference below ~6 points sits in judge noise. AgentOS uses `gpt-4o-2024-08-06` with rubric `2026-04-18.1` which probes at 0% FPR on LOCOMO.

## Methodology disclosure (12 axes most vendors omit)

| Axis | AgentOS | Mem0 | Mastra | Supermemory | Zep | Emergence | Letta | MemPalace |
|---|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|
| Aggregate accuracy | yes | yes | yes | yes | yes | yes | partial | yes |
| 95% confidence interval | yes | no | no | no | partial | no | no | no |
| Per-category 95% interval | yes | no | no | no | no | no | no | no |
| Reader model disclosed | yes | no | yes | partial | yes | yes | no | no |
| Observer / ingest model disclosed | yes | no | yes | no | yes | yes | no | no |
| USD cost per correct | yes | no | no | no | no | no | no | no |
| Latency avg / p50 / p95 | yes | no | no | no | partial | median only | no | no |
| Per-category breakdown | yes | no | yes | yes | yes | yes | partial | no |
| Open-source benchmark runner | yes | yes | partial | yes | partial | yes | no | partial |
| Per-case run JSONs at fixed seed | no | no | no | no | no | no | no | no |
| Judge-adversarial FPR probe | yes | no | no | no | no | no | no | no |
| Cross-vendor cross-vendor table | yes | no | no | partial | partial | yes | no | no |

The full audit framework is at [Memory Benchmark Transparency Audit](https://agentos.sh/en/blog/memory-benchmark-transparency-audit). [`results/runs/`](https://github.com/framerslab/agentos-bench/tree/master/results/runs) in agentos-bench holds a Git LFS pointer file for the run JSON behind each published number, and GitHub's LFS store holds none of those objects, so the per-case JSONs cannot be downloaded from the repository. The footnotes of [`results/LEADERBOARD.md`](https://github.com/framerslab/agentos-bench/blob/master/results/LEADERBOARD.md) give each run's file name, cost and per-category results.

## Reproducing

The 85.6% LongMemEval-S headline:

```bash
git clone https://github.com/framerslab/agentos-bench
cd agentos-bench
pnpm install && pnpm build

# Download LongMemEval-S into data/longmemeval/longmemeval_s.json
node dist/cli.js setup --benchmark longmemeval-s

# Set OPENAI_API_KEY and COHERE_API_KEY in your environment
NODE_OPTIONS="--max-old-space-size=8192" node dist/cli.js run longmemeval-s \
  --reader gpt-4o \
  --memory full-cognitive --replay ingest \
  --hybrid-retrieval --rerank cohere \
  --embedder-model text-embedding-3-small \
  --reader-router min-cost-best-cat-2026-04-28 \
  --concurrency 5 \
  --bootstrap-resamples 10000 \
  --seed 42
```

The 70.2% LongMemEval-M headline adds `--rerank-candidate-multiplier 5`, `--reader-top-k 5` and `--hyde` to the S command:

```bash
node dist/cli.js setup --benchmark longmemeval-m

NODE_OPTIONS="--max-old-space-size=8192" node dist/cli.js run longmemeval-m \
  --reader gpt-4o \
  --memory full-cognitive --replay ingest \
  --hybrid-retrieval --rerank cohere --rerank-candidate-multiplier 5 \
  --reader-top-k 5 \
  --hyde \
  --embedder-model text-embedding-3-small \
  --reader-router min-cost-best-cat-2026-04-28 \
  --concurrency 5 \
  --bootstrap-resamples 10000 \
  --seed 42
```

Both runs write a per-case run JSON under `results/runs/`. `--seed 42` fixes the bootstrap resampling behind the confidence intervals; without `--seed` the resampling draws from `Math.random`, so the intervals differ from run to run. The full bench leaderboard is at [`results/LEADERBOARD.md`](https://github.com/framerslab/agentos-bench/blob/master/results/LEADERBOARD.md) in agentos-bench.

## Related blog posts

- [LongMemEval State of the Art (2026): AgentOS 85.6% / 70.2%](https://agentos.sh/en/blog/agentos-memory-sota-longmemeval) — both current headlines, Pareto-win decomposition, negative findings
- [Memory Benchmark Transparency: Why LongMemEval and LOCOMO Numbers Don't Compare](https://agentos.sh/en/blog/memory-benchmark-transparency-audit) — the 12-axis methodology audit
- [Cognitive Memory architecture (docs)](/features/cognitive-memory) — the 8 neuroscience-backed mechanisms behind the retrieval stack
- [Guardrails Architecture & Premise Contradiction Guardrail (docs)](/features/guardrails-architecture#premise-contradiction-guardrail) — Phase-1 anti-sycophancy verification before memory writes
- [Generalized Mind Instances (GMI)](/architecture/gmi) — persistent memory, persona modulation, and runtime turn orchestration

## References

- Wu et al., LongMemEval (ICLR 2025). [arXiv:2410.10813](https://arxiv.org/abs/2410.10813).
- Maharana et al., LOCOMO (ACL 2024). [aclanthology.org](https://aclanthology.org/2024.acl-long.747.pdf).
- Penfield Labs LOCOMO audit (April 2026). [dev.to/penfieldlabs](https://dev.to/penfieldlabs/we-audited-locomo-64-of-the-answer-key-is-wrong-and-the-judge-accepts-up-to-63-of-intentionally-33lg).
- Sumers et al., CoALA (cognitive architectures for language agents). [arXiv:2309.02427](https://arxiv.org/abs/2309.02427).
- Packer et al., MemGPT. [arXiv:2310.08560](https://arxiv.org/abs/2310.08560). Now part of [Letta](https://www.letta.com/blog/memgpt-and-letta).
- Northcutt et al., Pervasive label errors in test sets (NeurIPS 2021). [arXiv:2103.14749](https://arxiv.org/abs/2103.14749).
