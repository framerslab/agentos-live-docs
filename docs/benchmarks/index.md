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

To keep each evaluation easy to audit without scrolling through unrelated tables, the benchmark reference is split into three focused suites:

| Suite | What It Measures | Key Measured Result | Unit Cost & Latency | Reference |
| --- | --- | --- | --- | --- |
| **1. Anti-Gaslighting & Selectivity** | Resistance to false user premises, invented prior claims, and memory poisoning before episodic writes (`PremiseContradictionGuardrail`, default-ON on `gmi()` and `souledAgent()`) | **`0.0%` → `84.4%–100%`** pushback (`27/32` Claude, `29/32` OpenAI, `16/16` invented claims on both); rollover cut from `100%` to **`0%–3.1%`**; **`93.8%`** non-false-alarm specificity (`30/32`) on true callbacks | **`+$0.0014`** / 16-turn chat (`~$0.009` / 100 turns) · **`$0` & `< 0.1 ms`** on normal turns (`+82 ms` p50) | [**Anti-Gaslighting Benchmarks →**](/benchmarks/anti-gaslighting) |
| **2. Persona Continuity & Production Sizing** | Cross-session persona recall across paraphrased callbacks, Guarded GMI vs. plain `agent()` + Dense Vector RAG, and monthly budget sizing | **`96.9%–99.0%`** multi-session persona recall (`+50` points over Keyword FTS5 on paraphrased callbacks); `96.9%` recall + `90.6%–100%` pushback vs. `0%` pushback on plain Dense Vector RAG | **`$0.0091`** / 16-turn guarded GMI chat (~`110` chats / `$1`) · `~$10/mo` Indie to `$500+/mo` Deep tiers | [**Persona & Sizing Benchmarks →**](/benchmarks/personas) |
| **3. Long-Horizon Memory (`LongMemEval` & `LOCOMO`)** | 50-session (`115K`-token `LongMemEval-S`) and 500-session (`1.5M`-token `LongMemEval-M`) retrieval accuracy, vendor speed/cost head-to-head, and judge-FPR audits | **`100.0%` (`20/20`)** & **`93.3%` (`28/30`)** on unseen `LongMemEval-S` slices (ahead of the `19/20` 115K-token full-context baseline on `n = 20` and tying the `28/30` gold-context oracle on `n = 30`, `1.5x–9.8x` faster than Mastra/ElizaOS/Mem0) · **`85.6%`** routed / **`84.4%`** single-reader `gpt-6.2-sol` (`S`) and **`70.2%`** (`M`) at full `N = 500` · **`4.65x` faster** bounded 500-session graph walk | **`$0.0115–$0.0135`** / 50-session case (`22s–48.9s` mean) · `$0.0090` / correct routed (`3.6s` query p50) · `$0.0127` / correct single-reader `gpt-6.2-sol` (`61.4s` end-to-end p50) at `N = 500` | [**Memory Benchmarks →**](/benchmarks/memory) |

:::tip Interactive charts & SDK wiring guides

- **[Open Evaluations Hub (`agentos.sh/evals`) →](https://agentos.sh/evals)** — Interactive suite switcher, Pareto scatter charts, plain-English glossary, and primary academic citations.
- **[Premise Contradiction Guardrail Guide →](/features/premise-contradiction-guardrail)** — Default-ON `gmi()` / `souledAgent()` behavior, `premiseGuard` tuning options, streaming hold modes, and custom cues.
- **[Defining & Loading Persistent Personas →](/features/personas)** — `SOUL.md` workspaces, HEXACO personality traits, and `RelationshipEngine` state.
- **[Generalized Mind Instances (GMIs) →](/architecture/gmi)** — Runtime turn loop, cognitive memory tiers, and budget controls.
:::

## Quick Navigation

- **[Anti-Gaslighting & Selectivity Benchmarks](/benchmarks/anti-gaslighting)** — Dual blind-judge 16-persona ablation, Plain `agent()` + Dense Vector RAG vs. Guarded GMI, and 6-architecture pre-commit comparison.
- **[Persona Continuity & Production Sizing](/benchmarks/personas)** — Lexical vs. paraphrased multi-session persona recall and copy-pasteable TypeScript configurations for `~$10/mo`, `$100–$200/mo`, and `$500+/mo` deployments.
- **[Memory Benchmarks (`LongMemEval` & `LOCOMO`)](/benchmarks/memory)** — Unseen `n = 20` / `n = 30` competitor head-to-head (AgentOS, Mastra, ElizaOS, Mem0), full `N = 500` `LongMemEval-S` and `LongMemEval-M` tables, `LOCOMO` judge-FPR probes, 12-axis methodology audit, and CLI reproduction commands.
- **[GMI versus `agent()` Controlled Study](/benchmarks/gmi-vs-agent)** — Multi-leg controlled ablation comparing stateful GMIs against stateless and RAG-augmented `agent()` baselines.
- **[Evaluation State](/benchmarks/evaluation-state)** — Current status of active benchmark suites and tracked metrics.
