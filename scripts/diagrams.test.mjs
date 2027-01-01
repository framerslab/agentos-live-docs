import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// Checks the words of the soul-files diagram against fixed statements taken from agentos's
// docs/SOUL_FILES.md about what the loader and the agent do with each file of a soul workspace.
// The test holds those statements itself and does not read the docs, so a change to that page
// that changes what the diagram should say means changing the assertions here as well. The page
// shows the diagram, so a label the page contradicts misleads the reader of the page.

const DIAGRAMS = resolve(dirname(fileURLToPath(import.meta.url)), '../static/img/diagrams');
const SOUL = ['soul-files-anatomy.svg', 'soul-files-anatomy-dark.svg'];

/** The words an SVG shows: its title, its description and every text element, in order. */
function wordsOf(svg) {
  // The opening tag may not end in "/": a self-closing element holds no words of its own.
  return [...svg.matchAll(/<(title|desc|text)\b(?:[^>]*[^>/])?>([\s\S]*?)<\/\1>/g)].map(([, , inner]) =>
    inner.replace(/\s+/g, ' ').trim(),
  );
}

/** The words a diagram file shows. */
function words(file) {
  return wordsOf(readFileSync(resolve(DIAGRAMS, file), 'utf8'));
}

test('the word reader keeps an empty self-closing text element apart from the next label', () => {
  assert.deepEqual(wordsOf('<svg><text x="1"/><text x="2">memory/</text></svg>'), ['memory/']);
});

test('the soul-files diagram says the same in both themes', () => {
  assert.deepEqual(words(SOUL[1]), words(SOUL[0]));
});

for (const file of SOUL) {
  const text = () => words(file).join('\n');

  test(`${file} draws the memory/ wiki and its index.md, not a MEMORY.md of facts and daily logs`, () => {
    assert.ok(words(file).includes('memory/'), 'a label reads exactly memory/');
    assert.doesNotMatch(text(), /MEMORY\.md/);
    assert.match(text(), /index\.md/);
    assert.match(text(), /entities\/ · concepts\/ · log\//);
    assert.doesNotMatch(text(), /long-term facts/);
    assert.doesNotMatch(text(), /MEMORY\.md \+ daily logs/);
    assert.doesNotMatch(text(), /auto-writes daily logs/);
  });

  test(`${file} draws hard limits as prompt text, not as an enforced guardrail`, () => {
    assert.doesNotMatch(text(), /guardrail/i);
    assert.doesNotMatch(text(), /enforced as/);
    assert.match(text(), /not an enforced check/);
  });

  test(`${file} draws AGENTS.md and IDENTITY.md as returned by loadSoul(), not by the agent, and examples/ as not read`, () => {
    assert.doesNotMatch(text(), /Behavioral Rules/);
    assert.doesNotMatch(text(), /Output Calibration/);
    assert.doesNotMatch(text(), /Returned to Host/);
    assert.ok(words(file).includes('From loadSoul()'), 'a panel heading reads exactly From loadSoul()');
    assert.doesNotMatch(text(), /WHAT THE BUILT AGENT GETS/);
    assert.match(text(), /examples\/ not read/);
  });

  test(`${file} claims no mood model, voice field or cache the loader does not have`, () => {
    assert.doesNotMatch(text(), /PAD-tagged/);
    assert.doesNotMatch(text(), /prosody/);
    assert.doesNotMatch(text(), /cache to per-agent state/);
  });

  test(`${file} draws mood and voice only on the paths that apply them`, () => {
    // agent() renders the traits but has no renderer for mood or voice; gmi applies mood, the
    // full runtime takes every field.
    assert.doesNotMatch(text(), /HEXACO traits · mood · voice/);
    assert.doesNotMatch(text(), /Persona Card/);
    assert.match(text(), /mood on gmi and the full runtime/);
  });

  test(`${file} says systemBlocks replace the assembled prompt`, () => {
    assert.match(text(), /systemBlocks replace/);
  });
}

const EVALS = resolve(dirname(fileURLToPath(import.meta.url)), '../static/img/evals');
const EVAL_PAIRS = [
  'agentos-flagship-comparison',
  'comparison',
  'competitor-architecture-map',
  'gmi-vs-agent-cost-value',
  'longmemeval-pareto-scatter',
  'memory-pipeline',
  'memory-recall-journey',
  'persona-metrics',
  'persona-paraphrase-gap',
  'sycophancy-guardrail-pipeline',
];

function stripXmlMarkup(input) {
  let out = '';
  let insideTag = false;
  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i];
    if (ch === '<') {
      insideTag = true;
    } else if (ch === '>') {
      insideTag = false;
    } else if (!insideTag) {
      out += ch;
    }
  }
  return out.replace(/\s+/g, ' ').trim();
}

function plainWordsOf(svg) {
  return wordsOf(svg).map(stripXmlMarkup);
}

function renderedTextOf(svg) {
  return [...svg.matchAll(/<text\b(?:[^>]*[^>/])?>([\s\S]*?)<\/text>/g)]
    .map(([, inner]) => stripXmlMarkup(inner))
    .filter(Boolean);
}

function extractRootSvgOpeningTag(svg) {
  const m = svg.match(/<svg\b[^>]*>/);
  return m ? m[0] : '';
}

function validateRootSvgDimensions(svg, base) {
  const rootTag = extractRootSvgOpeningTag(svg);
  return (
    new RegExp(`\\bdata-diagram-id=["']evals/${base}["']`).test(rootTag) &&
    /\bwidth="760"/.test(rootTag) &&
    /\bviewBox="0 0 760 \d+"/.test(rootTag)
  );
}

const REQUIRED_COMPARISON_DISCLOSURE_TOKENS = [
  'LongMemEval-S (N = 500)',
  '86.0%',
  '84.8%',
  '84.2%',
  '71.2%',
  '87.8%',
  '96.8%',
  '94.87%',
  '94.4%',
  '94.0%',
  '19/20',
  '18/20',
  '72.0%',
  '70.2%',
  // Each LoCoMo score with its system, so a swapped pair fails.
  'AgentOS 68/100',
  'Mastra 68/100',
  'ElizaOS 62/100',
  'agentmemory (rohitg00) 60/100',
  'Mem0 44/100',
  '0 -&gt; 31/32',
  '2 -&gt; 27/32',
  '1 -&gt; 0/8',
];

function hasRequiredComparisonRenderedTokens(svg) {
  const joined = renderedTextOf(svg).join(' ');
  return REQUIRED_COMPARISON_DISCLOSURE_TOKENS.every((token) => joined.includes(token));
}

test('root svg validator rejects matching child dimensions when root svg dimensions differ', () => {
  const badRoot =
    '<svg data-diagram-id="evals/comparison" width="640" viewBox="0 0 1140 912"><rect width="760" height="20"/><svg viewBox="0 0 760 100"/></svg>';
  assert.equal(validateRootSvgDimensions(badRoot, 'comparison'), false);
});

test('comparison disclosure validator fails when the N=500 LongMemEval-S rendered text line is removed', () => {
  const raw = readFileSync(resolve(EVALS, 'comparison.svg'), 'utf8');
  assert.equal(hasRequiredComparisonRenderedTokens(raw), true);
  const stripped = raw.replace(/LongMemEval-S \(N = 500\)/g, 'removed-slice');
  assert.equal(hasRequiredComparisonRenderedTokens(stripped), false);
});

for (const base of EVAL_PAIRS) {
  const lightFile = `${base}.svg`;
  const darkFile = `${base}-dark.svg`;

  test(`evals/${base} light and dark variants carry identical text at native 760px width with >= 14.5px font floor`, () => {
    const light = readFileSync(resolve(EVALS, lightFile), 'utf8');
    const dark = readFileSync(resolve(EVALS, darkFile), 'utf8');

    for (const [label, raw] of [
      [lightFile, light],
      [darkFile, dark],
    ]) {
      const rootTag = extractRootSvgOpeningTag(raw);
      assert.ok(
        raw.indexOf(rootTag) >= 0 && raw.indexOf(rootTag) + rootTag.length <= 1200,
        `${label} opening <svg> tag must sit within the first 1,200 bytes`,
      );
      assert.equal(
        validateRootSvgDimensions(raw, base),
        true,
        `${label} root <svg> must carry data-diagram-id="evals/${base}", width="760", and viewBox="0 0 760 <height>"`,
      );
      assert.doesNotMatch(raw, /\{VIEW_W/, `${label} must not contain raw template tokens`);

      const fontSizes = [
        ...[...raw.matchAll(/font-size:\s*([0-9.]+)px/g)].map((m) => Number(m[1])),
        ...[...raw.matchAll(/\bfont-size="([0-9.]+)(?:px)?"/g)].map((m) => Number(m[1])),
      ];
      assert.ok(fontSizes.length > 0, `${label} declares explicit font sizes`);
      for (const fs of fontSizes) {
        assert.ok(fs >= 14.5, `${label} has font-size ${fs}px below 14.5px floor`);
      }
    }

    assert.deepEqual(plainWordsOf(dark), plainWordsOf(light));
  });
}

for (const base of ['comparison', 'agentos-flagship-comparison']) {
  for (const suffix of ['', '-dark']) {
    const file = `${base}${suffix}.svg`;
    test(`${file} renders 0% width plus paired 2px origin ticks for zero scores and keeps all 5 rows + N=500 disclosure in rendered text`, () => {
      const raw = readFileSync(resolve(EVALS, file), 'utf8');
      const zeroBarYs = [
        ...raw.matchAll(/<rect x="204" y="([0-9.]+)" width="0"[^>]*\/>/g),
      ].map((m) => Number(m[1]));
      const zeroTickYs = [
        ...raw.matchAll(/<rect x="204" y="([0-9.]+)" width="2"[^>]*\/>/g),
      ].map((m) => Number(m[1]));
      assert.equal(zeroBarYs.length, 6, `${file} has 6 zero-width bars (2x 0/32 + 4x 0/8)`);
      assert.deepEqual(
        zeroTickYs,
        zeroBarYs,
        `${file} pairs each zero-width bar with a 2px origin tick at the exact same y coordinate`,
      );

      const renderedLines = renderedTextOf(raw);
      for (const rowNum of ['1.', '2.', '3.', '4.', '5.']) {
        assert.ok(
          renderedLines.some((line) => line.startsWith(rowNum)),
          `${file} renders numbered row heading ${rowNum} in <text>`,
        );
      }
      assert.equal(
        hasRequiredComparisonRenderedTokens(raw),
        true,
        `${file} renders all 5-row scores and the 500-question LongMemEval-S disclosure in <text>`,
      );
    });
  }
}

for (const suffix of ['', '-dark']) {
  const file = `longmemeval-pareto-scatter${suffix}.svg`;
  test(`${file} plots matched gpt-4o-mini runs only without mixing gpt-6.2-sol or gpt-6.3-astra points`, () => {
    const raw = readFileSync(resolve(EVALS, file), 'utf8');
    const allWords = plainWordsOf(raw).join(' ');
    assert.doesNotMatch(allWords, /gpt-6\.2-sol|gpt-6\.3-astra|20\/20/);
    for (const token of [
      'matched gpt-4o-mini',
      'text-embedding-3-small',
      'Mastra semanticRecall',
      '19/20',
      'AgentOS Hybrid',
      '18/20',
      'ElizaOS Memory Runtime',
      'Mem0 OSS',
      '13/20',
    ]) {
      assert.ok(allWords.includes(token), `${file} includes ${token}`);
    }
  });
}
