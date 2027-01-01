---
title: "AgentOS Runtime Overview: Agents, Teams, GMIs & Guardrails"
sidebar_label: "Overview"
sidebar_position: 0
slug: /documentation
description: "Open-source TypeScript runtime for AI agents, multi-agent teams, persistent GMI personas, streaming guardrails, and voice across 15 LLM providers."
keywords: [agentos, typescript ai agent framework, ai agent runtime, cognitive memory, premise contradiction guardrail, multi-agent orchestration, hexaco personality, runtime tool forging, open source agent sdk]
---

# AgentOS

AgentOS is an open-source TypeScript runtime (Apache-2.0) for AI agents, multi-agent teams, persistent personas, guardrails, and voice across 15 model providers.

```bash
npm install @framers/agentos
```

[npm](https://www.npmjs.com/package/@framers/agentos) · [GitHub](https://github.com/framerslab/agentos) · [CI runs](https://github.com/framerslab/agentos/actions/workflows/ci.yml) · [Test coverage](https://codecov.io/gh/framerslab/agentos) · [Apache-2.0 license](https://github.com/framerslab/agentos/blob/master/LICENSE)

## Start building

- [**High-Level API**](/getting-started/high-level-api): One-import helpers (`generateText()`, `streamText()`, `generateObject()`, `agent()`, `gmi()`, `souledAgent()`, and `agency()`) alongside `AgentOS.create()`.
- [**Persistent Personas & Soul Workspaces**](/features/personas): `SOUL.md` character files, [HEXACO personality](/features/hexaco-personality), per-user [`RelationshipEngine`](/features/relationship-engine), and [monthly budget sizing](/benchmarks/personas).
- [**Cognitive Memory**](/features/cognitive-memory): SQLite and PostgreSQL storage, hybrid BM25 + vector retrieval, eight cognitive mechanisms, optional local ONNX reranking, and [Stacked GraphRAG](/features/stacked-graphrag).
- [**Guardrails & Anti-Gaslighting**](/features/premise-contradiction-guardrail): Streaming PII/secret redaction, approval gates, `SpendBudget` caps, default-on history checks for cognitive-memory `gmi()` and `souledAgent()` sessions (inheriting your agent's provider or configurable across 15 providers), and standalone `createPremiseGuard()` for LangChain, LangGraph, Anthropic SDK / Claude CLI, Vercel AI SDK, Mastra, ElizaOS, and Mem0.
- [**GMI Architecture**](/architecture/gmi): How a stateful Generalized Mind Instance runs each turn, and what `gmi()` adds over a stateless `agent()` call in [GMI vs. `agent()` evaluations](/benchmarks/gmi-vs-agent).
- [**Examples Cookbook**](/getting-started/examples): {{examples.recipes}} recipes for agents, agencies, query routing and orchestration, and a table of {{examples.runnableFiles}} of the runnable files in `examples/`.
- [**TypeDoc API**](/api/) · [**System Architecture**](/architecture/system-architecture) · [**Benchmarks**](/benchmarks)

## Multi-agent teams, runtime tool forging & extensions

- **Teams, guardrails, and voice:** [Seven orchestration strategies](/features/agency-api) (`sequential`, `parallel`, `debate`, `review-loop`, `hierarchical`, `graph`, `panel`) coordinate specialized agent rosters across 15 LLM providers under spend caps, paired with two-phase [streaming guardrails](/features/guardrails-architecture) and barge-in [voice pipelines](/features/voice-pipeline).
- **Emergent tools & specialists:** On the full runtime, `AgentOS.create({ emergent: true })` equips agents with `forge_tool` (JSON Schema I/O, test cases, and LLM-as-judge review; generated tool code executes in `node:vm`, which is not a security isolation boundary, or in an isolated per-call [QuickJS WebAssembly sandbox](https://github.com/framerslab/agentos/blob/master/docs/architecture/EMERGENT_CAPABILITIES.md), while lightweight `agent()` accepts `emergent: true` without activating it). In a hierarchical `agency()` with `emergent.enabled`, the manager can also call `spawn_specialist`. Tools used 5+ times at `>= 0.8` confidence can be promoted across restarts or exported via `exportToolAsSkillPack()`.
- **Modular extensions & skills:** [100+ first-party extensions](https://www.npmjs.com/package/@framers/agentos-extensions) and [88 curated `SKILL.md` skills](https://www.npmjs.com/package/@framers/agentos-skills) ship as separate packages loaded explicitly through `AgentOS.create({ extensionManifest })` (`createCuratedManifest()`) or `agent({ skills })`.

## How recall routing works

When cognitive memory is attached, `CognitivePipeline.recallAndRead()` selects a retrieval backend and a read strategy. Hosts can also run the `QueryClassifier` gate in front of recall to skip retrieval on turns that can be answered from active context alone.

![AgentOS memory pipeline: QueryClassifier tier gate, MemoryRouter category selection, HybridRetriever dense + BM25 RRF fusion with reranking, selectReader() lookup, ReadRouter answer synthesis, and background consolidation](/img/diagrams/memory-system-overview.svg)

| Stage | Primitive | Decision per query |
| --- | --- | --- |
| 1 | `QueryClassifier` | `T0/none` · `T1/simple` · `T2/moderate` · `T3/complex` |
| 2 | `MemoryRouter` | `canonical-hybrid` · `observational-memory-v10` · `v11` |
| 3 | `selectReader()` | Category table lookup (`0` extra LLM calls) |
| 4 | `ReadRouter` | `raw-chunks` · `fact-extraction` · `hyde` · `graph-traversal` |

## Evaluations & benchmarks

Reproducible benchmarks, cost/latency trade-offs, and JSON receipts across false-premise pushback, `GMI vs. agent()`, `LongMemEval-S` / `M`, persona continuity, and `LoCoMo` are documented in the [Benchmarks Overview](/benchmarks), explored interactively at [`agentos.sh/evals`](https://agentos.sh/evals), and published under Apache-2.0 in [`framerslab/agentos-bench`](https://github.com/framerslab/agentos-bench).
