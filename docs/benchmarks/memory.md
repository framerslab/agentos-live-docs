---
title: "LongMemEval-S, LongMemEval-M & LoCoMo Memory Benchmarks"
sidebar_label: "Long-horizon memory"
sidebar_position: 1.4
displayed_sidebar: guideSidebar
description: "Matched-reader LongMemEval-S (84.2% gpt-4o; 87.8% gpt-6.3-astra; 85.6% $0 ONNX in 4.80 s mean), LongMemEval-M (70.2%) and five-system LoCoMo."
keywords:
  - longmemeval benchmark
  - longmemeval s and m
  - locomo benchmark
  - ai memory benchmark
  - Mastra, AgentOS, ElizaOS, agentmemory (rohitg00) and Mem0
  - memory library comparison
---

We test whether an AI agent can find the right fact in a long history of past chats, how long that takes, and what it costs. The tests are **[LongMemEval-S](https://arxiv.org/abs/2410.10813)** (115K tokens across 50 sessions per haystack), **LongMemEval-M** (1.5M tokens across 500 sessions per haystack), and **[LoCoMo](https://aclanthology.org/2024.acl-long.747.pdf)** (two-speaker multi-month conversations).

[Benchmark Harness (`framerslab/agentos-bench`)](https://github.com/framerslab/agentos-bench) · [Full Memory Leaderboard (`results/LEADERBOARD.md`)](https://github.com/framerslab/agentos-bench/blob/master/results/LEADERBOARD.md) · [4-System Unseen LongMemEval Engineering Post (agentos.sh)](https://agentos.sh/blog/four-agent-memory-systems-unseen-longmemeval/) · [Anti-gaslighting benchmarks](/benchmarks/anti-gaslighting) · [Persona continuity and sizing](/benchmarks/personas)

## Summary of memory results {#summary-of-long-horizon-memory-results}

- **Full 500-question LongMemEval-S (50 sessions):** On a matched `gpt-4o` reader, **EmergenceMem Internal** (closed SaaS) reports **86.0%**, **Mastra Observational Memory** self-reports **84.8%** (424/500 per-question; **84.23%** 6-category mean with a `gemini-flash` observer), **AgentOS Canonical Hybrid** scores **84.2%** (421/500), **EmergenceMem Simple Fast** scores **80.6%** (403/500), and **Zep / Graphiti** reports **71.2%**. In single-library AgentOS reader ablations, AgentOS scores **87.8%** (439/500) on `gpt-6.3-astra` with Cohere `rerank-v3.5` (82.6% on a second Claude judge), **86.4%** (432/500, 1.81 s query p50, $0.0118/case) on `gpt-6.2-sol` with Cohere `rerank-v3.5`, **85.6%** (428/500, **4.80 s mean** end-to-end latency = 4,801 ms including 50-session ingest, $0.0140/case) on `gpt-6.2-sol` with `$0` local `MiniLM-L6` ONNX reranking (`@framers/agentos@0.27.7`), and **74.2%** (371/500) on our live runtime path where the agent decides when to open its memory. Across different generator models, seven projects self-report higher scores on the same 500 questions: ContextStream at **96.8%** (484/500, Claude Opus 5.5 generator, GPT-4o judge), Hindsight at **94.6%** (Gemini 3.1 Pro generator), Mem0 managed platform at **94.4%**, Supermemory at **94.0%**, Mastra Observational Memory at **93.6%** (468/500 per-question; **94.87%** unweighted 6-category mean on `gpt-5-mini`), `rohitg00/agentmemory` at **92.6%** (463/500, Claude Sonnet 5.5 generator, GPT-4o judge; its own report marks the run as not comparable), and Honcho at **90.4%** (Claude Haiku 4.5 generator).
- **50-session LongMemEval-S across four libraries (20 shared cases):** On 20 held-out 50-session conversations with `gpt-4o-mini` for all four libraries, **Mastra `semanticRecall`** led at **19/20**, **AgentOS Hybrid** and **ElizaOS** each scored **18/20**, and **Mem0** scored **13/20**.
- **500-session LongMemEval-M (1.5M tokens):** AgentOS scores **70.2%**, and the benchmark paper's best `gpt-4o` setup scores **72.0%**. In a separate test on three timed histories, limiting the entity-graph walk made recall **4.65x** faster than our own earlier version.
- **LoCoMo with five systems.** The strict scores on `@framers/agentos@0.27.7` were AgentOS 68/100, Mastra 68/100, ElizaOS 62/100, agentmemory (rohitg00) 60/100, Mem0 44/100. The differences among the top four were within the run’s noise (`p = 1.000` between AgentOS and Mastra). AgentOS loaded all 10 conversations in 21.7 s (vs. 518.0 s on Mastra).

## What is Hybrid Recall (Architecture, Defaults & Configuration) {#what-is-hybrid-recall}

1. **Why Hybrid Recall exists:** Pure dense vector retrieval matches paraphrased questions (`30–31 / 32` on multi-session paraphrase probes) while blurring exact IDs, dates, ticket numbers, and codes; pure `FTS5` / `BM25` lexical search catches exact tokens while scoring `14 / 32` on paraphrases. Hybrid Recall runs **3 parallel legs** from **1 query embedding** (`$0` external vendor calls) — **Dense semantic** (cosine similarity + 6-signal cognitive score), **Lexical exact-words** (`SQLite FTS5` / `PostgreSQL tsvector` via `@framers/sql-storage-adapter`, or an in-process lexical index when running without a SQL store, plus an exact-words reserve slot on memory questions), and **Recency** (plus an optional Layer-2 [`graphRag: true`](/features/stacked-graphrag) leg) — fused via **Reciprocal Rank Fusion (`RRF`)**, optionally re-ordered by the in-process **`$0` local MiniLM-L6 ONNX cross-encoder worker pool** (`0.7 × normalized fused + 0.3 × cross-encoder`), and expanded with **`±1` adjacent turn neighbors** (`neighborExpansion: {}`) inside a `6,400`-token (`<= 20%` context) budget.
2. **Is it on by default?** No — `gmi({ memory: true })` and `gmi({ cognition: 'full' })` default to `retrieval: 'dense'`, `rerank: 'none'`, and `neighborExpansion: undefined`. Enable the exact Hybrid Recall configuration benchmarked below through `memory.recall`:

```typescript
import { gmi } from '@framers/agentos';

const assistant = gmi({
  model: 'openai:gpt-4o',
  learning: { agentKey: 'support-assistant' },
  memory: {
    store: { path: './support-assistant.sqlite' }, // omit store + learning for in-process memory
    recall: {
      retrieval: 'hybrid',
      neighborExpansion: {}, // ±1 adjacent turn neighbors (prevTraceId / nextTraceId)
      rerank: {
        kind: 'local',
        model: 'Xenova/ms-marco-MiniLM-L-6-v2',
        // Replace with the 40-char lowercase Hugging Face commit SHA of your pinned cross-encoder weights:
        revision: 'c5a4f92e1a1b5b8c2a6b9e7a2f6e1c5a4f92e1a1',
        workerPoolSize: 2,
      },
    },
  },
});
```

## 50-session recall across four libraries (20 shared cases) {#unseen-longmemeval-s-head-to-head-n--20-identical-unseen-cases}

We gave all four libraries the same 20 previously unseen questions (seed 20261211, all tuning and pilot IDs excluded up front, `text-embedding-3-small` embeddings, blind `gpt-6.2-sol` judge). Each question had 50 sessions of conversation history. We tested factual recall with the contradiction guard turned off; to see how Mastra, ElizaOS, and Mem0 perform with and without [`createPremiseGuard()`](/features/premise-contradiction-guardrail), see [Cross-library premise guard results](/benchmarks/anti-gaslighting#paired-cross-library-createpremiseguard-lift).

![Unseen LongMemEval-S Accuracy vs. Cost and Latency Pareto scatter on matched gpt-4o-mini and text-embedding-3-small across 20 unseen 50-session questions: Mastra semanticRecall scores 95% (19/20) at 72.8s and $0.0210/case, AgentOS Hybrid scores 90% (18/20) with 22.0s mean and $0.0125/case on the 30-case gpt-4o-mini Oracle slice (28/30 = 93.3%), ElizaOS Memory Runtime scores 90% (18/20) at 106.9s and $0.0127/case, and Mem0 OSS scores 65% (13/20) at 480.0s (8 min) and $0.0626/case.](/img/evals/longmemeval-pareto-scatter.svg)

| Library (matched `gpt-4o-mini`) | Reader | Correct (n = 20) | Mean time | Cost / case |
| --- | --- | ---: | ---: | ---: |
| **Mastra `semanticRecall`** | `gpt-4o-mini` | **19/20 (95.0%)** | 72.8 s | $0.0210 |
| **AgentOS Hybrid** | `gpt-4o-mini` | 18/20 (90.0%) | **22.0 s**† | **$0.0125**† |
| ElizaOS Memory Runtime | `gpt-4o-mini` | 18/20 (90.0%) | 106.9 s | $0.0127 |
| Mem0 OSS | `gpt-4o-mini` | 13/20 (65.0%) | 480.0 s (8.0 min) | $0.0626 |

*†AgentOS `gpt-4o-mini` timing (`22.0 s` mean, `$0.0125`/case) was recorded across the 30-case unseen `gpt-4o-mini` Oracle comparison (`28/30 = 93.3%`, tying the `28/30` gold-context Oracle ceiling) that contains these 20 shared questions (`3.3x` faster than Mastra, `4.9x` faster than ElizaOS, and `21.8x` faster than Mem0 OSS).*

### AgentOS Reader-Model Ablations (Single Library, n = 20)

AgentOS-only runs on `gpt-6.2-sol` over the same 20 unseen 50-session histories are reported separately so reader-model upgrades are not mixed with `gpt-4o-mini` peer libraries:

| AgentOS configuration | Reader | Correct (n = 20) | Mean time | Cost / case |
| --- | --- | ---: | ---: | ---: |
| **AgentOS Hybrid (Cohere `rerank-v3.5`)** | `gpt-6.2-sol` | **20/20 (100.0%)** (17/20 Claude) | 48.9 s | ~$0.0135‡ |
| **AgentOS Hybrid (`$0` local MiniLM-L6 ONNX, `0.27.7`)** | `gpt-6.2-sol` | **19/20 (95.0% `gpt-4o` judge)** / **18/20 (90.0% `gpt-6.2-sol` judge)** | **5.27 s** (5,267 ms) | $0.0139 |
| **AgentOS GMI + Entity Graph** | `gpt-6.2-sol` | 19/20 (95.0%) | 156.7 s | $0.0127 |
| **AgentOS Dense GMI** | `gpt-6.2-sol` | 18/20 (90.0%) | 118.0 s | $0.0126 |
| Full-context ceiling (~115K tokens, all 50 sessions in prompt) | `gpt-6.2-sol` | 19/20 (95.0%) (17/20 Claude) | 2.5 s | $0.2105 |

*‡AgentOS Hybrid (`gpt-6.2-sol`) logged $0.0115/case in reader and judge tokens without encode embeddings; adding ~250 `text-embedding-3-small` calls (~$0.002/case) puts all-in spend near $0.0135/case. For one question over fixed text, sending all 50 sessions (~115K tokens) in one `gpt-6.2-sol` prompt scored 19/20 in 2.5 s for $0.2105.*

![Recall and accuracy by memory setup: Bounding the Layer 1 entity spreading-activation walk cuts 500-session LongMemEval-M latency from 9,302s to 2,000s per case (4.65x faster than our earlier version, 0 errors, three timed histories); on unseen LongMemEval-S, Dense GMI scores 90.0% (18/20) and Hybrid + Rerank reaches 93.3% (28/30), tying the Oracle Gold Ceiling.](/img/evals/memory-recall-journey.svg)

<details>
<summary>How this was measured (confidence intervals, judges, and JSON receipts)</summary>

- **95% confidence ranges at n = 20:** Mastra 19/20 ([76.4%, 99.1%]), AgentOS Hybrid (`gpt-4o-mini`) 18/20 ([69.9%, 97.2%]), ElizaOS 18/20 ([69.9%, 97.2%]), Mem0 13/20 ([43.3%, 81.9%]), AgentOS Hybrid (`gpt-6.2-sol`) 20/20 ([83.9%, 100.0%]), and Full-context 19/20 ([76.4%, 99.1%]) overlap broadly at n = 20.
- **Judge disclosure:** The timed AgentOS Hybrid run (48.9 s) used `gpt-6.2-sol` as both reader and primary judge. Independent cross-grading with `claude-sonnet-5-5` scored the same AgentOS `gpt-6.2-sol` answers 17/20 (and Full-context 17/20). Third-party adapters live under `vendors/` in [`framerslab/agentos-bench`](https://github.com/framerslab/agentos-bench), with raw results in [`longmemeval-s-unseen-vendor-head2head.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/longmemeval-s-unseen-vendor-head2head.json) and [`longmemeval-s-unseen-option-b.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/longmemeval-s-unseen-option-b.json) (18/20 under `gpt-6.2-sol`, 19/20 under `gpt-4o-2024-08-06`).

</details>

## Full 500-question LongMemEval-S (50 sessions, 115K tokens) {#full-n--500-longmemeval-s-115k-tokens-50-sessions-per-haystack}

Dataset: `data/longmemeval/longmemeval_s.json` (N = 500). To avoid ranking different generator models on a single axis, we separate the matched `gpt-4o` cross-system comparison from AgentOS single-library reader ablations and multi-model third-party self-reports.

### Matched `gpt-4o` cross-system comparison (N = 500)

All five entries below use `gpt-4o` as the reader/generator model and `gpt-4o` judging:

| System (`gpt-4o` reader) | Accuracy | $/correct ($/case) | Latency | Source |
|---|---:|---:|---:|---|
| EmergenceMem Internal (closed-source SaaS, `gpt-4o`) | 86.0% | not published | 5,650 ms p50 | [emergence.ai](https://www.emergence.ai/blog/sota-on-longmemeval-with-rag) |
| Mastra Observational Memory (self-reported, `gpt-4o` + `gemini-flash` observer) | 84.8% (424/500; 84.23% 6-category mean) | not published | not published | [mastra.ai](https://mastra.ai/research/observational-memory) |
| **AgentOS canonical-hybrid + Cohere rerank (Apache-2.0, Apr 2026)** | **84.2%** (421/500) | not published | not published | [`results/LEADERBOARD.md`](https://github.com/framerslab/agentos-bench/blob/master/results/LEADERBOARD.md) |
| EmergenceMem Simple Fast (no-license repo, rerun in `agentos-bench`, `gpt-4o`) | 80.6% (403/500) | $0.0587 (with judge) | 3,703 ms query p50 | [vendor adapter](https://github.com/framerslab/agentos-bench/blob/master/vendors/emergence-simple-fast/) |
| Zep / Graphiti (`gpt-4o`, paper Table 2) | 71.2% | not published | not published | [arXiv:2501.13956 Table 2](https://arxiv.org/abs/2501.13956) |

### AgentOS Reader-Model Ablations (Single Library, N = 500)

All AgentOS rows below were graded by `gpt-4o-2024-08-06` in `agentos-bench`:

| AgentOS configuration | Reader | Accuracy | $/correct ($/case) | Latency | Source |
|---|---|---:|---:|---:|---|
| **AgentOS Hybrid + Cohere `rerank-v3.5` (Apache-2.0)** | `gpt-6.3-astra` | **87.8%** (439/500) | **$0.0524**† ($0.0460†) | **2,310 ms** query p50 (52.3 s w/ ingest) | [`longmemeval-s-n500-single-reader.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/longmemeval-s-n500-single-reader.json) |
| **AgentOS Hybrid + Cohere `rerank-v3.5` (Apache-2.0)** | `gpt-6.2-sol` | **86.4%** (432/500) | **$0.0137**† (**$0.0118**†) | **1,809 ms** query p50 (46.4 s w/ ingest) | [`longmemeval-s-n500-single-reader.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/longmemeval-s-n500-single-reader.json) |
| **AgentOS Hybrid + `$0` local MiniLM-L6 ONNX (`0.27.7`, Apache-2.0)** | `gpt-6.2-sol` | **85.6%** (428/500) | **$0.0164** (**$0.0140**) | **4.80 s mean** (4,801 ms w/ ingest) | [`longmemeval-s-n500-option-b.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/longmemeval-s-n500-option-b.json) |
| AgentOS canonical-hybrid + category router (Apr 2026) | `gpt-4o` + retired `gpt-5-mini` | 85.6% (428/500) | $0.0090 | 3,558 ms query p50 | [LongMemEval study](https://agentos.sh/blog/agentos-memory-sota-longmemeval/) |
| **AgentOS Hybrid (RRF, no cross-encoder rerank, Apache-2.0)** | `gpt-6.2-sol` | **84.4%** (422/500) | **$0.0127** ($0.0107) | 61.4 s end-to-end | [`longmemeval-s-n500-single-reader.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/longmemeval-s-n500-single-reader.json) |
| **AgentOS Agentic GMI (live runtime `read_memory_page` + local rerank)** | `gpt-6.2-sol` | **74.2%** (371/500) | **$0.0100** | 261.9 s live replay | [`longmemeval-s-n500-single-reader.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/longmemeval-s-n500-single-reader.json) |

### Multi-model third-party self-reports (unmatched generator models, N = 500)

Vendor teams below report LongMemEval-S scores across non-`gpt-4o` generator models and differing observer/judge pipelines:

| System (self-reported) | Disclosed generator & judge | Accuracy | Source |
|---|---|---:|---|
| ContextStream | Claude Opus 5.5 generator, GPT-4o judge | 96.8% (484/500) | [contextstream.io](https://contextstream.io/benchmarks) |
| Hindsight | Gemini 3.1 Pro generator, Gemini 2.5 Flash-Lite judge | 94.6% | [benchmarks.hindsight.ai](https://benchmarks.hindsight.ai/benchmarks) |
| Mem0 managed platform | not disclosed on evaluation page | 94.4% | [docs.mem0.ai](https://docs.mem0.ai/core-concepts/memory-evaluation) |
| Supermemory‡ | newer reader configurations (research page) | 94.0% | [supermemory.ai](https://supermemory.ai/research/) |
| Mastra Observational Memory | `gpt-5-mini` + `gemini-2.5-flash` observer | 93.6% (468/500; 94.87% 6-category mean) | [mastra.ai](https://mastra.ai/research/observational-memory) |
| `rohitg00/agentmemory`* | Claude Sonnet 5.5 generator, GPT-4o judge | 92.6% (463/500) | [`rohitg00/agentmemory`](https://github.com/rohitg00/agentmemory/blob/03e50c6491c61261e3bdcb089bf32d4ab21e5e09/website/public/longmemeval-answers.json) |
| Honcho | Claude Haiku 4.5 generator | 90.4% | [honcho.dev](https://honcho.dev/evals/) |

A second judge, `claude-sonnet-5-5`, graded the same AgentOS answers lower: 82.6% (413/500) for `gpt-6.3-astra` and 79.0% (395/500) for `gpt-6.2-sol`. Automatic pre-turn hybrid retrieval (84.4% on `gpt-6.2-sol`) scored 10.2 points above optional tool-gated `read_memory_page` calls on the live runtime path (74.2% on `gpt-6.2-sol`, 61.6% on `gpt-4o`).

<details>
<summary>How this was measured (confidence intervals, judges, and JSON receipts)</summary>

- **95% confidence intervals and judge agreement:** AgentOS `gpt-6.3-astra` 87.8% ([84.6%, 90.4%]; Claude cross-grade 82.6%, 93.6% agreement, kappa = 0.748), `gpt-6.2-sol` + Cohere 86.4% ([83.1%, 89.1%]; Claude 79.0%, 91.4% agreement, kappa = 0.702), April routed 85.6% ([82.3%, 88.4%], calibrated across the 500 questions without a hold-out split), `gpt-6.2-sol` RRF 84.4% ([81.0%, 87.3%]), `gpt-4o` + Cohere 84.2% ([80.7%, 87.1%]), EmergenceMem Simple Fast 80.6% ([76.9%, 83.8%]), and Agentic GMI 74.2% ([70.2%, 77.8%]).
- **Per-category `gpt-6.3-astra` accuracy (439/500):** 100.0% (56/56) `single-session-assistant`, 98.6% (69/70) `single-session-user`, 92.3% (72/78) `knowledge-update`, 86.7% (26/30) `single-session-preference`, 83.5% (111/133) `temporal-reasoning`, and 79.0% (105/133) `multi-session` (25/30 = 83.3% on `_abs` abstention items).
- **Cost scope (†), Supermemory note (‡) and rohitg00/agentmemory note (*):** † covers OpenAI reader, embedding, and primary `gpt-4o-2024-08-06` judge spend; external Cohere `rerank-v3.5` fees and Anthropic cross-grading (~$0.29 per 500-case audit) are billed separately. ‡ Supermemory's research page publishes 94.0% and 91.4% across newer reader configurations (replacing an earlier 81.6% `gpt-4o` listing). Cross-provider vendor setups are compared in our [Memory Benchmark Transparency Audit](https://agentos.sh/blog/memory-benchmark-transparency-audit/). * The run used the project's BM25 search component on the cleaned LongMemEval-S file with `k = 30` and a custom reader prompt capped at 5,012 tokens. Its own report sets `comparable: false` for those reasons.

</details>

## 500-session LongMemEval-M (1.5M tokens) {#full-n--500-longmemeval-m-15m-tokens-500-sessions-per-haystack}

Each LongMemEval-M haystack spans roughly 1.5M tokens across 500 sessions, exceeding standard 128K to 200K context windows:

| System | Accuracy | License | Source |
|---|---:|---|---|
| LongMemEval paper, strongest GPT-4o (round, Top-10) | 72.0% | open repo | [Wu et al. ICLR 2025, Table 3](https://arxiv.org/abs/2410.10813) |
| AgentBrain | 71.7% (Test 0) | closed-source SaaS | [github.com/AgentBrainHQ](https://github.com/AgentBrainHQ) |
| LongMemEval paper, GPT-4o session Top-5 | 71.4% | open repo | [Wu et al. ICLR 2025, Table 3](https://arxiv.org/abs/2410.10813) |
| **AgentOS (`sem-embed` + reader-router + `top-K=5`)** | **70.2%** (351/500, $0.0078/correct) | **Apache-2.0** | [LongMemEval study](https://agentos.sh/blog/agentos-memory-sota-longmemeval/) |
| LongMemEval paper, GPT-4o round Top-5 | 65.7% | open repo | [Wu et al. ICLR 2025, Table 3](https://arxiv.org/abs/2410.10813) |
| Mastra Observational Memory, ElizaOS, Mem0, Zep, EmergenceMem, Supermemory, Hindsight, Letta | not published | various | report S only |

In a separate timing pass across three 500-session histories, bounding the Layer 1 entity-graph spreading-activation walk reduced per-case recall time from 9,302 s to 2,000 s (4.65x faster than our own earlier version, 0 runtime errors).

## Two-speaker LoCoMo with five systems {#locomo}

The 31 December 2026 run replaces the 30 December table, which understated Mastra’s score because our adapter cut short the neighbouring messages it retrieved.

We asked each system the same 100 questions about 10 conversations. All five used `text-embedding-3-small` and reader prompt `v13`. The differences among the top four scores were within the run’s noise.

| System and configuration | Reader | Strict accuracy | Load time for 10 chats | Median query | Cost per question (per correct answer) |
| --- | --- | ---: | ---: | ---: | ---: |
| **AgentOS 0.27.7 (hybrid search, ±1 neighbors, pooled MiniLM-L6)** | `gpt-4o-2024-08-06` | **68/100** | **21.7 s** | 1,843 ms | $0.0055 ($0.0081) |
| **Mastra (`@mastra/core` 1.91.0, `semanticRecall`)** | `gpt-4o-2024-08-06` | **68/100** | 518.0 s | 1,430 ms | $0.0056 ($0.0083) |
| ElizaOS 1.7.2 | `gpt-4o-2024-08-06` | 62/100 | 108.4 s | 1,212 ms | $0.0040 ($0.0065) |
| agentmemory (rohitg00) 0.9.40 | `gpt-4o-2024-08-06` | 60/100 | 1,405.1 s | 1,325 ms | $0.0041 ($0.0068) |
| Mem0 OSS 2.4.6 (`gpt-4o-mini` fact extraction) | `gpt-4o-2024-08-06` | 44/100 | 6,209.1 s | 1,468 ms | $0.0064 ($0.0144) |

AgentOS tied Mastra at 68/100 while loading the 10 conversations in 21.7 s vs. 518.0 s on Mastra (2.2 s vs. 51.8 s per conversation). With its 2-worker pooled local ONNX reranker and ±1 exchange neighbor expansion, its median answer time was 1,843 ms, compared with 1,212 to 1,468 ms for the un-reranked systems.

We ran agentmemory (rohitg00) in `remember-smart-search-expanded` mode. Its load time excludes engine download and startup. The costs in the table exclude judging.

On 30 December, AgentOS scored 54 of 100 with `gpt-4o-mini` as reader. We did not repeat that run on 31 December.

<details>
<summary>How we sampled questions and checked the judges</summary>

We sampled 20 questions per category with seed `20261228`. Each system loaded each conversation into a fresh store. Queries could only read that store. Each system retrieved up to 20 items in its own format. The [receipt](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/locomo-vendor-head2head.json) lists those formats.

The strict judge was `gpt-4o-2024-08-06`. The lenient judge was `gpt-4o-mini-2024-07-18`. The strict judge accepted 1 of 50 deliberately wrong answers. The lenient judge accepted 0 of 50.

The exact McNemar test compared AgentOS 0.27.7 with each other system on the same questions. The strict results gave `p = 1.000` against Mastra, `p = 0.180` against ElizaOS, `p = 0.115` against agentmemory (rohitg00) and `p = 0.000039` (`p < 0.001`) against Mem0.

Each system answered 20 questions per category. We report [strict passes by category](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/README.md#2b-locomo-with-five-systems). The intervals are 95% Wilson intervals for overall strict accuracy.

- **AgentOS 0.27.7** got 15 single-hop, 12 multi-hop, 17 temporal, 9 open-domain and 15 adversarial questions right (58.3%–76.3%).
- **Mastra** got 14 single-hop, 14 multi-hop, 17 temporal, 9 open-domain and 14 adversarial questions right (58.3%–76.3%).
- **ElizaOS** got 13 single-hop, 11 multi-hop, 15 temporal, 8 open-domain and 15 adversarial questions right (52.2%–70.9%).
- **agentmemory (rohitg00)** got 13 single-hop, 11 multi-hop, 14 temporal, 7 open-domain and 15 adversarial questions right (50.2%–69.1%).
- **Mem0** got 5 single-hop, 7 multi-hop, 10 temporal, 6 open-domain and 16 adversarial questions right (34.7%–53.8%).

**Unpaired April 2026 baseline.** Our April 2026 out-of-distribution LoCoMo run (51.5% across all 1,986 questions, [49.2%, 53.7%], 1,453 ms p50, $0.0099/correct) used `CharHashEmbedder` lexical n-gram hashes with Cohere reranking and included no third-party adapters.

</details>

## Grading and disclosure checklist (10 criteria) {#methodology-disclosure-10-comparison-criteria}

We chose these ten criteria ourselves. Some of our own rows above have cells marked "not published", "not timed", or "unreported".

| Criterion | AgentOS | Mem0 | Mastra | Supermemory | Zep | Emergence | Letta | MemPalace |
|---|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|
| Aggregate accuracy | yes | yes | yes | yes | yes | yes | partial | yes |
| 95% confidence interval | yes | no | no | no | partial | no | no | no |
| Per-category 95% interval | yes | no | no | no | no | no | no | no |
| Reader model disclosed | yes | yes | yes | partial | yes | yes | no | no |
| Observer / ingest model disclosed | yes | yes | yes | no | yes | yes | no | no |
| USD cost per correct | yes | no | no | no | no | no | no | no |
| Latency avg / p50 / p95 | yes | yes | no | no | partial | median only | no | no |
| Per-category breakdown | yes | yes | yes | yes | yes | yes | partial | no |
| Open-source benchmark runner | yes | yes | partial | yes | partial | yes | no | partial |
| Judge-adversarial FPR probe | yes | no | no | no | no | no | no | no |

## Reproducing the runs {#reproducing}

```bash
git clone https://github.com/framerslab/agentos-bench
cd agentos-bench
pnpm install && pnpm build

# Download LongMemEval-S into data/longmemeval/longmemeval_s.json
node dist/cli.js setup --benchmark longmemeval-s

# Run full N=500 LongMemEval-S single-reader headline (87.8% gpt-6.3-astra; swap --reader gpt-6.2-sol for 86.4% at ~$0.0118/case)
NODE_OPTIONS="--max-old-space-size=8192" node dist/cli.js run longmemeval-s \
  --reader gpt-6.3-astra \
  --memory full-cognitive --replay ingest \
  --hybrid-retrieval --rerank cohere \
  --embedder-model text-embedding-3-small \
  --judge-model gpt-4o-2024-08-06 \
  --concurrency 3 \
  --bootstrap-resamples 10000 \
  --seed 42
```

For LongMemEval-M (70.2%), run `node dist/cli.js setup --benchmark longmemeval-m` and pass `--reader-router min-cost-best-cat-2026-04-28 --rerank-candidate-multiplier 5 --reader-top-k 5 --hyde` on `longmemeval-m`. Because OpenAI retired `gpt-5-mini` after the April 2026 run, the CLI substitutes the active mini reader on routed categories; historical per-case outputs are archived in `results/LEADERBOARD.md`.

## Result receipts and primary citations {#result-receipts--primary-citations}

### JSON receipts and harness source {#reproducible-json-receipts--harness-source}

- [LongMemEval-S N = 500 single-reader results (`longmemeval-s-n500-single-reader.json`)](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/longmemeval-s-n500-single-reader.json): Full 500-question LongMemEval-S single-reader Cohere-reranked `gpt-6.3-astra` (**87.8%**, 439/500) and `gpt-6.2-sol` (**86.4%**, 432/500), un-reranked `gpt-6.2-sol` (84.4%, 422/500), and tool-gated Agentic GMI (74.2% `gpt-6.2-sol` / 61.6% `gpt-4o`)
- [LongMemEval-S N = 500 `$0` local ONNX single-reader (`longmemeval-s-n500-option-b.json`)](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/longmemeval-s-n500-option-b.json): Full 500-question LongMemEval-S on `gpt-6.2-sol` with pooled `$0` local MiniLM-L6 ONNX cross-encoder reranking (**85.6%**, 428/500 primary; 85.2% secondary; 84.2% consensus; **4.80 s mean** end-to-end latency = 4,801 ms w/ ingest; $0.0140/case)
- [20-case and 30-case unseen comparison (`longmemeval-s-unseen-vendor-head2head.json`)](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/longmemeval-s-unseen-vendor-head2head.json) and [20-case `$0` local ONNX receipt (`longmemeval-s-unseen-option-b.json`)](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/longmemeval-s-unseen-option-b.json): Matched `gpt-4o-mini` unseen 50-session LongMemEval-S runs (n = 20, seed 20261211, blind `gpt-6.2-sol` judge) across Mastra `semanticRecall` (19/20), AgentOS Hybrid (18/20; 28/30 = 93.3% at 22.0 s mean and $0.0125/case on the 30-case `gpt-4o-mini` gold-context Oracle slice), ElizaOS (18/20), and Mem0 OSS (13/20), plus separate AgentOS `gpt-6.2-sol` ablations (20/20 Cohere; 19/20 `gpt-4o` judge / 18/20 `gpt-6.2-sol` judge in **5.27 s mean** with `$0` local ONNX)
- [LoCoMo with five systems and a wrong-answer probe (`locomo-vendor-head2head.json`)](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/locomo-vendor-head2head.json) covers 100 questions across 10 conversations. All systems used `gpt-4o-2024-08-06` with prompt `v13`. The strict judge accepted 1 of 50 wrong answers. The lenient judge accepted 0 of 50.
- [Full AgentOS memory leaderboard (`results/LEADERBOARD.md`)](https://github.com/framerslab/agentos-bench/blob/master/results/LEADERBOARD.md): Full memory leaderboard with footnotes across LongMemEval-S, LongMemEval-M, and LoCoMo
- [December 2026 receipts index (`results/2026-12/README.md`)](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/README.md): Receipts index and CLI reproduction commands
- [LongMemEval runner source (`src/benchmarks/longmemeval/`)](https://github.com/framerslab/agentos-bench/tree/master/src/benchmarks/longmemeval) and [LoCoMo runner source (`src/benchmarks/locomo/`)](https://github.com/framerslab/agentos-bench/tree/master/src/benchmarks/locomo): Runners, ingest replay, vendor adapters (`vendors/run-locomo-vendors.mjs`), and rubric judge implementations

### Academic and vendor citations {#academic--competitor-bibliography}

- Wu et al., *LongMemEval: Benchmarking Chat Assistants on Long-Term Interactive Memory*, ICLR 2025: [arXiv:2410.10813](https://arxiv.org/abs/2410.10813) · [Dataset (`xiaowu0162/longmemeval-cleaned`)](https://huggingface.co/datasets/xiaowu0162/longmemeval-cleaned)
- rohitg00, `agentmemory` (92.6% self-reported on LongMemEval-S, Claude Sonnet 5.5 generator and GPT-4o judge, run on 2026-12-28): [`website/public/longmemeval-answers.json`](https://github.com/rohitg00/agentmemory/blob/03e50c6491c61261e3bdcb089bf32d4ab21e5e09/website/public/longmemeval-answers.json)
- Mastra Team, *Observational Memory: 94.87% on LongMemEval*: [mastra.ai/research/observational-memory](https://mastra.ai/research/observational-memory)
- Chhikara et al., *Mem0: Building Production-Ready AI Agents with Scalable Long-Term Memory*: [arXiv:2504.19413](https://arxiv.org/abs/2504.19413)
- Supermemory Research (94.0% self-reported on LongMemEval-S): [supermemory.ai/research](https://supermemory.ai/research/)
- Emergence AI, "SOTA on LongMemEval with RAG": [emergence.ai](https://www.emergence.ai/blog/sota-on-longmemeval-with-rag)
- Rasmussen et al., *Zep: A Temporal Knowledge Graph Architecture for Agent Memory*: [arXiv:2501.13956](https://arxiv.org/abs/2501.13956)
- Latimer et al., *Hindsight is 20/20: Building Agent Memory that Retains, Recalls, and Reflects*: [arXiv:2512.12818](https://arxiv.org/abs/2512.12818) · [hindsight.vectorize.io](https://hindsight.vectorize.io/)
- ElizaOS: [`github.com/elizaOS/eliza`](https://github.com/elizaOS/eliza)
- Maharana et al., *Evaluating Very Long-Term Conversational Memory of LLM Agents (LoCoMo)*, ACL 2024: [aclanthology.org/2024.acl-long.747.pdf](https://aclanthology.org/2024.acl-long.747.pdf)
- Penfield Labs, *LoCoMo Answer-Key and Judge Audit*, 2026: [dev.to/penfieldlabs](https://dev.to/penfieldlabs/we-audited-locomo-64-of-the-answer-key-is-wrong-and-the-judge-accepts-up-to-63-of-intentionally-33lg)
