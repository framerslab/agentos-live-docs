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

This page covers long-horizon retrieval accuracy, latency, and API spend across **[LongMemEval-S](https://arxiv.org/abs/2410.10813)** (`115K` tokens / 50 sessions per haystack), **LongMemEval-M** (`1.5M` tokens / 500 sessions per haystack), and **[LOCOMO](https://aclanthology.org/2024.acl-long.747.pdf)**. For false-premise pushback and persona continuity benchmarks, see **[Anti-Gaslighting & Selectivity](/benchmarks/anti-gaslighting)** and **[Persona Continuity & Sizing](/benchmarks/personas)**.

## Summary of Long-Horizon Memory Results

- **Unseen `LongMemEval-S` vendor head-to-head (`n = 20` identical unseen 50-session cases, `seed = 20261211`, blind `gpt-6.2-sol` judge):** Holding `text-embedding-3-small` embeddings and upstream LongMemEval's blind `gpt-6.2-sol` judge constant across all frameworks (`gpt-6.2-sol` reader on AgentOS Hybrid and Full-Context; `gpt-4o-mini` reader on external vendor adapters and the separate AgentOS Hybrid 20-case / 30-case runs), **AgentOS Hybrid** scores **`100.0%` (`20/20`, 95% CI `[83.9%, 100.0%]`)** at **`48.9s`** and **`~$0.0135`/case all-in** (`$0.0115` excl. embeddings\*; `18/20 = 90.0%` on `gpt-4o-mini`), vs. **AgentOS GMI + Entity Graph** at **`95.0%` (`19/20`)**, **Mastra Memory (`semanticRecall`)** at **`95.0%` (`19/20`, `72.8s`, `$0.0210`)**, **ElizaOS** at **`90.0%` (`18/20`, `106.9s`, `$0.0127`)**, **Mem0** at **`65.0%` (`13/20`, `480.0s` / `8.0 min`, `$0.0626`)**, and 115K-token full context at **`95.0%` (`19/20`, `$0.2105`)**.
- **Unseen `LongMemEval-S` 30-case gold-context Oracle slice (`n = 30`, `gpt-4o-mini` reader):** **AgentOS Hybrid + Local Rerank** scores **`93.3%` (`28/30`)** at `22.0s` and `$0.0125`/case, tying the `28/30` Oracle gold-context ceiling (`18/20 = 90.0%` on the 20-case subset with `gpt-4o-mini`).
- **Bounded 500-session entity-graph walk:** Bounding Layer 1 spreading activation cuts 500-session `LongMemEval-M` per-case runtime by **`4.65x`** (`9,302s` → `2,000s`, `0` errors).
- **Full `N = 500` `LongMemEval-S` & `LongMemEval-M`:** On `LongMemEval-S` with **zero per-category routing**, **`87.8%`** (`439/500`, 95% Wilson CI `[84.6%, 90.4%]`, `2.31s` query p50, `$0.0460`/case OpenAI spend excl. Cohere rerank & Claude audit) on single-reader `gpt-6.3-astra` + Cohere `rerank-v3.5` and **`86.4%`** (`432/500`, `[83.1%, 89.1%]`, `1.81s` query p50, **`$0.0118`/case / `$0.0137`/correct OpenAI spend excl. Cohere rerank & Claude audit**) on single-reader `gpt-6.2-sol` + Cohere `rerank-v3.5`. Both point estimates sit above closed-source EmergenceMem Internal (`86.0%`) and our April category router (`85.6%`), and both 95% confidence intervals include those figures. Un-reranked `gpt-6.2-sol` RRF scored **`84.4%`** (`422/500`), single-reader `gpt-4o` scored **`84.2%`** (`421/500`), and tool-gated Agentic GMI (`gmi()` / `souledAgent()` with `read_memory_page`, `gpt-6.2-sol`, `$0.0100`/correct, vs. `61.6%` with `gpt-4o`) scored **`74.2%`**; on `1.5M`-token `LongMemEval-M`, AgentOS scored **`70.2%`** (`$0.0078`/correct, first open-source library above `65%` on M).

## Unseen `LongMemEval-S` Head-to-Head (`n = 20` Identical Unseen Cases)

All seven rows below ran on the **exact same 20 unseen 50-session LongMemEval-S cases** (`seed = 20261211`, all 100 tuning IDs and 5 pilot IDs excluded up front, stratified across all six question types), with `text-embedding-3-small` embeddings and upstream LongMemEval's **blind `gpt-6.2-sol` judge** prompt (`gpt-6.2-sol` reader on AgentOS Hybrid, AgentOS GMI, and Full-Context; `gpt-4o-mini` reader on Mastra, ElizaOS, Mem0, and the separate AgentOS Hybrid 20-case / 30-case runs):

![Unseen LongMemEval-S Accuracy vs. Cost and Latency Pareto scatter: AgentOS Hybrid (gpt-6.2-sol) scores 100% (20/20) at 48.9s/case and $0.0115/case logged, shown alongside Mastra on gpt-4o-mini (95%, 72.8s, $0.0210), ElizaOS on gpt-4o-mini (90%, 106.9s, $0.0127), Mem0 on gpt-4o-mini (65%, 480s / 8 min, $0.0626), and the 115k-token Full-Context Ceiling on gpt-6.2-sol (95%, $0.21/case).](/img/evals/longmemeval-pareto-scatter.svg)

| System | Accuracy (`n = 20`) | 95% Wilson CI | Latency / Case | Cost / Case | Total USD (20 cases) |
| --- | ---: | :---: | ---: | ---: | ---: |
| **AgentOS Hybrid (`gpt-6.2-sol`)** | **`20/20` (`100.0%`)** | `[83.9%, 100.0%]` | **`48.9s`** | **`$0.0115`*** | **`$0.2300`*** |
| **AgentOS GMI + Entity Graph (`gpt-6.2-sol`)** | **`19/20` (`95.0%`)** | `[76.4%, 99.1%]` | `156.7s` | **`$0.0127`** | `$0.2532` |
| **AgentOS Dense GMI (`gpt-6.2-sol`)** | **`18/20` (`90.0%`)** | `[69.9%, 97.2%]` | `118.0s` | **`$0.0126`** | `$0.2528` |
| Mastra Memory (`semanticRecall`, `@mastra/memory@1.44.0`, `gpt-4o-mini`) | `19/20` (`95.0%`) | `[76.4%, 99.1%]` | `72.8s` | `$0.0210` | `$0.4196` |
| ElizaOS (`gpt-4o-mini`) | `18/20` (`90.0%`) | `[69.9%, 97.2%]` | `106.9s` | `$0.0127` | `$0.2540` |
| Mem0 (`gpt-4o-mini`) | `13/20` (`65.0%`) | `[43.3%, 81.9%]` | `480.0s` (`8.0 min`) | `$0.0626` | `$1.2511` |
| Full-Context Ceiling (`~115k` tokens, `gpt-6.2-sol`) | `19/20` (`95.0%`) | `[76.4%, 99.1%]` | `2.5s` | `$0.2105` | `$4.2107` |

*\*Cost & slice note: AgentOS Hybrid logged primary `gpt-6.2-sol` reader and judge spend (`$0.0115`/case) and recorded `0` for encode embeddings; adding ~250 `text-embedding-3-small` encode calls (~`$0.002`/case) puts all-in spend near `$0.0135`/case. All other rows in the 20-case table include embeddings. Separately, on the 30-case unseen `gpt-4o-mini` Oracle-comparison run, AgentOS Hybrid scored `28/30` (`93.3%`, tying the `28/30` gold-context Oracle ceiling; `18/20` = `90.0%` on the 20-case subset) at `22.0s`/case and `$0.0125`/case.*

![Recall and accuracy by memory setup: Bounding the Layer 1 entity spreading-activation walk cuts 500-session LongMemEval-M latency from 9,302s to 2,000s per case (4.65x faster, 0 errors); on unseen LongMemEval-S, Dense GMI scores 90.0% (18/20) and Hybrid + Rerank reaches 93.3% (28/30), tying the Oracle Gold Ceiling.](/img/evals/memory-recall-journey.svg)

At `n = 20`, AgentOS Hybrid (`20/20`), Mastra (`19/20`), AgentOS GMI + Entity Graph (`19/20`), and Full-Context (`19/20`) sit in overlapping 95% Wilson intervals. AgentOS used a `gpt-6.2-sol` reader and the vendors used `gpt-4o-mini`, so latency and cost are not directly comparable across reader tiers. On the shared `gpt-4o-mini` reader, Mastra (`semanticRecall`) scored `19/20`, AgentOS Hybrid `18/20`, ElizaOS `18/20`, and Mem0 `13/20`. Every third-party adapter lives openly under `vendors/` in [`framerslab/agentos-bench`](https://github.com/framerslab/agentos-bench).

## Full `N = 500` `LongMemEval-S` (115K Tokens, 50 Sessions per Haystack)

Dataset: `data/longmemeval/longmemeval_s.json`, full `N = 500`. AgentOS and EmergenceMem Simple Fast rows were judged by `gpt-4o-2024-08-06` in `agentos-bench`; vendor rows show each vendor's published figures with reader model disclosed:

| System | Accuracy | 95% Wilson CI | $/correct ($/case) | p50 latency | Source |
|---|---:| :---: |---:|---:|---|
| **AgentOS Cognitive Memory Hybrid + Cohere `rerank-v3.5`, single-reader `gpt-6.3-astra` (Apache-2.0)** | **87.8%** (`439/500`) | `[84.6%, 90.4%]` | **$0.0524*** (`$0.0460`*) | **2,310 ms** query (`52.3s` w/ ingest) | [`longmemeval-s-n500-single-reader.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/longmemeval-s-n500-single-reader.json) |
| **AgentOS Cognitive Memory Hybrid + Cohere `rerank-v3.5`, single-reader `gpt-6.2-sol` (Apache-2.0)** | **86.4%** (`432/500`) | `[83.1%, 89.1%]` | **$0.0137*** (**`$0.0118`***) | **1,809 ms** query (`46.4s` w/ ingest) | [`longmemeval-s-n500-single-reader.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/longmemeval-s-n500-single-reader.json) |
| EmergenceMem Internal (closed-source SaaS, `gpt-4o`) | 86.0% | not published | not published | 5,650 ms | [emergence.ai](https://www.emergence.ai/blog/sota-on-longmemeval-with-rag) |
| AgentOS canonical-hybrid + category router (`gpt-4o` + retired `gpt-5-mini`, Apr 2026 historical) | 85.6% (`428/500`) | `[82.3%, 88.4%]` | $0.0090 | 3,558 ms (query) | [LongMemEval study](https://agentos.sh/en/blog/agentos-memory-sota-longmemeval) |
| **AgentOS Cognitive Memory Hybrid (RRF, no Cohere rerank), single-reader `gpt-6.2-sol` (Apache-2.0)** | **84.4%** (`422/500`) | `[81.0%, 87.3%]` | **$0.0127** (`$0.0107`) | 61.4s (end-to-end) | [`longmemeval-s-n500-single-reader.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/longmemeval-s-n500-single-reader.json) |
| Mastra Observational Memory `gpt-4o` (`gemini-flash` observer) | 84.23% | not published | not published | not published | [mastra.ai](https://mastra.ai/research/observational-memory) |
| **AgentOS canonical-hybrid, `gpt-4o` on every question (Apache-2.0)** | **84.2%** (`421/500`) | `[80.7%, 87.1%]` | not published | not published | [`results/LEADERBOARD.md`](https://github.com/framerslab/agentos-bench/blob/master/results/LEADERBOARD.md) |
| Supermemory `gpt-4o` | 81.6% | not published | not published | not published | [supermemory.ai](https://supermemory.ai/research/) |
| EmergenceMem Simple Fast (no-license public repo, rerun in `agentos-bench`) | 80.6% (`403/500`) | `[76.9%, 83.8%]` | $0.0587 (with judge) | 3,703 ms (query) | [vendor adapter](https://github.com/framerslab/agentos-bench/blob/master/vendors/emergence-simple-fast/) |
| **AgentOS Agentic GMI (tool-gated `read_memory_page` + hybrid + local rerank, `gpt-6.2-sol`)** | **74.2%** (`371/500`) | `[70.2%, 77.8%]` | **$0.0100** | 261.9s (live replay) | [`longmemeval-s-n500-single-reader.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/longmemeval-s-n500-single-reader.json) |
| Zep self-reported | 71.2% | not published | not published | 632 ms p95 search | [getzep.com](https://blog.getzep.com/state-of-the-art-agent-memory/) |

*Note on the `87.8%` (`gpt-6.3-astra`) and `86.4%` (`gpt-6.2-sol`) single-reader Cohere-reranked rows (`@framers/agentos@0.24.13`):* Zero per-category routing, zero in-sample calibration, `0` errors, upstream `gpt-4o-2024-08-06` rubric `2026-11-15.1` (`25/30 = 83.3%` on `_abs` abstention cases on both runs), and cross-vendor `claude-sonnet-5-5` dual-judge audits (`413/500 = 82.6%`, `93.6%` agreement, `kappa = 0.748` on `gpt-6.3-astra`; `395/500 = 79.0%`, `91.4%` agreement, `kappa = 0.702` on `gpt-6.2-sol`). `*`Cost figures on the Cohere-reranked rows (`$0.0524`/`$0.0460` and `$0.0137`/`$0.0118`) count OpenAI reader, embedding, and primary `gpt-4o-2024-08-06` judge tokens and exclude Cohere `rerank-v3.5` API fees and the separate Anthropic second-judge audit (`$0.2957` and `$0.2853`), so they cover OpenAI spend only. `gpt-6.3-astra` (`439/500`) reaches `100.0%` (`56/56`) `single-session-assistant`, `98.6%` (`69/70`) `single-session-user`, `92.3%` (`72/78`) `knowledge-update`, `86.7%` (`26/30`) `single-session-preference`, `83.5%` (`111/133`) `temporal-reasoning`, and `79.0%` (`105/133`) `multi-session` at `2.31s` query p50 (`52.3s` end-to-end p50 w/ 50-session ingest). Enabling `--rerank cohere` (`3×` candidate pool + Cohere `rerank-v3.5`) on `gpt-6.2-sol` (`432/500 = 86.4%`, `1.81s` query p50) lifts accuracy by `+2.0` points (`+10` cases) over the un-reranked `1×`-pool `84.4%` (`422/500`, `$0.0107`/case) `gpt-6.2-sol` RRF control (`99/133 = 74.4%` vs. `93/133 = 69.9%` on `multi-session`).

*Note on Agentic GMI (`74.2%` `gpt-6.2-sol` vs. `61.6%` `gpt-4o`):* Running full `gmi()` / `souledAgent()` turn-by-turn `observe` replay with tool-gated `read_memory_page`, hybrid retrieval, and local cross-encoder rerank scores **`74.2%`** (`371/500`, `[70.2%, 77.8%]`, `$0.0100`/correct, `$0.0075`/case, `$3.73` total) with `gpt-6.2-sol` and **`61.6%`** (`308/500`, `[57.3%, 65.8%]`, `$0.0139`/correct, `$0.0086`/case, `$4.29` total) with `gpt-4o-2024-08-06`. Pre-turn hybrid injection (`84.4%` single-reader `gpt-6.2-sol` / `85.6%` routed) scores `+10.2` points higher than optional tool-gated `read_memory_page` recall (`74.2%` `gpt-6.2-sol`) on passive 50-session haystacks, while light reasoning (`gpt-6.2-sol`) lifts tool-gated GMI recall by `+12.6` points over `gpt-4o` (`61.6%`).

*Note on the `85.6%` routed row:* `gpt-4o` answered `temporal-reasoning` and `single-session-user` questions while `gpt-5-mini` answered the other four categories; the category routing table was calibrated on the same 500 questions with no hold-out set (`84.2%` when `gpt-4o` answers every question, `84.4%` when `gpt-6.2-sol` answers every question). Cost per correct counts LLM reader and judge tokens. Cross-provider vendor claims without reproducible public configs (such as Mastra's `94.9%` `gpt-5-mini` + `gemini-2.5-flash` setup or Mem0's `94.4%` managed-platform claim without named variant or reader) are audited separately in the [Memory Benchmark Transparency Audit](https://agentos.sh/en/blog/memory-benchmark-transparency-audit).

## Full `N = 500` `LongMemEval-M` (1.5M Tokens, 500 Sessions per Haystack)

An M haystack spans ~1.5M tokens across 500 sessions, exceeding standard 128K–200K context windows:

| System | Accuracy | License | Source |
|---|---:|---|---|
| AgentBrain | 71.7% (Test 0) | closed-source SaaS | [github.com/AgentBrainHQ](https://github.com/AgentBrainHQ) |
| **AgentOS (`sem-embed` + reader-router + `top-K=5`)** | **70.2%** | **Apache-2.0** | [LongMemEval study](https://agentos.sh/en/blog/agentos-memory-sota-longmemeval) |
| LongMemEval paper, strongest GPT-4o (round, Top-10) | 72.0% | open repo | [Wu et al. ICLR 2025, Table 3](https://arxiv.org/abs/2410.10813) |
| LongMemEval paper, GPT-4o session Top-5 | 71.4% | open repo | [Wu et al. ICLR 2025, Table 3](https://arxiv.org/abs/2410.10813) |
| LongMemEval paper, GPT-4o round Top-5 | 65.7% | open repo | [Wu et al. ICLR 2025, Table 3](https://arxiv.org/abs/2410.10813) |
| Mastra Observational Memory, Zep, EmergenceMem, Supermemory, Hindsight, Letta | not published | various | report S only |

## LOCOMO Out-of-Distribution Transfer & Judge-FPR Audit

Running the LongMemEval-tuned pipeline on LOCOMO (`N = 1,986`, `gpt-4o` reader, `gpt-4o-2024-08-06` judge with `0%` false-positive rate):

| Configuration | Accuracy | $/correct | Judge FPR |
|---|---:|---:|---:|
| **AgentOS `K=20` retrieval** | **51.5%** | **$0.0099** | **0%** (`gpt-4o-2024-08-06`, rubric `2026-04-18.1`) |
| AgentOS Tier 1 OOD baseline (no LOCOMO tuning) | 49.9% | $0.0123 | **0%** |
| Mem0 self-reported (managed, default `gpt-4o-mini` judge) | 66–68% | not published | **62.81%** ([Penfield Labs audit](https://dev.to/penfieldlabs/we-audited-locomo-64-of-the-answer-key-is-wrong-and-the-judge-accepts-up-to-63-of-intentionally-33lg)) |

## Methodology Disclosure (12 Axes)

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

For `LongMemEval-M` (`70.2%`), run `node dist/cli.js setup --benchmark longmemeval-m` and add `--rerank-candidate-multiplier 5 --reader-top-k 5 --hyde` on `longmemeval-m`.

## Result Receipts & Primary Citations

### Reproducible JSON Receipts & Harness Source

- [`longmemeval-s-n500-single-reader.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/longmemeval-s-n500-single-reader.json): Full `N = 500` `LongMemEval-S` single-reader Cohere-reranked `gpt-6.3-astra` (**`87.8%`**, `439/500`) & `gpt-6.2-sol` (**`86.4%`**, `432/500`), un-reranked `gpt-6.2-sol` (`84.4%`, `422/500`), and tool-gated Agentic GMI (`74.2%` `gpt-6.2-sol` / `61.6%` `gpt-4o`) receipt
- [`longmemeval-s-unseen-vendor-head2head.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/longmemeval-s-unseen-vendor-head2head.json): Unseen 50-session `LongMemEval-S` live 4-vendor Pareto comparison (`n = 20`, `seed = 20261211`, blind `gpt-6.2-sol` judge across `AgentOS` on `gpt-6.2-sol` and `Mastra`, `ElizaOS`, and `Mem0` on `gpt-4o-mini`, plus the separate `n = 30` `28/30 = 93.3%` `gpt-4o-mini` gold-context Oracle tie) receipt
- [`results/LEADERBOARD.md`](https://github.com/framerslab/agentos-bench/blob/master/results/LEADERBOARD.md): Full AgentOS memory leaderboard with footnotes across `LongMemEval-S`, `LongMemEval-M`, and `LOCOMO`
- [`results/2026-12/README.md`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/README.md): December 2026 receipts index and exact CLI reproduction commands
- [`src/benchmarks/longmemeval/`](https://github.com/framerslab/agentos-bench/tree/master/src/benchmarks/longmemeval): `LongMemEval` runner, ingest replay, and upstream `get_anscheck_prompt` judge implementation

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
