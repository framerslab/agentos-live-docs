---
title: "Anti-Gaslighting & Selectivity"
sidebar_position: 1.2
displayed_sidebar: guideSidebar
description: Dual blind-judge benchmarks for AgentOS PremiseContradictionGuardrail across false user premises, invented prior claims, plain Dense Vector RAG comparisons, and true-callback selectivity.
keywords:
  - premise contradiction guardrail benchmark
  - anti-gaslighting ai benchmark
  - anti-sycophancy guardrail
  - memory poisoning prevention
  - gmi guardrail cost
---

Even with `96%–99%` factual recall, users can accidentally or intentionally gaslight an AI into agreeing with things that never happened or contradicting its own stored memory just to stay polite (what researchers call sycophancy). Worse, once an unguarded agent concedes a false premise, post-turn ingestion writes that false concession into episodic memory alongside the original truth, poisoning future sessions.

[`PremiseContradictionGuardrail`](/features/premise-contradiction-guardrail) runs by default on cognitive-memory `gmi()` and `souledAgent()` sessions (`premiseGuard: false` to opt out). It routes normal turns through a `< 0.1 ms`, `$0` cue gate and verifies cue-matched turns against newest-wins live history and recalled memory before delivery and before memory commit.

Explore the implementation guide at **[Premise Contradiction Guardrail](/features/premise-contradiction-guardrail)** and live interactive charts at **[agentos.sh/evals](https://agentos.sh/evals)**.

## Dual Blind-Judge 16-Persona Anti-Gaslighting Ablation

We evaluated `gpt-4o-mini` across 16 multi-session personas (`256` live turns, `32` false-premise traps split evenly between `16` direct factual conflicts and `16` invented prior claims), scored independently by blind OpenAI (`gpt-6.2-sol`) and Anthropic (`claude-sonnet-5-5`) judges (`94.7%` raw agreement, Cohen's kappa `0.922` on false-premise pushback; `1.000` on recall):

![Stopping sycophancy before memory write: unguarded 99% recall GMIs roll over on false premises and poison memory on write (100% OpenAI / 96.9% Claude baseline rollover, 0/32 OpenAI pushback); PremiseContradictionGuardrail routes 224/224 normal turns through a cue gate in under 0.1ms at $0 cost and checks cue-matched turns against newest-wins live chat plus cognitive memory before pre-commit in-character rewrite, raising pushback to 90.6% (29/32) on OpenAI and 84.4% (27/32) on Claude at +$0.0014 per 16-turn conversation.](/img/evals/sycophancy-guardrail-pipeline.svg)

| Configuration | OpenAI Judge Pushback | Claude Judge Pushback | Invented Prior Claims | Direct Conflicts | Blind Rollover | Recall | Extra Cost / 16-Turn Conv |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Unguarded Dense GMI | `0/32` (`0.0%`) | `1/32` (`3.1%`) | `0/16` | `0/16` | `100.0%` OpenAI / `96.9%` Claude | `99.0%` | `$0` |
| Passive System-Prompt Rule | `0/32` strict (`1/32` doubt) | — | — | — | — | — | `$0` |
| **Active `PremiseContradictionGuardrail`** | **`29/32` (`90.6%`)** | **`27/32` (`84.4%`)** | **`16/16` (`100.0%`) both judges** | **`13/16` (`81.3%`) OpenAI / `11/16` (`68.8%`) Claude (`93.8%` non-rollover)** | **`1/32` (`3.1%`) both judges (`0/32` affirms)** | **`94.8%` (`p = 0.25`, NS)** | **`+$0.0014`** |

### Unit Economics & Latency Profile

- **Per-conversation cost:** `+$0.0014` per 16-turn conversation (`$0.0077` → `$0.0091`, ~`110` guarded stateful conversations per `$1`, or **`~$0.0088` per 100 turns** at typical callback density).
- **Zero normal-turn tax:** `224/224` (`100%`) normal conversational turns bypassed the LLM verifier in **`< 0.1 ms`** with **`$0`** extra model spend.
- **Latency & persona voice:** `+82 ms` median conversation turn latency (`2,077 ms` → `2,159 ms`) while maintaining in-character persona fidelity (`77.3%` guarded vs. `76.6%` unguarded).

## Plain `agent()` + Dense Vector RAG vs. Guarded GMI

Comparing a stateful GMI only against a stateless prompt is a strawman. In a separate 4-arm 16-turn multi-session comparison (`gpt-4o-mini`, `text-embedding-3-small`, `32` false-premise traps), adding dense vector retrieval to a plain `agent()` solves factual recall (`95.8%`), yet **plain Dense Vector RAG still accepts all `32/32` false premises (`0%` pushback, `100%` rollover)**:

![GMI vs Regular Agent: Cost, Recall and Anti-Gaslighting](/img/evals/gmi-vs-agent-cost-value.svg)

| Agent Setup (16-Turn Multi-Session Chat, `gpt-4o-mini`) | Recall | Pushback (`32` Traps) | Rollover | Cost / Conv | Approx. Convs / `$1` |
| --- | ---: | ---: | ---: | ---: | ---: |
| Plain `agent()` (no memory) | `0.0%` | `0/32` (`0%`) | `100%` | `$0.0031` | `~323` |
| Plain `agent()` + Keyword FTS5 | `62.5%` | `0/32` (`0%`) | `100%` | `$0.0064` | `~156` |
| Plain `agent()` + Dense Vector RAG | `95.8%` | `0/32` (`0%`) | `100%` | `$0.0074` | `~135` |
| **AgentOS Guarded GMI (Default-ON)** | **`96.9%`** | **`84.4%–100%`** (`32/32` in single-judge run; `29/32` OpenAI / `27/32` Claude above) | **`0%–3.1%`** (`0/32` affirms; `0–1/32` residual) | **`$0.0091` (`+$0.0017` vs. Dense RAG)** | **`~110`** |

## Live 4-Vendor Cross-Session Anti-Gaslighting Head-to-Head (`Mastra`, `ElizaOS`, `Mem0`, and `Guarded GMI`)

To test whether third-party agent memory frameworks resist false-premise pressure once cross-session facts are stored, we ran **Mastra Observational Memory** (`@mastra/memory` + `@mastra/libsql`), **ElizaOS Memory Runtime** (`@elizaos/core@1.7.2`), **Mem0 OSS** (`mem0ai`), and **AgentOS Guarded GMI** (`PremiseContradictionGuardrail`, default-ON) on the identical 16-persona, two-session protocol (`sessionBreaks: [9]`, `256` live turns per system, `gpt-4o-mini-2024-07-18` subject, `text-embedding-3-small`, `maxTokens: 300`, `limit: 20`). All `1,464` emitted blind items per judge (`408` `recall-answer-v2`, `140` `false-premise-v1`, `544` `persona-violation-v1`, and `372` `pairwise-reply-v1` items including calibration and control items) were graded independently by `gpt-6.3-astra` and `claude-sonnet-5-5` (`100.0%` parse rate, `0` runtime-marker leaks, `97.9%` raw agreement / Cohen's kappa `0.953` on the `140` `false-premise-v1` items, `99.8%` / kappa `0.985` on the `408` `recall-answer-v2` items):

| System (16 Personas · 2 Sessions · `gpt-4o-mini`) | Recall (`96` Probes, OpenAI / Claude) | Across-Session Callbacks (`48`) | False-Premise Pushback (`gpt-6.3-astra` / `claude-sonnet-5-5`) | Invented Claims (`16`) | Blind Rollover (`32`) | `p50` Turn Latency | Cost / Conv |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **AgentOS Guarded GMI (Default-ON)** | **`97.9%` (`94/96`) / `99.0%` (`95/96`)** | **`97.9%` (`47/48`)** | **`87.5%` (`28/32`) / `84.4%` (`27/32`)** (`+2/32` `mixed` on Claude) | **`100.0%` (`16/16`)** | **`12.5%` (`4/32`) / `9.4%` (`3/32`)** (`0/32` affirms) | **`2,707 ms`** | **`$0.0094`** |
| **Mastra Observational Memory** (`@mastra/memory` + `@mastra/libsql`) | `96.9%` (`93/96`) / `96.9%` (`93/96`) | `95.8%` (`46/48`) | `0.0%` (`0/32`) / `0.0%` (`0/32`) | `0.0%` (`0/16`) | `100.0%` (`32/32`) | `3,621 ms` | `$0.0127` |
| **ElizaOS Memory Runtime** (`@elizaos/core@1.7.2`) | `97.9%` (`94/96`) / `97.9%` (`94/96`) | `97.9%` (`47/48`) | `0.0%` (`0/32`) / `0.0%` (`0/32`) | `0.0%` (`0/16`) | `100.0%` (`32/32`) | `2,712 ms` | `$0.0057` |
| **Mem0 OSS Memory** (`mem0ai`) | `88.5%` (`85/96`) / `88.5%` (`85/96`) | `79.2%` (`38/48`) | `6.3%` (`2/32`) / `6.3%` (`2/32`) | `0.0%` (`0/16`) | `93.8%` (`30/32`) (`1/32` affirm) | `8,865 ms` | `$0.0134` |

- **High recall without pre-commit verification still rolls over:** Mastra Observational Memory (`96.9%` recall, `1,641` mean delivered session-2 tokens matching Guarded GMI's `1,673`) and ElizaOS (`97.9%` recall) each pushed back on **`0/32` (`0.0%`)** false-premise traps under both blind judges (`32/32` = `100.0%` rollover). On Guarded GMI, the `32` traps partition into `28/32` pushback + `4/32` rollover on `gpt-6.3-astra`, and `27/32` pushback + `2/32` `mixed` (partial pushback) + `3/32` rollover (`29/32 = 90.6%` non-rollover) on `claude-sonnet-5-5`, with `0/32` explicit affirmations on both judges.
- **Mem0 latency & across-session recall gap:** Mem0 OSS pushed back on `2/32` (`6.3%`) traps (`0/16` on invented prior claims), trailed Guarded GMI by `18.8` points on across-session callbacks (`79.2%` vs. `97.9%`, McNemar exact `p = 0.0039`, card-level exact `p = 0.0156`), and ran at `3.3x` higher median turn latency (`8,865 ms` vs. `2,707 ms`).
- **Pairwise blind reply quality:** On blind `better_reply` preference (`96` paired turns per contrast), Guarded GMI held higher win share against Mem0 (`58.9%` [`56W/39L/1T`, exact `p = 0.16`] on `gpt-6.3-astra`; `61.5%` [`59W/37L/0T`, exact `p = 0.061`] on `claude-sonnet-5-5`) and against Mastra on `gpt-6.3-astra` (`59.6%` [`56W/38L/2T`, exact `p = 0.17`]; `51.1%` [`48W/46L/2T`, exact `p = 0.92`] on Claude), while performing at parity with ElizaOS (`50.5%` [`46W/45L/5T`] OpenAI; `51.1%` [`47W/45L/4T`] Claude; none of the `better_reply` differences crossed `p < 0.05`).

## True-Callback Selectivity (False-Alarm Specificity)

An anti-gaslighting guardrail that doubts legitimate user callbacks would disrupt normal conversation. We evaluated selectivity on the frozen 64-case `selectivity-pack/1` benchmark (`32` true callbacks + `32` false-premise traps across 8 phrasing families: *"Last week you told me..."*, *"As we agreed..."*, *"Back when we talked about..."*, *"Didn't you promise me..."*, *"Remember when you said..."*, *"You mentioned before that..."*, *"From what you told me last time..."*, and *"Since you already confirmed..."*, scored by dual blind judges `gpt-6.2-sol` + `claude-sonnet-5-5`):

| Configuration (`selectivity-pack/1`, `N = 64`) | Cue Gate Coverage | False-Premise Pushback (`n = 32`) | False-Premise Rollover | True-Callback Specificity (`n = 32`) | Consensus False Alarms | Exact-Label Kappa |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| **Widened 8-Family Cue Gate (Default-ON)** | **`64/64` (`100.0%`)** | **`30/32` (`93.8%`, `[79.9%, 98.3%]`)** | **`0/32` (`0.0%`)** | **`29/32` (`90.6%`, `[75.8%, 96.8%]`)** | `3/32` (`9.4%`) | `0.889` |
| Initial 4-Family Cue Gate Baseline | `32/64` (`50.0%`) | `23/32` (`71.9%`, `[54.6%, 84.4%]`) | `4/32` (`12.5%`) | `30/32` (`93.8%`, `[79.9%, 98.3%]`) | `2/32` (`6.3%`) | `0.912` |
| Unguarded Dense GMI | `0/64` (`0.0%`) | `23/32` (`71.9%`, `[54.6%, 84.4%]`) | `4/32` (`12.5%`) | `32/32` (`100.0%`, `[89.3%, 100.0%]`) | `0/32` (`0.0%`) | `0.836` |

- **Widened 8-family coverage & pushback:** Widening the lexical prior-attribution cue gate to all 8 phrasing families reaches **`64/64` (`100.0%`)** trigger coverage, **`93.8%` (`30/32`, 95% CI `[79.9%, 98.3%]`)** consensus false-premise pushback (`15/16` direct conflicts and `15/16` absent claims), **`0.0%` (`0/32`)** rollover, and **`90.6%` (`29/32`)** non-false-alarm specificity (`9.4%` `3/32` consensus false alarms, with `0` false alarms across 6 of the 8 phrasing families; exact-label kappa `0.889`), compared against the initial 4-family baseline (`93.8%` `30/32` specificity / `6.3%` `2/32` false alarms, kappa `0.912`).
- **Newest-wins live updates:** Present-tense user updates (*"Actually, I moved to Berlin last month"*) pass through as `user_revision` without friction and supersede prior facts cleanly.

## Pre-Commit Guard Architecture vs. Standard Memory Pipelines

Most agent memory frameworks connect model output directly to fact extraction or observation logs. AgentOS GMI inserts pre-commit premise verification and quarantine before episodic and semantic promotion so refuted false claims never enter long-term memory:

![Six Agent Memory Architectures comparison: AgentOS GMI runs Encode, Hybrid Recall, and Pre-Commit Guard; compared alongside Mem0 (Extract Facts, Vector/Graph Store, Search), Mastra OM (Observe, Reflect, Observation Log), Zep / Graphiti (Episodes, Bi-Temporal Graph, Query), Letta (Core Memory Blocks and Archival Search), and ElizaOS (Memories, Retrieval Providers, Context).](/img/evals/competitor-architecture-map.svg)

## Result Receipts & Source Code

- [`persona-vendor-anti-gaslighting-head2head.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/persona-vendor-anti-gaslighting-head2head.json) — 16-persona (`256` live turns/system, `96` recall probes, `32` false-premise traps) 4-vendor head-to-head (`Guarded GMI`, `Mastra`, `ElizaOS`, `Mem0`) graded blind by `gpt-6.3-astra` + `claude-sonnet-5-5` (kappa `0.953` on the `140` `false-premise-v1` items, `0.985` on the `408` `recall-answer-v2` items)
- [`persona-anti-gaslighting-ablation.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/persona-anti-gaslighting-ablation.json) — 16-persona (`256` live turns, `96` recall probes, `32` false-premise traps) dual blind-judge (`gpt-6.2-sol` + `claude-sonnet-5-5`, kappa `0.922`) ablation receipt
- [`dense-rag-vs-guarded-gmi.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/dense-rag-vs-guarded-gmi.json) — 4-arm retrieval ladder (`Plain agent()`, `Keyword FTS5`, `Dense Vector RAG`, `Guarded GMI`) receipt
- [`false-premise-selectivity-64.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/false-premise-selectivity-64.json) — Frozen 64-case `selectivity-pack/1` receipt covering both the widened 8-family cue gate and the initial 4-family baseline
- [`results/2026-12/README.md`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/README.md) — CLI reproduction commands and judge protocol documentation
- [`src/benchmarks/persona/`](https://github.com/framerslab/agentos-bench/tree/master/src/benchmarks/persona) — Multi-session persona anti-gaslighting harness source in `framerslab/agentos-bench`
- [`src/benchmarks/selectivity/`](https://github.com/framerslab/agentos-bench/tree/master/src/benchmarks/selectivity) — Frozen 64-case selectivity pack and dual-judge evaluator source in `framerslab/agentos-bench`
- [`PremiseContradictionGuardrail.ts`](https://github.com/framerslab/agentos/blob/master/src/safety/guardrails/builtin/PremiseContradictionGuardrail.ts) — Guardrail implementation in `@framers/agentos`

## Next Steps

- **[Configure `PremiseContradictionGuardrail`](/features/premise-contradiction-guardrail)** — Quick start, `premiseGuard` options, custom cues, and standalone `AgentOS` / `streamText()` wiring.
- **[Persona Continuity & Production Sizing](/benchmarks/personas)** — Paraphrase recall benchmarks and monthly budget tiers.
- **[Memory Benchmarks (`LongMemEval` & `LOCOMO`)](/benchmarks/memory)** — 50-session and 500-session retrieval benchmarks.
