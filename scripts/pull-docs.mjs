#!/usr/bin/env node

/**
 * pull-docs.mjs — Prebuild script that copies markdown from source packages
 * into the Docusaurus docs/ tree, injecting frontmatter and rewriting links.
 *
 * Run: node scripts/pull-docs.mjs
 * Auto-runs via `npm run prebuild` before `npm run build`.
 */

import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, rmSync } from 'node:fs';
import { resolve, dirname, posix } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { rewriteMarkdownLinks } from './pull-docs-links.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const DOCS_OUT = resolve(ROOT, 'docs');

const MONO_ROOT = resolve(ROOT, '../..');
const EXTENSIONS_GITHUB_REPO = 'https://github.com/framerslab/agentos-extensions';
const require = createRequire(import.meta.url);
const {
  publicationManifest,
  buildFilenameRewriteMap,
  resolvePublicationSourcePath,
} = require('../../../packages/agentos/docs/publication-manifest.cjs');

// ── Link rewrite rules ──────────────────────────────────────────────

/** Map old filename references to new Docusaurus paths */
const linkRewrites = {
  // Guides a published page links to that the manifest does not publish yet go to their GitHub page, so the
  // build does not stop on an unresolved link. They sit before the manifest's map: once a guide is published,
  // its own entry replaces the fallback.
  'TAG_SUGGESTIONS.md': 'https://github.com/framerslab/agentos/blob/master/docs/features/TAG_SUGGESTIONS.md',
  'GUARDS.md': '/guards',
  ...buildFilenameRewriteMap(),
  'NESTJS_ARCHITECTURE.md': '/architecture/backend-api',
  'MULTI_GMI_IMPLEMENTATION_PLAN.md': '/architecture/multi-gmi-implementation-plan',
  'MIGRATION_TO_STORAGE_ADAPTER.md': '/features/sql-storage',
  'sandbox-security.md': '/architecture/sandbox-security',
  'cli-subprocess.md': '/architecture/cli-subprocess',
  'tool-permissions.md': '/architecture/tool-permissions',
  'extension-loading.md': '/architecture/extension-loading',
  'skills-engine.md': '/architecture/skills-engine',
};

/** Rewrite curated registry folder links -> docs pages */
const curatedLinkRewrites = Object.fromEntries(
  publicationManifest
    .filter((entry) => entry.sourcePath?.includes('packages/agentos-extensions/registry/curated/'))
    .map((entry) => {
      const curatedDir = entry.sourcePath
        .replace('packages/agentos-extensions/registry/curated/', '')
        .replace(/\/README\.md$/, '');
      return [
        `./registry/curated/${curatedDir}`,
        `/${entry.dest.replace(/\.md$/, '')}`,
      ];
    }),
);

/** Exact-path rewrites that don't fit the filename-only table. */
const exactLinkRewrites = {
  './api/index.html': '/api/',
  './docs/api/index.html': '/api/',
  './security-pipeline.md': '/features/human-in-the-loop',
  '../../GUARDS.md': '/guards',
  // The extensions README and auto-loading guide link this registry file from the repository root. The site does
  // not serve it, so the link goes to its GitHub page.
  './registry/published-elsewhere.json': `${EXTENSIONS_GITHUB_REPO}/blob/master/registry/published-elsewhere.json`,
  '../src/core/tools/ITool.ts': '/api/interfaces/ITool',
  '../src/extensions/ExtensionManager.ts': '/api/classes/ExtensionManager',
  '../../src/core/tools/ITool.ts': '/api/interfaces/ITool',
  '../../src/extensions/ExtensionManager.ts': '/api/classes/ExtensionManager',
};

/** The public repository each source tree is published from, for links to files outside the docs. */
const SOURCE_REPOS = [
  ['packages/agentos-extensions/', 'https://github.com/framerslab/agentos-extensions/blob/master/'],
  ['packages/agentos/', 'https://github.com/framerslab/agentos/blob/master/'],
];

function sourceRepoFor(sourcePath) {
  for (const [prefix, blobBase] of SOURCE_REPOS) {
    if (String(sourcePath || '').startsWith(prefix)) {
      const dir = posix.dirname(sourcePath.slice(prefix.length));
      return { blobBase, dir: dir === '.' ? '' : dir };
    }
  }
  return null;
}

// ── Helpers ──────────────────────────────────────────────────────────

function ensureDir(filePath) {
  mkdirSync(dirname(filePath), { recursive: true });
}

function parseYamlScalar(raw) {
  const trimmed = raw.trim();
  if (trimmed.startsWith('"') && trimmed.endsWith('"') && trimmed.length >= 2) {
    try {
      return JSON.parse(trimmed);
    } catch {
      return trimmed.slice(1, -1).replace(/\\"/g, '"').replace(/\\\\/g, '\\');
    }
  }
  if (trimmed.startsWith("'") && trimmed.endsWith("'") && trimmed.length >= 2) {
    return trimmed.slice(1, -1).replace(/''/g, "'");
  }
  return trimmed;
}

/**
 * High-impression routes whose canonical markdown lives in packages/agentos.
 * Applying SEO title and description overrides during pull-docs sync keeps
 * left-rail sidebar labels concise while upgrading <title> and meta
 * description on docs.agentos.sh without hand-editing generated files.
 */
const SEO_ROUTE_OVERRIDES = {
  'getting-started/index.md': {
    title: 'Getting Started with AgentOS: TypeScript AI Agent Quickstart',
    sidebarLabel: 'Getting Started Guide',
    description:
      'Install @framers/agentos and run a TypeScript AI agent in minutes, from one-line generateText() calls to stateful GMI sessions, tools, and multi-agent teams.',
  },
  'text/index.md': {
    title: 'Text Processing, BM25, Hybrid Search & Reranking in TypeScript',
    sidebarLabel: 'Text Processing & Search',
    description:
      'Tokenizers, stop words, stemmers, BM25 lexical search, Reciprocal Rank Fusion (RRF) hybrid retrieval, semantic chunking, and cross-encoder reranking in AgentOS.',
  },
  'architecture/system-architecture.md': {
    title: 'AgentOS System Architecture: GMI Engine, Memory, RAG & Guardrails',
    sidebarLabel: 'System Architecture',
    description:
      'Seven-layer TypeScript AI agent runtime architecture covering high-level APIs, GMI cognitive state, Ebbinghaus memory, GraphRAG, streaming guardrails, and voice.',
  },
  'architecture/tool-calling-and-loading.md': {
    title: 'AI Agent Tool Calling, JSON Schema Validation & Lazy Tool Loading',
    sidebarLabel: 'Tool Calling & Lazy Loading',
    description:
      'Register TypeScript tools with JSON Schema or Zod validation, parallel execution, permission tiers, capability discovery, and on-demand lazy tool loading in AgentOS.',
  },
};

function injectFrontmatter(content, title, position, sourceType = null, dest = null) {
  // Extract existing frontmatter if present (yaml block between --- fences)
  const fmMatch = content.match(/^---\n([\s\S]*?)\n---\n*/);
  const existing = fmMatch ? fmMatch[1] : '';
  const routeSeo = dest ? SEO_ROUTE_OVERRIDES[dest] : undefined;

  let resolvedTitle = routeSeo?.title ?? title;
  let preservedSidebarLabelLine = routeSeo?.sidebarLabel
    ? `sidebar_label: ${JSON.stringify(routeSeo.sidebarLabel)}`
    : null;
  if (sourceType === 'live-doc' && existing) {
    const titleMatch = existing.match(/^title:[ \t]*(.+)$/m);
    if (titleMatch) {
      resolvedTitle = parseYamlScalar(titleMatch[1]);
    }
    const sidebarLabelMatch = existing.match(/^sidebar_label:[ \t]*(.+)$/m);
    if (sidebarLabelMatch) {
      const cleanLabel = parseYamlScalar(sidebarLabelMatch[1]);
      preservedSidebarLabelLine = `sidebar_label: ${JSON.stringify(cleanLabel)}`;
    }
  }

  // Preserve SEO-relevant frontmatter fields the canonical doc set carries:
  // description (meta-description for search engines + Docusaurus social cards),
  // keywords (meta-keywords array), image (social-card preview image), tags
  // (Docusaurus blog/doc tag system). Fields are passed through verbatim.
  const seoFieldNames = ['description', 'keywords', 'image', 'tags'];
  const preservedSeoLines = [];
  for (const fieldName of seoFieldNames) {
    if (fieldName === 'description' && routeSeo?.description) {
      preservedSeoLines.push(`description: ${JSON.stringify(routeSeo.description)}`);
      continue;
    }
    // Match key followed by `:` and the rest of that line plus any continuation
    // lines (indented or array bullets) until the next top-level key. The
    // negative lookahead at the end stops at a sibling key like `title:` or
    // the end of the frontmatter block.
    const re = new RegExp(`^${fieldName}:[^\n]*(?:\n[ \t-][^\n]*)*`, 'm');
    const match = existing.match(re);
    if (match) {
      preservedSeoLines.push(match[0]);
    }
  }

  // Strip existing frontmatter from the body
  const stripped = content.replace(/^---[\s\S]*?---\n*/, '');

  // Strip leading h1 if it matches the title (Docusaurus uses frontmatter title)
  const withoutH1 = stripped.replace(/^#\s+.*\n+/, '');

  // Pin the guide sidebar to every published guide page so the left nav
  // rail always renders — even when the page is marked `sidebar: false`
  // in publication-manifest.cjs (i.e. excluded from sidebars.js). Without
  // this, Docusaurus renders unlisted pages full-width with no sidebar at
  // all, which breaks layout consistency across the site.
  const frontmatterBody = [
    `title: ${JSON.stringify(resolvedTitle)}`,
    ...(preservedSidebarLabelLine ? [preservedSidebarLabelLine] : []),
    `sidebar_position: ${position}`,
    `displayed_sidebar: guideSidebar`,
    ...preservedSeoLines,
  ].join('\n');

  return `---\n${frontmatterBody}\n---\n\n${withoutH1}`;
}

function stripBadgeHtml(content) {
  // Remove GitHub badge HTML that renders poorly in Docusaurus
  return content
    .replace(/<p align="center">[\s\S]*?<\/p>/g, '')
    .replace(/\[!\[npm\]\(https:\/\/img\.shields\.io[^\]]*\)\]\([^)]*\)/g, '')
    .replace(/\[!\[GitHub\]\(https:\/\/img\.shields\.io[^\]]*\)\]\([^)]*\)/g, '');
}

function processMarkdown(content, title, position, sourceRepo = null, sourceType = null, dest = null) {
  let result = content;
  result = stripBadgeHtml(result);
  result = rewriteMarkdownLinks(result, { linkRewrites, exactLinkRewrites, curatedLinkRewrites, sourceRepo });
  result = injectFrontmatter(result, title, position, sourceType, dest);
  return result;
}

// ── Main ─────────────────────────────────────────────────────────────

let copied = 0;
let skipped = 0;
const checkMode = process.argv.includes('--check');
const errors = [];
const managedDestinations = new Set(publicationManifest.map((entry) => entry.dest));
const unmanagedRootExclusions = new Set(['api', 'paracosm']);

function syncManagedFile(destPath, content) {
  if (!checkMode) {
    ensureDir(destPath);
    writeFileSync(destPath, content);
    return;
  }

  const current = existsSync(destPath) ? readFileSync(destPath, 'utf8') : null;
  if (current !== content) {
    errors.push(`out-of-date: ${destPath}`);
  }
}

// Helper: when a manifest source can't be resolved (e.g. it lives in a
// repo outside the agentos-live-docs CI checkout), DROP the destination
// instead of writing a placeholder page. The previous behaviour wrote a
// stub that pointed at the monorepo — public docs must not link there.
// If a manifest entry can't resolve, the right fix is to either vendor
// the file under apps/agentos-live-docs/vendored-docs/ or remove the
// manifest entry, not to ship a placeholder.
function writeStub(destPath, title, position, srcHint) {
  if (existsSync(destPath)) {
    rmSync(destPath, { force: true });
  }
  console.warn(`  DROPPED (source not resolvable in this build): ${srcHint}`);
  skipped++;
}

function* walkDocs(dir, prefix = '') {
  if (!existsSync(dir)) return;

  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const absolute = resolve(dir, entry.name);
    const relative = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      yield* walkDocs(absolute, relative);
      continue;
    }

    if (entry.isFile()) yield relative;
  }
}

function removeUnmanagedDocs() {
  for (const relativePath of walkDocs(DOCS_OUT)) {
    if (!relativePath.endsWith('.md')) continue;
    if (relativePath === 'index.md') continue;

    const rootDir = relativePath.split('/')[0];
    if (unmanagedRootExclusions.has(rootDir)) continue;
    if (managedDestinations.has(relativePath)) continue;

    const absolutePath = resolve(DOCS_OUT, relativePath);
    if (checkMode) {
      errors.push(`orphaned: ${absolutePath}`);
    } else {
      rmSync(absolutePath, { force: true });
    }
  }
}

for (const { sourcePath, dest, title, position, sourceType } of publicationManifest) {
  const destPath = resolve(DOCS_OUT, dest);
  const resolved = resolvePublicationSourcePath(MONO_ROOT, { sourcePath, sourceType });

  if (!resolved) {
    if (sourceType === 'generated-stub') {
      const curatedDir = sourcePath
        .replace('packages/agentos-extensions/registry/curated/', '')
        .replace(/\/README\.md$/, '');
      syncManagedFile(
        destPath,
        `---
title: "${title}"
sidebar_position: ${position}
---

# ${title}

This extension has no README to publish. Its source is in [agentos-extensions](https://github.com/framerslab/agentos-extensions/tree/master/registry/curated/${curatedDir}).
`,
      );
      console.warn(`  STUB (no README): ${curatedDir}`);
      skipped++;
      continue;
    }

    writeStub(destPath, title, position, sourcePath);
    continue;
  }

  let content = readFileSync(resolved, 'utf8');
  if (sourcePath.includes('packages/agentos-extensions/registry/curated/')) {
    const curatedDir = sourcePath
      .replace('packages/agentos-extensions/registry/curated/', '')
      .replace(/\/README\.md$/, '');
    content = content.replace(/\[([^\]]+)\]\(\.\/examples\/?\)/g, (_match, label) => {
      const url = `${EXTENSIONS_GITHUB_REPO}/tree/master/registry/curated/${curatedDir}/examples`;
      return `[${label}](${url})`;
    });
  }

  syncManagedFile(destPath, processMarkdown(content, title, position, sourceRepoFor(sourcePath), sourceType, dest));
  copied++;
}

removeUnmanagedDocs();

// 6. Create api/index.md stub (TypeDoc overwrites it during build, but we
//    need a placeholder so sidebars.js doesn't break on dev/pre-build).
const apiIndexPath = resolve(DOCS_OUT, 'api/index.md');
if (!existsSync(apiIndexPath)) {
  syncManagedFile(
    apiIndexPath,
    `---
title: "API Reference"
sidebar_position: 1
---

# API Reference

Auto-generated TypeDoc API reference for the \`@framers/agentos\` package.

> **Note:** The full API reference is generated during the build step via
> [docusaurus-plugin-typedoc](https://www.npmjs.com/package/docusaurus-plugin-typedoc).
> If you are viewing a local development build, run \`npm run build\` to generate
> the complete API docs.
`,
  );
  console.log('  Created api/index.md stub');
}

if (checkMode && errors.length > 0) {
  for (const error of errors) console.error(error);
  process.exitCode = 1;
}

console.log(`\npull-docs: ${copied} files copied, ${skipped} skipped/stubbed`);
