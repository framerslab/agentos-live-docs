---
title: "AgentOS Runtime Overview: Cognitive Memory, GMIs & Guardrails"
sidebar_label: "Overview"
sidebar_position: 0
slug: /documentation
description: "Open-source TypeScript runtime for AI agents with persistent GMI cognitive memory, streaming anti-gaslighting guardrails, multi-agent teams, and voice."
keywords: [agentos, typescript ai agent framework, ai agent runtime, cognitive memory, premise contradiction guardrail, anti-sycophancy guardrail, hexaco personality, longmemeval, runtime tool forging, open source agent sdk]
---

# AgentOS

AgentOS is an open-source TypeScript runtime for persistent AI agents with hybrid SQLite/PostgreSQL memory, verified conversation history, and multi-agent teams. Apache-2.0.

```bash
npm install @framers/agentos
```

[npm](https://www.npmjs.com/package/@framers/agentos) · [CI runs](https://github.com/framerslab/agentos/actions/workflows/ci.yml) · [Test coverage](https://codecov.io/gh/framerslab/agentos) · [Apache-2.0 license](https://github.com/framerslab/agentos/blob/master/LICENSE)

## Start building

- [**High-Level API**](/getting-started/high-level-api): One-import helpers (`generateText()`, `streamText()`, `generateObject()`, `agent()`, `gmi()`, `souledAgent()`, and `agency()`) alongside the full `AgentOS` class.
- [**Persistent Personas & Soul Workspaces**](/features/personas): `SOUL.md` character files, [HEXACO personality](/features/hexaco-personality), per-user [`RelationshipEngine`](/features/relationship-engine), and [monthly budget sizing](/benchmarks/personas).
- [**Cognitive Memory**](/features/cognitive-memory): Hybrid BM25 + vector retrieval, batched exchange ingestion, pooled local ONNX reranking, eight cognitive mechanisms, and [memory benchmarks](/benchmarks/memory).
- [**Anti-Gaslighting (`PremiseContradictionGuardrail`)**](/features/premise-contradiction-guardrail): Default-on history verification for cognitive-memory `gmi()` and `souledAgent()` sessions (`< 0.1 ms` and `$0` on ordinary turns, inheriting your agent's provider or configurable across 15 providers), plus standalone `createPremiseGuard()` for LangChain, LangGraph, Anthropic SDK, Vercel AI SDK, Mastra, ElizaOS, and Mem0.
- [**GMI Architecture & Evaluations**](/architecture/gmi): How a stateful Generalized Mind Instance runs each turn, and what `gmi()` adds over a plain `agent()` in [GMI vs. `agent()` evaluations](/benchmarks/gmi-vs-agent).
- [**Examples Cookbook**](/getting-started/examples): {{examples.recipes}} recipes for agents, agencies, query routing and orchestration, and a table of {{examples.runnableFiles}} of the runnable files in `examples/`.
- [**TypeDoc API**](/api/) · [**System Architecture**](/architecture/system-architecture) · [**Emergent Capabilities**](/features/emergent-capabilities)

## Fast, persistent memory

- **Batched memory ingestion & neighbor links:** `chunkConversationExchanges()` groups speaker turns and `resolveRelativeDates()` anchors relative dates into ISO headers before `encodeBatch()` persists items in batch and links adjacent `±1` turns in SQLite or PostgreSQL.
- **Hybrid lexical and vector retrieval:** Dense embeddings fuse with embedded BM25 / FTS5 lexical search via Reciprocal Rank Fusion and optional entity-graph spreading activation.
- **Pooled local ONNX reranking:** A multi-worker local `MiniLM-L6` ONNX cross-encoder reranks top candidates in-process with `$0` external reranker API calls.

![AgentOS memory pipeline: Batch exchange ingestion, hybrid BM25 and vector retrieval, and pooled local MiniLM-L6 ONNX reranking](/img/evals/memory-pipeline.svg)

All five systems answered the same 100 stratified LoCoMo questions using `gpt-4o-2024-08-06` and `text-embedding-3-small` (`$0` paid reranker APIs, prompt `v13`). Ingestion covers all ten multi-month conversations.

| System | Strict score | 10-chat load | Query p50 |
| --- | ---: | ---: | ---: |
| **AgentOS 0.27.7** | **68/100** | **21.7 s** | 1.84 s |
| Mastra `semanticRecall` | **68/100** | 518.0 s | 1.43 s |
| ElizaOS | 62/100 | 108.4 s | **1.21 s** |
| `agentmemory (rohitg00)` | 60/100 | 1,405.1 s | 1.33 s |
| Mem0 OSS | 44/100 | 6,209.1 s | 1.47 s |

AgentOS tied Mastra at `68/100` (`p = 1.000`) while loading the ten conversations `23.9x` faster (`21.7 s` vs. `518.0 s`); differences among the top four were within run noise. See [Benchmarks Overview](/benchmarks), [Memory Benchmarks](/benchmarks/memory), and [GMI vs. `agent()` Evaluations](/benchmarks/gmi-vs-agent).

<details>
<summary>How we measured long-horizon recall, personas, and false-claim pushback</summary>

- **LongMemEval-S (`N = 500`, 50 sessions) & unseen 20-case slice:** With Cohere `rerank-v3.5`, AgentOS Hybrid scores `87.8%` (`439/500`) on `gpt-6.3-astra` (`82.6%` under Claude cross-grading) and `86.4%` (`432/500`) on `gpt-6.2-sol`. On the live tool-gated `gmi()` runtime path with local reranking, AgentOS scores `74.2%` (`371/500` in [`longmemeval-s-n500-single-reader.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/longmemeval-s-n500-single-reader.json)). With `$0` local `MiniLM-L6` ONNX reranking and zero Cohere key (`@framers/agentos@0.27.7`), AgentOS Hybrid scores `85.6%` (`428/500`, `3.51 s` end-to-end `p50` w/ ingest, `$0.0140`/case in [`longmemeval-s-n500-option-b.json`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/longmemeval-s-n500-option-b.json)). Seven teams self-report higher figures under their own model and judge setups ([ContextStream](https://contextstream.io/benchmarks) `96.8%`, Mastra OM `94.87%` on `gpt-5-mini` and `84.23%` on `gpt-4o`, [Hindsight](https://benchmarks.hindsight.ai/benchmarks) `94.6%`, Mem0 hosted `94.4%`, Supermemory `94.0%`, `rohitg00/agentmemory` `92.6%`, and [Honcho](https://honcho.dev/evals/) `90.4%`). On 20 shared unseen questions with `gpt-4o-mini`, Mastra `semanticRecall` scored `19/20`, AgentOS and ElizaOS scored `18/20`, and Mem0 scored `13/20`. On 500-session `LongMemEval-M` (`~1.5M` tokens), AgentOS scored `70.2%` (`351/500`) compared with `72.0%` for the paper authors' strongest `gpt-4o` run.
- **Anti-gaslighting (`PremiseContradictionGuardrail` & `createPremiseGuard()`):** When a user claims something was agreed in an earlier chat, pre-save history checks raised 16-turn false-claim pushback on `gpt-4o-mini` from `2/32` to `27/32` on AgentOS GMI, from `0/32` to `30–31/32` on ElizaOS, from `3/32` to `31/32` on Mem0 OSS, and from `0/32` to `17–18/32` on Mastra Observational Memory (`+$0.0006` to `+$0.0022` per 16-turn chat across the four systems; `$0` and `< 0.1 ms` on ordinary turns).
- **Verified JSON receipts:** All benchmark runners and JSON receipts are published under Apache-2.0 in [`framerslab/agentos-bench`](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/README.md) and explored interactively at [`agentos.sh/evals`](https://agentos.sh/evals).

</details>

## Multi-agent teams, runtime tool forging & extensions

- **Teams, guardrails, and voice:** [Seven orchestration strategies](/features/agency-api) (`sequential`, `parallel`, `debate`, `review-loop`, `hierarchical`, `graph`, `panel`) coordinate specialized agent rosters across 15 LLM providers under spend caps, paired with two-phase [streaming guardrails](/features/guardrails-architecture) and barge-in [voice pipelines](/features/voice-pipeline).
- **Emergent tools & specialists:** On the full runtime, `AgentOS.create({ emergent: true })` equips agents with `forge_tool` (JSON Schema I/O, test cases, and LLM-as-judge review; generated tool code executes in `node:vm`, which is not a security isolation boundary, or in an isolated per-call [QuickJS WebAssembly sandbox](https://github.com/framerslab/agentos/blob/master/docs/architecture/EMERGENT_CAPABILITIES.md), while lightweight `agent()` accepts `emergent: true` without activating it). In a hierarchical `agency()` with `emergent.enabled`, the manager can also call `spawn_specialist`. Tools used 5+ times at `>= 0.8` confidence can be promoted across restarts or exported via `exportToolAsSkillPack()`.
- **Modular extensions & skills:** [100+ first-party extensions](https://www.npmjs.com/package/@framers/agentos-extensions) and [88 curated `SKILL.md` skills](https://www.npmjs.com/package/@framers/agentos-skills) ship as separate packages loaded explicitly through `AgentOS.create({ extensionManifest })` (`createCuratedManifest()`) or `agent({ skills })`.

## How recall routing works

`CognitivePipeline.recallAndRead()` selects a retrieval backend and a read strategy. Hosts can also run the `QueryClassifier` gate in front of recall to skip retrieval on trivial turns.

![AgentOS memory pipeline: QueryClassifier tier gate, MemoryRouter category selection, HybridRetriever dense + BM25 RRF fusion with reranking, selectReader() lookup, ReadRouter answer synthesis, and background consolidation](/img/diagrams/memory-system-overview.svg)

| Stage | Primitive | Decision per query |
| --- | --- | --- |
| 1 | `QueryClassifier` | `T0/none` · `T1/simple` · `T2/moderate` · `T3/complex` |
| 2 | `MemoryRouter` | `canonical-hybrid` · `observational-memory-v10` · `v11` |
| 3 | `selectReader()` | Category table lookup (`0` extra LLM calls) |

## Paracosm: Digital Twin API & multi-agent simulation engine

[Paracosm](https://paracosm.agentos.sh) is a digital twin API and structured world-model simulation engine built on AgentOS. Model one person, team, or market under a proposed change and compare against a control arm, or run a multi-agent scenario across policies, organizations, clinical workflows, or worlds as timelines from an identical seed with HEXACO-typed actors and ~100 personality-typed swarm cells (`RunArtifact.finalSwarm`, `paracosm/swarm`, and `GET /api/v1/runs/:runId/swarm`).

**[Live demo](https://paracosm.agentos.sh/sim)** · **[GitHub](https://github.com/framerslab/paracosm)** · **[npm](https://www.npmjs.com/package/paracosm)** · **[API reference](/paracosm)**

:::info Talk to us
**[Wilds AI Discord](https://wilds.ai/discord)** for questions, feedback, community. **[Contact AgentOS](https://agentos.sh/contact/)** for partnerships, security disclosures, enterprise inquiries.
:::
