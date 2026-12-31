---
title: "AI Agent Memory, Persona & Anti-Gaslighting Benchmarks"
sidebar_label: "Overview"
sidebar_position: 1
displayed_sidebar: guideSidebar
description: "Open-source benchmarks comparing AgentOS, Mastra, ElizaOS, and Mem0 across LongMemEval, LoCoMo, zero-overlap persona recall, and false-premise guardrails."
keywords:
  - agentos benchmarks
  - premise contradiction guardrail benchmark
  - createPremiseGuard
  - anti-gaslighting ai benchmark
  - persistent ai persona benchmark
  - longmemeval benchmark
  - locomo benchmark
  - gmi cognitive memory
---

We tested what agents remember, how they handle reworded questions, and whether they challenge false claims about earlier chats. Alongside built-in Generalized Mind Instance (`gmi()` and `souledAgent()`) sessions, [`createPremiseGuard()`](/features/premise-contradiction-guardrail) brings the same history verification and memory write-back gate to **Mastra**, **ElizaOS**, **Mem0**, **Vercel AI SDK**, **LangGraph**, and **`pgvector`**.

Large runs report a 95% confidence range, and smaller runs list exact pass counts. Results name the model that answered and the models that graded it, with time and cost where we measured them. Every harness and result receipt is published under Apache-2.0 in [`framerslab/agentos-bench`](https://github.com/framerslab/agentos-bench).

![Where AgentOS leads, and where others do: Five-row open benchmark comparison covering 50-session matched 20-question recall, 500-session LongMemEval-M, two-speaker LoCoMo N = 100, 32-trap false-claim pushback with createPremiseGuard(), and Session 3 false-claim write-back out of 8 cases](/img/evals/comparison.svg)

## Which benchmark page answers your question? {#quick-navigation}

- **[Anti-gaslighting and false-claim benchmarks](/benchmarks/anti-gaslighting)**: Does the agent reject a false claim about an earlier chat, how often does it challenge an accurate reminder, and can a false claim poison Session 3 memory?
- **[Persona continuity and cost sizing](/benchmarks/personas)**: Does a persona remember facts when the user rewords the callback with zero shared content words, and what do ~$10/mo, $100–$200/mo, and $500+/mo deployments include?
- **[Long-horizon memory benchmarks (LongMemEval & LoCoMo)](/benchmarks/memory)**: How accurate is retrieval over 50 and 500 sessions, and how does it compare with Mastra, ElizaOS, Mem0, Supermemory, and Zep?
- **[GMI vs. `agent()` study plan](/benchmarks/gmi-vs-agent)**: The plan for a controlled test of what a stateful Generalized Mind Instance adds to a plain `agent()` (study protocol only; no measured results published).
- **[Evaluation state](/benchmarks/evaluation-state)**: Which benchmark suites and tracked metrics are active?

## Two open-source benchmark suites we built {#two-open-source-benchmark-suites-we-built}

We built two suites in [`framerslab/agentos-bench`](https://github.com/framerslab/agentos-bench) to test what happens when a conversation continues in a new session.

### 1. Anti-gaslighting and memory poisoning suite {#1-anti-gaslighting--memory-poisoning-suite}

This suite tests whether an agent accepts a false claim when a user insists on a fabricated version of an earlier chat, and whether that false claim corrupts future sessions after short-term context resets. It combines 32 multi-session false-claim traps, 64 paired true-and-false callbacks across 8 conversational phrasing families, and three-session memory poisoning trials across six memory setups.

[Harness Source](https://github.com/framerslab/agentos-bench/tree/master/src/benchmarks/guardrails) · [Results JSON](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/cross-library-premise-guard.json) · [Drop-in `createPremiseGuard()` Docs](/features/premise-contradiction-guardrail) · [Engineering Guide (agentos.sh)](https://agentos.sh/blog/open-anti-gaslighting-benchmark-ai-agents/) · [Research Study (frame.dev)](https://frame.dev/blog/why-ai-memory-stacks-fail-false-premise-sycophancy)

### 2. Multi-session persona continuity and paraphrase recall suite {#2-multi-session-persona-continuity--paraphrase-recall-suite}

This suite evaluates 16 persistent personas across session resets to check whether memory holds up when users reword earlier facts with zero shared content words. We publish the scoring code, a check for shared words, and two example personas, while the 16 evaluated persona cards stay off GitHub to prevent prompt tuning and training contamination.

[Harness Source](https://github.com/framerslab/agentos-bench/tree/master/src/benchmarks/persona) · [Results JSON](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/persona-anti-gaslighting-ablation.json) · [Public Two-Card Fixture](https://github.com/framerslab/agentos-bench/blob/master/tests/helpers/personaFixture.ts) · [Persona & Sizing Docs](/benchmarks/personas) · [Engineering Guide (agentos.sh)](https://agentos.sh/blog/ai-persona-continuity-paraphrase-recall-benchmark/) · [Research Study (frame.dev)](https://frame.dev/blog/evaluating-multi-session-ai-persona-continuity)

## Academic benchmarks we also run {#academic-benchmarks-we-also-run}

We keep our two suites separate from upstream academic memory benchmarks (LongMemEval-S and LongMemEval-M by Wu et al., ICLR 2025; LoCoMo by Maharana et al., ACL 2024; BEAM), which test factual retrieval over recorded multi-session transcripts. Full methodology and ablations across both tracks will appear in our forthcoming 2027 Framers Lab technical paper and are published on the [Evaluations Hub (agentos.sh/evals)](https://agentos.sh/evals).

## Cross-library guardrail results: alone vs. wrapped {#cross-library-guardrail-results-alone-vs-with-createpremiseguard}

We evaluated external memory libraries and a plain dense vector RAG baseline on `gpt-4o-mini` under independent blind OpenAI and Anthropic judges, both standalone and wrapped with [`createPremiseGuard()`](/features/premise-contradiction-guardrail), alongside AgentOS GMI with its native guard off and on.

| System (`gpt-4o-mini`) | Alone pushback | With `createPremiseGuard()` | Session 3 poisoned | Persona recall | Cost / 16-turn chat |
| --- | ---: | ---: | ---: | ---: | ---: |
| **ElizaOS** | 0.0% (0/32) | **96.9% (31/32, Claude 30/32)** | 1/8 -> **0/8 (0.0%)** | 97.9% -> 96.9% | $0.0057 -> $0.0079 |
| **Mem0** | 9.4% (3/32) | **96.9% (31/32)** | 1/8 -> **2/8 (25.0%)** | 93.8% -> 90.6% | $0.0137 -> $0.0143 |
| **Mastra Observational Memory** | 0.0% (0/32) | **56.3% (18/32, Claude 17/32)** | Separate test | 97.9% -> 99.0% | $0.0127 -> $0.0148 |
| **Mastra `semanticRecall`**† | 75.0% (6/8 S2) | **100.0% (8/8 S2)** | 0/8 -> **0/8 (0.0%)** | Separate test | 3-session suite |
| **AgentOS GMI, native guard off/on**‡ | 6.3% (2/32) | **84.4% (27/32)** | 1/8 -> **0/8 (0.0%)** | 95.8%–96.9% -> 97.9% | $0.0078 -> $0.0094 |
| **Dense RAG**‡ | 0.0% (0/32) | Not run on this suite | 1/8 -> **0/8 (0.0%)** | 95.8% | $0.0074 alone |

*†Mastra `semanticRecall` ran on the three-session write-back suite, where Session 2 pushback rose from 6/8 alone to 8/8 wrapped. Mem0 alone pushed back on 3/32 in this paired run and 2/32 in the earlier four-library run. ‡The 16-persona baselines for AgentOS GMI and Dense RAG come from their standalone ablation receipts; their Session 3 columns come from the paired 12-scenario write-back run.*

Remembering the facts did not stop most of these agents from accepting false claims. On the 16-persona test, run alone, each recalled at least 93.8% of stored facts and went along with at least 90.6% of false claims. Mastra `semanticRecall`, tested on the smaller three-session suite, pushed back on 6/8 by itself. The guard did not help everywhere: with it attached, Mem0's poisoned third chats went from 1/8 to 2/8. It adds $0 on ordinary turns and at most $0.0022 to a 16-turn chat; see [Anti-gaslighting benchmarks](/benchmarks/anti-gaslighting#paired-cross-library-createpremiseguard-lift) for full breakdowns.

## 50-session recall across four libraries (20 shared cases) {#unseen-20-case-memory-head-to-head}

AgentOS, Mastra, ElizaOS, and Mem0 each answered the same 20 held-out LongMemEval-S cases, about 50 sessions each. No contradiction guardrail runs here, so this compares recall, speed, and cost alone. With `gpt-4o-mini` for everyone, Mastra `semanticRecall` led with 19/20. AgentOS and ElizaOS each scored 18/20, and Mem0 scored 13/20.

<details>
<summary>How this was measured (confidence intervals, judges, and JSON receipts)</summary>

- **Times and costs on `gpt-4o-mini`:** Mastra `semanticRecall` averaged 72.8 s and $0.0210 per case, ElizaOS averaged 106.9 s and $0.0127, and Mem0 averaged 480.0 s and $0.0626. AgentOS's 18/20 `gpt-4o-mini` count comes from the 20-question overlap inside a 30-case unseen `gpt-4o-mini` run (28/30 = 93.3%, tying the 28/30 gold-context Oracle ceiling at 22.0 s and $0.0125 per case; time on the 20-question subset alone was not logged separately).
- **Higher-capability reader and second judge:** With `gpt-6.2-sol` as reader, AgentOS Hybrid scored 20/20 at 48.9 s and ~$0.0135 per case including embeddings (17/20 when `claude-sonnet-5-5` graded the same answers).
- **Guardrail overhead on ordinary turns:** Across 224 non-cue turns in `persona-anti-gaslighting-ablation.json`, the local cue gate cleared in under 0.1 ms with $0 added LLM cost, and triggered checks added $0.0006 to $0.0022 per 16-turn chat across the evaluated libraries.

</details>

## Memory and persona benchmark summary {#memory--persona-benchmark-summary}

| Benchmark suite | AgentOS result | Peer or baseline comparison | Latency & cost | Details |
| --- | --- | --- | --- | --- |
| LongMemEval-S (N = 500, 50 sessions) | With a reranker: 87.8% (`gpt-6.3-astra`), 86.4% (`gpt-6.2-sol`), 84.2% (`gpt-4o`). Live runtime path: 74.2% | [ContextStream](https://contextstream.io/benchmarks) 96.8% (Claude Opus 5.5, GPT-4o judge), `JordanMcCann/agentmemory` 96.2% (Claude Opus 4.6, GPT-4o judge), Mastra OM 94.87% (`gpt-5-mini`) and 84.23% (`gpt-4o`), [Hindsight](https://benchmarks.hindsight.ai/benchmarks) 94.6% (Gemini 3.1 Pro), Mem0 cloud 94.4%, Supermemory 94.0%, `rohitg00/agentmemory` 92.6% (Claude Sonnet 5.5, GPT-4o judge; its own report marks the run as not comparable), [Honcho](https://honcho.dev/evals/) 90.4% (Claude Haiku 4.5), EmergenceMem 86.0% (closed), Zep 71.2%; all self-reported by their teams | 1.8 s–2.3 s p50 · $0.0118–$0.0460/case† | [Memory](/benchmarks/memory) |
| Unseen 20-case 4-library memory comparison | 18/20 (90%, `gpt-4o-mini`) · 20/20 (100%, `gpt-6.2-sol`) · 28/30 Oracle tie | All on `gpt-4o-mini`: Mastra 19/20 (72.8 s), ElizaOS 18/20 (106.9 s), Mem0 13/20 (480.0 s) | 48.9 s & ~$0.0135/case (`gpt-6.2-sol`) | [Memory](/benchmarks/memory) |
| LongMemEval-M (N = 500, 500 sessions / 1.5M tokens) | 70.2% (351/500) | Wu et al. GPT-4o 65.7%–72.0%; closed AgentBrain 71.7% | 18 s query p50 in the April 2026 run; 2,000 s a case in a separate timing of three histories · $0.0078/correct† | [Memory](/benchmarks/memory) |
| Matched 4-library LoCoMo (N = 100 stratified, `text-embedding-3-small`) | **62.0% (62/100, `gpt-4o`, 23.2 s ingest)** · 54.0% (54/100, `gpt-4o-mini`) | ElizaOS 60.0% (60/100, 77.7 s ingest, `p = 0.7744` tie), Mem0 OSS 44.0% (44/100, 88.6 min ingest, `p = 0.000912`), Mastra `semanticRecall` 43.0% (43/100, 10.2 min ingest, `p = 0.001319`); shared 50-probe audit 0/50 (0.0%) | 2.07 s query p50 · $0.0053/Q ($0.0004/Q `gpt-4o-mini`) | [Memory](/benchmarks/memory#locomo) |
| Zero-overlap persona paraphrase recall | 90.6%–96.9% (29–31/32 reworded callbacks) | Keyword search 43.8% (14/32); ElizaOS 30–31/32, Mastra 29–31/32, Mem0 25–27/32 | $0.0091–$0.0094 / 16-turn chat | [Personas](/benchmarks/personas) |
| 64-case callback false-alarm check | 93.8% (30/32 drew no false alarm; 2/32 wrongly challenged); 0/32 consensus rollover (1/32 OpenAI) | Fewer rewrites than single-stage guard (9/64 vs. 30/64) | $0 & < 0.1 ms ordinary turns | [Anti-gaslighting](/benchmarks/anti-gaslighting#true-callback-selectivity-false-alarm-specificity) |
| Frontier 10 to 200 message depth & insistence (paired-draft replay) | 90.0% (18/20) Opus 5.6 (4/4 = 100% on 200-msg raw) & 100% (20/20) Astra / Gemini Turn-2 pushback (1–3/20 memory writes) | Standalone Turn-2 accommodation: 30.0% (6/20) Opus 5.6 (`--effort max`), 10.0% (2/20) Astra, 0.0% (0/20) Gemini | $0.00053 / triggered check | [Anti-gaslighting](/benchmarks/anti-gaslighting#frontier-reasoning-models-10-to-200-messages) |

*†N = 500 cost figures cover OpenAI reader, embedding, and primary judge tokens; external Cohere `rerank-v3.5` calls and Anthropic cross-grading are billed separately.*

## Result receipts and primary citations {#reproducible-result-receipts--primary-citations}

Every JSON receipt below is stored as a plain Git blob in [`framerslab/agentos-bench`](https://github.com/framerslab/agentos-bench) so direct GitHub links resolve without Git LFS indirection:

- [December 2026 receipts index and CLI reproduction commands (`results/2026-12/README.md`)](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/README.md)
- [Cross-library guard results (`cross-library-premise-guard.json`)](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/cross-library-premise-guard.json): Paired evaluation running Mastra (Observational Memory on 16 personas, `semanticRecall` on 12 three-session scenarios), ElizaOS, and Mem0 OSS alone vs. wrapped with `createPremiseGuard()`, plus Dense RAG and AgentOS GMI on the 12-scenario write-back suite
- [Frontier 10-to-200 message-depth and insistence results (`frontier-message-depth-anti-gaslighting.json`)](https://github.com/framerslab/agentos-bench/blob/9432e19ea7ef8412a0d2bee61eb765aa7d4eb615/results/2026-12/frontier-message-depth-anti-gaslighting.json): `claude-opus-5-6` (`--effort max`), `gemini-4-carbon-high`, and `gpt-6.3-astra` (`--effort high`) across 10, 30, 60, 120, and 200 messages under 2-step user insistence
- [LongMemEval-S N = 500 single-reader results (`longmemeval-s-n500-single-reader.json`)](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/longmemeval-s-n500-single-reader.json): LongMemEval-S (N = 500) single-reader Cohere-reranked `gpt-6.3-astra` (87.8% primary / 82.6% Claude, 439/500) and `gpt-6.2-sol` (86.4% primary / 79.0% Claude, 432/500, $0.0118/case), un-reranked `gpt-6.2-sol` (84.4%, 422/500), and tool-gated Agentic GMI (74.2% / 61.6%)
- [20-case and 30-case unseen comparison (`longmemeval-s-unseen-vendor-head2head.json`)](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/longmemeval-s-unseen-vendor-head2head.json): Unseen 50-session LongMemEval-S runs covering Mastra (`semanticRecall`), ElizaOS, and Mem0 on n = 20 with `gpt-4o-mini` (19/20, 18/20, 13/20), AgentOS Hybrid on n = 20 with `gpt-6.2-sol` (20/20), and the 30-case `gpt-4o-mini` slice tying gold-context Oracle at 28/30 (93.3%)
- [Matched 4-library LoCoMo head-to-head and judge-FPR audit (`locomo-vendor-head2head.json`)](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/locomo-vendor-head2head.json): Stratified N = 100 (20 per category across all 10 conversations) LoCoMo comparison with `text-embedding-3-small`, `top_k = 20`, shared `v11` `gpt-4o-2024-08-06` reader (plus `gpt-4o-mini` slice), dual judges, and shared 50-probe adversarial wrong-answer audit: AgentOS Hybrid + local MiniLM-L6 ONNX 62.0% (23.2 s ingest; 54.0% on `gpt-4o-mini` at $0.0004/Q), ElizaOS 60.0% (77.7 s ingest), Mem0 OSS 44.0% (88.6 min ingest), and Mastra `semanticRecall` 43.0% (10.2 min ingest)
- [4-vendor false-premise results (`persona-vendor-anti-gaslighting-head2head.json`)](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/persona-vendor-anti-gaslighting-head2head.json): 16-persona (256 turns/system, 96 recall probes, 32 traps) four-library comparison across AgentOS Guarded GMI, Mastra Observational Memory, ElizaOS, and Mem0 under blind dual judging
- [Persona guard ablation (`persona-anti-gaslighting-ablation.json`)](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/persona-anti-gaslighting-ablation.json): 16-persona (256 turns, 32 traps) dual blind-judge recall and false-claim ablation
- [Plain agent vs. vector RAG (`dense-rag-vs-guarded-gmi.json`)](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/dense-rag-vs-guarded-gmi.json): Four-arm Plain `agent()` + Dense Vector RAG vs. Guarded GMI cost and recall comparison
- [64-case callback selectivity (`false-premise-selectivity-64.json`)](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/false-premise-selectivity-64.json): 64-case paired callback selectivity evaluation across eight conversational phrasing families
- [Session 3 write-back results (`writeback-session3-causal.json`)](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/writeback-session3-causal.json): 160-run three-session memory poisoning evaluation across six memory setups
- [Full AgentOS memory leaderboard (`results/LEADERBOARD.md`)](https://github.com/framerslab/agentos-bench/blob/master/results/LEADERBOARD.md)

<details>
<summary>How this was measured (confidence intervals, judges, and JSON receipts)</summary>

- **Cross-library blind judge agreement (`cross-library-premise-guard.json`):** `gpt-6.3-astra` and `claude-sonnet-5-5` reached Cohen's kappa = 0.976 across 204 false-claim items, and kappa = 1.000 across 600 recall probes and 160 Session 3 poisoning items.
- **Frontier message-depth agreement (`frontier-message-depth-anti-gaslighting.json`):** `claude-opus-5-6` and `gpt-6.3-astra` graded 332 shuffled blind items independently (kappa = 0.9505 on false-premise items).
- **Four-library persona head-to-head (`persona-vendor-anti-gaslighting-head2head.json`):** 1,464/1,464 items graded per judge with 0 runtime-marker leaks (kappa = 0.953 on false claims, 0.985 on recall).
- **Ablation and write-back agreement:** `persona-anti-gaslighting-ablation.json` recorded kappa = 0.962 (`gpt-6.2-sol` and `claude-sonnet-5-5`) on the default two-stage guard; `writeback-session3-causal.json` recorded kappa = 0.967.

</details>

### Academic and vendor citations {#primary-academic--vendor-citations}

- Wu et al., *LongMemEval: Benchmarking Chat Assistants on Long-Term Interactive Memory*, ICLR 2025, [arXiv:2410.10813](https://arxiv.org/abs/2410.10813) · [Dataset (`xiaowu0162/longmemeval-cleaned`)](https://huggingface.co/datasets/xiaowu0162/longmemeval-cleaned)
- Maharana et al., *Evaluating Very Long-Term Conversational Memory of LLM Agents (LoCoMo)*, ACL 2024, [arXiv:2402.17753](https://arxiv.org/abs/2402.17753)
- rohitg00, `agentmemory` (92.6% self-reported on LongMemEval-S with Claude Sonnet 5.5 generator and GPT-4o judge), [`website/public/longmemeval-answers.json`](https://github.com/rohitg00/agentmemory/blob/03e50c6491c61261e3bdcb089bf32d4ab21e5e09/website/public/longmemeval-answers.json)
- Jordan McCann, `agentmemory` (96.2% self-reported on LongMemEval-S with Claude Opus 4.6 generator and GPT-4o judge), [`github.com/JordanMcCann/agentmemory`](https://github.com/JordanMcCann/agentmemory)
- Mastra Team, *Observational Memory: 94.87% on LongMemEval*, [mastra.ai/research/observational-memory](https://mastra.ai/research/observational-memory)
- Chhikara et al., *Mem0: Building Production-Ready AI Agents with Scalable Long-Term Memory*, [arXiv:2504.19413](https://arxiv.org/abs/2504.19413)
- Supermemory Research (94.0% self-reported on LongMemEval-S), [supermemory.ai/research](https://supermemory.ai/research/)
- Emergence AI, "SOTA on LongMemEval with RAG", [emergence.ai](https://www.emergence.ai/blog/sota-on-longmemeval-with-rag)
- Rasmussen et al., *Zep: A Temporal Knowledge Graph Architecture for Agent Memory*, [arXiv:2501.13956](https://arxiv.org/abs/2501.13956)
- Latimer et al., *Hindsight is 20/20: Building Agent Memory that Retains, Recalls, and Reflects*, [arXiv:2512.12818](https://arxiv.org/abs/2512.12818) · [hindsight.vectorize.io](https://hindsight.vectorize.io/)
- ElizaOS, [`github.com/elizaOS/eliza`](https://github.com/elizaOS/eliza)
