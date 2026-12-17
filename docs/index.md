---
title: 'AgentOS'
sidebar_position: 0
slug: /documentation
description: "AgentOS — open-source TypeScript AI agent runtime with cognitive memory (85.6% LongMemEval-S, 70.2% LongMemEval-M, 4.65x faster bounded 500-session recall), active anti-sycophancy guardrails (90.6% false-premise pushback), HEXACO personality modulation, runtime tool forging, and 15 LLM providers. Apache-2.0."
keywords: [agentos, typescript ai agent framework, ai agent runtime, cognitive memory, premise contradiction guardrail, anti-sycophancy guardrail, hexaco personality, longmemeval, runtime tool forging, open source agent sdk]
---

# AgentOS

[![npm version](https://img.shields.io/npm/v/@framers/agentos?style=flat-square&logo=npm&color=cb3837)](https://www.npmjs.com/package/@framers/agentos)
[![CI](https://img.shields.io/github/actions/workflow/status/framerslab/agentos/ci.yml?branch=master&style=flat-square&logo=github&label=CI)](https://github.com/framerslab/agentos/actions/workflows/ci.yml)
[![tests](https://img.shields.io/endpoint?url=https://unpkg.com/@framers/agentos@latest/.github/badges/tests.json&style=flat-square&logo=vitest&logoColor=white)](https://github.com/framerslab/agentos/actions/workflows/ci.yml)
[![codecov](https://codecov.io/gh/framerslab/agentos/graph/badge.svg)](https://codecov.io/gh/framerslab/agentos)
[![License](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fregistry.npmjs.org%2F%40framers%2Fagentos%2Flatest&query=%24.license&label=license&color=blue&style=flat-square)](https://github.com/framerslab/agentos/blob/master/LICENSE)

AgentOS is an open-source TypeScript runtime for AI agents that remember, adapt, and write their own tools. Apache-2.0.

```bash
npm install @framers/agentos
```

The runtime carries the parts of an agent that should outlive a single chat completion. Persistent [cognitive memory](/features/cognitive-memory) with Ebbinghaus decay, bounded Layer 1 entity-graph spreading activation (**4.65x faster** on 500-session LongMemEval-M), and eight neuroscience-grounded mechanisms (reconsolidation, retrieval-induced forgetting, involuntary recall, metacognitive feeling-of-knowing, temporal gist, schema encoding, source-confidence decay, emotion regulation), each grounded in primary cognitive-science literature. The eight run when the memory manager is given a `cognitiveMechanisms` config, and each can be switched off there. Optional [HEXACO personality](/features/hexaco-personality) traits that write directives into the system prompt and, given to a cognitive memory manager, modulate encoding strength, working-memory capacity and the format of recalled memories. [Six multi-agent orchestration strategies](/features/agency-api) (sequential, parallel, debate, review-loop, hierarchical, graph). [Two-phase streaming guardrails](/features/guardrails-architecture), including the built-in [`PremiseContradictionGuardrail`](/features/guardrails-architecture#premise-contradiction-guardrail) that stops sycophantic false-premise rollovers before memory writes (`0.0%` to `90.6%` OpenAI / `3.1%` to `84.4%` Claude pushback and `100.0%` OpenAI / `96.9%` Claude rollover cut to `3.1%` on both judges at `+$0.0014` per 16-turn conversation). A [voice pipeline](/features/voice-pipeline) that runs streaming speech-to-text, turn detection, the agent's reply and streaming text-to-speech over one transport, with a barge-in handler for speech over the reply. One dispatch interface across 15 LLM providers.

On the full runtime, `AgentOS.create({ emergent: true })` gives its agents a `forge_tool` tool for writing a tool mid-task; the lightweight `agent()` helper accepts `emergent: true` and does not activate it. A forged tool declares JSON Schema input and output and test cases, and either chains existing tools or, when `emergentConfig.allowSandboxTools` is set, runs agent-written JavaScript. A separate LLM-as-judge scores code safety, test correctness and determinism, and on approval the tool joins the session's catalog. Sandboxed code runs in an in-process `node:vm` context, which Node's documentation says is not a security mechanism, or in a QuickJS WebAssembly instance per call. A tool used 5 or more times with confidence 0.8 or higher that a two-reviewer panel approves is promoted to agent tier, which a runtime with a storage adapter keeps across restarts; `exportToolAsSkillPack()` writes a forged tool out as a `SKILL.md`. In a hierarchical agency with `emergent.enabled`, the manager can call `spawn_specialist` to add an agent to the roster mid-run, and with `emergent.judge: true` a judge reviews each synthesized agent before it joins.

[100+ first-party extensions](https://www.npmjs.com/package/@framers/agentos-extensions) (channel adapters, tool packs, guardrail packs) and [88 curated `SKILL.md` skills](https://www.npmjs.com/package/@framers/agentos-skills) ship as separate packages, each with a registry package that loads them. Extensions load from the manifest a host passes to `AgentOS.create({ extensionManifest })`: `createCuratedManifest()` from `@framers/agentos-extensions-registry` builds one from the curated extensions that are installed, and a runtime without a manifest loads none. Skills reach an agent through `agent({ skills })` or the runtime's capability discovery sources.

The summary below groups AgentOS benchmarks across anti-gaslighting guardrails, persistent personas, and long-horizon memory.

![AgentOS Open Benchmarks: LongMemEval-S N=500 memory accuracy, live 4-vendor speed and cost Pareto comparison, and default-ON persona anti-gaslighting guardrail metrics](/img/evals/agentos-flagship-comparison.svg)

:::tip Open Benchmarks & Runtime Scorecard
- **Anti-Gaslighting Guardrail ([`PremiseContradictionGuardrail`](/features/premise-contradiction-guardrail), default-ON on `gmi()` & `souledAgent()`):** **`0.0%–3.1%` → `84.4%–90.6%`** dual-judge pushback on the 16-persona ablation (`27/32` Claude, `29/32` OpenAI; **`100%`** on `16/16` invented prior claims; rollover cut from `96.9%–100%` to **`3.1%`**; **`32/32`** single-judge pushback and `100%` → **`0%`** rollover in the 4-arm Dense Vector RAG comparison), plus **`93.8%`** pushback (`30/32`), `12.5%` → **`0.0%`** rollover (`0/32`), and **`90.6%`** true-callback specificity (`29/32`) on `selectivity-pack/1` with the default 8-family gate (initial 4-family baseline: `93.8%` `30/32` specificity) — at **`+$0.0014`** per 16-turn chat (`~$0.009` / 100 turns) and **`$0` / `< 0.1 ms`** on normal turns. **[Anti-Gaslighting Benchmarks →](/benchmarks/anti-gaslighting)**
- **Persistent GMI Personas ([`SOUL.md` & HEXACO](/features/personas)):** **`96.9%–99.0%`** multi-session persona recall (`+50` points over Keyword FTS5 on paraphrased callbacks), with `~$10/mo` Indie, `$100–$200/mo` Studio, and `$500+/mo` Deep Autonomous sizing tiers. **[Persona & Sizing Benchmarks →](/benchmarks/personas)**
- **Long-Horizon Memory (`LongMemEval` & `LOCOMO`):** **`100.0%` (`20/20`)** on the unseen `LongMemEval-S` matched `gpt-6.2-sol` vendor head-to-head (`1.5x–9.8x` faster than Mastra/ElizaOS/Mem0) & **`93.3%` (`28/30`)** on the 30-case `gpt-4o-mini` slice (tying the `28/30` gold-context Oracle ceiling), **`4.65x` faster** bounded 500-session entity-graph recall, and **`85.6%`** routed (`84.4%` single-reader `gpt-6.2-sol`, `84.2%` single-reader `gpt-4o`) on `N = 500` `LongMemEval-S` / **`70.2%`** on `N = 500` `LongMemEval-M`. **[Memory Benchmarks →](/benchmarks/memory)**

**[Benchmarks Overview](/benchmarks)** · **[Verified JSON Receipts (`results/2026-12`)](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/README.md)** · **[Open Evals Hub (`agentos.sh/evals`)](https://agentos.sh/evals)** · **[`agentos-bench` on GitHub](https://github.com/framerslab/agentos-bench)**
:::

## How recall works

AgentOS routes memory with small LLM-as-judge classifier calls, up to three per query. When the host runs the `QueryClassifier` gate, trivial queries (greetings, small talk, general knowledge answerable from context) skip retrieval. The `MemoryRouter` classifies the query's category and picks the retrieval architecture for it, `selectReader()` picks the reader model from that category with no further call, and the `ReadRouter` picks the read strategy.

![AgentOS memory pipeline: the QueryClassifier gate, when the host runs it, labels a retrieval tier, and the host can skip recall on T0; the MemoryRouter's classifier call picks one of six query categories, its routing table (the preset's, unless the host passes its own table or a per-category mapping) names a backend, and a budget policy, when the host sets one, can change that pick; the host's dispatcher runs the executor the host registered for the backend, and for canonical-hybrid the drawing shows HybridRetriever, which fuses a dense MemoryStore search scored on six signals with a BM25 search by RRF, blends in an optional reranker's score and passes the top traces on; selectReader() looks up the reader model from the category with no LLM call; the ReadRouter picks the read strategy for the grounded answer. Below, a consolidation box per facade: ConsolidationLoop for the Memory facade, run by consolidate() or the memory_reflect tool, with no derive step, since the facade passes it no LLM invoker, and ConsolidationPipeline for CognitiveMemoryManager, hourly by default; the eight cognitive mechanisms run only when CognitiveMemoryManager is given a cognitiveMechanisms config.](/img/diagrams/memory-system-overview.svg)

| Stage | Primitive | Decision per query |
|---|---|---|
| 1 | `QueryClassifier` | T0/none · T1/simple · T2/moderate · T3/complex |
| 2 | `MemoryRouter` | canonical-hybrid · observational-memory-v10 · v11 |
| 3 | `selectReader()` (ReaderRouter) | gpt-4o vs gpt-5-mini per category, from Stage 2's category |

`CognitivePipeline.recallAndRead()` makes two classifier calls per query, the MemoryRouter's and the ReadRouter's, and the gate adds one when the host runs it; Stage 3 is a table lookup. With the `min-cost-best-cat-2026-04-28` preset, the reader lookup sends four of the six LongMemEval categories to gpt-5-mini, whose [list price](https://developers.openai.com/api/docs/pricing) is a tenth of gpt-4o's per input token and a fifth per output token, and lifts single-session-preference by 10 points in the benchmark runs; the gate gives queries that need no memory a path that skips retrieval. The runner and its run footnotes are in [agentos-bench](https://github.com/framerslab/agentos-bench).

## Where to start

- [**High-Level API**](/getting-started/high-level-api) — the one-import functions: `generateText()`, `streamText()`, `generateObject()`, image, video and audio generation, `agent()`, `gmi()`, `souledAgent()`, and `agency()`, how each call picks its provider, and the full runtime's `AgentOS` class.
- [**Persistent Personas & Soul Workspaces**](/features/personas) — `SOUL.md` identity definitions, [HEXACO personality](/features/hexaco-personality), per-user [`RelationshipEngine`](/features/relationship-engine), and [production budget sizing](/benchmarks/personas).
- [**Anti-Gaslighting (`PremiseContradictionGuardrail`)**](/features/premise-contradiction-guardrail) — default-ON pre-commit premise verification on `gmi()` and `souledAgent()` (`< 0.1 ms` and `$0` on normal turns), plus [dual-judge anti-gaslighting benchmarks](/benchmarks/anti-gaslighting).
- [**Cognitive Memory**](/features/cognitive-memory) — why memory should forget. Eight neuroscience-grounded mechanisms, primary-source citations, the consolidation loop, and [LongMemEval memory benchmarks](/benchmarks/memory).
- [**GMI architecture**](/architecture/gmi) — the Generalized Mind Instances (GMIs) that the full runtime's `GMIManager` builds for its sessions and that `gmi()` and `agent({ runtime: 'gmi' })` build for their sessions and their `generate()` and `stream()` calls; a plain `agent()` builds none. What a GMI holds, the turn loop, the completion gateway that gives the GMIs of `gmi()` their fallback hops (the full runtime's GMIs call their provider directly), and the chunks a turn streams.
- [**System Architecture**](/architecture/system-architecture) — the runtime's layers and the eleven top-level directories of its source.
- [**Deep Research**](/features/rag-memory#query-classification) — the 3-phase pipeline behind sourced answers.
- [**Emergent Capabilities**](/features/emergent-capabilities) — runtime tool forging, judge approval, sandboxed execution.
- [**Examples Cookbook**](/getting-started/examples) — {{examples.recipes}} recipes for agents, agencies, query routing and orchestration, and a table of {{examples.runnableFiles}} of the runnable files in `examples/`.
- [**TypeDoc API**](/api/) — the reference TypeDoc generates from the package's root entry point, `@framers/agentos` ([`src/index.ts`](https://github.com/framerslab/agentos/blob/master/src/index.ts)). A symbol exported only from a subpath, such as `MemoryRouter` from `@framers/agentos/memory-router`, has no page there.

## Paracosm — the swarm-simulation companion

[Paracosm](https://paracosm.agentos.sh) is an agent-swarm simulation engine I built on AgentOS. Define a world as JSON, run it with HEXACO-typed leaders directing a swarm of specialists and ~100 personality-typed cells, and watch their decisions diverge into measurably different outcomes from an identical seed. Reproducible, forkable, replayable. The swarm is first-class on the API: `RunArtifact.finalSwarm`, `paracosm/swarm` helpers, `GET /api/v1/runs/:runId/swarm` for HTTP consumers.

The reference scenario ships as Mars Genesis — a 100-colonist Mars settlement running from 2035 to 2083 across six turns. Two leaders, same seed, different HEXACO profiles, different futures. Try it live.

**[Live demo](https://paracosm.agentos.sh/sim)** · **[GitHub](https://github.com/framerslab/paracosm)** · **[npm](https://www.npmjs.com/package/paracosm)** · **[API reference](/paracosm)**

---

:::info Talk to us
**[Wilds AI Discord](https://wilds.ai/discord)** for questions, feedback, community. **[Contact AgentOS](https://agentos.sh/en/contact)** for partnerships, security disclosures, enterprise inquiries.
:::
