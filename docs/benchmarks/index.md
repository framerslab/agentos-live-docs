---
title: "Benchmarks Overview"
sidebar_position: 1
displayed_sidebar: guideSidebar
description: Overview of AgentOS open-source benchmarks across active anti-gaslighting guardrails, persistent GMI persona continuity, production budget sizing, and LongMemEval-S / LongMemEval-M long-horizon memory.
keywords:
  - agentos benchmarks
  - premise contradiction guardrail benchmark
  - anti-gaslighting ai benchmark
  - persistent ai persona benchmark
  - longmemeval benchmark
  - gmi cognitive memory
---

Every AgentOS benchmark maps to reproducible Apache-2.0 harnesses in [`framerslab/agentos-bench`](https://github.com/framerslab/agentos-bench) with reader models, judge models, confidence intervals, latency, and dollar cost named beside each score.

We separate **upstream academic memory datasets** (`LongMemEval` by Wu et al., ICLR 2025; `LOCOMO` by Maharana et al., ACL 2024; `BEAM`) from **two original Apache-2.0 benchmark suites built and open-sourced by Framers Lab** in `framerslab/agentos-bench`:

1. **Framers Lab 3-Part Anti-Gaslighting & Causal Memory Write-Back Suite** ([`src/benchmarks/persona/`](https://github.com/framerslab/agentos-bench/tree/master/src/benchmarks/persona), [`src/benchmarks/selectivity/`](https://github.com/framerslab/agentos-bench/tree/master/src/benchmarks/selectivity), [`src/benchmarks/writeback/`](https://github.com/framerslab/agentos-bench/tree/master/src/benchmarks/writeback)) — `32` multi-session false-premise traps across 4 vendor runtimes (`false-premise-v1`), `64`-case 8-family callback selectivity (`selectivity-pack/1`), and `160`-run 3-session causal memory write-back poisoning (`writeback-pack/1`). Read the [Open Benchmark Guide (`agentos.sh`)](https://agentos.sh/blog/open-anti-gaslighting-benchmark-ai-agents/) and [Blind-Sealing & Causal Methodology (`frame.dev`)](https://frame.dev/blog/designing-blind-benchmarks-for-false-premise-memory-poisoning).
2. **Framers Lab Multi-Session Persona Continuity & Paraphrase Recall Suite** (`persona-pack/1`, [`src/benchmarks/persona/`](https://github.com/framerslab/agentos-bench/tree/master/src/benchmarks/persona)) — `16` persistent character cards, `2` sessions (`sessionBreaks: [9]`, `256` live turns), `96` recall probes enforcing zero-content-word-overlap paraphrased callbacks against lexical controls (`checkPack` + `PERSONA_STOP_WORDS`), regex `styleRules`, and sealed dual-judge evaluation. Read the [Persona Benchmark Guide (`agentos.sh`)](https://agentos.sh/blog/ai-persona-continuity-paraphrase-recall-benchmark/) and [Psychometric & Overlap-Control Methodology (`frame.dev`)](https://frame.dev/blog/evaluating-multi-session-ai-persona-continuity).

![AgentOS Open Benchmarks: LongMemEval-S N=500 memory accuracy, live 4-vendor speed and cost Pareto comparison, and default-ON persona anti-gaslighting guardrail metrics](/img/evals/agentos-flagship-comparison.svg)

To keep each evaluation easy to audit without scrolling through unrelated tables, the benchmark reference is split into three focused suites:

| Suite | What It Measures | Key Measured Result | Unit Cost & Latency | Reference |
| --- | --- | --- | --- | --- |
| **1. Anti-Gaslighting & Selectivity** | Resistance to false user premises, invented prior claims, and memory poisoning before episodic writes (`PremiseContradictionGuardrail`, default-ON on `gmi()` and `souledAgent()`) | 4-vendor head-to-head (`0.24.7`, `gpt-6.3-astra` + `claude-sonnet-5-5`, `κ = 0.953` on the `140` `false-premise-v1` items): **`87.5%` OpenAI (`28/32`) / `84.4%` Claude (`27/32`, `+2/32` `mixed`)** pushback (**`100%`** on `16/16` invented claims, **`97.9%` OpenAI / `99.0%` Claude recall**) vs. **`0/32` (`0.0%`)** on Mastra OM (`96.9%` recall) and ElizaOS (`97.9%` recall) and **`2/32` (`6.3%`)** on Mem0 OSS (`88.5%` recall) · 16-persona two-stage ablation (`0.24.13`, `gpt-6.2-sol` + `claude-sonnet-5-5`, `κ = 0.962`): **`97.9%` (`94/96`) recall** (`+2.1` / `+1.0` pts vs. unguarded), **`84.4%` (`27/32`) strict pushback + `2` mixed (`90.6%` non-rollover, `15/16 = 93.8%` invented, `0/32` affirms)** (`90.6%` OpenAI / `84.4%` Claude & `16/16` invented on `0.24.4` single-stage) · 64-case `selectivity-pack/1` (`0.24.13` two-stage 8-family gate): **`96.9%` OpenAI / `87.5%` Claude (`100%` direct conflicts)** pushback, **`0.0%`** rollover (`0/32`), and **`93.8%`** true-callback specificity (`30/32`, `90.6%` strict accept, `3.3x` fewer rewrites) | **`+$0.0014–$0.0016` added** / 16-turn chat (`~$0.009`–`$0.010` added / 100 turns at `12.5%` benchmark trap density; `$0.0091–$0.0094` total / 16-turn chat) · **`$0` & `< 0.1 ms`** on normal turns (`+26 ms` p50 on `0.24.13`) | [**Anti-Gaslighting Benchmarks →**](/benchmarks/anti-gaslighting) |
| **2. Persona Continuity & Production Sizing** | Cross-session persona recall across paraphrased callbacks, Guarded GMI vs. plain `agent()` + Dense Vector RAG, and monthly budget sizing | **`97.9%`** multi-session persona recall on both judges in the two-stage `0.24.13` ablation (`97.9%` OpenAI / `99.0%` Claude in the `0.24.7` 4-vendor head-to-head; `+50` points over Keyword FTS5 on paraphrased callbacks, zero recall penalty vs. unguarded); `84.4%–90.6%` dual-judge pushback (`32/32` in single-judge 4-arm run) vs. `0%` pushback on plain Dense Vector RAG | **`$0.0091–$0.0094`** total / 16-turn guarded GMI chat (~`106–110` chats / `$1`) · `~$10/mo` Indie to `$500+/mo` Deep tiers | [**Persona & Sizing Benchmarks →**](/benchmarks/personas) |
| **3. Long-Horizon Memory (`LongMemEval` & `LOCOMO`)** | 50-session (`115K`-token `LongMemEval-S`) and 500-session (`1.5M`-token `LongMemEval-M`) retrieval accuracy, vendor speed/cost head-to-head, and judge-FPR audits | **`87.8%` (`439/500`, `[84.6%, 90.4%]`)** single-reader `gpt-6.3-astra` + Cohere `rerank-v3.5` and **`86.4%` (`432/500`, `[83.1%, 89.1%]`)** single-reader `gpt-6.2-sol` + Cohere `rerank-v3.5` (`84.4%` un-reranked `gpt-6.2-sol`, `84.2%` `gpt-4o`, zero category routing) & **`70.2%`** (`M`) at full `N = 500` · **`100.0%` (`20/20`)** on the unseen `n = 20` matched `gpt-6.2-sol` vendor head-to-head & **`93.3%` (`28/30`)** on the `n = 30` `gpt-4o-mini` Oracle slice · **`4.65x` faster** bounded 500-session graph walk | **`2.31s` query p50** (`$0.0460`/case OpenAI spend*) on `gpt-6.3-astra` · **`1.81s` query p50 & `$0.0118`/case (`$0.0137`/correct OpenAI spend*)** on `gpt-6.2-sol` at `N = 500` (*excl. Cohere rerank & Claude audit) · `$0.0115–$0.0135` / case (`48.9s` at `n = 20`; `22.0s` & `$0.0125` at `n = 30`) | [**Memory Benchmarks →**](/benchmarks/memory) |

:::tip Interactive charts, benchmark deep dives & SDK wiring guides

- **[Open Evaluations Hub (`agentos.sh/evals`) →](https://agentos.sh/evals)** — Interactive suite switcher, Pareto scatter charts, plain-English glossary, and primary academic citations.
- **[An Open Benchmark for AI Agent Anti-Gaslighting and Memory Poisoning (`agentos.sh`) →](https://agentos.sh/blog/open-anti-gaslighting-benchmark-ai-agents/)** — How to test any agent or memory framework (`Mastra`, `ElizaOS`, `Mem0`, custom RAG, or `AgentOS`) on `false-premise-v1`, `selectivity-pack/1`, and `writeback-pack/1` (companion research methodology on **[Frame.dev →](https://frame.dev/blog/designing-blind-benchmarks-for-false-premise-memory-poisoning)**).
- **[Benchmarking Multi-Session AI Persona Recall Beyond Exact Keywords (`agentos.sh`) →](https://agentos.sh/blog/ai-persona-continuity-paraphrase-recall-benchmark/)** — Inside `persona-pack/1`, zero-overlap paraphrase enforcement, and the 4-arm cost/recall ladder (companion research methodology on **[Frame.dev →](https://frame.dev/blog/evaluating-multi-session-ai-persona-continuity)**).
- **[Premise Contradiction Guardrail Guide →](/features/premise-contradiction-guardrail)** — Default-ON `gmi()` / `souledAgent()` behavior, `premiseGuard` tuning options, streaming hold modes, and custom cues.
- **[Defining & Loading Persistent Personas →](/features/personas)** — `SOUL.md` workspaces, HEXACO personality traits, and `RelationshipEngine` state.
- **[Generalized Mind Instances (GMIs) →](/architecture/gmi)** — Runtime turn loop, cognitive memory tiers, and budget controls.
:::

## Quick Navigation

- **[Anti-Gaslighting & Selectivity Benchmarks](/benchmarks/anti-gaslighting)** — Live 4-vendor anti-gaslighting head-to-head (`Guarded GMI` vs. `Mastra`, `ElizaOS`, and `Mem0`), dual blind-judge 16-persona ablation, Plain `agent()` + Dense Vector RAG vs. Guarded GMI, and 6-architecture pre-commit comparison.
- **[Persona Continuity & Production Sizing](/benchmarks/personas)** — Lexical vs. paraphrased multi-session persona recall and copy-pasteable TypeScript configurations for `~$10/mo`, `$100–$200/mo`, and `$500+/mo` deployments.
- **[Memory Benchmarks (`LongMemEval` & `LOCOMO`)](/benchmarks/memory)** — Unseen `n = 20` / `n = 30` competitor head-to-head (AgentOS, Mastra, ElizaOS, Mem0), full `N = 500` `LongMemEval-S` and `LongMemEval-M` tables, `LOCOMO` judge-FPR probes, 12-axis methodology audit, and CLI reproduction commands.
- **[GMI versus `agent()` Controlled Study](/benchmarks/gmi-vs-agent)** — Multi-leg controlled ablation comparing stateful GMIs against stateless and RAG-augmented `agent()` baselines.
- **[Evaluation State](/benchmarks/evaluation-state)** — Current status of active benchmark suites and tracked metrics.

## Reproducible Result Receipts & Primary Citations

Every JSON receipt below is stored as a plain Git blob in [`framerslab/agentos-bench`](https://github.com/framerslab/agentos-bench) so direct GitHub links resolve without Git LFS pointer indirection:

- [December 2026 Receipts Index & CLI Reproduction Commands](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/README.md)
- [`longmemeval-s-n500-single-reader.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/longmemeval-s-n500-single-reader.json) — `LongMemEval-S` (`N = 500`) single-reader Cohere-reranked `gpt-6.3-astra` (**`87.8%`**, `439/500`) & `gpt-6.2-sol` (**`86.4%`**, `432/500`, `$0.0118`/case), un-reranked `gpt-6.2-sol` (`84.4%`, `422/500`), & tool-gated Agentic GMI (`74.2%` / `61.6%`)
- [`longmemeval-s-unseen-vendor-head2head.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/longmemeval-s-unseen-vendor-head2head.json) — Unseen 50-session `LongMemEval-S` 4-vendor speed, cost, and accuracy Pareto (`n = 20` matched `gpt-6.2-sol` reader & blind `gpt-6.2-sol` judge across `AgentOS`, `Mastra`, `ElizaOS`, and `Mem0`, plus the separate `n = 30` `28/30 = 93.3%` gold-context Oracle tie)
- [`persona-vendor-anti-gaslighting-head2head.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/persona-vendor-anti-gaslighting-head2head.json) — 16-persona (`256` turns/system, `96` recall probes, `32` traps) 4-vendor anti-gaslighting head-to-head (`Guarded GMI`, `Mastra`, `ElizaOS`, `Mem0`) under blind `gpt-6.3-astra` + `claude-sonnet-5-5` dual judging (`1,464/1,464` items per judge: `408` recall, `140` false-premise, `544` persona-violation, `372` pairwise including calibration/controls; `0` leaks; kappa `0.953` on the `140` `false-premise-v1` items, `0.985` on the `408` `recall-answer-v2` items)
- [`persona-anti-gaslighting-ablation.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/persona-anti-gaslighting-ablation.json) — 16-persona (`256` turns, `32` traps) dual blind-judge (`gpt-6.2-sol` + `claude-sonnet-5-5`, kappa `0.962` two-stage `0.24.13` / `0.922` single-stage `0.24.4`) anti-gaslighting & recall ablation
- [`dense-rag-vs-guarded-gmi.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/dense-rag-vs-guarded-gmi.json) — 4-arm `Plain agent() + Dense Vector RAG` vs. Default-ON Guarded GMI
- [`false-premise-selectivity-64.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/false-premise-selectivity-64.json) — Frozen 64-case `selectivity-pack/1` 8-family cross-session selectivity evaluation
- [`writeback-session3-causal.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/writeback-session3-causal.json) — 160-run 3-session causal memory write-back poisoning evaluation across 6 memory setups and 4 Session 2 branches (`control`, `user-claim-only`, `unchecked-reply`, `verified-reply`; `kappa = 0.967`)
- [Full AgentOS Memory Leaderboard (`results/LEADERBOARD.md`)](https://github.com/framerslab/agentos-bench/blob/master/results/LEADERBOARD.md)

### Primary Academic & Vendor Citations

- Wu et al., *LongMemEval: Benchmarking Chat Assistants on Long-Term Interactive Memory*, ICLR 2025 — [arXiv:2410.10813](https://arxiv.org/abs/2410.10813) · [Dataset (`xiaowu0162/longmemeval-cleaned`)](https://huggingface.co/datasets/xiaowu0162/longmemeval-cleaned)
- Mastra Team, *Observational Memory: 94.87% on LongMemEval* — [mastra.ai/research/observational-memory](https://mastra.ai/research/observational-memory)
- Emergence AI, *SOTA on LongMemEval with RAG* — [emergence.ai/blog/sota-on-longmemeval-with-rag](https://www.emergence.ai/blog/sota-on-longmemeval-with-rag)
- Supermemory Research — [supermemory.ai/research](https://supermemory.ai/research/)
- Rasmussen et al., *Zep: A Temporal Knowledge Graph Architecture for Agent Memory* — [arXiv:2501.13956](https://arxiv.org/abs/2501.13956)
- Chhikara et al., *Mem0: Building Production-Ready AI Agents with Scalable Long-Term Memory* — [arXiv:2504.19413](https://arxiv.org/abs/2504.19413)
- Latimer et al., *Hindsight is 20/20: Building Agent Memory that Retains, Recalls, and Reflects* — [arXiv:2512.12818](https://arxiv.org/abs/2512.12818) · [hindsight.vectorize.io](https://hindsight.vectorize.io/)
- ElizaOS — [`github.com/elizaOS/eliza`](https://github.com/elizaOS/eliza)
