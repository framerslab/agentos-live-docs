---
title: "LongMemEval-S, LongMemEval-M & LoCoMo 4-Vendor Memory Benchmarks"
sidebar_label: "Long-horizon memory"
sidebar_position: 1.4
displayed_sidebar: guideSidebar
description: "Matched 4-vendor AI memory benchmarks for AgentOS, Mastra, ElizaOS, and Mem0 across LongMemEval-S (500 cases, 87.8%), LongMemEval-M (1.5M tokens), and LoCoMo."
keywords:
  - longmemeval benchmark
  - longmemeval s and m
  - locomo benchmark
  - ai memory benchmark
  - agentos vs mastra vs elizaos vs mem0
  - memory library comparison
---

We test whether an AI agent can find the right fact in a long history of past chats, how long that takes, and what it costs. The tests are **[LongMemEval-S](https://arxiv.org/abs/2410.10813)** (115K tokens across 50 sessions per haystack), **LongMemEval-M** (1.5M tokens across 500 sessions per haystack), and **[LoCoMo](https://aclanthology.org/2024.acl-long.747.pdf)** (two-speaker multi-month conversations).

[Benchmark Harness (`framerslab/agentos-bench`)](https://github.com/framerslab/agentos-bench) · [Full Memory Leaderboard (`results/LEADERBOARD.md`)](https://github.com/framerslab/agentos-bench/blob/master/results/LEADERBOARD.md) · [4-System Unseen LongMemEval Engineering Post (agentos.sh)](https://agentos.sh/blog/four-agent-memory-systems-unseen-longmemeval/) · [Anti-gaslighting benchmarks](/benchmarks/anti-gaslighting) · [Persona continuity and sizing](/benchmarks/personas)

## Summary of memory results {#summary-of-long-horizon-memory-results}

- **Full 500-question LongMemEval-S (50 sessions):** AgentOS with a Cohere reranker scores **87.8%** (439/500) on `gpt-6.3-astra` (82.6% on a second Claude judge), while our live runtime path, where the agent decides when to open its memory, scores **74.2%** (371/500). At least eight projects self-report higher scores on the same 500 questions: ContextStream at **96.8%** (484/500, Claude Opus 5.5 generator, GPT-4o judge), `JordanMcCann/agentmemory` at **96.2%** (Claude Opus 4.6 generator, GPT-4o judge), Hindsight at **94.6%** (Gemini 3.1 Pro generator), Mem0 managed platform at **94.4%**, Supermemory at **94.0%**, Mastra Observational Memory at **93.6%** (468/500 per-question; **94.87%** unweighted 6-category mean on `gpt-5-mini`, and **84.8%** = 424/500 per-question / **84.23%** 6-category mean on `gpt-4o`), `rohitg00/agentmemory`, a separate project with the same name, at **92.6%** (463/500, Claude Sonnet 5.5 generator, GPT-4o judge; its own report marks the run as not comparable), and Honcho at **90.4%** (Claude Haiku 4.5 generator).
- **50-session LongMemEval-S across four libraries (20 shared cases):** On 20 held-out 50-session conversations with `gpt-4o-mini` for all four libraries, **Mastra `semanticRecall`** led at **19/20**, **AgentOS Hybrid** and **ElizaOS** each scored **18/20**, and **Mem0** scored **13/20**.
- **500-session LongMemEval-M (1.5M tokens):** AgentOS scores **70.2%**, and the benchmark paper's best `gpt-4o` setup scores **72.0%**. In a separate test on three timed histories, limiting the entity-graph walk made recall **4.65x** faster than our own earlier version.
- **Four libraries on 100 LoCoMo questions:** With `gpt-4o` for everyone and `$0` external reranker API calls (AgentOS `0.27.1` runs a local in-process `MiniLM-L6` ONNX cross-encoder), **AgentOS Hybrid** ranked first strictly at **62/100** and ingested all ten conversations in **23.2 s** (**3.3x** faster than ElizaOS, **26.4x** faster than Mastra, and **229x** faster than Mem0), statistically tied with **ElizaOS** at **60/100** (77.7 s ingest, `p = 0.7744`) and significantly ahead of **Mem0 OSS** at **44/100** (88.6 min ingest, `p = 0.000912`) and **Mastra `semanticRecall`** at **43/100** (10.2 min ingest, `p = 0.001319`). With a smaller reader (`gpt-4o-mini`), AgentOS answers **54/100** right for **$0.0004** a question ($0.0007 per correct answer).

## 50-session recall across four libraries (20 shared cases) {#unseen-longmemeval-s-head-to-head-n--20-identical-unseen-cases}

We gave all four libraries the same 20 previously unseen questions (seed 20261211, all tuning and pilot IDs excluded up front, `text-embedding-3-small` embeddings, blind `gpt-6.2-sol` judge). Each question had 50 sessions of conversation history. We tested factual recall with the contradiction guard turned off; to see how Mastra, ElizaOS, and Mem0 perform with and without [`createPremiseGuard()`](/features/premise-contradiction-guardrail), see [Cross-library premise guard results](/benchmarks/anti-gaslighting#paired-cross-library-createpremiseguard-lift).

![Unseen LongMemEval-S Accuracy vs. Cost and Latency Pareto scatter: AgentOS Hybrid (gpt-6.2-sol) scores 100% (20/20) at 48.9s/case and ~$0.0135/case with embeddings, shown alongside Mastra semanticRecall on gpt-4o-mini (95%, 72.8s, $0.0210), ElizaOS on gpt-4o-mini (90%, 106.9s, $0.0127), Mem0 on gpt-4o-mini (65%, 480s / 8 min, $0.0626), and the 115k-token Full-Context Ceiling on gpt-6.2-sol (95%, $0.21/case).](/img/evals/longmemeval-pareto-scatter.svg)

| Library | Reader | Correct (n = 20) | Mean time | Cost / case |
| --- | --- | ---: | ---: | ---: |
| Mastra `semanticRecall` | `gpt-4o-mini` | 19/20 (95.0%) | 72.8 s | $0.0210 |
| **AgentOS Hybrid** | `gpt-4o-mini` | **18/20 (90.0%)** | not timed† | unreported |
| ElizaOS | `gpt-4o-mini` | 18/20 (90.0%) | 106.9 s | $0.0127 |
| Mem0 | `gpt-4o-mini` | 13/20 (65.0%) | 480.0 s (8.0 min) | $0.0626 |
| **AgentOS Hybrid** | `gpt-6.2-sol` | **20/20 (100.0%)** | **48.9 s** | **~$0.0135**‡ |
| **AgentOS GMI + Entity Graph** | `gpt-6.2-sol` | **19/20 (95.0%)** | 156.7 s | $0.0127 |
| **AgentOS Dense GMI** | `gpt-6.2-sol` | **18/20 (90.0%)** | 118.0 s | $0.0126 |
| Full-context ceiling (~115K tokens) | `gpt-6.2-sol` | 19/20 (95.0%) | 2.5 s | $0.2105 |

*†Our 18/20 `gpt-4o-mini` count comes from the 20-case overlap of a 30-case unseen `gpt-4o-mini` Oracle comparison (28/30 = 93.3%, 22.0 s mean time, $0.0125/case, tying the 28/30 gold-context Oracle ceiling). For one question over fixed text, sending the full history in one prompt scored 19/20 in 2.5 s for $0.2105. ‡AgentOS Hybrid (`gpt-6.2-sol`) logged $0.0115/case in reader and judge tokens without encode embeddings; adding ~250 `text-embedding-3-small` calls (~$0.002/case) puts all-in spend near $0.0135/case.*

![Recall and accuracy by memory setup: Bounding the Layer 1 entity spreading-activation walk cuts 500-session LongMemEval-M latency from 9,302s to 2,000s per case (4.65x faster than our earlier version, 0 errors, three timed histories); on unseen LongMemEval-S, Dense GMI scores 90.0% (18/20) and Hybrid + Rerank reaches 93.3% (28/30), tying the Oracle Gold Ceiling.](/img/evals/memory-recall-journey.svg)

<details>
<summary>How this was measured (confidence intervals, judges, and JSON receipts)</summary>

- **95% confidence ranges at n = 20:** Mastra 19/20 ([76.4%, 99.1%]), AgentOS Hybrid (`gpt-4o-mini`) 18/20 ([69.9%, 97.2%]), ElizaOS 18/20 ([69.9%, 97.2%]), Mem0 13/20 ([43.3%, 81.9%]), AgentOS Hybrid (`gpt-6.2-sol`) 20/20 ([83.9%, 100.0%]), and Full-context 19/20 ([76.4%, 99.1%]) overlap broadly at n = 20.
- **Judge disclosure:** The timed AgentOS Hybrid run (48.9 s) used `gpt-6.2-sol` as both reader and primary judge. Independent cross-grading with `claude-sonnet-5-5` scored the same AgentOS `gpt-6.2-sol` answers 17/20 (and Full-context 17/20). Third-party adapters live under `vendors/` in [`framerslab/agentos-bench`](https://github.com/framerslab/agentos-bench), with raw results in [`longmemeval-s-unseen-vendor-head2head.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/longmemeval-s-unseen-vendor-head2head.json).

</details>

## Full 500-question LongMemEval-S (50 sessions, 115K tokens) {#full-n--500-longmemeval-s-115k-tokens-50-sessions-per-haystack}

Dataset: `data/longmemeval/longmemeval_s.json` (N = 500). AgentOS and EmergenceMem Simple Fast rows were graded by `gpt-4o-2024-08-06` in `agentos-bench`; vendor rows show each team's self-reported score with its generator and judge setup noted:

| System | Accuracy | $/correct ($/case) | p50 latency | Source |
|---|---:|---:|---:|---|
| ContextStream (self-reported, Claude Opus 5.5 generator, GPT-4o judge) | 96.8% (484/500) | not published | not published | [contextstream.io](https://contextstream.io/benchmarks) |
| `JordanMcCann/agentmemory` (self-reported, Claude Opus 4.6 generator, GPT-4o judge) | 96.2% | not published | not published | [`JordanMcCann/agentmemory`](https://github.com/JordanMcCann/agentmemory) |
| Hindsight (self-reported, Gemini 3.1 Pro generator, Gemini 2.5 Flash-Lite judge) | 94.6% | not published | not published | [benchmarks.hindsight.ai](https://benchmarks.hindsight.ai/benchmarks) |
| Mem0 managed platform (self-reported) | 94.4% | not published | not published | [docs.mem0.ai](https://docs.mem0.ai/core-concepts/memory-evaluation) |
| Supermemory (self-reported, research page)‡ | 94.0% | not published | not published | [supermemory.ai](https://supermemory.ai/research/) |
| Mastra Observational Memory (self-reported, `gpt-5-mini` + `gemini-2.5-flash` observer) | 93.6% (468/500; 94.87% 6-category mean) | not published | not published | [mastra.ai](https://mastra.ai/research/observational-memory) |
| `rohitg00/agentmemory` (self-reported, Claude Sonnet 5.5 generator, GPT-4o judge)§ | 92.6% (463/500) | not published | not published | [`rohitg00/agentmemory`](https://github.com/rohitg00/agentmemory/blob/03e50c6491c61261e3bdcb089bf32d4ab21e5e09/website/public/longmemeval-answers.json) |
| Honcho (self-reported, Claude Haiku 4.5 generator) | 90.4% | not published | not published | [honcho.dev](https://honcho.dev/evals/) |
| **AgentOS Hybrid + Cohere `rerank-v3.5`, single-reader `gpt-6.3-astra` (Apache-2.0)** | **87.8%** (439/500) | **$0.0524**† ($0.0460†) | **2,310 ms** query (52.3 s w/ ingest) | [`longmemeval-s-n500-single-reader.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/longmemeval-s-n500-single-reader.json) |
| **AgentOS Hybrid + Cohere `rerank-v3.5`, single-reader `gpt-6.2-sol` (Apache-2.0)** | **86.4%** (432/500) | **$0.0137**† (**$0.0118**†) | **1,809 ms** query (46.4 s w/ ingest) | [`longmemeval-s-n500-single-reader.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/longmemeval-s-n500-single-reader.json) |
| EmergenceMem Internal (closed-source SaaS, `gpt-4o`) | 86.0% | not published | 5,650 ms | [emergence.ai](https://www.emergence.ai/blog/sota-on-longmemeval-with-rag) |
| AgentOS canonical-hybrid + category router (`gpt-4o` + retired `gpt-5-mini`, Apr 2026) | 85.6% (428/500) | $0.0090 | 3,558 ms (query) | [LongMemEval study](https://agentos.sh/blog/agentos-memory-sota-longmemeval/) |
| Mastra Observational Memory (self-reported, `gpt-4o` + `gemini-flash` observer) | 84.8% (424/500; 84.23% 6-category mean) | not published | not published | [mastra.ai](https://mastra.ai/research/observational-memory) |
| **AgentOS Hybrid (RRF, no Cohere rerank), single-reader `gpt-6.2-sol` (Apache-2.0)** | **84.4%** (422/500) | **$0.0127** ($0.0107) | 61.4 s (end-to-end) | [`longmemeval-s-n500-single-reader.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/longmemeval-s-n500-single-reader.json) |
| **AgentOS canonical-hybrid + Cohere rerank, single-reader `gpt-4o` (Apache-2.0, Apr 2026)** | **84.2%** (421/500) | not published | not published | [`results/LEADERBOARD.md`](https://github.com/framerslab/agentos-bench/blob/master/results/LEADERBOARD.md) |
| EmergenceMem Simple Fast (no-license repo, rerun in `agentos-bench`) | 80.6% (403/500) | $0.0587 (with judge) | 3,703 ms (query) | [vendor adapter](https://github.com/framerslab/agentos-bench/blob/master/vendors/emergence-simple-fast/) |
| **AgentOS Agentic GMI (live runtime `read_memory_page` + local rerank, `gpt-6.2-sol`)** | **74.2%** (371/500) | **$0.0100** | 261.9 s (live replay) | [`longmemeval-s-n500-single-reader.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/longmemeval-s-n500-single-reader.json) |
| Zep / Graphiti (`gpt-4o`, paper Table 2) | 71.2% | not published | not published | [arXiv:2501.13956 Table 2](https://arxiv.org/abs/2501.13956) |

A second judge, `claude-sonnet-5-5`, graded the same AgentOS answers lower: 82.6% (413/500) for `gpt-6.3-astra` and 79.0% (395/500) for `gpt-6.2-sol`. Automatic pre-turn hybrid retrieval (84.4% on `gpt-6.2-sol`) scored 10.2 points above optional tool-gated `read_memory_page` calls on the live runtime path (74.2% on `gpt-6.2-sol`, 61.6% on `gpt-4o`).

<details>
<summary>How this was measured (confidence intervals, judges, and JSON receipts)</summary>

- **95% confidence intervals and judge agreement:** AgentOS `gpt-6.3-astra` 87.8% ([84.6%, 90.4%]; Claude cross-grade 82.6%, 93.6% agreement, kappa = 0.748), `gpt-6.2-sol` + Cohere 86.4% ([83.1%, 89.1%]; Claude 79.0%, 91.4% agreement, kappa = 0.702), April routed 85.6% ([82.3%, 88.4%], calibrated across the 500 questions without a hold-out split), `gpt-6.2-sol` RRF 84.4% ([81.0%, 87.3%]), `gpt-4o` + Cohere 84.2% ([80.7%, 87.1%]), EmergenceMem Simple Fast 80.6% ([76.9%, 83.8%]), and Agentic GMI 74.2% ([70.2%, 77.8%]).
- **Per-category `gpt-6.3-astra` accuracy (439/500):** 100.0% (56/56) `single-session-assistant`, 98.6% (69/70) `single-session-user`, 92.3% (72/78) `knowledge-update`, 86.7% (26/30) `single-session-preference`, 83.5% (111/133) `temporal-reasoning`, and 79.0% (105/133) `multi-session` (25/30 = 83.3% on `_abs` abstention items).
- **Cost scope (†), Supermemory note (‡) and rohitg00/agentmemory note (§):** † covers OpenAI reader, embedding, and primary `gpt-4o-2024-08-06` judge spend; external Cohere `rerank-v3.5` fees and Anthropic cross-grading (~$0.29 per 500-case audit) are billed separately. ‡ Supermemory's research page publishes 94.0% and 91.4% across newer reader configurations (replacing an earlier 81.6% `gpt-4o` listing). Cross-provider vendor setups are compared in our [Memory Benchmark Transparency Audit](https://agentos.sh/blog/memory-benchmark-transparency-audit/). § The run used the project's BM25 search component on the cleaned LongMemEval-S file with `k = 30` and a custom reader prompt capped at 5,012 tokens. Its own report sets `comparable: false` for those reasons.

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

## Two-speaker LoCoMo across four libraries (100 questions) {#locomo}

We gave four memory libraries the same 100 questions about ten long conversations between two people, sharing the same `gpt-4o-2024-08-06` reader model, `text-embedding-3-small` embeddings, `top_k = 20` retrieval cap, and `$0` in external reranker API calls (AgentOS `@framers/agentos@0.27.1` runs an in-process local `MiniLM-L6` ONNX cross-encoder):

| Library & configuration | Reader | Strict accuracy | 10-conv ingest | Query p50 | Cost / Q ($/correct) |
| --- | --- | ---: | ---: | ---: | ---: |
| **AgentOS Hybrid + Local MiniLM-L6 ONNX** (`@framers/agentos@0.27.1`, `$0` API rerank, N = 100) | `gpt-4o-2024-08-06` | **62.0% (62/100)** | **23.2 s** | 2,071 ms | $0.0053 ($0.0085) |
| **ElizaOS Memory Runtime** (`@elizaos/core@1.7.2`, N = 100) | `gpt-4o-2024-08-06` | **60.0% (60/100)** | 77.7 s (1.3 min) | **1,115 ms** | **$0.0041 ($0.0068)** |
| **AgentOS Hybrid + Local MiniLM-L6 ONNX** (low-cost reader, N = 100) | `gpt-4o-mini-2024-07-18` | **54.0% (54/100)** | **23.2 s** | 2,244 ms | **$0.0004 ($0.0007)** |
| Mem0 OSS (`mem0ai@2.4.6`, `gpt-4o-mini` session extraction, N = 100) | `gpt-4o-2024-08-06` | 44.0% (44/100) | 5,318.2 s (88.6 min) | 1,154 ms | $0.0064 ($0.0146) |
| Mastra Memory (`semanticRecall`, `@mastra/memory@1.45.0`, N = 100) | `gpt-4o-2024-08-06` | 43.0% (43/100) | 613.5 s (10.2 min) | 1,204 ms | $0.0040 ($0.0094) |
| Mem0 paper (Apr 2025, [arXiv:2504.19413](https://arxiv.org/abs/2504.19413), default LoCoMo `gpt-4o-mini` judge)† | `gpt-4o-mini` | 66.9% (66%–68%) | not published | not published | not published |

*†Mem0's April 2025 paper ([arXiv:2504.19413](https://arxiv.org/abs/2504.19413)) reported 66.9% (66%–68% across variants), and Mem0's managed-platform repository ([`github.com/mem0ai/memory-benchmarks`](https://github.com/mem0ai/memory-benchmarks)) later self-reported 92.5% under its own hosted protocol and judge prompt, distinct from our matched N = 100 OSS `text-embedding-3-small` run (44/100) above.*

AgentOS `0.27.1` scored highest strictly at 62/100 and loaded all ten conversations in 23.2 s (2.3 s per conversation — 3.3x faster than ElizaOS at 77.7 s, 26.4x faster than Mastra at 613.5 s, and 229x faster than Mem0 OSS at 5,318.2 s, down from 1,431.5 s in our earlier unbatched run). AgentOS and ElizaOS are statistically tied (`p = 0.7744`), while AgentOS leads Mem0 OSS by 18.0 points (`p = 0.000912`) and Mastra `semanticRecall` by 19.0 points (`p = 0.001319`). Because every turn in LoCoMo opens with one of two recurring speaker prefixes across 300+ turns, running a local `MiniLM-L6` ONNX cross-encoder over the BM25 + dense RRF candidate pool prevents speaker-name keyword hits from crowding out semantic evidence (`single-hop 10/20`, `multi-hop 15/20`, `temporal 8/20`, `open-domain 14/20`, `adversarial 15/20` vs. ElizaOS `10, 15, 8, 13, 14`; mean delivered context: `1,434.0` tokens on AgentOS, `961.0` on ElizaOS, `939.2` on Mastra, and `459.5` on Mem0). With `gpt-4o-mini` as reader, AgentOS answers 54/100 right for $0.0004 a question ($0.0007 per correct answer).

<details>
<summary>How this was measured (confidence intervals, judges, and JSON receipts)</summary>

- **Protocol and intervals (`locomo-vendor-head2head.json`):** Stratified N = 100 slice (20 questions per category across all 10 conversations, seed 20261228), isolated per-`(vendor, conversationId)` stores, `text-embedding-3-small` (1536-d), `top_k = 20`, shared `v11` reader prompt, and dual grading (`gpt-4o-2024-08-06` strict and `gpt-4o-mini-2024-07-18` lenient, rubric 2026-11-15.1). 95% strict Wilson confidence ranges: AgentOS `gpt-4o` [52.2%, 70.9%] (lenient: 60/100), ElizaOS [50.2%, 69.1%] (lenient: 63/100), AgentOS `gpt-4o-mini` [44.3%, 63.4%] (lenient: 52/100), Mem0 [34.7%, 53.8%] (lenient: 42/100), Mastra [33.7%, 52.8%] (lenient: 44/100).
- **Exact McNemar paired tests (strict `gpt-4o-2024-08-06` judge):** AgentOS Hybrid vs. ElizaOS: 7 vs. 5 discordant questions (`p = 0.7744`, statistical tie). AgentOS Hybrid vs. Mem0 OSS: 23 vs. 5 discordant questions (`p = 0.000912`). AgentOS Hybrid vs. Mastra `semanticRecall`: 26 vs. 7 discordant questions (`p = 0.001319`).
- **50-probe judge wrong-answer audit:** [Penfield Labs audited LoCoMo](https://dev.to/penfieldlabs/we-audited-locomo-64-of-the-answer-key-is-wrong-and-the-judge-accepts-up-to-63-of-intentionally-33lg) and found 6.4% flawed gold answer keys and a 62.81% false-positive rate on LoCoMo's default judge prompt. Tested against 50 planted topically adjacent wrong answers (10 per category), our rubric rejected 50/50 on both strict and lenient judges (0.0% observed false-positive rate, 95% CI [0.0%, 7.1%]).
- **Unpaired April 2026 baseline:** Our April 2026 out-of-distribution LoCoMo run (51.5% across all 1,986 questions, [49.2%, 53.7%], 1,453 ms p50, $0.0099/correct) used `CharHashEmbedder` lexical n-gram hashes with Cohere reranking and included no third-party adapters.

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
- [20-case and 30-case unseen comparison (`longmemeval-s-unseen-vendor-head2head.json`)](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/longmemeval-s-unseen-vendor-head2head.json): Unseen 50-session LongMemEval-S runs (n = 20, seed 20261211, blind `gpt-6.2-sol` judge) across Mastra `semanticRecall`, ElizaOS, and Mem0 on `gpt-4o-mini`, AgentOS Hybrid on `gpt-6.2-sol`, and the 30-case 28/30 (93.3%) `gpt-4o-mini` gold-context Oracle slice; matched 18/20 `gpt-4o-mini`, full-context, and Claude cross-grade notes appear in [`results/2026-12/README.md`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/README.md)
- [Matched 4-library LoCoMo head-to-head and judge-FPR audit (`locomo-vendor-head2head.json`)](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/locomo-vendor-head2head.json): Stratified N = 100 (20 per category across all 10 conversations) LoCoMo runs on `@framers/agentos@0.27.1` (62/100 in 23.2 s ingest; 54/100 on `gpt-4o-mini` at $0.0004/Q), ElizaOS (60/100 in 77.7 s), Mem0 OSS (44/100 in 88.6 min), and Mastra `semanticRecall` (43/100 in 10.2 min) with `text-embedding-3-small`, `top_k = 20`, shared `v11` reader prompt, dual judges, and 50-probe adversarial wrong-answer FPR audit (0/50 = 0.0% FPR)
- [Full AgentOS memory leaderboard (`results/LEADERBOARD.md`)](https://github.com/framerslab/agentos-bench/blob/master/results/LEADERBOARD.md): Full memory leaderboard with footnotes across LongMemEval-S, LongMemEval-M, and LoCoMo
- [December 2026 receipts index (`results/2026-12/README.md`)](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/README.md): Receipts index and CLI reproduction commands
- [LongMemEval runner source (`src/benchmarks/longmemeval/`)](https://github.com/framerslab/agentos-bench/tree/master/src/benchmarks/longmemeval) and [LoCoMo runner source (`src/benchmarks/locomo/`)](https://github.com/framerslab/agentos-bench/tree/master/src/benchmarks/locomo): Runners, ingest replay, vendor adapters (`vendors/run-locomo-vendors.mjs`), and rubric judge implementations

### Academic and vendor citations {#academic--competitor-bibliography}

- Wu et al., *LongMemEval: Benchmarking Chat Assistants on Long-Term Interactive Memory*, ICLR 2025: [arXiv:2410.10813](https://arxiv.org/abs/2410.10813) · [Dataset (`xiaowu0162/longmemeval-cleaned`)](https://huggingface.co/datasets/xiaowu0162/longmemeval-cleaned)
- rohitg00, `agentmemory` (92.6% self-reported on LongMemEval-S, Claude Sonnet 5.5 generator and GPT-4o judge, run on 2026-12-28): [`website/public/longmemeval-answers.json`](https://github.com/rohitg00/agentmemory/blob/03e50c6491c61261e3bdcb089bf32d4ab21e5e09/website/public/longmemeval-answers.json)
- Jordan McCann, `agentmemory` (96.2% self-reported on LongMemEval-S, Claude Opus 4.6 generator and GPT-4o judge): [`github.com/JordanMcCann/agentmemory`](https://github.com/JordanMcCann/agentmemory)
- Mastra Team, *Observational Memory: 94.87% on LongMemEval*: [mastra.ai/research/observational-memory](https://mastra.ai/research/observational-memory)
- Chhikara et al., *Mem0: Building Production-Ready AI Agents with Scalable Long-Term Memory*: [arXiv:2504.19413](https://arxiv.org/abs/2504.19413)
- Supermemory Research (94.0% self-reported on LongMemEval-S): [supermemory.ai/research](https://supermemory.ai/research/)
- Emergence AI, "SOTA on LongMemEval with RAG": [emergence.ai](https://www.emergence.ai/blog/sota-on-longmemeval-with-rag)
- Rasmussen et al., *Zep: A Temporal Knowledge Graph Architecture for Agent Memory*: [arXiv:2501.13956](https://arxiv.org/abs/2501.13956)
- Latimer et al., *Hindsight is 20/20: Building Agent Memory that Retains, Recalls, and Reflects*: [arXiv:2512.12818](https://arxiv.org/abs/2512.12818) · [hindsight.vectorize.io](https://hindsight.vectorize.io/)
- ElizaOS: [`github.com/elizaOS/eliza`](https://github.com/elizaOS/eliza)
- Maharana et al., *Evaluating Very Long-Term Conversational Memory of LLM Agents (LoCoMo)*, ACL 2024: [aclanthology.org/2024.acl-long.747.pdf](https://aclanthology.org/2024.acl-long.747.pdf)
- Penfield Labs, *LoCoMo Answer-Key and Judge Audit*, 2026: [dev.to/penfieldlabs](https://dev.to/penfieldlabs/we-audited-locomo-64-of-the-answer-key-is-wrong-and-the-judge-accepts-up-to-63-of-intentionally-33lg)
