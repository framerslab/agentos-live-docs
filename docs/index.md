---
title: "AgentOS Runtime Overview: Cognitive Memory, GMIs & Guardrails"
sidebar_label: "Overview"
sidebar_position: 0
slug: /documentation
description: "Open-source TypeScript runtime for AI agents with persistent GMI cognitive memory, streaming anti-gaslighting guardrails, multi-agent teams, and voice."
keywords: [agentos, typescript ai agent framework, ai agent runtime, cognitive memory, premise contradiction guardrail, anti-sycophancy guardrail, hexaco personality, longmemeval, runtime tool forging, open source agent sdk]
---

# AgentOS

AgentOS is an open-source TypeScript runtime for AI agents that remember, adapt, and write their own tools. Apache-2.0.

```bash
npm install @framers/agentos
```

[npm](https://www.npmjs.com/package/@framers/agentos) · [CI runs](https://github.com/framerslab/agentos/actions/workflows/ci.yml) · [Test coverage](https://codecov.io/gh/framerslab/agentos) · [Apache-2.0 license](https://github.com/framerslab/agentos/blob/master/LICENSE)

The runtime carries the parts of an agent that outlive a single chat completion:

- **Cross-session memory and persona traits:** Persistent [cognitive memory](/features/cognitive-memory) combines Ebbinghaus decay, bounded Layer 1 entity-graph spreading activation (**4.65x faster** than our own earlier version on three timed 500-session histories), and eight cognitive mechanisms (reconsolidation, retrieval-induced forgetting, involuntary recall, metacognitive feeling-of-knowing, temporal gist, schema encoding, source-confidence decay, and emotion regulation). Each mechanism runs when the memory manager receives a `cognitiveMechanisms` config and can be switched off individually. Optional [HEXACO personality](/features/hexaco-personality) traits write directives into the system prompt and modulate encoding strength, working-memory capacity, and recall formatting.
- **Multi-agent teams, streaming guardrails, and voice:** [Seven multi-agent orchestration strategies](/features/agency-api) (sequential, parallel, debate, review-loop, hierarchical, graph, panel) coordinate specialized rosters. [Two-phase streaming guardrails](/features/guardrails-architecture) include the built-in [`PremiseContradictionGuardrail`](/features/premise-contradiction-guardrail), enabled by default on `gmi()` and `souledAgent()` sessions when cognitive memory is active, to check claims about earlier chats and question disputed ones in the reply. A [voice pipeline](/features/voice-pipeline) runs streaming speech-to-text, turn detection, reply generation, and streaming text-to-speech over one transport with barge-in handling across 15 LLM providers.

On the full runtime, `AgentOS.create({ emergent: true })` gives its agents a `forge_tool` tool for writing a tool mid-task; the lightweight `agent()` helper accepts `emergent: true` and does not activate it. A forged tool declares JSON Schema input and output and test cases, and either chains existing tools or, when `emergentConfig.allowSandboxTools` is set, runs agent-written JavaScript. A separate LLM-as-judge scores code safety, test correctness, and determinism, and on approval the tool joins the session's catalog. Sandboxed code runs in an in-process `node:vm` context, which Node's documentation states is not a security mechanism, or in a QuickJS WebAssembly instance per call. A tool used 5 or more times with confidence 0.8 or higher that a two-reviewer panel approves is promoted to agent tier, which a runtime with a storage adapter keeps across restarts; `exportToolAsSkillPack()` writes a forged tool out as a `SKILL.md`. In a hierarchical agency with `emergent.enabled`, the manager can call `spawn_specialist` to add an agent to the roster mid-run, and with `emergent.judge: true` a judge reviews each synthesized agent before it joins.

[100+ first-party extensions](https://www.npmjs.com/package/@framers/agentos-extensions) (channel adapters, tool packs, guardrail packs) and [88 curated `SKILL.md` skills](https://www.npmjs.com/package/@framers/agentos-skills) ship as separate packages, each with a registry package that loads them. Extensions load from the manifest a host passes to `AgentOS.create({ extensionManifest })`. `createCuratedManifest()` from `@framers/agentos-extensions-registry` builds one from the curated extensions that are installed, and a runtime without a manifest loads none. Skills reach an agent through `agent({ skills })` or the runtime's capability discovery sources.

The chart below compares AgentOS alongside Mastra, ElizaOS, and Mem0 across long-horizon memory, two-speaker chat recall, false-claim pushback, and Session 3 memory poisoning.

![Where AgentOS leads, and where others do: Five-row open benchmark comparison covering 50-session matched 20-question recall, 500-session LongMemEval-M, two-speaker LoCoMo N = 100, 32-trap false-claim pushback with createPremiseGuard(), and paired Session 3 false-claim write-back out of 8 cases](/img/evals/comparison.svg)

:::tip Open Benchmarks & Runtime Scorecard
- **Anti-Gaslighting Guardrail ([`PremiseContradictionGuardrail`](/features/premise-contradiction-guardrail), default-ON on cognitive-memory `gmi()` & `souledAgent()`, plus [`createPremiseGuard()`](/features/premise-contradiction-guardrail)):** **`2/32` to `27/32`** strict pushback under both blind judges (in 16-turn persona chats; with the same guard attached, `30–31/32` on ElizaOS, `31/32` on Mem0, and `17–18/32` on Mastra Observational Memory; in three-turn chats the same model goes from `24/32` to `28/32`, and the guard wrongly challenged `2/32` accurate reminders in the 64-case check and `9/30` runs in a 10–200 message test) at **`+$0.0016`** per 16-turn chat and **`$0` / `< 0.1 ms`** on ordinary turns. **[Anti-Gaslighting Benchmarks →](/benchmarks/anti-gaslighting)**
- **Persistent GMI Personas ([`SOUL.md` & HEXACO](/features/personas)):** **`97.9%–99.0%`** recall across two sessions, level with ElizaOS at `97.9%`; on fully reworded questions the guarded agent scored `50` points above plain keyword search, with `~$10/mo` Indie, `$100–$200/mo` Studio, and `$500+/mo` Deep Autonomous sizing tiers. **[Persona & Sizing Benchmarks →](/benchmarks/personas)**
- **Long-Horizon Memory (`LongMemEval` & `LoCoMo`):** On 20 unseen `LongMemEval-S` questions with `gpt-4o-mini` for everyone, Mastra `semanticRecall` led at **`19/20`**, AgentOS and ElizaOS each scored **`18/20`**, and Mem0 scored **`13/20`**. Recall over 500-session histories runs **`4.65x` faster** than our own earlier version on three timed histories. On the full 500 questions of `LongMemEval-S`, AgentOS with `gpt-6.3-astra` and a Cohere reranker scores **`87.8%`** (`74.2%` on the live `gmi()` runtime path), while teams self-report higher figures on `agentmemory` (`96.2%`, Claude Opus 4.6 with `GPT-4o` judge), `Mastra Observational Memory` (`94.87%` on `gpt-5-mini`; `84.23%` on `gpt-4o`), `Mem0` cloud (`94.4%`), and `Supermemory` (`94.0%`). On 100 matched `LoCoMo` questions, AgentOS `0.27.1` (Hybrid + local `MiniLM-L6` ONNX rerank, `$0` API rerank) answered **`62/100`** and ingested all 10 conversations in **`23.2 s`** (`54/100` on `gpt-4o-mini` at `$0.0004/Q`), statistically tied with ElizaOS at **`60/100`** (`77.7 s` ingest) and ahead of Mem0 OSS (**`44/100`**, `88.6 min`) and Mastra `semanticRecall` (**`43/100`**, `10.2 min`). **[Memory Benchmarks →](/benchmarks/memory)**

**[Benchmarks Overview](/benchmarks)** · **[Verified JSON Receipts (`results/2026-12`)](https://github.com/framerslab/agentos-bench/blob/master/results/2026-12/README.md)** · **[Open Evals Hub (`agentos.sh/evals`)](https://agentos.sh/evals)** · **[`agentos-bench` on GitHub](https://github.com/framerslab/agentos-bench)**
:::

<details>
<summary>How this was measured (intervals, judges, and JSON receipts)</summary>

- **Additional `LongMemEval` reader scores:** On `N = 500` `LongMemEval-S` with Cohere `rerank-v3.5`, AgentOS Hybrid scored `86.4%` (`432/500`, 95% Wilson CI `[83.1%, 89.1%]`) on `gpt-6.2-sol` and `84.2%` (`421/500`) on `gpt-4o`. Cross-grading the `87.8%` `gpt-6.3-astra` answers with `claude-sonnet-5-5` scored `82.6%` (`413/500`). On 20 unseen questions with `gpt-6.2-sol`, AgentOS Hybrid scored `20/20` (`17/20` on the Claude judge), and on the 30-case `gpt-4o-mini` slice it scored `28/30` (`93.3%`), matching the gold-context Oracle ceiling. On 500-session `LongMemEval-M` (`N = 500`, `~1.5M` tokens), AgentOS scored `70.2%` (`351/500`), compared with `72.0%` for the benchmark authors' strongest `gpt-4o` setup.
- **Guardrail rollover and latency:** On the 16-persona `gpt-4o-mini` ablation (`persona-anti-gaslighting-ablation.json`), two-stage `PremiseContradictionGuardrail` cut blind rollover from `93.8%` (`30/32`) to `9.4%` (`3/32`, `90.6%` non-rollover when `2` mixed replies are included). In the separate four-library run (`persona-vendor-anti-gaslighting-head2head.json`), the OpenAI judge counted `28/32` pushbacks for AgentOS and the Anthropic judge counted `27/32`. When a disputed claim triggers verification, median turn latency is `6.5s` compared with `2.5s` on an ordinary turn.

</details>

## How recall works

AgentOS routes memory with small LLM-as-judge classifier calls, up to three per query. When the host runs the `QueryClassifier` gate, trivial queries (greetings, small talk, general knowledge answerable from context) skip retrieval. The `MemoryRouter` classifies the query's category and picks the retrieval architecture for it, `selectReader()` picks the reader model from that category with no further call, and the `ReadRouter` picks the read strategy.

![AgentOS memory pipeline: The QueryClassifier gate, when the host runs it, labels a retrieval tier, and the host can skip recall on T0; the MemoryRouter's classifier call picks one of six query categories, its routing table (the preset's, unless the host passes its own table or a per-category mapping) names a backend, and a budget policy, when the host sets one, can change that pick; the host's dispatcher runs the executor the host registered for the backend, and for canonical-hybrid the drawing shows HybridRetriever, which fuses a dense MemoryStore search scored on six signals with a BM25 search by RRF, blends in an optional reranker's score and passes the top traces on; selectReader() looks up the reader model from the category with no LLM call; the ReadRouter picks the read strategy for the grounded answer. Below, a consolidation box per facade. ConsolidationLoop runs for the Memory facade via consolidate() or the memory_reflect tool, with no derive step since the facade passes it no LLM invoker, and ConsolidationPipeline runs for CognitiveMemoryManager, hourly by default; the eight cognitive mechanisms run only when CognitiveMemoryManager is given a cognitiveMechanisms config.](/img/diagrams/memory-system-overview.svg)

| Stage | Primitive | Decision per query |
|---|---|---|
| 1 | `QueryClassifier` | T0/none · T1/simple · T2/moderate · T3/complex |
| 2 | `MemoryRouter` | canonical-hybrid · observational-memory-v10 · v11 |
| 3 | `selectReader()` (ReaderRouter) | `gpt-4o` vs active mini reader (originally calibrated on retired `gpt-5-mini`) per category, from Stage 2 |

`CognitivePipeline.recallAndRead()` makes two classifier calls per query, the MemoryRouter's and the ReadRouter's, and the gate adds one when the host runs it; Stage 3 is a table lookup. The `min-cost-best-cat-2026-04-28` preset was tuned on `gpt-5-mini`, which OpenAI has since retired, so the benchmark command substitutes an active mini model. In the original runs the reader lookup sent four of the six LongMemEval categories to `gpt-5-mini`, whose [list price](https://developers.openai.com/api/docs/pricing) was a tenth of `gpt-4o`'s per input token and a fifth per output token, lifting `single-session-preference` by 10 points; the gate gives queries that need no memory a path that skips retrieval. The runner and its run footnotes are in [agentos-bench](https://github.com/framerslab/agentos-bench).

## Where to start

- [**High-Level API**](/getting-started/high-level-api): The one-import functions (`generateText()`, `streamText()`, `generateObject()`, image, video and audio generation, `agent()`, `gmi()`, `souledAgent()`, and `agency()`), how each call picks its provider, and the full runtime's `AgentOS` class.
- [**Persistent Personas & Soul Workspaces**](/features/personas): `SOUL.md` identity definitions, [HEXACO personality](/features/hexaco-personality), per-user [`RelationshipEngine`](/features/relationship-engine), and [production budget sizing](/benchmarks/personas).
- [**Anti-Gaslighting (`PremiseContradictionGuardrail`)**](/features/premise-contradiction-guardrail): History verification on by default in cognitive-memory `gmi()` and `souledAgent()` sessions (`< 0.1 ms` and `$0` on ordinary turns), plus [dual-judge anti-gaslighting benchmarks](/benchmarks/anti-gaslighting).
- [**Cognitive Memory**](/features/cognitive-memory): Why memory should forget. Eight cognitive mechanisms, primary-source citations, the consolidation loop, and [LongMemEval memory benchmarks](/benchmarks/memory).
- [**GMI architecture**](/architecture/gmi): The Generalized Mind Instances (GMIs) that the full runtime's `GMIManager` builds for its sessions and that `gmi()` and `agent({ runtime: 'gmi' })` build for their sessions and their `generate()` and `stream()` calls; a plain `agent()` builds none. Covers what a GMI holds, the turn loop, the completion gateway that gives the GMIs of `gmi()` their fallback hops (the full runtime's GMIs call their provider directly), and the chunks a turn streams.
- [**System Architecture**](/architecture/system-architecture): The runtime's layers and the eleven top-level directories of its source.
- [**Deep Research**](/features/rag-memory#query-classification): The 3-phase pipeline behind sourced answers.
- [**Emergent Capabilities**](/features/emergent-capabilities): Runtime tool forging, judge approval, sandboxed execution.
- [**Examples Cookbook**](/getting-started/examples): {{examples.recipes}} recipes for agents, agencies, query routing and orchestration, and a table of {{examples.runnableFiles}} of the runnable files in `examples/`.
- [**TypeDoc API**](/api/): The reference TypeDoc generates from the package's root entry point, `@framers/agentos` ([`src/index.ts`](https://github.com/framerslab/agentos/blob/master/src/index.ts)). A symbol exported only from a subpath, such as `MemoryRouter` from `@framers/agentos/memory-router`, has no page there.

## Paracosm: The swarm-simulation companion

[Paracosm](https://paracosm.agentos.sh) is an agent-swarm simulation engine we built on AgentOS. Define a world as JSON, run it with HEXACO-typed leaders directing a swarm of specialists and ~100 personality-typed cells, and watch their decisions diverge into measurably different outcomes from an identical seed. Reproducible, forkable, replayable. The swarm is first-class on the API (`RunArtifact.finalSwarm`, `paracosm/swarm` helpers, and `GET /api/v1/runs/:runId/swarm` for HTTP consumers).

The reference scenario ships as Mars Genesis, a 100-colonist Mars settlement running from 2035 to 2083 across six turns. Two leaders, same seed, different HEXACO profiles, different futures.

**[Live demo](https://paracosm.agentos.sh/sim)** · **[GitHub](https://github.com/framerslab/paracosm)** · **[npm](https://www.npmjs.com/package/paracosm)** · **[API reference](/paracosm)**

---

:::info Talk to us
**[Wilds AI Discord](https://wilds.ai/discord)** for questions, feedback, community. **[Contact AgentOS](https://agentos.sh/contact/)** for partnerships, security disclosures, enterprise inquiries.
:::
