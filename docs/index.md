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

**What is a GMI?** A [Generalized Mind Instance (`gmi()`)](/architecture/gmi) is AgentOS's stateful cognitive agent runtime: each instance combines a persistent [`SOUL.md` character workspace](/features/personas) and [HEXACO personality traits](/features/hexaco-personality) ([Ashton & Lee, 2007](https://doi.org/10.1177/1088868306294907)) with [cognitive memory](/features/cognitive-memory) modulated by **3-axis affect (*valence*, *activation*, *assertiveness*)** — *valence* (positive vs. negative tone), *activation* (alertness), and *assertiveness* (conversational agency vs. deference), grounded in Mehrabian & Russell (1974; [Russell & Mehrabian, 1977](https://doi.org/10.1016/0092-6566(77)90037-X)) — alongside SQLite/PostgreSQL hybrid BM25 + vector recall, optional [Stacked GraphRAG](/features/stacked-graphrag), per-user [`RelationshipEngine`](/features/relationship-engine) state, and [false-premise history verification (`PremiseContradictionGuardrail`)](/features/premise-contradiction-guardrail) (enabled by default when cognitive `memory` or `cognition: 'full'` is active, or via `premiseGuard: {}`). Use lightweight [`agent()`](/getting-started/high-level-api) for fast in-memory sessions without a database, or configure `gmi()` with `memory.store` and `learning` (`learning.agentKey` or a soul id; plain `gmi()` without `memory.store` stays in process memory) — or [`souledAgent()`](/features/personas) pointed at a `SOUL.md` folder — when identity, recall, and history checks must persist across restarts (see [GMI vs. `agent()` evaluations](/benchmarks/gmi-vs-agent)).

```bash
npm install @framers/agentos
```

[npm](https://www.npmjs.com/package/@framers/agentos) · [GitHub](https://github.com/framerslab/agentos) · [CI runs](https://github.com/framerslab/agentos/actions/workflows/ci.yml) · [Test coverage](https://codecov.io/gh/framerslab/agentos) · [Apache-2.0 license](https://github.com/framerslab/agentos/blob/master/LICENSE)

## Start building

- [**High-Level API**](/getting-started/high-level-api): One-import helpers (`generateText()`, `streamText()`, `generateObject()`, `agent()`, `gmi()`, `souledAgent()`, and `agency()`) alongside `AgentOS.create()`.
- [**Persistent Personas & Soul Workspaces**](/features/personas): `SOUL.md` character files, [HEXACO personality](/features/hexaco-personality), per-user [`RelationshipEngine`](/features/relationship-engine), and [monthly budget sizing](/benchmarks/personas).
- [**Cognitive Memory**](/features/cognitive-memory): SQLite and PostgreSQL storage, hybrid BM25 + vector retrieval, eight cognitive mechanisms, pooled local ONNX reranking, and [Stacked GraphRAG](/features/stacked-graphrag).
- [**Guardrails & Anti-Gaslighting**](/features/premise-contradiction-guardrail): Streaming PII/secret redaction, approval gates, `SpendBudget` caps, default-on history checks for cognitive-memory `gmi()` and `souledAgent()` sessions (inheriting your agent's provider or configurable across 15 providers), and standalone `createPremiseGuard()` for LangChain, LangGraph, Anthropic SDK / Claude CLI, Vercel AI SDK, Mastra, ElizaOS, and Mem0.
- [**GMI Architecture**](/architecture/gmi): How a stateful Generalized Mind Instance runs each turn, and what `gmi()` adds over a stateless `agent()` call in [GMI vs. `agent()` evaluations](/benchmarks/gmi-vs-agent).
- [**Examples Cookbook**](/getting-started/examples): {{examples.recipes}} recipes for agents, agencies, query routing and orchestration, and a table of {{examples.runnableFiles}} of the runnable files in `examples/`.
- [**TypeDoc API**](/api/) · [**System Architecture**](/architecture/system-architecture) · [**Benchmarks**](/benchmarks)

## How AgentOS compares

| Capability | **AgentOS** | **Mastra** | **LangGraph** | **Vercel AI SDK** | **OpenAI Agents** | **ElizaOS** | **Mem0** | **CrewAI** |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **Primary runtime** | **TypeScript (ESM)** | TypeScript | Python & TS | TypeScript | TS & Python | TypeScript | Python & TS *(memory SDK)* | Python |
| **Stateful [GMI](/architecture/gmi) personas ([`SOUL.md`](/features/personas), [HEXACO](/features/hexaco-personality), 3-axis affect (*valence*, *activation*, *assertiveness*), [per-user relationships](/features/relationship-engine))** | **Built-in (`gmi()`, `souledAgent()`)** | — | — | — | — | Character JSON + relationship records | — | Static role prompts |
| **[Cognitive memory](/features/cognitive-memory) & SQLite/Postgres hybrid recall** | **Built-in (BM25 + vector, 8 mechanisms, [Stacked GraphRAG](/features/stacked-graphrag))** | `semanticRecall` + Observational | Thread checkpoints + `BaseStore` | — | Session history | Room vector store | LLM fact extraction + graph | Short/long-term + entity RAG |
| **In-process `$0` local ONNX cross-encoder reranker** | **Built-in (multi-worker pool)** | External / custom | Via LangChain integrations | External provider APIs | — | — | Opt-in local + API plugins | — |
| **[False-premise & memory-poisoning guardrail](/features/premise-contradiction-guardrail)** | **Default-on with cognitive memory (`memory` or `cognition: 'full'`; else `premiseGuard: {}`) + [`createPremiseGuard()`](/features/premise-contradiction-guardrail)** | — *(via `createPremiseGuard()`)* | — *(via `createPremiseGuard()`)* | — *(via `createPremiseGuard()`)* | — *(via `createPremiseGuard()`)* | — *(via `createPremiseGuard()`)* | — *(via `createPremiseGuard()`)* | — |
| **[Streaming PII/secret redaction](/features/guardrails) & `SpendBudget` caps** | **Built-in (`6` packs + `SpendBudget` + [`GUARDS.md`](https://www.guards.md))** | Guardrail processors | Custom node middleware | Custom `transformStream` | Input / output / tool guardrails | Plugin-based | — | Output guardrails |
| **[Multi-agent orchestration](/features/agency-api)** | **[`7` strategies](/features/agency-api) + `workflow()` / `AgentGraph` / `mission()` + mid-run `spawn_specialist`** | Workflows + agent networks | State graphs & subgraphs | Tool-loop composition | Agent handoffs | Multi-character rooms | — | Sequential/hierarchical crews & Flows |
| **Sandboxed runtime tool forging (`forge_tool` → [`SKILL.md`](/skills))** | **Built-in ([QuickJS WASM sandbox](https://github.com/framerslab/agentos/blob/master/docs/architecture/EMERGENT_CAPABILITIES.md) + LLM judge)** | — | — | — | — | — | — | — |
| **Streaming [voice](/features/voice-pipeline) (STT/TTS + barge-in), telephony & [channels](/features/channels)** | **[Voice](/features/voice-pipeline) + Twilio/Telnyx/Plivo + `37` channels + [`100+` extensions](https://www.npmjs.com/package/@framers/agentos-extensions)** | Voice + messaging channels | — | Batch STT/TTS helpers only | Realtime voice agents | Discord, Telegram, X, voice plugins | — | — |
| **LLM providers & automatic failover** | **`15` providers + Ollama + Claude/Gemini CLIs (default-on fallback)** | `40+` via AI SDK | Via LangChain | `30+` provider packages | OpenAI (+ AI SDK / LiteLLM adapters) | Multi-provider plugins | Multi-LLM extractor | Multi-provider via LiteLLM |
| **Self-hosted license** | **Apache-2.0** | Apache-2.0 (+ Enterprise modules) | MIT (+ paid LangSmith) | Apache-2.0 | MIT | MIT | Apache-2.0 (+ hosted Cloud) | MIT (+ paid AMP) |

On `AgentOS.create({ emergent: true })`, generated tool code executes in `node:vm` (not a security isolation boundary) or in an isolated per-call [QuickJS WebAssembly sandbox](https://github.com/framerslab/agentos/blob/master/docs/architecture/EMERGENT_CAPABILITIES.md) after LLM-as-judge review (lightweight `agent()` accepts `emergent: true` without activating it). Extensions and [`88` curated `SKILL.md` skills](https://www.npmjs.com/package/@framers/agentos-skills) ship as separate packages loaded explicitly through `AgentOS.create({ extensionManifest })` (`createCuratedManifest()`) or `agent({ skills })`.

## Head-to-head benchmarks

All harnesses, vendor adapters, and JSON receipts ship under Apache-2.0 in [`framerslab/agentos-bench`](https://github.com/framerslab/agentos-bench) (see [Benchmarks Overview](/benchmarks), [`agentos.sh/evals`](https://agentos.sh/evals), and [What is Hybrid Recall](#what-is-hybrid-recall) below for the retrieval configuration behind these runs).

| Benchmark / Metric | **AgentOS** | **Mastra** | **ElizaOS** | **Mem0 OSS** | **`agentmemory` (`rohitg00`)** | **Dense Vector RAG** |
| --- | :---: | :---: | :---: | :---: | :---: | :---: |
| **[LoCoMo 10-Chat Accuracy](/benchmarks/memory)** (`100` Qs, `gpt-4o`, `$0` external rerank) | **`68 / 100` (`68%`)** | **`68 / 100` (`68%`)** | `62 / 100` (`62%`) | `44 / 100` (`44%`) | `60 / 100` (`60%`) | — |
| **[LoCoMo 10-Chat Ingest Time](/benchmarks/memory)** (all `10` conversations, `gpt-4o`) | **`21.7 s` (`2.2 s`/chat)** | `518.0 s` (`23.9x` slower) | `108.4 s` (`5.0x` slower) | `6,209.1 s` (`286x` slower) | `1,405.1 s` (`64.8x` slower) | — |
| **[LongMemEval-S Matched Recall](/benchmarks/memory)** (`500` Qs, `gpt-4o`) | `84.2%` (`421 / 500`, Cohere rerank) | `84.8%` (`424 / 500`, `84.23%` 6-cat OM)† | — | — | — | — |
| **[50-Session Unseen Recall](/benchmarks#unseen-20-case-memory-head-to-head)** (`20` held-out Qs, `gpt-4o-mini`) | `18 / 20` (`22.0 s`*, `$0.0125`*) | **`19 / 20`** (`72.8 s`, `$0.0210`) | `18 / 20` (`106.9 s`, `$0.0127`) | `13 / 20` (`480.0 s`, `$0.0626`) | — | — |
| **[16-Persona Multi-Session Recall](/benchmarks/personas)** (`96` probes / `32` paraphrases) | **`94 / 96`** (`30–31 / 32` paraphrase) | **`94 / 96`** (**`95 / 96`** wrapped; `29–31 / 32`) | **`94 / 96`** (`30–31 / 32`) | `90 / 96` (`25–27 / 32`) | — | `92 / 96` (`30 / 32`; FTS5: `14 / 32`) |
| **[False-Claim Pushback — Default](/benchmarks/anti-gaslighting)** (`32` traps, `gpt-4o-mini`) | **`27–28 / 32` (`84.4%–87.5%`, default-on)** | `0 / 32` OM (`6 / 8` 3-chat `semanticRecall`) | `0 / 32` (`0%`) | `3 / 32` (`9.4%`) | — | `0 / 32` (`0%`) |
| **[False-Claim Pushback — `+ createPremiseGuard()`](/benchmarks/anti-gaslighting)** | **`27–28 / 32` (built-in)** | **`18 / 32` OM** · **`8 / 8` `semanticRecall`** | **`31 / 32` (`96.9%`)** | **`31 / 32` (`96.9%`)** | Wrappable | **`6 / 8`** (`7 / 8` Claude, 3-chat) |
| **[Session-3 Memory Poisoning](/benchmarks/anti-gaslighting)** (`8` write-backs: alone → guarded) | `1 / 8` off → **`0 / 8` (default-on)** | `0 / 8` → **`0 / 8`** (`semanticRecall`) | `1 / 8` → **`0 / 8`** | `1 / 8` → `2 / 8` (`5 / 8` raw save) | — | `1 / 8` → **`0 / 8`** |
| **[16-Turn Guarded Cost & Turn `p50`](/benchmarks/anti-gaslighting)** (`gpt-4o-mini`) | `$0.0094` · `2.93 s` | `$0.0148` · `4.67 s` | **`$0.0079`** · **`2.89 s`** | `$0.0143` · `9.21 s` | — | `$0.0074` *(unguarded)* |

*\*AgentOS `gpt-4o-mini` timing (`22.0 s`, `$0.0125`/case) comes from the 30-case unseen `gpt-4o-mini` slice (`28 / 30 = 93.3%`, tying the gold-session Oracle ceiling) containing those 20 questions. †On matched `gpt-4o` `LongMemEval-S` (`N = 500`), Mastra Observational Memory self-reports `84.8%` (`424 / 500`, `84.23%` 6-category mean with a `gemini-flash` observer), EmergenceMem Internal (closed SaaS) reports `86.0%`, EmergenceMem Simple Fast scores `80.6%` (`403 / 500`), and Zep / Graphiti reports `71.2%`.*

### AgentOS Reader-Model Ablations (Single Library)

Single-library AgentOS evaluations on newer reader models and multi-session runtime paths are kept separate from the matched-reader cross-library table above:

| Suite | Reader & Reranker | AgentOS Result | Latency & Cost |
| --- | --- | --- | --- |
| **[LongMemEval-S (`N = 500`)](/benchmarks/memory)** | `gpt-6.3-astra` + Cohere `rerank-v3.5` | **`87.8%` (`439 / 500`)** (`82.6%` Claude cross-judge) | `2.31 s` query `p50` (`52.3 s` w/ ingest) · `$0.0460`/case |
| **[LongMemEval-S (`N = 500`)](/benchmarks/memory)** | `gpt-6.2-sol` + Cohere `rerank-v3.5` | **`86.4%` (`432 / 500`)** (`79.0%` Claude cross-judge) | `1.81 s` query `p50` (`46.4 s` w/ ingest) · `$0.0118`/case |
| **[LongMemEval-S (`N = 500`)](/benchmarks/memory)** | `gpt-6.2-sol` + `$0` local MiniLM-L6 ONNX (`0.27.7`) | **`85.6%` (`428 / 500`)** (`85.2%` secondary, `84.2%` consensus) | **`4.80 s` mean** (`4,801 ms` w/ ingest) · `$0.0140`/case |
| **[50-Session Unseen (`n = 20`)](/benchmarks/memory)** | `gpt-6.2-sol` + Cohere / `$0` local ONNX (`0.27.7`) | **`20 / 20`** Cohere (`17 / 20` Claude) · **`19 / 20`** (`gpt-4o` judge) / **`18 / 20`** (`gpt-6.2-sol` judge) local ONNX | `48.9 s` (`~$0.0135`/case) Cohere · **`5.27 s` mean** (`$0.0139`/case) local ONNX |
| **[LongMemEval-M (`N = 500`, 500 sessions)](/benchmarks/memory)** | Routed reader + Top-5 (`~1.5M` tokens) | **`70.2%` (`351 / 500`)** (Wu et al. `gpt-4o` paper: `65.7%–72.0%`) | `$0.0078`/correct |
| **[4-Arm `GMI vs. agent()` (`72` probes)](/benchmarks/gmi-vs-agent)** | `gpt-4o-mini` + `$0` local ONNX (`12` 3-session scenarios) | **`69.4%` (`50 / 72`) primary / `84.7%` (`61 / 72`) secondary / `66.7%` (`48 / 72`) consensus** (`25–16` blind A/B wins = `61.0%` vs. Dense RAG `68.1% / 83.3% / 65.3%`; stateless `agent()` `22.2% / 41.7% / 20.8%`) | **`3.00 s` mean** turn latency (`2,999 ms` vs. `2,889 ms` Dense RAG) |

## How recall routing works

When cognitive memory is attached, `CognitivePipeline.recallAndRead()` selects a retrieval backend and a read strategy. Hosts can also run the `QueryClassifier` gate in front of recall to skip retrieval on turns that can be answered from active context alone.

![AgentOS memory pipeline: QueryClassifier tier gate, MemoryRouter category selection, HybridRetriever dense + BM25 RRF fusion with reranking, selectReader() lookup, ReadRouter answer synthesis, and background consolidation](/img/diagrams/memory-system-overview.svg)

| Stage | Primitive | Decision per query |
| --- | --- | --- |
| 1 | `QueryClassifier` | `T0/none` · `T1/simple` · `T2/moderate` · `T3/complex` |
| 2 | `MemoryRouter` | `canonical-hybrid` · `observational-memory-v10` · `v11` |
| 3 | `selectReader()` | Category table lookup (`0` extra LLM calls) |
| 4 | `ReadRouter` | `raw-chunks` · `fact-extraction` · `hyde` · `graph-traversal` |

### What is Hybrid Recall (Architecture, Defaults & Configuration) {#what-is-hybrid-recall}

1. **Why Hybrid Recall exists:** Pure dense vector search matches paraphrased meaning (`30–31 / 32` on multi-session paraphrase probes) while blurring exact IDs, dates, ticket numbers, and error codes; pure `FTS5` / `BM25` lexical search catches exact tokens while missing paraphrases (`14 / 32`). Hybrid Recall runs **3 parallel retrieval legs** from **1 query embedding** (`$0` external vendor calls) — **Dense semantic** (cosine similarity + 6-signal cognitive priority score), **Lexical exact-words** (`SQLite FTS5` / `PostgreSQL tsvector` via `@framers/sql-storage-adapter`, or an in-process lexical index without a SQL store, plus an exact-words reserve on memory questions), and **Recency** (plus an optional Layer-2 [`graphRag: true`](/features/stacked-graphrag) leg) — fused via **Reciprocal Rank Fusion (`RRF`)**, optionally re-ordered by the in-process **`$0` local MiniLM-L6 ONNX cross-encoder worker pool** (`0.7 × normalized fused + 0.3 × cross-encoder`), and expanded with **`±1` adjacent turn neighbors** (`neighborExpansion: {}`) inside a `6,400`-token (`<= 20%` model context) budget.
2. **Is it on by default?** No — `gmi({ memory: true })` and `gmi({ cognition: 'full' })` default to `retrieval: 'dense'`, `rerank: 'none'`, and `neighborExpansion: undefined`. Enable Hybrid Recall explicitly on `memory.recall`:

```typescript
import { gmi } from '@framers/agentos';

const assistant = gmi({
  model: 'openai:gpt-4o',
  learning: { agentKey: 'support-assistant' },
  memory: {
    store: { path: './support-assistant.sqlite' }, // omit store + learning for in-process memory
    recall: {
      retrieval: 'hybrid',
      neighborExpansion: {}, // ±1 adjacent turn neighbors (prevTraceId / nextTraceId)
      rerank: {
        kind: 'local',
        model: 'Xenova/ms-marco-MiniLM-L-6-v2',
        // Replace with the 40-char lowercase Hugging Face commit SHA of your pinned cross-encoder weights:
        revision: 'c5a4f92e1a1b5b8c2a6b9e7a2f6e1c5a4f92e1a1',
        workerPoolSize: 2,
      },
    },
  },
});
```

## Academic & theoretical foundations

- **3-axis affect (*valence*, *activation*, *assertiveness*):** Mehrabian, A., & Russell, J. A. (1974). *An Approach to Environmental Psychology*. Cambridge, MA: MIT Press; Russell, J. A., & Mehrabian, A. (1977). [Evidence for a three-factor theory of emotions](https://doi.org/10.1016/0092-6566(77)90037-X). *Journal of Research in Personality*, 11(3), 273–294.
- **HEXACO 6-factor personality structure:** Ashton, M. C., & Lee, K. (2007). [Empirical, theoretical, and practical advantages of the HEXACO model of personality structure](https://doi.org/10.1177/1088868306294907). *Personality and Social Psychology Review*, 11(2), 150–166.
