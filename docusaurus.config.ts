import type { Config } from '@docusaurus/types';
import type * as Preset from '@docusaurus/preset-classic';
import { execSync } from 'child_process';
import { existsSync, readFileSync } from 'fs';
import { resolve } from 'path';
import { landingCountsPlugin, remarkCookbookCounts } from './plugins/landing-counts.js';

type DocsPrismTheme = NonNullable<Preset.ThemeConfig['prism']>['theme'];

// WCAG AAA Orbital Obsidian & Warm-Paper Prism palettes (>= 7.9:1 light, >= 8.5:1 dark)
const twilightLightTheme: DocsPrismTheme = {
  plain: { color: '#0b0a14', backgroundColor: '#ffffff' },
  styles: [
    { types: ['comment', 'prolog', 'doctype', 'cdata'], style: { color: '#45415e', fontStyle: 'italic' } },
    { types: ['punctuation'], style: { color: '#262338' } },
    { types: ['keyword', 'tag', 'atrule', 'selector'], style: { color: '#4635c7', fontWeight: '500' } },
    { types: ['string', 'attr-value', 'char', 'inserted', 'regex'], style: { color: '#005a52' } },
    { types: ['function', 'function-variable', 'method'], style: { color: '#2e1a8a' } },
    { types: ['class-name', 'maybe-class-name', 'constant', 'symbol', 'variable'], style: { color: '#7c2d12' } },
    { types: ['property', 'property-access', 'literal-property', 'attr-name', 'parameter'], style: { color: '#1e3a8a' } },
    { types: ['number', 'boolean'], style: { color: '#7c2d12' } },
    { types: ['builtin', 'console', 'important', 'deleted'], style: { color: '#97191c' } },
    { types: ['operator', 'arrow', 'entity', 'url'], style: { color: '#581c87' } },
  ],
};

const twilightDarkTheme: DocsPrismTheme = {
  plain: { color: '#f6f6ff', backgroundColor: '#0b0f1d' },
  styles: [
    { types: ['comment', 'prolog', 'doctype', 'cdata'], style: { color: '#a3add4', fontStyle: 'italic' } },
    { types: ['punctuation'], style: { color: '#cad0ea' } },
    { types: ['keyword', 'tag', 'atrule', 'selector'], style: { color: '#8be9fd', fontWeight: '500' } },
    { types: ['string', 'attr-value', 'char', 'inserted', 'regex'], style: { color: '#6ee7b7' } },
    { types: ['function', 'function-variable', 'method'], style: { color: '#47e9ff' } },
    { types: ['class-name', 'maybe-class-name', 'constant', 'symbol', 'variable'], style: { color: '#fde047' } },
    { types: ['property', 'property-access', 'literal-property', 'attr-name', 'parameter'], style: { color: '#a5b4fc' } },
    { types: ['number', 'boolean'], style: { color: '#fcd34d' } },
    { types: ['builtin', 'console', 'important', 'deleted'], style: { color: '#ff8a9a' } },
    { types: ['operator', 'arrow', 'entity', 'url'], style: { color: '#c4b5fd' } },
  ],
};

const disableLocalSearch = process.env.AGENTOS_DOCS_DISABLE_LOCAL_SEARCH === '1';
const disableSearchManifest = process.env.AGENTOS_DOCS_DISABLE_SEARCH_MANIFEST === '1';
const guidesOnly = process.env.AGENTOS_DOCS_GUIDES_ONLY === '1';
const strictDocs = process.env.AGENTOS_DOCS_STRICT !== '0';

// The paracosm typedoc plugin needs the live paracosm source tree at the
// expected sibling path. When this docs site is built standalone (CI on
// the docs repo, not the monorepo), that path is not present, and typedoc
// fails the whole build before Docusaurus can render any blog or guide
// content. Detect the source presence at config time and skip the plugin
// when it is missing — the API reference for paracosm is still cross-
// linked from the monorepo build, and the standalone docs build keeps
// shipping every other update (blog posts, guides, agentos API).
const paracosmSrcPath = resolve(__dirname, '../paracosm/src');
const paracosmSrcAvailable = existsSync(paracosmSrcPath);

// Use internal Docusaurus routing once pull-docs has synced the Digital Twin guide from
// packages/agentos, and fall back to the public canonical URL if built before that sync lands.
const digitalTwinGuidePulled = existsSync(
  resolve(__dirname, 'docs/features/paracosm-digital-twin.md'),
);
const digitalTwinGuideNavItem = (label: string) =>
  digitalTwinGuidePulled
    ? { label, to: '/features/paracosm-digital-twin' }
    : { label, href: 'https://docs.agentos.sh/features/paracosm-digital-twin' };

async function buildConfig(): Promise<Config> {
  return config();
}

// The cookbook counts on the documentation landing page. docs/index.md writes them as
// {{examples.recipes}} and {{examples.runnableFiles}}. Each time the landing page compiles,
// plugins/landing-counts.js counts the examples page that pull-docs copied in (npm's prebuild and
// prestart run it) and puts the numbers in; a page it cannot count stops the build and says why.
// Its webpack plugin makes the examples page a dependency of the landing page, so a changed
// examples page compiles the landing page again, in a running dev server and past webpack's cache.
const landingCounts = {
  landingPage: resolve(__dirname, 'docs/index.md'),
  examplesPage: resolve(__dirname, 'docs/getting-started/examples.md'),
};

function parseSemverTuple(raw: string): [number, number, number] | null {
  const match = raw.trim().replace(/^v/i, '').match(/^(\d+)\.(\d+)\.(\d+)/);
  if (!match) return null;
  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

function isStrictlyNewer(candidate: string, baseline: string): boolean {
  const a = parseSemverTuple(candidate);
  const b = parseSemverTuple(baseline);
  if (!a || !b) return false;
  if (a[0] !== b[0]) return a[0] > b[0];
  if (a[1] !== b[1]) return a[1] > b[1];
  return a[2] > b[2];
}

function readPublishedNpmVersion(): string | null {
  try {
    const out = execSync('npm view @framers/agentos version', {
      encoding: 'utf8',
      stdio: 'pipe',
      timeout: 4000,
    })
      .trim()
      .replace(/^v/i, '');
    return parseSemverTuple(out) ? out : null;
  } catch {
    return null;
  }
}

function readWorkspaceAgentosVersion(): string | null {
  for (const candidate of [
    resolve(__dirname, '../../packages/agentos/package.json'),
    resolve(__dirname, '../packages/agentos/package.json'),
  ]) {
    try {
      if (!existsSync(candidate)) continue;
      const pkg = JSON.parse(readFileSync(candidate, 'utf8')) as { version?: unknown };
      if (typeof pkg.version === 'string') {
        const cleaned = pkg.version.trim().replace(/^v/i, '');
        if (parseSemverTuple(cleaned)) return cleaned;
      }
    } catch {
      // Continue to next candidate
    }
  }
  return null;
}

function readAgentosVersion(): string | null {
  const npmVersion = readPublishedNpmVersion();
  const workspaceVersion = readWorkspaceAgentosVersion();
  if (npmVersion && workspaceVersion && isStrictlyNewer(workspaceVersion, npmVersion)) {
    return workspaceVersion;
  }
  return npmVersion;
}

const agentosVersion = readAgentosVersion();

const SITE_DESCRIPTION =
  'Docs for AgentOS, the open-source TypeScript runtime for AI agents. Install it, run a first agent, then add memory, guardrails, tools and teams.';

const config = (): Config => ({
  title: 'AgentOS Docs: Build AI Agents in TypeScript',
  tagline: SITE_DESCRIPTION,
  favicon: 'img/favicon.ico',
  url: 'https://docs.agentos.sh',
  baseUrl: '/',
  organizationName: 'framerslab',
  projectName: 'agentos-live-docs',
  customFields: {
    agentosVersion,
  },
  onBrokenLinks: guidesOnly ? 'ignore' : strictDocs ? 'throw' : 'warn',
  clientModules: [
    require.resolve('./src/mermaid-theme.js'),
    require.resolve('./src/mermaid-zoom.js'),
    require.resolve('./src/logo-scroll-to-top.js'),
    require.resolve('./src/scroll-top-on-navigate.js'),
  ],
  trailingSlash: false,

  headTags: [
    {
      tagName: 'link',
      attributes: {
        rel: 'icon',
        type: 'image/png',
        sizes: '32x32',
        href: '/img/favicon-32x32.png',
      },
    },
    {
      tagName: 'link',
      attributes: {
        rel: 'icon',
        type: 'image/png',
        sizes: '16x16',
        href: '/img/favicon-16x16.png',
      },
    },
    {
      tagName: 'link',
      attributes: {
        rel: 'icon',
        type: 'image/svg+xml',
        href: '/img/favicon.svg',
      },
    },
    {
      tagName: 'link',
      attributes: {
        rel: 'apple-touch-icon',
        sizes: '256x256',
        href: '/img/agentos-icon.png',
      },
    },
    {
      tagName: 'meta',
      attributes: {
        name: 'keywords',
        content:
          'AgentOS, AI agent framework, TypeScript AI runtime, multi-agent orchestration, RAG memory, cognitive memory, AI guardrails, premise contradiction guardrail, voice pipeline, LLM providers, agent runtime, AI SDK, open source AI, agent extensions, agent skills, HEXACO personality, graph orchestration, workflow automation, LangGraph alternative, Mastra alternative, Mem0 alternative',
      },
    },
    {
      tagName: 'meta',
      attributes: {
        name: 'robots',
        content: 'index, follow, max-image-preview:large, max-snippet:-1',
      },
    },
    {
      tagName: 'meta',
      attributes: { name: 'googlebot', content: 'index, follow' },
    },
    {
      tagName: 'meta',
      attributes: { name: 'author', content: 'Framers Lab (https://frame.dev)' },
    },
    {
      tagName: 'script',
      attributes: { type: 'application/ld+json' },
      innerHTML: JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: 'AgentOS Documentation',
        url: 'https://docs.agentos.sh',
        description:
          'Official documentation for AgentOS, an open-source TypeScript AI agent runtime.',
        publisher: {
          '@type': 'Organization',
          name: 'Frame',
          url: 'https://frame.dev',
          sameAs: [
            'https://frame.dev',
            'https://github.com/framerslab',
            'https://www.linkedin.com/company/framerslab',
            'https://www.npmjs.com/package/@framers/agentos',
            'https://wilds.ai/discord',
            'https://wilds.ai',
          ],
          knowsAbout: [
            'AI agent framework',
            'TypeScript AI runtime',
            'multi-agent orchestration',
            'cognitive memory',
            'RAG pipeline',
            'LLM providers',
            'AI guardrails',
          ],
        },
        potentialAction: {
          '@type': 'SearchAction',
          target: 'https://docs.agentos.sh/?q={search_term_string}',
          'query-input': 'required name=search_term_string',
        },
      }),
    },
    {
      tagName: 'script',
      attributes: { type: 'application/ld+json' },
      innerHTML: JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        name: 'AgentOS',
        applicationCategory: 'DeveloperApplication',
        operatingSystem: 'Cross-platform',
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
        url: 'https://agentos.sh/en',
        downloadUrl: 'https://www.npmjs.com/package/@framers/agentos',
        codeRepository: 'https://github.com/framerslab/agentos',
      }),
    },
    // Analytics choices. static/consent/consent.js (the same file agentos.sh serves) shows the bar
    // and loads Google Analytics or Microsoft Clarity only after the visitor turns that purpose on.
    // The ids come from the repository variables GA_MEASUREMENT_ID and CLARITY_PROJECT_ID at build
    // time; a purpose whose id is missing is not offered.
    {
      tagName: 'script',
      attributes: {
        src: '/consent/consent.js',
        defer: 'defer',
        'data-policy': 'https://agentos.sh/en/legal/cookies/',
        'data-site': 'docs.agentos.sh',
        ...(process.env.GA_MEASUREMENT_ID ? { 'data-ga': process.env.GA_MEASUREMENT_ID } : {}),
        ...(process.env.CLARITY_PROJECT_ID ? { 'data-clarity': process.env.CLARITY_PROJECT_ID } : {}),
      },
    },
  ],

  i18n: {
    defaultLocale: 'en',
    locales: ['en'],
  },

  markdown: {
    format: 'detect', // Allow CommonMark for TypeDoc-generated files (MDX v3 strict)
    mermaid: true,
    hooks: {
      onBrokenMarkdownLinks: guidesOnly ? 'ignore' : strictDocs ? 'throw' : 'warn',
    },
  },

  themes: [
    '@docusaurus/theme-mermaid',
    ...(!disableLocalSearch
      ? [
          [
            '@easyops-cn/docusaurus-search-local',
            {
              hashed: true,
              language: ['en'],
              indexBlog: false,
              docsRouteBasePath: '/',
              // Generated API/member pages dominate the index and make the
              // build disproportionately expensive for marginal search value.
              ignoreFiles: [/^api\/.+/, /^paracosm\/.+/],
              highlightSearchTermsOnTargetPage: true,
            },
          ],
        ]
      : []),
  ],

  plugins: [
    // Lightweight search manifest for agentos.sh marketing-site DocSearch
    ...(!disableSearchManifest ? ['./plugins/search-manifest.js'] : []),
    // Mark the auto-generated TypeDoc reference trees (/api, /paracosm) as
    // `noindex, follow` at build time. Combined with their removal from the
    // sitemap (see presets.sitemap.ignorePatterns), this moves ~1,970 thin
    // member pages out of Search Console's "Crawled/Discovered — currently
    // not indexed" buckets and into the intentional "Excluded by noindex"
    // state, while the /api and /paracosm landing pages stay indexable.
    './plugins/inject-noindex.js',
    // Makes the examples page a webpack dependency of the documentation landing page, which takes
    // its cookbook counts from it (see landingCounts above).
    [landingCountsPlugin, landingCounts],
    ...(!guidesOnly
      ? [
          [
            'docusaurus-plugin-typedoc',
            {
              entryPoints: ['../../packages/agentos/src/index.ts'],
              tsconfig: '../../packages/agentos/tsconfig.json',
              out: 'docs/api',
              // Avoid pulling in the package README (it contains links that don't
              // resolve inside Docusaurus and duplicates the Guides section).
              readme: 'none',
              categorizeByGroup: false,
              categoryOrder: ['Core', '*'],
              defaultCategory: 'Other',
              sidebar: {
                autoConfiguration: true,
                pretty: true,
              },
              skipErrorChecking: true,
            },
          ],
          ...(paracosmSrcAvailable
            ? [
                [
                  'docusaurus-plugin-typedoc',
                  {
                    id: 'paracosm',
                    entryPoints: [
                      '../../apps/paracosm/src/index.ts',
                      '../../apps/paracosm/src/engine/core/state.ts',
                      '../../apps/paracosm/src/engine/compiler/index.ts',
                      '../../apps/paracosm/src/engine/schema/index.ts',
                      '../../apps/paracosm/src/runtime/swarm/index.ts',
                      '../../apps/paracosm/src/engine/digital-twin/index.ts',
                    ],
                    tsconfig: '../../apps/paracosm/tsconfig.build.json',
                    out: 'docs/paracosm',
                    readme: 'none',
                    sidebar: {
                      autoConfiguration: true,
                      pretty: true,
                    },
                    skipErrorChecking: true,
                  },
                ] as [string, Record<string, unknown>],
              ]
            : []),
        ]
      : []),
    [
      '@docusaurus/plugin-client-redirects',
      {
        redirects: [
          // Legacy SCREAMING_CASE doc paths from before Docusaurus migration
          { from: '/docs/ARCHITECTURE', to: '/architecture/system-architecture' },
          { from: '/docs/AGENT_COMMUNICATION', to: '/features/agent-communication' },
          { from: '/architecture/emergent-agency-system', to: '/features/emergent-capabilities' },
          { from: '/architecture/multi-gmi-implementation-plan', to: '/architecture/system-architecture' },
          { from: '/features/cognitive-memory-guide', to: '/features/cognitive-memory' },
          // Memory section consolidation (10 pages → 5). Old URLs redirect to
          // the merged canonical pages.
          { from: '/features/cognitive-mechanisms', to: '/features/cognitive-memory#mechanism-implementation-reference' },
          { from: '/features/memory-mechanisms', to: '/features/cognitive-memory#mechanism-implementation-reference' },
          { from: '/features/cognitive-memory-mechanisms', to: '/features/cognitive-memory#mechanism-implementation-reference' },
          { from: '/features/cognitive-memory-guide-mechanisms', to: '/features/cognitive-memory#mechanism-implementation-reference' },
          { from: '/features/memory-architecture', to: '/features/memory-system-overview' },
          { from: '/features/memory-architecture-overview', to: '/features/memory-system-overview' },
          { from: '/features/memory-auto-ingest', to: '/features/memory-operations#auto-ingest-pipeline' },
          { from: '/features/memory-tools', to: '/features/memory-operations#agent-memory-tools' },
          { from: '/features/memory-import-export', to: '/features/memory-operations#import-and-export' },
          { from: '/features/memory-scaling', to: '/features/sql-storage#scaling-path-sqlite--postgres--qdrant' },
          // RAG section consolidation (7 pages → 5). Deep Research and
          // Reranker Chain merged into RAG Memory Configuration.
          { from: '/features/deep-research', to: '/features/rag-memory#query-classification' },
          { from: '/features/reranker-chain', to: '/features/rag-memory#reranker-chain' },
          { from: '/features/query-classification', to: '/features/rag-memory#query-classification' },
          { from: '/docs/CLIENT_SIDE_STORAGE', to: '/features/client-side-storage' },
          { from: '/docs/COST_OPTIMIZATION', to: '/features/cost-optimization' },
          { from: '/docs/ECOSYSTEM', to: '/getting-started/ecosystem' },
          { from: '/docs/EVALUATION_FRAMEWORK', to: '/features/evaluation-framework' },
          { from: '/docs/GUARDRAILS_USAGE', to: '/features/guardrails' },
          { from: '/docs/HUMAN_IN_THE_LOOP', to: '/features/human-in-the-loop' },
          { from: '/docs/PLANNING_ENGINE', to: '/features/planning-engine' },
          { from: '/docs/PLATFORM_SUPPORT', to: '/architecture/platform-support' },
          { from: '/docs/RAG_MEMORY_CONFIGURATION', to: '/features/rag-memory' },
          // The self-building page was retired for the self-extension concept page (agentos #100).
          { from: '/docs/RECURSIVE_SELF_BUILDING_AGENTS', to: '/architecture/self-extension' },
          { from: '/features/recursive-self-building', to: '/architecture/self-extension' },
          { from: '/docs/RELEASING', to: '/getting-started/releasing' },
          { from: '/docs/RFC_EXTENSION_STANDARDS', to: '/extensions/extension-standards' },
          { from: '/docs/SQL_STORAGE_QUICKSTART', to: '/features/sql-storage' },
          { from: '/docs/STRUCTURED_OUTPUT', to: '/features/structured-output' },
          // Renamed getting-started/getting-started → getting-started (index.md)
          { from: '/getting-started/getting-started', to: '/getting-started' },
          // Section overviews moved from /<section>/overview to /<section>
          // (index.md). The old URLs are linked from external blog posts,
          // package READMEs, and the marketing site search index, so keep
          // them as redirects rather than 404s.
          { from: '/extensions/overview', to: '/extensions' },
          { from: '/skills/overview', to: '/skills' },
          // Blog consolidation (Track G, 2026-04-30): docs.agentos.sh/blog/*
          // is retired in favor of a single canonical blog at
          // agentos.sh/en/blog/<slug>. Each docs blog URL redirects to its
          // agentos.sh equivalent where the content has been ported, or to
          // the agentos.sh blog index when the post is engineering-only and
          // hasn't been ported yet (those are queued for a follow-up port).
          // Cross-site duplicate slugs (4 posts), agentos.sh canonical:
          { from: '/blog/2025/11/10/announcing-agentos', to: 'https://agentos.sh/en/blog/announcing-agentos' },
          { from: '/blog/2025/11/15/adaptive-vs-emergent', to: 'https://agentos.sh/en/blog/adaptive-vs-emergent' },
          { from: '/blog/2026/02/20/agentos-vs-langgraph-vs-crewai', to: 'https://agentos.sh/en/blog/agentos-vs-langgraph-vs-crewai' },
          { from: '/blog/2026/03/31/cognitive-memory-beyond-rag', to: '/features/cognitive-memory' },
          // Engineering deep dives (13 posts), redirected to agentos.sh blog
          // index until each is ported. The original slugs stay reserved
          // for the eventual port (we'll point each line directly at
          // /en/blog/<slug> once the post lives there).
          { from: '/blog/2026/03/24/building-agentos-deep-dive', to: 'https://agentos.sh/en/blog' },
          { from: '/blog/2026/04/10/cognitive-memory-architecture-deep-dive', to: 'https://agentos.sh/en/blog' },
          { from: '/blog/2026/04/10/memory-archive-rehydration', to: 'https://agentos.sh/en/blog' },
          { from: '/blog/2026/04/13/mars-genesis-vs-mirofish-multi-agent-simulation', to: 'https://agentos.sh/en/blog/inside-mars-genesis-ai-colony-simulation' },
          { from: '/blog/2026/04/24/memory-benchmark-transparency-audit', to: 'https://agentos.sh/en/blog/memory-benchmark-transparency-audit' },
          { from: '/blog/2026/04/26/agentos-ingest-router-executors', to: 'https://agentos.sh/en/blog' },
          { from: '/blog/2026/04/26/longmemeval-m-30-to-57', to: 'https://agentos.sh/en/blog' },
          { from: '/blog/2026/04/26/longmemeval-m-first-published-number', to: 'https://agentos.sh/en/blog' },
          { from: '/blog/2026/04/26/two-negative-results-stage-l-stage-i', to: 'https://agentos.sh/en/blog' },
          { from: '/blog/2026/04/27/longmemeval-s-83-with-semantic-embedder', to: 'https://agentos.sh/en/blog' },
          { from: '/blog/2026/04/28/reader-router-pareto-win', to: 'https://agentos.sh/en/blog' },
          { from: '/blog/2026/04/29/longmemeval-m-57-with-sem-embed', to: 'https://agentos.sh/en/blog' },
          { from: '/blog/2026/04/29/longmemeval-m-70-with-topk5', to: 'https://agentos.sh/en/blog' },
          // Blog index + listing pages.
          { from: '/blog', to: 'https://agentos.sh/en/blog' },
          { from: '/blog/archive', to: 'https://agentos.sh/en/blog' },
          // 404 cleanup (2026-05-29): deleted/consolidated doc paths that
          // Google Search Console reported as "Not found (404)". Every target
          // was verified live (HTTP 200) before adding. Architecture pages
          // that were merged into the system-architecture overview, plus a
          // handful renamed to clearer slugs.
          { from: '/architecture/backend-api', to: '/architecture/system-architecture' },
          { from: '/architecture/chat-server', to: '/architecture/system-architecture' },
          { from: '/architecture/cli-subprocess', to: '/architecture/system-architecture' },
          { from: '/architecture/runtime-status-matrix', to: '/architecture/system-architecture' },
          { from: '/architecture/http-streaming-api', to: '/architecture/streaming-semantics' },
          { from: '/architecture/extension-loading', to: '/extensions/auto-loading' },
          { from: '/architecture/sandbox-security', to: '/features/safety-primitives' },
          { from: '/architecture/skills-engine', to: '/skills' },
          { from: '/architecture/tool-permissions', to: '/architecture/tool-calling-and-loading' },
          { from: '/architecture/tools', to: '/architecture/tool-calling-and-loading' },
          { from: '/extensions/built-in/tip-ingestion', to: '/extensions' },
          { from: '/features/browser-automation', to: '/extensions/built-in/web-browser' },
          { from: '/features/turn-planner', to: '/features/planning-engine' },
          { from: '/features/skills', to: '/skills' },
          // Internal spec accidentally published pre-migration; redirect the
          // stale indexed URL to the public page covering the same material.
          { from: '/superpowers/specs/2026-04-14-skills-vs-tools-vs-extensions-design', to: '/architecture/skills-vs-tools-vs-extensions' },
          { from: '/features/anti-gaslighting', to: '/features/premise-contradiction-guardrail' },
          { from: '/features/anti-gaslighting-guardrail', to: '/features/premise-contradiction-guardrail' },
        ],
        createRedirects(existingPath: string) {
          // Redirect old /docs/ prefixed guide paths to root (docs are now at /),
          // but do not duplicate generated/reference/non-doc routes.
          if (
            existingPath === '/' ||
            existingPath.startsWith('/docs/') ||
            existingPath.startsWith('/api') ||
            existingPath.startsWith('/paracosm') ||
            existingPath.startsWith('/blog') ||
            existingPath.startsWith('/search') ||
            existingPath.startsWith('/404')
          ) {
            return undefined;
          }
          return ['/docs' + existingPath];
        },
      },
    ],
  ],

  presets: [
    [
      'classic',
      {
        docs: {
          routeBasePath: '/',
          sidebarPath: './sidebars.js',
          exclude: guidesOnly ? ['api/**', 'paracosm/**'] : [],
          editUrl: 'https://github.com/framerslab/agentos-live-docs/tree/master/docs/',
          // Counts the examples page when the landing page compiles and puts the counts in place of
          // the landing page's placeholders (see landingCounts above). It runs before Docusaurus's
          // own remark plugins, so a placeholder in a heading reaches the table of contents too.
          beforeDefaultRemarkPlugins: [[remarkCookbookCounts, landingCounts]],
        },
        // Blog plugin disabled: the canonical AgentOS blog is at
        // agentos.sh/en/blog (Track G consolidation, 2026-04-30). Old
        // docs.agentos.sh/blog URLs redirect to the new home via
        // @docusaurus/plugin-client-redirects entries above.
        blog: false,
        theme: {
          customCss: './src/css/custom.css',
        },
        sitemap: {
          // Keep sitemap generation decoupled from git tracking state. Generated
          // TypeDoc pages may exist locally before they are committed, and
          // Docusaurus will otherwise warn when it cannot infer a git date.
          lastmod: null,
          changefreq: 'weekly',
          priority: 0.5,
          ignorePatterns: [
            '/tags/**',
            // 404 + search are always-empty / always-stale — they crowd the
            // sitemap without helping Google rank anything.
            '/404',
            '/search',
            '/search/**',
            // Auto-generated TypeDoc reference: ~1,970 thin member pages
            // (interfaces, classes, functions, type-aliases, variables, enums,
            // and the re-exported `z`/zod namespace tree). At ~93% of the
            // route table they made the site read as low-value and Google
            // declined to index them ("Discovered/Crawled — currently not
            // indexed"). Kept out of the sitemap so crawl budget lands on the
            // authored guides, and noindexed at build time by
            // plugins/inject-noindex.js so the already-discovered ones
            // reclassify cleanly. These globs do NOT match the bare `/api` and
            // `/paracosm` landing routes, so those stay in the sitemap as the
            // indexable hubs. (Paracosm also ships its own site at
            // paracosm.agentos.sh, so the copies here are partly cross-site
            // duplicates.)
            '/api/**',
            '/paracosm/**',
            // Docusaurus auto-generated category index pages are thin link
            // lists, not content — they were surfacing as Soft 404 /
            // crawled-not-indexed. Reachable via the sidebar; excluded here.
            '/category/**',
          ],
          filename: 'sitemap.xml',
        },
      } satisfies Preset.Options,
    ],
  ],

  themeConfig: {
    image: 'img/og-image-v2.png',
    metadata: [{ name: 'description', content: SITE_DESCRIPTION }],
    navbar: {
      title: 'Docs',
      logo: {
        alt: 'AgentOS',
        src: 'img/logo-light.svg',
        srcDark: 'img/logo-dark.svg',
        href: '/',
        height: '40px',
      },
      items: [
        {
          type: 'dropdown',
          label: 'Guides',
          position: 'left',
          to: '/getting-started',
          items: [
            { label: 'Getting Started', to: '/getting-started' },
            { label: 'High-Level API', to: '/getting-started/high-level-api' },
            { label: 'Examples Cookbook', to: '/getting-started/examples' },
            { label: 'Persistent Personas (SOUL.md)', to: '/features/personas' },
            { label: 'Anti-Gaslighting Guardrail', to: '/features/premise-contradiction-guardrail' },
            { label: 'Memory System', to: '/features/cognitive-memory' },
            { label: 'HEXACO Personality', to: '/features/hexaco-personality' },
            { label: 'Adaptive Prompt Intelligence', to: '/features/adaptive-prompt-intelligence' },
            { label: 'RAG & Vector Storage', to: '/features/rag-memory' },
            { label: 'Vector Scaling', to: '/features/sql-storage' },
            { label: 'Text Processing & Search', to: '/text' },
            { label: 'Guardrails Overview', to: '/features/guardrails' },
            { label: 'GUARDS.md Standard', to: '/guards' },
            { label: 'Human-in-the-Loop (HITL)', to: '/features/human-in-the-loop' },
            { label: 'PII Redaction & PHI Scrubbing', to: '/features/pii-redaction' },
            { label: 'Voice Pipeline', to: '/features/voice-pipeline' },
            { label: 'Agency API', to: '/features/agency-api' },
            { label: 'Emergent Capabilities', to: '/features/emergent-capabilities' },
            { label: 'Extensions', to: '/extensions' },
            { label: 'Skills', to: '/skills' },
            { label: 'System Architecture', to: '/architecture/system-architecture' },
            { label: 'GMIs', to: '/architecture/gmi' },
            { label: 'GMI vs agent: the study', to: '/benchmarks/gmi-vs-agent' },
            { label: 'Tool Calling', to: '/architecture/tool-calling-and-loading' },
            { label: 'Capability Discovery', to: '/features/capability-discovery' },
            { label: 'All Guides & Docs', type: 'docSidebar', sidebarId: 'guideSidebar' },
          ],
        },
        {
          type: 'dropdown',
          label: 'GMIs',
          position: 'left',
          to: '/architecture/gmi',
          className: 'navbar-collapse-lg',
          items: [
            { label: 'What a GMI is', to: '/architecture/gmi' },
            { label: 'Persistent Personas (SOUL.md)', to: '/features/personas' },
            { label: 'Anti-Gaslighting Guardrail', to: '/features/premise-contradiction-guardrail' },
            { label: 'Benchmarks Overview', to: '/benchmarks' },
            { label: 'Anti-Gaslighting Benchmarks', to: '/benchmarks/anti-gaslighting' },
            { label: 'Persona Continuity & Sizing', to: '/benchmarks/personas' },
            { label: 'Memory Benchmarks (LongMemEval)', to: '/benchmarks/memory' },
            { label: 'GMI vs agent: the study', to: '/benchmarks/gmi-vs-agent' },
          ],
        },
        {
          type: 'dropdown',
          label: 'Guardrails',
          position: 'left',
          to: '/features/premise-contradiction-guardrail',
          items: [
            { label: 'Premise Contradiction Guardrail', to: '/features/premise-contradiction-guardrail' },
            { label: 'GUARDS.md Standard', to: '/guards' },
            { label: 'Streaming PII & Secret Redaction', to: '/features/pii-redaction' },
            { label: 'Guardrails Overview', to: '/features/guardrails' },
            { label: 'Guardrails Architecture', to: '/features/guardrails-architecture' },
            { label: 'Citation Verification', to: '/features/citation-verification' },
          ],
        },
        {
          type: 'dropdown',
          label: 'Paracosm',
          position: 'left',
          to: '/features/paracosm',
          className: 'navbar-collapse-lg',
          items: [
            { label: 'Paracosm Overview', to: '/features/paracosm' },
            digitalTwinGuideNavItem('Digital Twin API Guide'),
            ...(!guidesOnly
              ? [
                  { label: 'TypeScript SDK API Reference', to: '/paracosm/paracosm' },
                  { label: 'Digital Twin SDK Symbols', to: '/paracosm/paracosm/digital-twin' },
                ]
              : []),
            { label: 'HTTP & Platform API Docs', href: 'https://paracosm.agentos.sh/docs' },
            { label: 'Paracosm Landing & Live Simulator', href: 'https://paracosm.agentos.sh/' },
          ],
        },
        {
          to: '/benchmarks',
          label: 'Benchmarks',
          position: 'left' as const,
        },
        ...(!guidesOnly
          ? [
              {
                to: '/api/',
                position: 'left' as const,
                label: 'API',
              },
            ]
          : []),
        {
          type: 'dropdown',
          label: 'More',
          position: 'right',
          className: 'navbar-collapse-md',
          items: [
            { href: 'https://agentos.sh/en', label: 'AgentOS.sh' },
            ...(!guidesOnly
              ? [
                  {
                    href: 'https://agentos.sh/en/blog',
                    label: 'Blog',
                  },
                ]
              : []),
            { href: 'https://agentos.sh/en/contact', label: 'Contact' },
            { href: 'https://wilds.ai/discord', label: 'Discord' },
          ],
        },
        {
          href: 'https://github.com/framerslab/agentos',
          label: 'GitHub',
          position: 'right' as const,
          className: 'header-github-link',
          'aria-label': 'GitHub repository',
        },
      ],
    },
    footer: {
      style: 'light',
      logo: {
        alt: 'Frame.dev',
        src: 'img/frame-logo.svg',
        href: 'https://frame.dev',
        height: '36px',
      },
      links: [
        {
          title: 'Docs',
          items: [
            { label: 'Getting Started', to: '/getting-started' },
            { label: 'Examples', to: '/getting-started/examples' },
            { label: 'Architecture', to: '/architecture/system-architecture' },
            { label: 'Feature Guides', to: '/getting-started/documentation-index' },
            { label: 'Paracosm Guide', to: '/features/paracosm' },
            digitalTwinGuideNavItem('Digital Twin API Guide'),
            ...(!guidesOnly
              ? [
                  { label: 'API Reference', to: '/api/' },
                  { label: 'Paracosm API', to: '/paracosm/' },
                ]
              : []),
          ],
        },
        {
          title: 'Ecosystem',
          items: [
            { label: 'Frame.dev', href: 'https://frame.dev' },
            { label: 'AgentOS', href: 'https://agentos.sh/en' },
            { label: 'Wilds.ai', href: 'https://wilds.ai' },
            { label: 'Wunderland CLI', href: 'https://wunderland.sh' },
          ],
        },
        {
          title: 'Community',
          items: [
            { label: 'GitHub', href: 'https://github.com/framerslab/agentos' },
            { label: 'Discord', href: 'https://wilds.ai/discord' },
            { label: 'Twitter', href: 'https://x.com/rabbitholewun' },
            { label: 'LinkedIn', href: 'https://www.linkedin.com/company/framerslab' },
            { label: 'npm', href: 'https://www.npmjs.com/package/@framers/agentos' },
            { label: 'Sponsor', href: 'https://agentos.sh/about#partners' },
          ],
        },
        {
          title: 'Legal',
          items: [
            { label: 'Privacy Policy', href: 'https://agentos.sh/en/legal/privacy' },
            { label: 'Terms of Service', href: 'https://agentos.sh/en/legal/terms' },
            { label: 'Security', href: 'https://agentos.sh/en/legal/security' },
            { label: 'Cookies', href: 'https://agentos.sh/en/legal/cookies' },
            {
              html: '<button type="button" class="footer__link-item footer__choices" data-analytics-choices>Analytics choices</button>',
            },
          ],
        },
      ],
      copyright: `Copyright \u00A9 ${new Date().getFullYear()} <a href="https://frame.dev" target="_blank" rel="noopener noreferrer">Framers Lab, Inc.</a>. Open source under Apache-2.0.`,
    },
    prism: {
      theme: twilightLightTheme,
      darkTheme: twilightDarkTheme,
      // Keep 'bash' before 'shell-session' (prismjs dependency order); json/ts/python/yaml/sql are bundled.
      additionalLanguages: [
        'bash',
        'json5',
        'diff',
        'toml',
        'shell-session',
      ],
    },
    colorMode: {
      defaultMode: 'dark',
      respectPrefersColorScheme: false,
    },
    mermaid: {
      // base + themeVariables lets us drive Mermaid colors from brand tokens.
      // src/mermaid-theme.js (clientModule) post-processes rendered SVGs to
      // swap brand hex values for var(--mer-*) so the diagrams follow the
      // Docusaurus color-mode toggle without forcing a re-render.
      theme: { light: 'base', dark: 'base' },
      options: {
        themeVariables: {
          primaryColor: '#eef2ff',
          primaryTextColor: '#3730a3',
          primaryBorderColor: '#6366f1',
          secondaryColor: '#f1f5f9',
          secondaryTextColor: '#475569',
          secondaryBorderColor: '#94a3b8',
          tertiaryColor: '#f8fafc',
          lineColor: '#94a3b8',
          textColor: '#1e293b',
          mainBkg: '#ffffff',
          fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
          fontSize: '13px',
        },
      },
    },
  } satisfies Preset.ThemeConfig,
});

export default buildConfig;
