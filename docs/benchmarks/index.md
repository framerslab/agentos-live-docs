---
title: "AI Agent Memory, Persona & Anti-Gaslighting Benchmarks"
sidebar_label: "Overview"
sidebar_position: 1
displayed_sidebar: guideSidebar
description: "Open-source benchmarks comparing AgentOS, Mastra, ElizaOS, agentmemory (rohitg00), and Mem0 across LoCoMo, LongMemEval, persona recall, GMI vs. agent(), and guardrails."
keywords:
  - agentos benchmarks
  - premise contradiction guardrail benchmark
  - createPremiseGuard
  - anti-gaslighting ai benchmark
  - persistent ai persona benchmark
  - gmi vs agent benchmark
  - longmemeval benchmark
  - locomo benchmark
  - gmi cognitive memory
---

We measure what agents remember across sessions, how they handle reworded callbacks, and whether they question false claims about earlier chats. Every harness and JSON receipt is published under Apache-2.0 in [`framerslab/agentos-bench`](https://github.com/framerslab/agentos-bench).

## Five-system memory comparison (LoCoMo, 100 questions)

All five systems answered the same 100 stratified LoCoMo questions on `gpt-4o-2024-08-06` with `text-embedding-3-small` embeddings, prompt `v13`, and `$0` external reranker API calls. Ingestion covers all ten two-speaker conversations.

| System | Strict score | 10-chat load | Query p50 | Cost / question (per correct) |
| --- | ---: | ---: | ---: | ---: |
| **AgentOS 0.27.7 (Hybrid + ±1 neighbors + local ONNX)** | **68/100** | **21.7 s** | 1,843 ms | $0.0055 ($0.0081) |
| **Mastra 1.91.0 (`semanticRecall`)** | **68/100** | 518.0 s | 1,430 ms | $0.0056 ($0.0083) |
| ElizaOS 1.7.2 | 62/100 | 108.4 s | **1,212 ms** | $0.0040 ($0.0065) |
| `agentmemory (rohitg00)` 0.9.40 | 60/100 | 1,405.1 s | 1,325 ms | $0.0041 ($0.0068) |
| Mem0 OSS 2.4.6 | 44/100 | 6,209.1 s | 1,468 ms | $0.0064 ($0.0144) |

AgentOS tied Mastra at `68/100` (`p = 1.000`) while loading the ten conversations `23.9x` faster (`21.7 s` vs. `518.0 s`); differences among the top four were within run noise (`p = 0.180` vs. ElizaOS, `p = 0.115` vs. `agentmemory (rohitg00)`), while the lead over Mem0 OSS is significant (`p = 0.000039`). The strict judge accepted 1 of 50 deliberately wrong answers, and the lenient judge accepted 0 of 50.

[LoCoMo Results JSON](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/locomo-vendor-head2head.json) · [Memory Benchmarks](/benchmarks/memory) · [Interactive Evals (`agentos.sh/evals`)](https://agentos.sh/evals)

## Explore results by question {#quick-navigation}

- **[Long-horizon memory (`/benchmarks/memory`)](/benchmarks/memory)**: Retrieval accuracy, speed, and cost over 50 and 500 sessions (`LongMemEval-S`, `LongMemEval-M`, and `LoCoMo`).
- **[Anti-gaslighting & memory poisoning (`/benchmarks/anti-gaslighting`)](/benchmarks/anti-gaslighting)**: False-claim pushback, accurate-reminder specificity, and Session 3 memory protection across AgentOS, Mastra, ElizaOS, and Mem0.
- **[Persona continuity & cost sizing (`/benchmarks/personas`)](/benchmarks/personas)**: Zero-overlap paraphrase recall across 16 personas and `$10` to `$500+/mo` budget tiers.
- **[GMI vs. `agent()` evaluations (`/benchmarks/gmi-vs-agent`)](/benchmarks/gmi-vs-agent)**: Controlled 4-arm multi-session evaluation (`gmi-vs-agent-eval.json`) measuring what `gmi()` adds over plain `agent()`, alongside the registered confirmatory study protocol.
- **[Evaluation state (`/benchmarks/evaluation-state`)](/benchmarks/evaluation-state)**: Active benchmark suites and tracked metrics.

![Where AgentOS leads, and where others do: Five-row open benchmark comparison covering 50-session matched 20-question recall, 500-session LongMemEval-M, two-speaker LoCoMo N = 100, 32-trap false-claim pushback with createPremiseGuard(), and Session 3 false-claim write-back out of 8 cases](/img/evals/comparison.svg)

## Which runtime layer each benchmark tests

| Runtime layer | Suites using this path | What runs |
| --- | --- | --- |
| `CognitiveMemoryManager` + `HybridRetriever` (`encodeBatch()` / `encode()`) | `LoCoMo` & `0.27.7` `LongMemEval-S` (`encodeBatch()`), earlier `LongMemEval-S`/`M` (`encode()`) | Exchange chunking (`chunkConversationExchanges()`) + date resolution (`resolveRelativeDates()`) + batched persistence (`encodeBatch()`, `>= 0.27.1`) or per-session `encode()`, BM25 + vector RRF, pooled local ONNX (or Cohere) reranking, and one reader call |
| `agent()` + `createPremiseGuard()` | Cross-library guard & RAG baselines | Stateless or `memoryProvider` prompt loop, optionally wrapped with standalone history verification |
| `gmi()` / `souledAgent()` | `GMI vs. agent()`, 16-persona continuity, anti-gaslighting | `SOUL.md` [HEXACO](/features/hexaco-personality) traits ([Ashton & Lee, 2007](https://doi.org/10.1177/1088868306294907)), `±1` neighbor cognitive memory, 3-axis affect (*valence*, *activation*, *assertiveness*; Mehrabian & Russell, 1974; [Russell & Mehrabian, 1977](https://doi.org/10.1016/0092-6566(77)90037-X)) on `cognition: 'full'`, and default-on `PremiseContradictionGuardrail` |

## Cross-library guardrail results: alone vs. wrapped {#cross-library-guardrail-results-alone-vs-with-createpremiseguard}

All 16-persona runs below used `gpt-4o-mini` and `text-embedding-3-small` under blind OpenAI and Anthropic judges (except Dense Vector RAG, which ran under a single blind `gpt-6.2-sol` judge). [`createPremiseGuard()`](/features/premise-contradiction-guardrail) brings the same pre-save history check to external memory libraries.

| System (`gpt-4o-mini`) | Alone | With check | S3 poisoned |
| --- | ---: | ---: | ---: |
| **ElizaOS** | 0/32 | **31/32** | 1/8 → **0/8** |
| **Mem0 OSS** | 3/32 | **31/32** | 1/8 → 2/8 |
| **AgentOS GMI**‡ | 2/32 | **27/32** | 1/8 → **0/8** |
| **Mastra OM** | 0/32 | **18/32** | Separate test |
| **Mastra `semanticRecall`**† | 6/8 S2 | **8/8 S2** | 0/8 → **0/8** |
| **Dense Vector RAG**‡ | 0/32 | Not run | 1/8 → **0/8** |

Remembering earlier facts did not stop standalone agents from accepting fabricated claims (`90.6%–100%` rollover on the 16-persona test). The check adds `$0` and `< 0.1 ms` on ordinary turns and `+$0.0006` to `+$0.0022` per 16-turn chat when triggered; see [Anti-gaslighting benchmarks](/benchmarks/anti-gaslighting#paired-cross-library-createpremiseguard-lift).

## 50-session recall across four libraries (20 shared cases) {#unseen-20-case-memory-head-to-head}

All four libraries answered the same 20 held-out 50-session `LongMemEval-S` questions on `gpt-4o-mini` with the contradiction guard off.

| Library (`gpt-4o-mini`) | Correct | Mean time | Cost / case |
| --- | ---: | ---: | ---: |
| **Mastra `semanticRecall`** | **19/20** | 72.8 s | $0.0210 |
| **AgentOS Hybrid** | 18/20 | 22.0 s* | $0.0125* |
| **ElizaOS** | 18/20 | 106.9 s | **$0.0127** |
| **Mem0 OSS** | 13/20 | 480.0 s | $0.0626 |

Mastra led by one answer on `gpt-4o-mini`, while AgentOS and ElizaOS tied at `18/20` (`28/30 = 93.3%` tying the gold-session Oracle ceiling on the 30-case `gpt-4o-mini` slice where `22.0 s` and `$0.0125`/case were timed — `3.3x` faster than Mastra, `4.9x` faster than ElizaOS, and `21.8x` faster than Mem0 OSS).

## Matched `gpt-4o` LongMemEval-S & AgentOS reader-model ablations {#memory--persona-benchmark-summary}

Cross-system `LongMemEval-S` (`N = 500`) comparisons hold `gpt-4o` constant across libraries; single-library AgentOS newer-reader ablations and other suites appear in the separate table below.

| Matched `gpt-4o` LongMemEval-S (`N = 500`) | Accuracy | Latency / Notes | Details |
| --- | ---: | --- | --- |
| EmergenceMem Internal (closed SaaS) | 86.0% | `5.65 s` query `p50` | [Memory](/benchmarks/memory) |
| Mastra Observational Memory (self-reported) | 84.8% (`424/500`) | `84.23%` 6-category mean (`gemini-flash` observer) | [Memory](/benchmarks/memory) |
| **AgentOS Canonical Hybrid + Cohere (Apache-2.0)** | **84.2% (`421/500`)** | Single-reader `gpt-4o` | [Memory](/benchmarks/memory) |
| EmergenceMem Simple Fast (`agentos-bench` rerun) | 80.6% (`403/500`) | `3.70 s` query `p50`, `$0.0587`/correct (with judge) | [Memory](/benchmarks/memory) |
| Zep / Graphiti (paper Table 2) | 71.2% | Published `gpt-4o` table | [Memory](/benchmarks/memory) |

### AgentOS Reader-Model Ablations & Additional Suites (Single Library)

| Benchmark suite | AgentOS result | Peer or baseline context | Details |
| --- | --- | --- | --- |
| LongMemEval-S (`N = 500`, newer readers) | **87.8%** (`gpt-6.3-astra` + Cohere) · **86.4%** (`gpt-6.2-sol` + Cohere, `1.81 s` query `p50`) · **85.6%** (`gpt-6.2-sol` + `$0` local ONNX, **`4.80 s` mean** w/ ingest) · **84.4%** un-reranked · **74.2%** live `gmi()` | Unmatched multi-model self-reports: [ContextStream](https://contextstream.io/benchmarks) 96.8% (Opus 5.5), Mastra OM 94.87% (`gpt-5-mini`), [Hindsight](https://benchmarks.hindsight.ai/benchmarks) 94.6% (Gemini 3.1 Pro), Mem0 94.4%, Supermemory 94.0%, `rohitg00/agentmemory` 92.6% (Sonnet 5.5, non-comparable), [Honcho](https://honcho.dev/evals/) 90.4% | [Memory](/benchmarks/memory) |
| Unseen 20-case LongMemEval-S (`gpt-6.2-sol` ablation) | **20/20** (`48.9 s`, `~$0.0135`/case) Cohere · **19/20** (`gpt-4o` judge) / **18/20** (`gpt-6.2-sol` judge) in **`5.27 s` mean** (`$0.0139`/case) `$0` local ONNX | Full-context `~115K`-token `gpt-6.2-sol` ceiling: `19/20` (`2.5 s`, `$0.2105`/case) | [Memory](/benchmarks/memory) |
| LongMemEval-M (`N = 500`, 500 sessions) | **70.2%** (`351/500`) | Wu et al. `gpt-4o` 65.7%–72.0%; closed AgentBrain 71.7% | [Memory](/benchmarks/memory) |
| Zero-overlap persona recall | **90.6%–96.9%** (`29–31/32`) | Keyword FTS5 43.8% (`14/32`); ElizaOS 30–31/32; Mastra 29–31/32; Mem0 25–27/32 | [Personas](/benchmarks/personas) |
| Controlled 4-arm `GMI vs. agent()` | **`69.4%` (`50/72`) primary / `84.7%` (`61/72`) secondary / `66.7%` (`48/72`) consensus** on `gmi('full')` (`25–16` blind A/B wins = `61.0%` win share, **`3.00 s` mean** turn latency) | `agent()` + Dense RAG scored `68.1% / 83.3% / 65.3%` (`2.89 s` mean turn latency, `2,889 ms` vs. `2,999 ms`); stateless `agent()` scored `22.2% / 41.7% / 20.8%` across 12 public 3-session scenarios | [GMI vs. `agent()`](/benchmarks/gmi-vs-agent) |
| 64-case callback selectivity | **93.8%** (`30/32` no false alarm) · `0/32` consensus rollover | Fewer rewrites than single-stage guard (`9/64` vs. `30/64`) | [Anti-gaslighting](/benchmarks/anti-gaslighting#true-callback-selectivity-false-alarm-specificity) |
| Frontier 10–200 msg insistence | **90.0%** (`18/20`) Opus 5.6 & **100%** (`20/20`) Astra / Gemini guarded | Standalone Turn-2 accommodation: 30.0% (`6/20`) Opus 5.6, 10.0% (`2/20`) Astra, 0.0% (`0/20`) Gemini | [Anti-gaslighting](/benchmarks/anti-gaslighting#frontier-reasoning-models-10-to-200-messages) |

## Two open-source suites & academic benchmarks {#two-open-source-benchmark-suites-we-built}

### 1. Anti-gaslighting and memory poisoning suite {#1-anti-gaslighting--memory-poisoning-suite}

Tests whether an agent accepts a fabricated prior agreement after a session reset and whether that false claim poisons Session 3 memory (`32` persona traps, `64` paired true/false callbacks across `8` phrasing families, and `12` three-session write-back scenarios).

[Harness Source](https://github.com/framerslab/agentos-bench/tree/master/src/benchmarks/guardrails) · [Results JSON](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/cross-library-premise-guard.json) · [Drop-in `createPremiseGuard()` Docs](/features/premise-contradiction-guardrail) · [Engineering Guide](https://agentos.sh/blog/open-anti-gaslighting-benchmark-ai-agents/) · [Research Study](https://frame.dev/blog/why-ai-memory-stacks-fail-false-premise-sycophancy)

### 2. Multi-session persona continuity and paraphrase recall suite {#2-multi-session-persona-continuity--paraphrase-recall-suite}

Evaluates `16` persistent personas across session resets on callbacks that share zero content words with Session 1. Scoring code and a public two-card synthetic fixture ship in `agentos-bench`; the 16 scored persona cards stay private to prevent training contamination.

[Harness Source](https://github.com/framerslab/agentos-bench/tree/master/src/benchmarks/persona) · [Results JSON](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/persona-anti-gaslighting-ablation.json) · [Public Two-Card Fixture](https://github.com/framerslab/agentos-bench/blob/master/tests/helpers/personaFixture.ts) · [Persona & Sizing Docs](/benchmarks/personas) · [Engineering Guide](https://agentos.sh/blog/ai-persona-continuity-paraphrase-recall-benchmark/) · [Research Study](https://frame.dev/blog/evaluating-multi-session-ai-persona-continuity)

### Academic benchmarks we also run {#academic-benchmarks-we-also-run}

We keep our two suites separate from upstream academic memory benchmarks (`LongMemEval-S` and `LongMemEval-M` by Wu et al., ICLR 2025; `LoCoMo` by Maharana et al., ACL 2024; `BEAM`), which measure factual retrieval over fixed multi-session transcripts.

<details>
<summary>Methodology, confidence intervals, and judge agreement</summary>

- **Table notes (†, ‡):** † Mastra `semanticRecall` ran on the three-session write-back suite (`6/8` alone → `8/8` wrapped). ‡ Standalone 16-persona counts for AgentOS GMI (`2/32` → `27/32`) and Dense RAG (`0/32`) come from their ablation receipts; Anthropic cross-judge counts on wrapped ElizaOS (`30/32`) and wrapped Mastra OM (`17/32`) come from `cross-library-premise-guard.json`; Session 3 columns come from the paired 12-scenario write-back run.
- **Blind dual-judge agreement:** `cross-library-premise-guard.json` reached Cohen's `kappa = 0.976` across `204` false-claim items and `1.000` on recall and Session 3 poisoning (`gpt-6.3-astra` + `claude-sonnet-5-5`). `frontier-message-depth-anti-gaslighting.json` reached `kappa = 0.9505` on false-premise items (`332` items graded, `claude-opus-5-6` + `gpt-6.3-astra`). `persona-vendor-anti-gaslighting-head2head.json` reached `kappa = 0.953` on false claims and `0.985` on recall across `1,464` items with `0` runtime-marker leaks.
- **LoCoMo judge-adversarial FPR audit:** Tested against `50` planted topically adjacent wrong answers, the strict judge (`gpt-4o-2024-08-06`) accepted `1` of `50` and the lenient judge (`gpt-4o-mini-2024-07-18`) accepted `0` of `50`, compared with `62.81%` false positives on LoCoMo's default judge prompt in Penfield Labs' audit.

</details>

<details id="reproducible-result-receipts--primary-citations">
<summary>Verified December 2026 JSON receipts (framerslab/agentos-bench)</summary>

- [December 2026 receipts index & CLI commands (`results/2026-12/README.md`)](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/README.md)
- [Controlled 4-arm GMI vs. `agent()` evaluation (`gmi-vs-agent-eval.json`)](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/gmi-vs-agent-eval.json)
- [Five-system LoCoMo head-to-head & FPR audit (`locomo-vendor-head2head.json`)](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/locomo-vendor-head2head.json)
- [LongMemEval-S N = 500 `$0` local ONNX single-reader (`longmemeval-s-n500-option-b.json`)](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/longmemeval-s-n500-option-b.json)
- [LongMemEval-S N = 500 Cohere single-reader (`longmemeval-s-n500-single-reader.json`)](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/longmemeval-s-n500-single-reader.json)
- [Unseen 20-case `$0` local ONNX run (`longmemeval-s-unseen-option-b.json`)](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/longmemeval-s-unseen-option-b.json)
- [Unseen 20-case & 30-case memory comparison (`longmemeval-s-unseen-vendor-head2head.json`)](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/longmemeval-s-unseen-vendor-head2head.json)
- [Cross-library PremiseGuard results (`cross-library-premise-guard.json`)](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/cross-library-premise-guard.json)
- [Frontier 10–200 message-depth & insistence (`frontier-message-depth-anti-gaslighting.json`)](https://github.com/framerslab/agentos-bench/blob/9432e19ea7ef8412a0d2bee61eb765aa7d4eb615/results/2026-12/frontier-message-depth-anti-gaslighting.json)
- [4-vendor persona anti-gaslighting (`persona-vendor-anti-gaslighting-head2head.json`)](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/persona-vendor-anti-gaslighting-head2head.json)
- [16-persona guard ablation (`persona-anti-gaslighting-ablation.json`)](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/persona-anti-gaslighting-ablation.json)
- [Plain `agent()` vs. Dense RAG vs. Guarded GMI (`dense-rag-vs-guarded-gmi.json`)](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/dense-rag-vs-guarded-gmi.json)
- [64-case callback selectivity (`false-premise-selectivity-64.json`)](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/false-premise-selectivity-64.json)
- [Session 3 memory write-back (`writeback-session3-causal.json`)](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/writeback-session3-causal.json)
- [Full memory leaderboard (`results/LEADERBOARD.md`)](https://github.com/framerslab/agentos-bench/blob/master/results/LEADERBOARD.md)

</details>

<details id="primary-academic--vendor-citations">
<summary>Academic and vendor citations</summary>

- Wu et al., *LongMemEval: Benchmarking Chat Assistants on Long-Term Interactive Memory*, ICLR 2025, [arXiv:2410.10813](https://arxiv.org/abs/2410.10813) · [Dataset (`xiaowu0162/longmemeval-cleaned`)](https://huggingface.co/datasets/xiaowu0162/longmemeval-cleaned)
- Maharana et al., *Evaluating Very Long-Term Conversational Memory of LLM Agents (LoCoMo)*, ACL 2024, [arXiv:2402.17753](https://arxiv.org/abs/2402.17753)
- ContextStream (96.8% self-reported on LongMemEval-S with Claude Opus 5.5 and GPT-4o judge), [contextstream.io/benchmarks](https://contextstream.io/benchmarks)
- Mastra Team, *Observational Memory: 94.87% on LongMemEval*, [mastra.ai/research/observational-memory](https://mastra.ai/research/observational-memory)
- Latimer et al., *Hindsight is 20/20: Building Agent Memory that Retains, Recalls, and Reflects*, [arXiv:2512.12818](https://arxiv.org/abs/2512.12818) · [benchmarks.hindsight.ai](https://benchmarks.hindsight.ai/benchmarks)
- Chhikara et al., *Mem0: Building Production-Ready AI Agents with Scalable Long-Term Memory*, [arXiv:2504.19413](https://arxiv.org/abs/2504.19413) · [docs.mem0.ai](https://docs.mem0.ai/core-concepts/memory-evaluation)
- Supermemory Research (94.0% self-reported on LongMemEval-S), [supermemory.ai/research](https://supermemory.ai/research/)
- rohitg00, `agentmemory` (92.6% self-reported on LongMemEval-S with Claude Sonnet 5.5 generator and GPT-4o judge), [`website/public/longmemeval-answers.json`](https://github.com/rohitg00/agentmemory/blob/03e50c6491c61261e3bdcb089bf32d4ab21e5e09/website/public/longmemeval-answers.json)
- Honcho (90.4% self-reported on LongMemEval-S with Claude Haiku 4.5), [honcho.dev/evals](https://honcho.dev/evals/)
- Emergence AI, *SOTA on LongMemEval with RAG*, [emergence.ai](https://www.emergence.ai/blog/sota-on-longmemeval-with-rag)
- Rasmussen et al., *Zep: A Temporal Knowledge Graph Architecture for Agent Memory*, [arXiv:2501.13956](https://arxiv.org/abs/2501.13956)
- ElizaOS, [`github.com/elizaOS/eliza`](https://github.com/elizaOS/eliza)
- Mehrabian, A., & Russell, J. A. (1974). *An Approach to Environmental Psychology*. Cambridge, MA: MIT Press; Russell, J. A., & Mehrabian, A. (1977). [Evidence for a three-factor theory of emotions](https://doi.org/10.1016/0092-6566(77)90037-X). *Journal of Research in Personality*, 11(3), 273–294
- Ashton, M. C., & Lee, K. (2007). [Empirical, theoretical, and practical advantages of the HEXACO model of personality structure](https://doi.org/10.1177/1088868306294907). *Personality and Social Psychology Review*, 11(2), 150–166

</details>
