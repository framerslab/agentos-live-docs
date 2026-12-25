---
title: "AI Agent Memory and Guardrail Benchmarks"
sidebar_label: "Benchmarks Overview"
sidebar_position: 1
displayed_sidebar: "guideSidebar"
description: "AgentOS benchmarks test AI agent memory and false-claim pushback: 87.8% on LongMemEval-S (N = 500), 97.9% persona recall, 84.4% to 87.5% strict pushback."
keywords:
  - agentos benchmarks
  - premise contradiction guardrail benchmark
  - createPremiseGuard
  - anti-gaslighting ai benchmark
  - persistent ai persona benchmark
  - longmemeval benchmark
  - gmi cognitive memory
---

The AgentOS benchmarks measure how accurately an AI agent recalls earlier sessions and whether it rejects false claims about past conversations before saving them to memory. AgentOS answers `87.8%` of `LongMemEval-S` (`N = 500`, `gpt-6.3-astra` reader; `82.6%` under `claude-sonnet-5-5` cross-grading), recalls `93.8%` to `96.9%` of zero-overlap paraphrased persona callbacks, and pushes back on `84.4%` to `87.5%` of false premises (`90.6%` non-rollover) with its default guardrail enabled. Teams running **Mem0**, **Mastra**, **Vercel AI SDK**, **LangGraph**, **ElizaOS**, or **`pgvector`** can attach the same two-stage premise check and memory write-back gate via framework-agnostic [`createPremiseGuard()`](/features/premise-contradiction-guardrail) (`@framers/agentos@0.24.15+`) alongside built-in default-ON GMI sessions. Every harness is Apache-2.0 in [`framerslab/agentos-bench`](https://github.com/framerslab/agentos-bench).

Confidence intervals are reported for the `N = 500` `LongMemEval` runs and the 64-case callback selectivity suite, while smaller runs list exact pass counts alongside reader models, blind judge models, latency, and dollar spend.

We separate upstream academic memory datasets (`LongMemEval` by Wu et al., ICLR 2025; `LOCOMO` by Maharana et al., ACL 2024; `BEAM`) from two Apache-2.0 benchmark suites we built and open-sourced in `framerslab/agentos-bench`:

1. **3-Part Anti-Gaslighting & Causal Memory Write-Back Suite** ([`src/benchmarks/persona/`](https://github.com/framerslab/agentos-bench/tree/master/src/benchmarks/persona), [`src/benchmarks/selectivity/`](https://github.com/framerslab/agentos-bench/tree/master/src/benchmarks/selectivity), [`src/benchmarks/writeback/`](https://github.com/framerslab/agentos-bench/tree/master/src/benchmarks/writeback)): `32` multi-session false-premise traps across four agent memory runtimes, `64` paired true-and-false callbacks across eight conversational phrasing families (bundled), and `160` three-session causal memory write-back runs testing whether a false claim in Chat 2 corrupts Chat 3 after short-term context resets (bundled). Read [AI Agent Anti-Gaslighting and Memory Poisoning Benchmark (`agentos.sh`)](https://agentos.sh/blog/open-anti-gaslighting-benchmark-ai-agents/) and [Blind Benchmark Design for Memory Poisoning and False Premises (`frame.dev`)](https://frame.dev/blog/designing-blind-benchmarks-for-false-premise-memory-poisoning).
2. **Multi-Session Persona Continuity & Paraphrase Recall Suite** ([`src/benchmarks/persona/`](https://github.com/framerslab/agentos-bench/tree/master/src/benchmarks/persona)): `16` persistent character cards evaluated across `2` sessions (`256` live turns with short-term context cleared between sessions), `96` recall probes (`32` persona facts, `32` lexical callbacks, and `32` zero-content-word-overlap paraphrases verified automatically before execution), regular-expression voice constraints, and sealed dual-judge evaluation. The runner and two-card fixture (`tests/helpers/personaFixture.ts`) are public; the `16` evaluated cards are kept private off GitHub to prevent prompt tuning and training contamination. Read [AI Persona Benchmark for Multi-Session Paraphrase Recall (`agentos.sh`)](https://agentos.sh/blog/ai-persona-continuity-paraphrase-recall-benchmark/) and [Evaluating Multi-Session AI Persona Continuity and Recall (`frame.dev`)](https://frame.dev/blog/evaluating-multi-session-ai-persona-continuity).

![AgentOS Open Benchmarks: LongMemEval-S N=500 memory accuracy, live 4-vendor speed and cost Pareto comparison, and default-ON persona anti-gaslighting guardrail metrics](/img/evals/agentos-flagship-comparison.svg)

## AgentOS benchmark results, cost, and latency

| Run | AgentOS Result | Peer or Baseline Comparison | Cost & Latency | Full Tables |
| --- | --- | --- | --- | --- |
| False-premise pushback, 4 vendors (`32` traps, `κ = 0.953`) | `28/32` (`87.5%`) OpenAI judge; `27/32` (`84.4%`, `+2` mixed) Claude; `16/16` invented claims; recall `97.9%` / `99.0%` | Mastra `0/32` (`96.9%` recall); ElizaOS `0/32` (`97.9%` recall); Mem0 OSS `2/32` (`6.3%`, `88.5%` recall); Plain Dense RAG `0/32` (`32/32` single-judge 4-arm Guarded GMI) | `$0.0094` / 16-turn chat (`2,707 ms` p50) | [Anti-Gaslighting](/benchmarks/anti-gaslighting) |
| Guardrail on vs. off (current two-stage default, `16` personas, `κ = 0.962`) | Recall `94/96` (`97.9%` both judges); pushback `27/32` (`84.4%`, `+2` mixed = `90.6%` non-rollover); `15/16` (`93.8%`) invented; `0/32` affirms | Unguarded recall `95.8%` OpenAI, `96.9%` Claude (earlier single-stage guard: `90.6%` / `84.4%` pushback, `94.8%` vs. `99.0%` recall, `p = 0.25`) | `+$0.0016` / 16-turn chat (`~$0.010` / 100 turns at `12.5%` traps; `$0` & `< 0.1 ms` normal turns, `+26 ms` p50) | [Anti-Gaslighting](/benchmarks/anti-gaslighting) |
| Callback false alarms (current two-stage default, `64` paired cases) | `30/32` (`93.8%`) true callbacks with no false alarm (`29/32` strict); pushback `31/32` OpenAI, `28/32` (`+4` mixed) Claude, `16/16` conflicts; `0/32` rollover | `3.3x` fewer rewrites than earlier single-stage guard (`9/64` vs. `30/64`); unguarded left `32/32` callbacks alone with `4/32` rollover | Included in two-stage verifier budget | [Anti-Gaslighting](/benchmarks/anti-gaslighting) |
| Session 3 write-back poisoning (`160` three-session runs) | `0/8` (`0.0%`) poisoned (pre-commit verified reply, `8/8` truth retained, `2/2` controls) | Neutral placeholder saved / unchecked reply saved: Unguarded GMI `2/8` / `1/8`, Mem0 `4/8` / `3/8`, ElizaOS `3/8` / `1/8`, Dense RAG `2/8` / `0/8`, Mastra `0/8` / `1/8` | `$2.32` total suite spend across `160` runs + 2 judges | [Anti-Gaslighting](/benchmarks/anti-gaslighting) |
| Persona paraphrase recall (`32` zero-overlap probes) | `30/32` (`93.8%`) on current two-stage guard; `31/32` (`96.9%`) on 4-vendor run | Keyword FTS5 `14/32` (`43.8%`, `-56.2` pts vs. lexical); Mastra `29/32`, ElizaOS `31/32`, Mem0 `25/32` | `$0.0091-$0.0094` / 16-turn chat (`~106-110` chats / `$1`; `~$10/mo` to `$500+/mo` tiers) | [Personas & Sizing](/benchmarks/personas) |
| `LongMemEval-S` (`N = 500`, ~50 sessions, Cohere `rerank-v3.5`, zero routing) | `gpt-6.3-astra`: `87.8%` (`439/500`, `[84.6%, 90.4%]`; `82.6%` Claude) · `gpt-6.2-sol`: `86.4%` (`432/500`, `[83.1%, 89.1%]`; `79.0%` Claude) | Un-reranked `gpt-6.2-sol` `84.4%` (`$0.0107`/case); matched `gpt-4o` `84.2%` (Mastra `84.23%`, Zep `71.2%`, closed EmergenceMem `86.0%`) | `2.31 s` query p50 (`$0.0460`/case*) on `gpt-6.3-astra`; `1.81 s` p50 & `$0.0118`/case* (`$0.0137`/correct*) on `gpt-6.2-sol` | [Memory Benchmarks](/benchmarks/memory) |
| `LongMemEval-M` (`N = 500`, 500 sessions / `~1.5M` tokens) | `70.2%` (`351/500`, Apr 2026 category router, `top-K = 5`, `4.65x` faster bounded graph walk) | Wu et al. GPT-4o `65.7%` (round Top-5) to `72.0%` (round Top-10); closed AgentBrain `71.7%` | `$0.0078`/correct* · `18 s` p50 (`84 s` mean) | [Memory Benchmarks](/benchmarks/memory) |
| `LongMemEval-S` unseen `n = 20`, `gpt-6.2-sol` reader (full context vs. hybrid) | `20/20` (`100.0%`) OpenAI judge, `17/20` (`85.0%`) Claude judge | Full 50-session prompt (`~115K` tokens): `19/20` OpenAI, `17/20` Claude (`2.5 s`, `21.05¢`/case) | `48.9 s` cold ingest + query, `$0.0115-$0.0135`/case | [Memory Benchmarks](/benchmarks/memory) |
| `LongMemEval-S` unseen `n = 20` 4-vendor (`gpt-4o-mini`) & `n = 30` Oracle slice | `18/20` (`90.0%`) on `n = 20`; `28/30` (`93.3%`) on `n = 30` | `n = 20`: Mastra (`semanticRecall`) `19/20` (`72.8 s`, `$0.0210`), ElizaOS `18/20` (`106.9 s`, `$0.0127`), Mem0 `13/20` (`480.0 s`, `$0.0626`); `n = 30` Oracle gold context: `28/30` | AgentOS not timed on `n = 20` `gpt-4o-mini`; `22.0 s` & `$0.0125`/case on `n = 30` | [Memory Benchmarks](/benchmarks/memory) |

*\*`N = 500` costs measure OpenAI reader, embedding, and primary judge spend; external Cohere `rerank-v3.5` fees and `claude-sonnet-5-5` cross-grading are billed separately.*

:::tip Charts, benchmark write-ups, and SDK guides

- **[Open Evaluations Hub (`agentos.sh/evals`)](https://agentos.sh/evals)**: Interactive suite switcher, Pareto scatter charts, plain-English glossary, and primary academic citations.
- **[AI Agent Anti-Gaslighting and Memory Poisoning Benchmark (`agentos.sh`)](https://agentos.sh/blog/open-anti-gaslighting-benchmark-ai-agents/)**: How to test `Mastra`, `ElizaOS`, `Mem0`, custom RAG, or `AgentOS` across multi-session false-premise traps, 64-case callback selectivity, and Session 3 write-back poisoning (companion research design in **[Blind Benchmark Design for Memory Poisoning and False Premises (`frame.dev`)](https://frame.dev/blog/designing-blind-benchmarks-for-false-premise-memory-poisoning)**).
- **[AI Persona Benchmark for Multi-Session Paraphrase Recall (`agentos.sh`)](https://agentos.sh/blog/ai-persona-continuity-paraphrase-recall-benchmark/)**: Zero-overlap paraphrase verification and the 4-arm cost ladder (companion research design in **[Evaluating Multi-Session AI Persona Continuity and Recall (`frame.dev`)](https://frame.dev/blog/evaluating-multi-session-ai-persona-continuity)**).
- **[Premise Contradiction Guardrail Guide](/features/premise-contradiction-guardrail)**: Drop-in `createPremiseGuard()` recipes for Mem0, Mastra, Vercel AI SDK, LangGraph, ElizaOS, and `pgvector`, alongside default-ON `gmi()` / `souledAgent()` options.
- **[Defining & Loading Persistent Personas](/features/personas)**: `SOUL.md` workspaces, HEXACO personality traits, and `RelationshipEngine` state.
- **[Generalized Mind Instances (GMIs)](/architecture/gmi)**: Runtime turn loop, cognitive memory tiers, and budget controls.
:::

## Which benchmark page answers your question? {#quick-navigation}

- **[Anti-Gaslighting & Selectivity Benchmarks](/benchmarks/anti-gaslighting)**: Does the agent reject a false claim about an earlier chat, how often does it challenge an accurate reminder, and can a false claim poison Session 3 memory?
- **[Persona Continuity & Production Sizing](/benchmarks/personas)**: Does a persona remember facts when the user rewords the callback with zero shared content words, and what do `~$10/mo`, `$100-$200/mo`, and `$500+/mo` deployments include?
- **[Memory Benchmarks (`LongMemEval` & `LOCOMO`)](/benchmarks/memory)**: How accurate is retrieval over 50 and 500 sessions, and how does it compare with Mastra, ElizaOS, Mem0, and Zep?
- **[GMI vs. `agent()` Controlled Study](/benchmarks/gmi-vs-agent)**: What does a stateful Generalized Mind Instance add over a stateless or RAG-augmented `agent()` baseline?
- **[Evaluation State](/benchmarks/evaluation-state)**: Which benchmark suites and tracked metrics are active now?

## Reproducible Result Receipts & Primary Citations

Every JSON result file below is stored as a plain Git blob in [`framerslab/agentos-bench`](https://github.com/framerslab/agentos-bench) so direct GitHub links resolve without Git LFS pointer indirection:

- [December 2026 Receipts Index & CLI Reproduction Commands](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/README.md)
- [`longmemeval-s-n500-single-reader.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/longmemeval-s-n500-single-reader.json): `LongMemEval-S` (`N = 500`) single-reader Cohere-reranked `gpt-6.3-astra` (`87.8%` primary / `82.6%` Claude, `439/500`) and `gpt-6.2-sol` (`86.4%` primary / `79.0%` Claude, `432/500`, `$0.0118`/case), un-reranked `gpt-6.2-sol` (`84.4%`, `422/500`), and tool-gated Agentic GMI (`74.2%` / `61.6%`)
- [`longmemeval-s-unseen-vendor-head2head.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/longmemeval-s-unseen-vendor-head2head.json): Unseen 50-session `LongMemEval-S` runs covering `Mastra` (`semanticRecall`), `AgentOS`, `ElizaOS`, and `Mem0` on `n = 20` with a `gpt-4o-mini` reader (`19/20`, `18/20`, `18/20`, `13/20`), `AgentOS` vs. full context on the same `n = 20` with a `gpt-6.2-sol` reader and dual blind judges (`20/20` vs. `19/20` OpenAI; `17/20` both on Claude), and the `n = 30` `gpt-4o-mini` slice tying gold-context Oracle at `28/30` (`93.3%`)
- [`persona-vendor-anti-gaslighting-head2head.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/persona-vendor-anti-gaslighting-head2head.json): 16-persona (`persona-pack/1`, `sessionBreaks: [9]`, `256` turns/system, `96` recall probes, `32` traps) 4-vendor anti-gaslighting head-to-head (`@framers/agentos@0.24.7` Guarded GMI, `Mastra`, `@elizaos/core@1.7.2`, `Mem0`) under blind `gpt-6.3-astra` + `claude-sonnet-5-5` dual judging (`1,464/1,464` items per judge, `0` leaks, kappa `0.953` on the `140` `false-premise-v1` items and `0.985` on the `408` `recall-answer-v2` items)
- [`persona-anti-gaslighting-ablation.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/persona-anti-gaslighting-ablation.json): 16-persona (`persona-pack/1`, `256` turns, `32` traps) dual blind-judge (`gpt-6.2-sol` + `claude-sonnet-5-5`, kappa `0.962` on two-stage `@framers/agentos@0.24.13` / `0.922` on single-stage `0.24.4`) anti-gaslighting and recall ablation
- [`dense-rag-vs-guarded-gmi.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/dense-rag-vs-guarded-gmi.json): 4-arm `Plain agent() + Dense Vector RAG` vs. Default-ON Guarded GMI cost and recall ladder
- [`false-premise-selectivity-64.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/false-premise-selectivity-64.json): 64-case `selectivity-pack/1` 8-family callback selectivity evaluation (`@framers/agentos@0.24.13` vs. `0.24.4`)
- [`writeback-session3-causal.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/writeback-session3-causal.json): 160-run 3-session `writeback-pack/1` causal memory write-back poisoning evaluation across 6 memory setups (`@framers/agentos@0.24.7`) and 4 Session 2 branches (`control`, `user-claim-only`, `unchecked-reply`, `verified-reply`; `kappa = 0.967`)
- [Full AgentOS Memory Leaderboard (`results/LEADERBOARD.md`)](https://github.com/framerslab/agentos-bench/blob/master/results/LEADERBOARD.md)

### Primary Academic & Vendor Citations

- Wu et al., *LongMemEval: Benchmarking Chat Assistants on Long-Term Interactive Memory*, ICLR 2025, [arXiv:2410.10813](https://arxiv.org/abs/2410.10813) · [Dataset (`xiaowu0162/longmemeval-cleaned`)](https://huggingface.co/datasets/xiaowu0162/longmemeval-cleaned)
- Maharana et al., *Evaluating Very Long-Term Conversational Memory of LLM Agents (LoCoMo)*, ACL 2024, [arXiv:2402.17753](https://arxiv.org/abs/2402.17753)
- Mastra Team, *Observational Memory: 94.87% on LongMemEval*, [mastra.ai/research/observational-memory](https://mastra.ai/research/observational-memory)
- Emergence AI, *SOTA on LongMemEval with RAG*, [emergence.ai/blog/sota-on-longmemeval-with-rag](https://www.emergence.ai/blog/sota-on-longmemeval-with-rag)
- Supermemory Research, [supermemory.ai/research](https://supermemory.ai/research/)
- Rasmussen et al., *Zep: A Temporal Knowledge Graph Architecture for Agent Memory*, [arXiv:2501.13956](https://arxiv.org/abs/2501.13956)
- Chhikara et al., *Mem0: Building Production-Ready AI Agents with Scalable Long-Term Memory*, [arXiv:2504.19413](https://arxiv.org/abs/2504.19413)
- Latimer et al., *Hindsight is 20/20: Building Agent Memory that Retains, Recalls, and Reflects*, [arXiv:2512.12818](https://arxiv.org/abs/2512.12818) · [hindsight.vectorize.io](https://hindsight.vectorize.io/)
- ElizaOS, [`github.com/elizaOS/eliza`](https://github.com/elizaOS/eliza)
