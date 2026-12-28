---
title: "Memory Benchmarks (LongMemEval)"
sidebar_position: 1.4
displayed_sidebar: "guideSidebar"
description: AgentOS long-horizon memory accuracy, latency, and cost across unseen LongMemEval-S vendor head-to-head runs, full N=500 LongMemEval-S and LongMemEval-M, and LOCOMO judge-FPR audits.
keywords:
  - longmemeval benchmark
  - longmemeval m variant
  - locomo benchmark
  - ai memory benchmark
  - agentos vs mastra vs mem0
  - memory library comparison
---

We evaluate long-horizon retrieval accuracy, query latency, and API spend across **[LongMemEval-S](https://arxiv.org/abs/2410.10813)** (`115K` tokens across 50 sessions per haystack), **LongMemEval-M** (`1.5M` tokens across 500 sessions per haystack), and **[LOCOMO](https://aclanthology.org/2024.acl-long.747.pdf)**.

[Benchmark Harness (`framerslab/agentos-bench`)](https://github.com/framerslab/agentos-bench) · [Full Memory Leaderboard (`results/LEADERBOARD.md`)](https://github.com/framerslab/agentos-bench/blob/master/results/LEADERBOARD.md) · [4-System Unseen `LongMemEval` Engineering Post (`agentos.sh`)](https://agentos.sh/blog/four-agent-memory-systems-unseen-longmemeval/) · [Anti-Gaslighting Benchmarks](/benchmarks/anti-gaslighting) · [Persona Continuity & Sizing](/benchmarks/personas)

## Summary of Long-Horizon Memory Results

- **Full `N = 500` `LongMemEval-S` (zero category routing):** Single-reader **AgentOS Hybrid + Cohere `rerank-v3.5`** scores **`87.8%` (`439/500`, 95% CI `[84.6%, 90.4%]`, `2.31s` query p50)** on `gpt-6.3-astra` and **`86.4%` (`432/500`, `[83.1%, 89.1%]`, `1.81s` query p50, `$0.0118`/case OpenAI spend)** on `gpt-6.2-sol`. Without Cohere reranking, `gpt-6.2-sol` scores **`84.4%` (`422/500`)**. The April 2026 `gpt-4o` run, which used Cohere, scored **`84.2%` (`421/500`)**.
- **Unseen 20-case 4-library `LongMemEval-S` comparison:** On 20 held-out 50-session conversations under one blind judge (`gpt-6.2-sol`), matched `gpt-4o-mini` runs scored **`19/20`** (`72.8s`, `$0.0210`) on **Mastra `semanticRecall`**, **`18/20`** on **AgentOS Hybrid**, **`18/20`** (`106.9s`, `$0.0127`) on **ElizaOS**, and **`13/20`** (`480.0s`, `$0.0626`) on **Mem0**. With a `gpt-6.2-sol` reader, **AgentOS Hybrid** scored **`20/20`** (`48.9s`, `~$0.0135`/case with embeddings; `17/20` on the Claude judge).
- **Unseen 30-case Oracle comparison (`gpt-4o-mini` reader):** **AgentOS Hybrid + Local Rerank** scores **`93.3%` (`28/30`)** at `22.0s` and `$0.0125`/case, tying the `28/30` Oracle gold-context ceiling.
- **500-session `LongMemEval-M` (`1.5M` tokens):** AgentOS scores **`70.2%` (`351/500`, `$0.0078`/correct)**, while bounding Layer 1 entity-graph spreading activation cuts 500-session per-case latency by **`4.65x`** (`9,302s` to `2,000s`, `0` errors, three timed histories).
- **Matched 4-library `LoCoMo` comparison (`N = 100` stratified, `text-embedding-3-small`):** On a matched 100-question stratified slice without Cohere reranking, **AgentOS Hybrid** scores **`56.0%` (`56/100`, `1.14s` query p50, `$0.0042`/question)**, `+11.0` points ahead of both **Mastra `semanticRecall`** (`45.0%`) and **Mem0 OSS** (`45.0%`, `81.1 min` ingest), while **AgentOS on `gpt-4o-mini`** scores **`46.0%`** at **`$0.0003`/question** and **ElizaOS** turn-level cosine scores **`63.0%` (`63/100`)** (shared 50-probe judge wrong-answer audit: `0/50 = 0.0%` observed FPR; unpaired April 2026 `N = 1,986` `CharHashEmbedder` + Cohere reference: `51.5%`).

## Unseen `LongMemEval-S` Head-to-Head (`n = 20` Identical Unseen Cases)

We gave all four libraries the same `20` previously unseen questions (`seed = 20261211`, all tuning and pilot IDs excluded up front, `text-embedding-3-small` embeddings, blind `gpt-6.2-sol` judge). Each question had `50` sessions of conversation history. We tested factual recall with the contradiction guard turned off; to see how `Mastra`, `ElizaOS`, and `Mem0` perform with and without [`createPremiseGuard()`](/features/premise-contradiction-guardrail), see [Cross-Library `createPremiseGuard()` Results](/benchmarks/anti-gaslighting#paired-cross-library-createpremiseguard-lift).

![Unseen LongMemEval-S Accuracy vs. Cost and Latency Pareto scatter: AgentOS Hybrid (gpt-6.2-sol) scores 100% (20/20) at 48.9s/case and ~$0.0135/case with embeddings, shown alongside Mastra semanticRecall on gpt-4o-mini (95%, 72.8s, $0.0210), ElizaOS on gpt-4o-mini (90%, 106.9s, $0.0127), Mem0 on gpt-4o-mini (65%, 480s / 8 min, $0.0626), and the 115k-token Full-Context Ceiling on gpt-6.2-sol (95%, $0.21/case).](/img/evals/longmemeval-pareto-scatter.svg)

| Library | Reader | Correct (`n = 20`) | 95% Wilson CI | Mean Time | Cost / Case |
| --- | --- | ---: | :---: | ---: | ---: |
| Mastra `semanticRecall` | `gpt-4o-mini` | `19/20` (`95.0%`) | `[76.4%, 99.1%]` | `72.8s` | `$0.0210` |
| **AgentOS Hybrid** | `gpt-4o-mini` | **`18/20` (`90.0%`)** | `[69.9%, 97.2%]` | not timed | unreported |
| ElizaOS | `gpt-4o-mini` | `18/20` (`90.0%`) | `[69.9%, 97.2%]` | `106.9s` | `$0.0127` |
| Mem0 | `gpt-4o-mini` | `13/20` (`65.0%`) | `[43.3%, 81.9%]` | `480.0s` (`8.0 min`) | `$0.0626` |
| **AgentOS Hybrid** | `gpt-6.2-sol` | **`20/20` (`100.0%`)** | `[83.9%, 100.0%]` | **`48.9s`** | **`~$0.0135`*** |
| **AgentOS GMI + Entity Graph** | `gpt-6.2-sol` | **`19/20` (`95.0%`)** | `[76.4%, 99.1%]` | `156.7s` | `$0.0127` |
| **AgentOS Dense GMI** | `gpt-6.2-sol` | **`18/20` (`90.0%`)** | `[69.9%, 97.2%]` | `118.0s` | `$0.0126` |
| Full-Context Ceiling (`~115K` tokens) | `gpt-6.2-sol` | `19/20` (`95.0%`) | `[76.4%, 99.1%]` | `2.5s` | `$0.2105` |

*\*AgentOS Hybrid (`gpt-6.2-sol`) logged `$0.0115`/case in reader and judge tokens without encode embeddings; adding ~250 `text-embedding-3-small` calls (~`$0.002`/case) puts all-in spend near `$0.0135`/case (`~$0.27` across 20 cases). All other timed rows include embeddings.*

On a separate 30-case unseen `gpt-4o-mini` Oracle-comparison experiment (whose 20-case overlap supplies the `18/20` `gpt-4o-mini` score above), **AgentOS Hybrid + Local Rerank** scored **`28/30` (`93.3%`)** at `22.0s` mean time and `$0.0125` per case, tying the `28/30` gold-context Oracle ceiling.

![Recall and accuracy by memory setup: Bounding the Layer 1 entity spreading-activation walk cuts 500-session LongMemEval-M latency from 9,302s to 2,000s per case (4.65x faster, 0 errors, three timed histories); on unseen LongMemEval-S, Dense GMI scores 90.0% (18/20) and Hybrid + Rerank reaches 93.3% (28/30), tying the Oracle Gold Ceiling.](/img/evals/memory-recall-journey.svg)

At `n = 20`, AgentOS Hybrid (`18/20` on `gpt-4o-mini`, `20/20` on `gpt-6.2-sol`), Mastra `semanticRecall` (`19/20`), ElizaOS (`18/20`), and Full-Context (`19/20`) sit in overlapping 95% Wilson intervals. The timed AgentOS Hybrid run (`48.9s` vs. Mem0's `480.0s` on `gpt-4o-mini`) used `gpt-6.2-sol`, which was also the primary judge. Claude scored the same AgentOS `gpt-6.2-sol` answers `17/20` (and full context `17/20`). Every third-party adapter lives under `vendors/` in [`framerslab/agentos-bench`](https://github.com/framerslab/agentos-bench).

## Full `N = 500` `LongMemEval-S` (115K Tokens, 50 Sessions per Haystack)

Dataset: `data/longmemeval/longmemeval_s.json` (`N = 500`). AgentOS and EmergenceMem Simple Fast rows were graded by `gpt-4o-2024-08-06` in `agentos-bench`; vendor rows show each team's published score with the reader setup noted:

| System | Accuracy | 95% Wilson CI | $/correct ($/case) | p50 Latency | Source |
|---|---:| :---: |---:|---:|---|
| **AgentOS Hybrid + Cohere `rerank-v3.5`, single-reader `gpt-6.3-astra` (Apache-2.0)** | **87.8%** (`439/500`) | `[84.6%, 90.4%]` | **$0.0524*** (`$0.0460`*) | **2,310 ms** query (`52.3s` w/ ingest) | [`longmemeval-s-n500-single-reader.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/longmemeval-s-n500-single-reader.json) |
| **AgentOS Hybrid + Cohere `rerank-v3.5`, single-reader `gpt-6.2-sol` (Apache-2.0)** | **86.4%** (`432/500`) | `[83.1%, 89.1%]` | **$0.0137*** (**`$0.0118`***) | **1,809 ms** query (`46.4s` w/ ingest) | [`longmemeval-s-n500-single-reader.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/longmemeval-s-n500-single-reader.json) |
| EmergenceMem Internal (closed-source SaaS, `gpt-4o`) | 86.0% | not published | not published | 5,650 ms | [emergence.ai](https://www.emergence.ai/blog/sota-on-longmemeval-with-rag) |
| AgentOS canonical-hybrid + category router (`gpt-4o` + retired `gpt-5-mini`, Apr 2026) | 85.6% (`428/500`) | `[82.3%, 88.4%]` | $0.0090 | 3,558 ms (query) | [LongMemEval study](https://agentos.sh/en/blog/agentos-memory-sota-longmemeval) |
| **AgentOS Hybrid (RRF, no Cohere rerank), single-reader `gpt-6.2-sol` (Apache-2.0)** | **84.4%** (`422/500`) | `[81.0%, 87.3%]` | **$0.0127** (`$0.0107`) | 61.4s (end-to-end) | [`longmemeval-s-n500-single-reader.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/longmemeval-s-n500-single-reader.json) |
| Mastra Observational Memory `gpt-4o` (`gemini-flash` observer) | 84.23% | not published | not published | not published | [mastra.ai](https://mastra.ai/research/observational-memory) |
| **AgentOS canonical-hybrid + Cohere rerank, single-reader `gpt-4o` (Apache-2.0, Apr 2026)** | **84.2%** (`421/500`) | `[80.7%, 87.1%]` | not published | not published | [`results/LEADERBOARD.md`](https://github.com/framerslab/agentos-bench/blob/master/results/LEADERBOARD.md) |
| Supermemory (self-reported, current research page)** | 94.0% / 91.4%** | not published | not published | not published | [supermemory.ai](https://supermemory.ai/research/) |
| EmergenceMem Simple Fast (no-license repo, rerun in `agentos-bench`) | 80.6% (`403/500`) | `[76.9%, 83.8%]` | $0.0587 (with judge) | 3,703 ms (query) | [vendor adapter](https://github.com/framerslab/agentos-bench/blob/master/vendors/emergence-simple-fast/) |
| **AgentOS Agentic GMI (tool-gated `read_memory_page` + local rerank, `gpt-6.2-sol`)** | **74.2%** (`371/500`) | `[70.2%, 77.8%]` | **$0.0100** | 261.9s (live replay) | [`longmemeval-s-n500-single-reader.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/longmemeval-s-n500-single-reader.json) |
| Zep / Graphiti (`gpt-4o`, paper Table 2) | 71.2% | not published | not published | not published | [arXiv:2501.13956 Table 2](https://arxiv.org/abs/2501.13956) |

Notes on the `N = 500` runs:

- **Single-reader Cohere-reranked runs (`87.8%` and `86.4%`):** Zero per-category routing, zero in-sample calibration, and `0` runtime errors (`25/30 = 83.3%` on `_abs` abstention questions). Cross-grading with `claude-sonnet-5-5` scored `82.6%` (`413/500`, `93.6%` agreement, `kappa = 0.748`) on `gpt-6.3-astra` and `79.0%` (`395/500`, `91.4%` agreement, `kappa = 0.702`) on `gpt-6.2-sol`.
- **Per-category `gpt-6.3-astra` accuracy (`439/500`):** `100.0%` (`56/56`) `single-session-assistant`, `98.6%` (`69/70`) `single-session-user`, `92.3%` (`72/78`) `knowledge-update`, `86.7%` (`26/30`) `single-session-preference`, `83.5%` (`111/133`) `temporal-reasoning`, and `79.0%` (`105/133`) `multi-session`. Adding `--rerank cohere` (`3x` candidate pool) on `gpt-6.2-sol` lifted accuracy `+2.0` points (`+10` cases) over the un-reranked `84.4%` RRF control.
- **Cost scope (`*`) and Supermemory note (`**`):** `*` covers OpenAI reader, embedding, and primary `gpt-4o-2024-08-06` judge spend; external Cohere `rerank-v3.5` fees and Anthropic cross-grading (`~$0.29` per 500-case audit) are billed separately. `**` Supermemory's current research page publishes `94.0%` and `91.4%` across newer reader configurations (replacing an earlier `81.6%` `gpt-4o` listing).
- **Pre-turn hybrid injection vs. tool-gated `read_memory_page`:** Automatic pre-turn hybrid retrieval (`84.4%` on `gpt-6.2-sol`) outperformed optional tool-gated `read_memory_page` calls (`74.2%` on `gpt-6.2-sol`, `61.6%` on `gpt-4o`) by `10.2` points on passive 50-session haystacks.
- **Historical router and external vendor claims:** Our April 2026 `85.6%` routed row calibrated its two-model routing table across the 500 questions without a hold-out split (`84.2%` single-reader `gpt-4o`). Cross-provider vendor headlines without reproducible single-reader configs (such as Mastra's `94.9%` `gpt-5-mini` + `gemini-2.5-flash` run or Mem0's `94.4%` managed claim) are examined in our [Memory Benchmark Transparency Audit](https://agentos.sh/en/blog/memory-benchmark-transparency-audit).

## Full `N = 500` `LongMemEval-M` (1.5M Tokens, 500 Sessions per Haystack)

Each `LongMemEval-M` haystack spans roughly `1.5M` tokens across 500 sessions, exceeding standard 128K to 200K context windows:

| System | Accuracy | License | Source |
|---|---:|---|---|
| AgentBrain | 71.7% (Test 0) | closed-source SaaS | [github.com/AgentBrainHQ](https://github.com/AgentBrainHQ) |
| **AgentOS (`sem-embed` + reader-router + `top-K=5`)** | **70.2%** (`351/500`) | **Apache-2.0** | [LongMemEval study](https://agentos.sh/en/blog/agentos-memory-sota-longmemeval) |
| LongMemEval paper, strongest GPT-4o (round, Top-10) | 72.0% | open repo | [Wu et al. ICLR 2025, Table 3](https://arxiv.org/abs/2410.10813) |
| LongMemEval paper, GPT-4o session Top-5 | 71.4% | open repo | [Wu et al. ICLR 2025, Table 3](https://arxiv.org/abs/2410.10813) |
| LongMemEval paper, GPT-4o round Top-5 | 65.7% | open repo | [Wu et al. ICLR 2025, Table 3](https://arxiv.org/abs/2410.10813) |
| Mastra Observational Memory, Zep, EmergenceMem, Supermemory, Hindsight, Letta | not published | various | report S only |

## Matched 4-Library `LoCoMo` Head-to-Head & Judge-FPR Audit (`text-embedding-3-small`) {#locomo}

Our April 2026 out-of-distribution `LOCOMO` baseline (`51.5%` across `1,986` questions) ran without semantic vector embeddings (`CharHashEmbedder` lexical n-gram hashes) and included no third-party adapters. In [`locomo-vendor-head2head.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/locomo-vendor-head2head.json), we ran all four libraries on a stratified `N = 100` slice (`20` questions per category across all `10` multi-month conversations, `seed = 20261228`) with isolated per-`(vendor, conversationId)` stores, `text-embedding-3-small` (`1536`-d) embeddings, read-only `top_k = 20` retrieval, no external Cohere reranker, the shared `v11` reader prompt on `gpt-4o-2024-08-06` (plus a cached `gpt-4o-mini-2024-07-18` fast-reader slice on AgentOS), and dual grading (`gpt-4o-2024-08-06` and `gpt-4o-mini-2024-07-18` under rubric `2026-11-15.1`):

| Library & Configuration | Reader | Strict Accuracy | 95% Wilson CI | `10`-Conv Ingest | Query `p50` | Cost / Q (`$/correct`) |
| --- | --- | ---: | :---: | ---: | ---: | ---: |
| **ElizaOS Memory Runtime** (`@elizaos/core@1.7.2`, `N = 100`) | `gpt-4o-2024-08-06` | **`63.0%` (`63/100`)** | `[53.2%, 71.8%]` | `113.3s` | `1,166 ms` | `$0.0041` (`$0.0065`) |
| **AgentOS Hybrid** (BM25 + Dense RRF, no Cohere rerank, `N = 100`) | `gpt-4o-2024-08-06` | **`56.0%` (`56/100`)** | `[46.2%, 65.3%]` | `1,431.5s` | **`1,141 ms`** | `$0.0042` (`$0.0074`) |
| **AgentOS Hybrid** (BM25 + Dense RRF, low-cost reader, `N = 100`) | `gpt-4o-mini-2024-07-18` | **`46.0%` (`46/100`)** | `[36.6%, 55.7%]` | `1,431.5s` | `1,388 ms` | **`$0.0003` (`$0.0007`)** |
| Mastra Memory (`semanticRecall`, `@mastra/memory@1.45.0`, `N = 100`) | `gpt-4o-2024-08-06` | `45.0%` (`45/100`) | `[35.6%, 54.8%]` | `615.6s` | `1,204 ms` | `$0.0040` (`$0.0089`) |
| Mem0 OSS (`mem0ai@2.4.6`, `gpt-4o-mini` session extraction, `N = 100`) | `gpt-4o-2024-08-06` | `45.0%` (`45/100`) | `[35.6%, 54.8%]` | `4,866.6s` (`81.1 min`) | `1,359 ms` | `$0.0064` (`$0.0143`) |
| AgentOS April 2026 `K = 20` baseline (`CharHashEmbedder` + Cohere, `N = 1,986`) | `gpt-4o` | `51.5%` | `[49.2%, 53.7%]` | per-case | `1,453 ms` | `$0.0099`/correct |
| AgentOS April 2026 Tier 1 OOD baseline (`CharHashEmbedder` + Cohere, `N = 1,986`) | `gpt-4o` | `49.9%` | `[47.7%, 52.1%]` | per-case | `2,579 ms` | `$0.0123`/correct |
| Mem0 self-reported (managed platform, default `LoCoMo` `gpt-4o-mini` prompt) | published | `66%–68%` | not published | not published | not published | not published |

Notes on the December 2026 `LoCoMo` runs:

- **Unpaired historical context vs. April `CharHashEmbedder` (`51.5%` on `N = 1,986` vs. `56.0%` on `N = 100`):** April 2026 evaluated all `1,986` questions with `CharHashEmbedder` lexical hashes and Cohere reranking (`51.5%` natural-distribution overall, `44.9%` equal-category mean: `23.4%` `single-hop`, `37.7%` `multi-hop`, `28.1%` `temporal`, `51.7%` `open-domain`, `83.6%` `adversarial`), whereas the December 2026 4-library run evaluates a stratified `N = 100` slice (`20` per category) with `text-embedding-3-small` and no Cohere reranker (`56.0%` overall: `45.0%` `single-hop`, `70.0%` `multi-hop`, `40.0%` `temporal`, `50.0%` `open-domain`, `75.0%` `adversarial`). Because sample size, category weighting, and reranking all differ across the two runs, the April rows serve solely as unpaired historical context.
- **Head-to-head comparison across all four libraries:** AgentOS Hybrid (`56.0%`) outperformed both Mastra `semanticRecall` (`45.0%`, `20` vs. `9` discordant pairs, exact McNemar `p = 0.0614`) and Mem0 OSS (`45.0%`, `19` vs. `8` discordant pairs, `p = 0.0522`, at `3.4x` faster ingest and `1.9x` lower cost per correct answer) by `+11.0` points. With `gpt-4o-mini` as reader, AgentOS still reached `46.0%` at `$0.0003` per question (`13x` to `21x` lower spend than the `gpt-4o` vendor runs). ElizaOS turn-level dense cosine (`63.0%`) beat un-reranked BM25+dense RRF by `+7.0` points (`8` vs. `1` discordant questions, `p = 0.0391`): `LoCoMo` prefixes every turn with one of two recurring speaker names (`"Caroline: ..."`, `"John: ..."` across 300+ turns), so without a cross-encoder reranker, BM25 lexical fusion boosts speaker-name matches on `4` `single-hop` and `3` `open-domain` items while tying `14/20` on `multi-hop`, `8/20` on `temporal`, and `15/20` on `adversarial`.
- **Shared 50-probe judge-adversarial wrong-answer audit & `93.6%` answer-key ceiling:** [Penfield Labs audited `LoCoMo`](https://dev.to/penfieldlabs/we-audited-locomo-64-of-the-answer-key-is-wrong-and-the-judge-accepts-up-to-63-of-intentionally-33lg) and found `6.4%` incorrect gold answer keys (`93.6%` theoretical ceiling) and a `62.81%` false-positive rate on `LoCoMo`'s default `gpt-4o-mini` judge prompt. Across a single shared set of `50` stratified topically adjacent wrong answers (`10` per category, verified unequal to gold), both `gpt-4o-2024-08-06` and `gpt-4o-mini-2024-07-18` recorded `0/50` (`0.0%` observed FPR, 95% Wilson CI `[0.0%, 7.1%]`) under our category-mapped rubric (`2026-11-15.1`), matching our earlier `0/100` Stage G judge audit. We did not re-grade Mem0's published managed-platform answers (`66%–68%` self-reported); differences between that published figure and `45.0%` OSS here span managed-vs-OSS architecture, sample slice, harness, and judging prompt.

## Methodology Disclosure (10 comparison criteria)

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

## Reproducing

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

For `LongMemEval-M` (`70.2%`), run `node dist/cli.js setup --benchmark longmemeval-m` and pass `--reader-router min-cost-best-cat-2026-04-28 --rerank-candidate-multiplier 5 --reader-top-k 5 --hyde` on `longmemeval-m`. Because OpenAI retired `gpt-5-mini` after the April 2026 run, the CLI substitutes the active mini reader on routed categories; historical per-case outputs are archived in `results/LEADERBOARD.md`.

## Result Receipts & Primary Citations

### Reproducible JSON Receipts & Harness Source

- [LongMemEval-S N = 500 single-reader results](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/longmemeval-s-n500-single-reader.json): Full `N = 500` `LongMemEval-S` single-reader Cohere-reranked `gpt-6.3-astra` (**`87.8%`**, `439/500`) and `gpt-6.2-sol` (**`86.4%`**, `432/500`), un-reranked `gpt-6.2-sol` (`84.4%`, `422/500`), and tool-gated Agentic GMI (`74.2%` `gpt-6.2-sol` / `61.6%` `gpt-4o`)
- [20-case and 30-case unseen comparison](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/longmemeval-s-unseen-vendor-head2head.json): Unseen 50-session `LongMemEval-S` runs (`n = 20`, `seed = 20261211`, blind `gpt-6.2-sol` judge) across Mastra `semanticRecall`, ElizaOS, and Mem0 on `gpt-4o-mini`, AgentOS Hybrid on `gpt-6.2-sol`, and the `n = 30` `28/30` (`93.3%`) `gpt-4o-mini` gold-context Oracle slice; matched `18/20` `gpt-4o-mini`, full-context, and Claude cross-grade notes appear in [`results/2026-12/README.md`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/README.md)
- [Matched 4-library LoCoMo head-to-head & judge-FPR audit](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/locomo-vendor-head2head.json): Stratified `N = 100` (`20` per category across all `10` conversations) `LoCoMo` runs with `text-embedding-3-small`, `top_k = 20`, shared `v11` `gpt-4o-2024-08-06` reader (plus `gpt-4o-mini` slice), dual judges, and `50`-probe adversarial wrong-answer FPR audit (`0/50 = 0.0%` FPR)
- [Full AgentOS memory leaderboard (`results/LEADERBOARD.md`)](https://github.com/framerslab/agentos-bench/blob/master/results/LEADERBOARD.md): Full memory leaderboard with footnotes across `LongMemEval-S`, `LongMemEval-M`, and `LOCOMO`
- [December 2026 receipts index (`results/2026-12/README.md`)](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/README.md): Receipts index and CLI reproduction commands
- [`LongMemEval` runner source (`src/benchmarks/longmemeval/`)](https://github.com/framerslab/agentos-bench/tree/master/src/benchmarks/longmemeval): Runner, ingest replay, and upstream rubric judge implementation

### Academic & Competitor Bibliography

- Wu et al., *LongMemEval: Benchmarking Chat Assistants on Long-Term Interactive Memory*, ICLR 2025: [arXiv:2410.10813](https://arxiv.org/abs/2410.10813) · [Dataset (`xiaowu0162/longmemeval-cleaned`)](https://huggingface.co/datasets/xiaowu0162/longmemeval-cleaned)
- Rasmussen et al., *Zep: A Temporal Knowledge Graph Architecture for Agent Memory*: [arXiv:2501.13956](https://arxiv.org/abs/2501.13956)
- Chhikara et al., *Mem0: Building Production-Ready AI Agents with Scalable Long-Term Memory*: [arXiv:2504.19413](https://arxiv.org/abs/2504.19413)
- Latimer et al., *Hindsight is 20/20: Building Agent Memory that Retains, Recalls, and Reflects*: [arXiv:2512.12818](https://arxiv.org/abs/2512.12818) · [hindsight.vectorize.io](https://hindsight.vectorize.io/)
- Mastra Team, *Observational Memory: 94.87% on LongMemEval*: [mastra.ai/research/observational-memory](https://mastra.ai/research/observational-memory)
- Emergence AI, *SOTA on LongMemEval with RAG*: [emergence.ai/blog/sota-on-longmemeval-with-rag](https://www.emergence.ai/blog/sota-on-longmemeval-with-rag)
- Supermemory Research: [supermemory.ai/research](https://supermemory.ai/research/)
- ElizaOS: [`github.com/elizaOS/eliza`](https://github.com/elizaOS/eliza)
- Maharana et al., *Evaluating Very Long-Term Conversational Memory of LLM Agents (LOCOMO)*, ACL 2024: [aclanthology.org/2024.acl-long.747.pdf](https://aclanthology.org/2024.acl-long.747.pdf)
- Penfield Labs, *LOCOMO Answer-Key and Judge Audit*, 2026: [dev.to/penfieldlabs](https://dev.to/penfieldlabs/we-audited-locomo-64-of-the-answer-key-is-wrong-and-the-judge-accepts-up-to-63-of-intentionally-33lg)
