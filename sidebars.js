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

/** @type {import('@docusaurus/plugin-content-docs').SidebarsConfig} */
const sidebars = {
  guideSidebar: ['index']
    .concat(buildGuideSidebar())
    .concat(
      !guidesOnly
        ? [
            {
              type: 'category',
              label: 'API Reference',
              link: {
                type: 'doc',
                id: 'api/index',
              },
              items: typedocSidebar,
            },
            {
              type: 'category',
              label: 'Paracosm & Digital Twin API',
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
