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
  'memory-recall-journey',
  'persona-paraphrase-gap',
  'sycophancy-guardrail-pipeline',
];

function plainWordsOf(svg) {
  return wordsOf(svg).map((line) => line.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim());
}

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
      assert.match(
        raw.slice(0, 1200),
        new RegExp(`<svg\\b[^>]*\\bdata-diagram-id=["']evals/${base}["']`),
        `${label} must carry data-diagram-id="evals/${base}" within the first 1,200 bytes`,
      );
      assert.match(raw, /\bwidth="760"/, `${label} must set width="760"`);
      assert.match(raw, /\bviewBox="0 0 760 \d+"/, `${label} must set viewBox="0 0 760 <height>"`);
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
    test(`${file} renders 0% width plus 2px origin ticks for zero scores and keeps all 5 rows + N=500 disclosure`, () => {
      const raw = readFileSync(resolve(EVALS, file), 'utf8');
      const zeroBars = raw.match(/<rect x="204"[^>]*width="0"[^>]*\/>/g) ?? [];
      const zeroTicks = raw.match(/<rect x="204"[^>]*width="2"[^>]*\/>/g) ?? [];
      assert.equal(zeroBars.length, 6, `${file} has 6 zero-width bars (2x 0/32 + 4x 0/8)`);
      assert.equal(zeroTicks.length, 6, `${file} has 6 2px origin ticks`);
      for (const token of ['19/20', '18/20', '87.8%', '96.2%', '94.87%', '94.4%', '94.0%', '72.0%', '70.2%', '63/100', '56/100', '0 -&gt; 31/32', '2 -&gt; 27/32', '1 -&gt; 0/8']) {
        assert.ok(raw.includes(token), `${file} includes ${token}`);
      }
    });
  }
}
