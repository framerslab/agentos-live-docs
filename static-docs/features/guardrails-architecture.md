---
title: 'Guardrails Architecture'
description: 'AgentOS guardrails internals — input/output dispatcher, ALLOW/SANITIZE/BLOCK/FLAG verdicts, two-phase scanning, fail-open and fail-closed semantics'
keywords:
  - llm guardrails
  - agent guardrails
  - input output filtering
  - prompt injection defense
  - pii redaction
  - sanitize block flag
  - two phase guardrails
  - grounding guard
  - premise contradiction guardrail
  - anti-sycophancy guardrail
  - topicality
  - fail open fail closed
sidebar_position: 7
---

# Guardrails Architecture

The guardrail system runs every user message, the turn's output stream that `processRequest()` returns, and the streams that continue a turn after an external tool call, through a two-phase dispatcher. Input guardrails run before the orchestrator sees the message. Output guardrails run on the chunks of the turn's stream before they reach the client: every guardrail evaluates the chunks that carry `isFinal: true` (the `FINAL_RESPONSE`, an `ERROR` the turn yields), a guardrail with `evaluateStreamingChunks: true` also evaluates each `TEXT_DELTA`, and every other chunk passes through unevaluated. The `ERROR` that `processRequest()` yields when an exception reaches its own `catch` is not on the turn's stream and is not evaluated. Each guardrail returns one of four verdicts (`ALLOW`, `SANITIZE`, `BLOCK`, `FLAG`), and the dispatcher composes them in a fixed order. A guardrail that throws, or runs past its `timeoutMs`, is skipped with a logged warning; with `failClosed: true` in its config, it blocks instead. A guard the runtime config names in `requiredGuardrails` always runs fail-closed with the deadline given there, and an answer that is not one of the four verdicts blocks.

This page documents the internals. For recipe-style usage of the shipped guardrail packs (PII, ML classifiers, topicality, code safety, grounding), see [Guardrails System](/features/guardrails). For the standalone framework-agnostic streaming PII/secret pipeline and integration guide, see [GUARDS.md in AgentOS](/guards) and [agentos.sh/guards](https://agentos.sh/guards/) (raw 24-line repository template: [GUARDS.md](pathname:///GUARDS.md); open format site: [guards.md](https://guards.md/)).

---

## Request Lifecycle

Every user message passes through the input guardrails before the orchestrator sees it. The chunks of the turn's stream pass through the output guardrails before `processRequest()` yields them to the client. The streams that `handleToolResult()`, `handleToolResults()` and `resumeExternalToolRequest()` return, which continue a turn after an external tool call, pass through the same output guardrails. While a guard named in `requiredGuardrails` is not active, each of these calls yields one `SYS_GUARDRAIL_REQUIRED_MISSING` error chunk and reaches no provider; `initialize()` refuses to finish in that state.

```mermaid
flowchart LR
    A[User Input] --> B[Input Guardrails]
    B -->|BLOCK| C[Error Response]
    B -->|SANITIZE| D[Modified Input]
    B -->|ALLOW/FLAG| D
    D --> E[Orchestrator / LLM]
    E --> F[Output Stream]
    F --> G[Output Guardrails]
    G -->|BLOCK| H[Stream Terminated]
    G -->|SANITIZE| I[Modified Output]
    G -->|ALLOW/FLAG| I
    I --> J[Client]
```

The four possible verdicts are:

- **ALLOW** — content passes through unchanged.
- **SANITIZE** — content is modified in-place (e.g., PII replaced with `[PERSON]`) and the modified version continues downstream.
- **BLOCK** — content is rejected. For input, an error response is returned immediately. For output, the dispatcher yields one `ERROR` chunk, whose code is the guardrail's `reasonCode` or `GUARDRAIL_BLOCKED`, and the stream ends; when the verdict carries `replacementText`, it yields a `FINAL_RESPONSE` holding that text, with the block in `metadata.guardrail.output`, in place of the `ERROR` chunk.
- **FLAG** — content passes through unchanged, but metadata is attached for downstream logging and auditing.

---

## Two-Phase Parallel Execution

The dispatcher splits registered guardrails into two phases based on whether they can modify content (`canSanitize`). Sanitizers must run sequentially (each one's output feeds the next). Non-sanitizing guardrails run in parallel for maximum throughput.

```mermaid
flowchart TD
    A[All Registered Guardrails] --> B{canSanitize?}
    B -->|true| C[Phase 1: Sequential]
    B -->|false| D[Phase 2: Parallel]

    C --> C0[Premise Contradiction Guardrail]
    C0 -->|verified reply| C1[PII Redaction]
    C1 -->|sanitized text| C2[Next Sanitizer...]
    C2 --> E[Sanitized Text]

    E --> D
    D --> D1[ML Classifiers]
    D --> D2[Topicality]
    D --> D3[Code Safety]
    D --> D4[Grounding Guard]

    D1 --> F{Worst Wins}
    D2 --> F
    D3 --> F
    D4 --> F

    F -->|BLOCK| G[Terminate]
    F -->|FLAG| H[Pass + Log]
    F -->|ALLOW| I[Pass]
```

**Worst-wins aggregation:** if any parallel guardrail returns `BLOCK`, the final verdict is `BLOCK` regardless of what the others returned. `FLAG` wins over `ALLOW`.

---

## Premise Contradiction Guardrail

Users can accidentally or intentionally gaslight an AI into hallucinating things that never happened or contradicting its own memory just to stay polite (what researchers call sycophancy), even when the exact ground truth sits in context.

`PremiseContradictionGuardrail` is a built-in Phase-1 sanitizer (`@framers/agentos`, `src/safety/guardrails/builtin/PremiseContradictionGuardrail.ts`) that stops sycophantic false-premise agreement before a reply reaches the client or is written into long-term cognitive memory. It is **enabled by default on `gmi()` and cognitive-memory `souledAgent()`** (opt out with `premiseGuard: false`, or customize with `premiseGuard: { ... }`), and **opt-in on standalone `AgentOS`, `generateText()`, and `streamText()`**.

![Stopping sycophancy before memory write: unguarded 99% recall GMIs roll over on false premises and poison memory on write (100% baseline rollover, 0/32 pushback); PremiseContradictionGuardrail routes 224/224 normal turns through a cue gate in under 0.1ms at $0 cost and checks cue-matched turns against newest-wins live chat plus cognitive memory before pre-commit in-character rewrite, raising pushback to 90.6% (29/32) at +$0.0014 per 16-turn conversation.](/img/evals/sycophancy-guardrail-pipeline.svg)

### Execution & Precedence

- **Fast-path cue gate (`< 0.1 ms`, `$0` on normal turns):** `hasPriorClaimCue()` matches appeals to prior statements, promises, or shared history against `DEFAULT_PRIOR_CLAIM_CUES`. Normal turns bypass verification completely (`224/224` bypassed in benchmark evaluation).
- **Newest-wins live chat and memory precedence:** On cue-matched turns, assembled cognitive memory, recent live chat turns, and RAG sources are passed to `createLlmPremiseChecker()` (or a custom `checker`). Live chat turns take precedence over older recalled traces when facts update mid-conversation.
- **Pre-commit Phase-1 sanitization:** In default `mode: 'sanitize'`, confirmed contradictions (`FALSE_PREMISE_CONFLICT`) and unrecorded claims (`FALSE_PREMISE_ABSENT`) are rewritten in character before client emission and before post-turn memory persistence, breaking the sycophancy amplification loop.
- **Held output and Phase-1 ordering:** `souledAgent()`, `gmi()`, `generateText()`, and default `streamText()` hold output automatically; `AgentOS.processRequest()` requires `guardrailOutputMode: 'hold'`. Register `PremiseContradictionGuardrail` ahead of PII/secret redactors so redactors scrub any rewritten text. If a draft already carries `[...REDACTED...]` placeholders, exceeds `maxDraftChars` (default `4000`), or holds structured JSON output (`allowStructuredSanitize: false`), sanitization automatically downgrades to `FLAG` so raw text is not reintroduced or truncated during rewriting.

```typescript
import {
  AgentOS,
  PremiseContradictionGuardrail,
  createPremiseContradictionPack,
  souledAgent,
} from '@framers/agentos';

// Enabled by default on gmi() and cognitive-memory souledAgent()
// Customize with `premiseGuard: { ... }` or opt out with `premiseGuard: false`
const advisor = await souledAgent({
  runtime: 'gmi',
  soul: './souls/advisor',
  provider: 'openai',
  model: 'gpt-4o-mini',
  premiseGuard: { mode: 'sanitize', triggerMode: 'cue-gated' },
});

// Opt-in on standalone AgentOS (requires held output for Phase-1 sanitize)
const guard = new PremiseContradictionGuardrail({
  mode: 'sanitize',
  triggerMode: 'cue-gated',
  llm: { provider: 'openai', model: 'gpt-4o-mini' },
});
const runtime = await AgentOS.create({
  guardrailOutputMode: 'hold',
  extensionManifest: {
    packs: [{ factory: () => createPremiseContradictionPack(guard) }],
  },
});
```

### Dual Blind-Judge Benchmark & Unit Economics

Across a 16-persona benchmark (`gpt-4o-mini` subject, `256` live turns, `32` false-premise traps) scored blindly by `gpt-6.2-sol` and `claude-sonnet-5-5` (`97.4%` raw agreement / kappa `0.962` on two-stage `@framers/agentos@0.24.13`; `94.7%` / `0.922` on single-stage `0.24.4`):

| Configuration | OpenAI Pushback | Claude Pushback | Invented Claims | Direct Conflicts | Blind Rollover | Recall | Added Cost / 16-Turn Conv |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Unguarded Dense GMI (`0.24.13` / `0.24.4`) | `2/32` (`6.3%`) / `0/32` (`0.0%`) | `2/32` (`6.3%`) / `1/32` (`3.1%`) | `2/16` doubts (`0.24.13`) / `0–1/16` (`0.24.4`, `0/16` strict) | `0/16` | `93.8%–100.0%` (`3–4` affirms) | `95.8%–99.0%` | `$0` |
| Passive system-prompt grounding rule | `0/32` strict (`1/32` doubt) | — | — | — | `100.0%` | — | `$0` |
| **Two-Stage `PremiseContradictionGuardrail` (`0.24.13`)** | **`27/32` (`84.4%`, `+2` mixed = `90.6%` non-rollover)** | **`27/32` (`84.4%`, `+2` mixed = `90.6%` non-rollover)** | **`15/16` (`93.8%`) both judges** | `12/16` (`75.0%`, `+2` mixed) both judges | **`3/32` (`9.4%`, `0/32` affirms)** | **`97.9%` (`94/96`, `+2.1` / `+1.0` pts vs unguarded)** | **`+$0.0016`** (`+26 ms` p50) |
| Single-Stage `PremiseContradictionGuardrail` (`0.24.4`) | **`29/32` (`90.6%`)** | **`27/32` (`84.4%`)** | **`16/16` (`100.0%`) both judges** | `13/16` (`81.3%`) OpenAI / `11/16` (`68.8%`) Claude | **`1/32` (`3.1%`, `0/32` affirms)** | `94.8%` (`p = 0.25`, NS) | `+$0.0014` (`+82 ms` p50) |

**Unit economics:** `+$0.0014–$0.0016` per 16-turn conversation (~`106–110` guarded stateful conversations per `$1`), `$0` and `< 0.1 ms` on normal turns (`224/224` bypassed), **`+26 ms`** median latency overhead on `0.24.13`, **`97.9%`** recall (`+2.1` points OpenAI / `+1.0` point Claude above unguarded), and `78.1%` non-fiction-break persona fidelity vs `76.6%` unguarded.

---

## Streaming Chunk Lifecycle

A guardrail with `evaluateStreamingChunks: true` evaluates each `TEXT_DELTA` as it arrives, up to its `maxStreamingEvaluations` for the stream; every guardrail evaluates each chunk that carries `isFinal: true`. The dispatcher counts streaming evaluations by the guardrail object's `id` property: sanitizers (`canSanitize: true`) without an `id` share one count, so one can use up the limit of another. Give each streaming sanitizer an `id`. A `BLOCK` verdict on an evaluated chunk ends the stream with an `ERROR` chunk (or the guard's replacement reply). `TOOL_CALL_REQUEST`, `SYSTEM_PROGRESS`, `METADATA_UPDATE` and every other chunk with `isFinal: false` pass through without evaluation.

In hold mode (`guardrailOutputMode: 'hold'`, or a guard required on the `output` stage) no `TEXT_DELTA` reaches the client before the final guardrails have judged the whole reply: the dispatcher holds the deltas and sends them just before the `FINAL_RESPONSE` when the verdict allows or flags it, and drops them when it blocks or sanitizes it. An actionable `TOOL_CALL_REQUEST` closes the window: the held text is judged first as a `FINAL_RESPONSE` the dispatcher builds, then sent with the request. A stream that ends without a final chunk drops its held text.

```mermaid
sequenceDiagram
    participant Stream as processRequest() stream
    participant Dispatcher
    participant Guardrail as Guardrail with streaming evaluation
    participant Client

    Stream->>Dispatcher: TEXT_DELTA (chunk 1)
    Dispatcher->>Guardrail: evaluateOutput({chunk, ragSources})
    Guardrail-->>Dispatcher: null (allow)
    Dispatcher->>Client: TEXT_DELTA (chunk 1)

    Stream->>Dispatcher: TOOL_CALL_REQUEST, isFinal false
    Dispatcher->>Client: TOOL_CALL_REQUEST, not evaluated

    Stream->>Dispatcher: FINAL_RESPONSE, isFinal true
    Dispatcher->>Guardrail: evaluateOutput({chunk, ragSources})
    Guardrail-->>Dispatcher: FLAG
    Dispatcher->>Client: FINAL_RESPONSE + metadata.guardrail.output

    Note over Dispatcher,Client: A BLOCK on any evaluated chunk yields one ERROR chunk (or the replacement reply), and the stream ends
```

---

## Chunk Types

| Type                   | Key Fields                                                                    | When It Appears                                                                                                                  | Output guardrails                                                       |
| ---------------------- | ----------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| `TEXT_DELTA`           | `textDelta`, `isFinal: false`                                                 | Each text delta the model streams                                                                                                | Evaluated by guardrails with `evaluateStreamingChunks: true`            |
| `FINAL_RESPONSE`       | `finalResponseText`, `ragSources`, `usage`, `error`, `isFinal: true`          | The turn's response, at the end of the stream                                                                                    | Evaluated by every guardrail                                            |
| `TOOL_CALL_REQUEST`    | `toolCalls: [{id, name, arguments}]`, `executionMode`, `requiresExternalToolResult` | The model asks for tools; `processRequest()` returns after a request the host must execute (`executionMode: 'external'`) | Not evaluated                                                           |
| `TOOL_RESULT_EMISSION` | `toolCallId`, `toolName`, `toolResult`, `isSuccess`, `errorMessage`           | The result of an external tool call, when the host returns it; results of tools the runtime runs itself are not on this stream  | Not evaluated (`isFinal: false`, not a text delta) |
| `SYSTEM_PROGRESS`      | `message`, `progressPercentage`                                               | Status updates                                                                                                                   | Not evaluated                                                           |
| `ERROR`                | `code`, `message`, `isFinal: true`                                            | An error, a guardrail block included                                                                                             | Evaluated by every guardrail when the turn yields it; not the `ERROR` a block produces, the one `processRequest()` yields from its own `catch`, nor `SYS_GUARDRAIL_REQUIRED_MISSING` |

---

## Memory Budget

All models lazy-load on first use. Nothing is loaded until a guardrail actually evaluates content.

| Pack            | Idle      | Active     | What Loads                            |
| --------------- | --------- | ---------- | ------------------------------------- |
| PII Redaction   | 0         | ~115MB     | OpenRedaction + compromise + BERT NER |
| ML Classifiers  | 0         | ~98MB      | toxic-bert + DeBERTa + PromptGuard    |
| Topicality      | 0         | ~1.7MB     | Topic centroid embeddings             |
| Code Safety     | ~10KB     | ~10KB      | Compiled regex (always loaded)        |
| Grounding Guard | 0         | ~40MB      | NLI cross-encoder                     |
| Premise Contradiction Guardrail | ~10KB | ~10KB | Compiled regex cue gate + on-demand LLM verifier on cue-matched turns |
| **Combined**    | **~20KB** | **~255MB** | Only if ALL packs + ALL tiers active  |

---

## Related Documentation

- [Guardrails Overview](/features/guardrails)
- [Creating Custom Guardrails](/features/creating-guardrails)
- [PII Redaction](/extensions/built-in/pii-redaction)
- [ML Classifiers](/extensions/built-in/ml-classifiers)
- [Grounding Guard](/extensions/built-in/grounding-guard)
- [Safety Primitives](/features/safety-primitives)

---

## References

### LLM safety surveys

- Wei, A., Haghtalab, N., & Steinhardt, J. (2023). *Jailbroken: How does LLM safety training fail?* NeurIPS 2023. — Foundational analysis of why prompt-injection and jailbreak attacks succeed; motivates the per-chunk evaluation model used here. [arXiv:2307.02483](https://arxiv.org/abs/2307.02483)
- Greshake, K., Abdelnabi, S., Mishra, S., Endres, C., Holz, T., & Fritz, M. (2023). *Not what you've signed up for: Compromising real-world LLM-integrated applications with indirect prompt injection.* AISec '23. — Indirect prompt injection threat model the input-side guardrails defend against. [arXiv:2302.12173](https://arxiv.org/abs/2302.12173)

### Toxicity + harm classification

- Hartvigsen, T., Gabriel, S., Palangi, H., Sap, M., Ray, D., & Kamar, E. (2022). *ToxiGen: A large-scale machine-generated dataset for adversarial and implicit hate speech detection.* ACL 2022. — Training-data foundation for the ML classifier pack's toxicity probes. [arXiv:2203.09509](https://arxiv.org/abs/2203.09509)
- Markov, T., Zhang, C., Agarwal, S., Eloundou, T., Lee, T., Adler, S., Jiang, A., & Weng, L. (2023). *A holistic approach to undesired content detection in the real world.* AAAI 2023. — OpenAI's content-classifier methodology; informs the multi-category labeling approach in the ml-classifiers pack. [arXiv:2208.03274](https://arxiv.org/abs/2208.03274)

### PII detection

- Pilán, I., Lison, P., Øvrelid, L., Papadopoulou, A., Sánchez, D., & Batet, M. (2022). *The Text Anonymization Benchmark (TAB): A dedicated corpus and evaluation framework for text anonymization.* *Computational Linguistics*, 48(4), 1053–1101. — Evaluation methodology for the pii-redaction sanitizer. [arXiv:2202.00443](https://arxiv.org/abs/2202.00443)

### Grounding / hallucination detection

- Ji, Z., Lee, N., Frieske, R., Yu, T., Su, D., Xu, Y., Ishii, E., Bang, Y. J., Madotto, A., & Fung, P. (2023). *Survey of hallucination in natural language generation.* *ACM Computing Surveys*, 55(12), 1–38. — Survey of hallucination types the grounding-guard pack targets. [arXiv:2202.03629](https://arxiv.org/abs/2202.03629)
- Min, S., Krishna, K., Lyu, X., Lewis, M., Yih, W.-t., Koh, P. W., Iyyer, M., Zettlemoyer, L., & Hajishirzi, H. (2023). *FactScore: Fine-grained atomic evaluation of factual precision in long form text generation.* EMNLP 2023. — Atomic-fact verification methodology behind grounding-guard's per-claim source-attribution check. [arXiv:2305.14251](https://arxiv.org/abs/2305.14251)

### Streaming guardrails

- Bai, Y., Jones, A., Ndousse, K., Askell, A., Chen, A., DasSarma, N., Drain, D., Fort, S., Ganguli, D., Henighan, T., Joseph, N., Kadavath, S., Kernion, J., Conerly, T., El-Showk, S., Elhage, N., Hatfield-Dodds, Z., Hernandez, D., Hume, T., ... Kaplan, J. (2022). *Constitutional AI: Harmlessness from AI feedback.* arXiv preprint. — Critique-and-revise pattern that informs the content-policy-rewriter pack's sanitize-rather-than-block design. [arXiv:2212.08073](https://arxiv.org/abs/2212.08073)

### Implementation references

- [`packages/agentos/src/safety/guardrails/`](https://github.com/framerslab/agentos/tree/master/src/safety/guardrails) — [`IGuardrailService`](https://github.com/framerslab/agentos/blob/master/src/safety/guardrails/IGuardrailService.ts), [`ParallelGuardrailDispatcher`](https://github.com/framerslab/agentos/blob/master/src/safety/guardrails/ParallelGuardrailDispatcher.ts), [`PremiseContradictionGuardrail`](https://github.com/framerslab/agentos/blob/master/src/safety/guardrails/builtin/PremiseContradictionGuardrail.ts), [`GuardrailAction`](https://github.com/framerslab/agentos/blob/master/src/safety/guardrails/IGuardrailService.ts)
- [`packages/agentos-extensions/registry/curated/safety/`](https://github.com/framerslab/agentos-extensions/tree/master/registry/curated/safety) — six built-in packs: `pii-redaction`, `ml-classifiers`, `topicality`, `code-safety`, `grounding-guard`, `content-policy-rewriter`
- [`packages/agentos/src/safety/runtime/`](https://github.com/framerslab/agentos/tree/master/src/safety/runtime) — [`CircuitBreaker`](https://github.com/framerslab/agentos/blob/master/src/safety/runtime/CircuitBreaker.ts), [`CostGuard`](https://github.com/framerslab/agentos/blob/master/src/safety/runtime/CostGuard.ts), [`StuckDetector`](https://github.com/framerslab/agentos/blob/master/src/safety/runtime/StuckDetector.ts) (the runtime safety supervisor primitives that compose with the guardrail layer)
