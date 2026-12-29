/* eslint-disable no-undef */
// @ts-check

// Import the TypeDoc-generated sidebar (exists after first build)
const guidesOnly = process.env.AGENTOS_DOCS_GUIDES_ONLY === '1';
let typedocSidebar = [];
try {
  typedocSidebar = require('./docs/api/typedoc-sidebar.cjs');
} catch {
  // First build — TypeDoc hasn't run yet, API sidebar will be empty
}

let paracosmTypedocSidebar = [];
try {
  paracosmTypedocSidebar = require('./docs/paracosm/typedoc-sidebar.cjs');
} catch {
  // Paracosm TypeDoc sidebar unavailable; leave category items empty
}

const { buildGuideSidebar } = require('../../packages/agentos/docs/publication-manifest.cjs');

/**
 * Developer-first category priority order so the core product pillars exposed in
 * the top navbar (Guides, GMIs, Guardrails, Benchmarks) sit in the first visible
 * viewport of the left sidebar rather than burying Guardrails and Benchmarks
 * below 18 collapsed categories. Any new manifest category not listed here is
 * preserved automatically in its original manifest order afterward.
 */
const SIDEBAR_PRIORITY_ORDER = [
  'Getting Started',
  'Concepts',
  'Architecture',
  'Memory',
  'RAG & Retrieval',
  'Personas',
  'Guardrails & Safety',
  'Benchmarks',
  'Cognitive Pipeline',
  'Orchestration',
  'Tools & Capabilities',
  'Skills',
  'Extensions',
  'Model Quality & Cost',
  'Text Processing & Search',
  'Voice & Speech',
  'Media Generation',
  'Channels & Social',
  'Provenance',
  'Paracosm',
  'Wunderland',
  'Contributing',
];

function normalizeCategory(item) {
  if (!item || typeof item !== 'object' || item.type !== 'category') {
    return item;
  }
  return {
    ...item,
    collapsed: true,
    items: Array.isArray(item.items)
      ? item.items.map((child) =>
          child && typeof child === 'object' && child.type === 'category'
            ? { ...child, collapsed: true }
            : child,
        )
      : item.items,
  };
}

function buildOrderedGuideCategories() {
  const rawCategories = buildGuideSidebar().map(normalizeCategory);
  const byLabel = new Map();
  const unnamedOrExtra = [];

  for (const cat of rawCategories) {
    if (cat && typeof cat === 'object' && typeof cat.label === 'string' && !byLabel.has(cat.label)) {
      byLabel.set(cat.label, cat);
    } else {
      unnamedOrExtra.push(cat);
    }
  }

  const ordered = [];
  for (const label of SIDEBAR_PRIORITY_ORDER) {
    if (byLabel.has(label)) {
      ordered.push(byLabel.get(label));
      byLabel.delete(label);
    }
  }

  for (const remaining of byLabel.values()) {
    ordered.push(remaining);
  }

  return ordered.concat(unnamedOrExtra);
}

/** @type {import('@docusaurus/plugin-content-docs').SidebarsConfig} */
const sidebars = {
  guideSidebar: [
    {
      type: 'doc',
      id: 'index',
      label: 'Overview',
    },
  ]
    .concat(buildOrderedGuideCategories())
    .concat(
      !guidesOnly
        ? [
            {
              type: 'category',
              label: 'API Reference',
              collapsed: true,
              link: {
                type: 'doc',
                id: 'api/index',
              },
              items: typedocSidebar,
            },
            {
              type: 'category',
              label: 'Paracosm & Digital Twin API',
              collapsed: true,
              link: {
                type: 'doc',
                id: 'paracosm/index',
              },
              items: paracosmTypedocSidebar,
            },
          ]
        : [],
    ),
};

module.exports = sidebars;
