import React from 'react'
import ThemedImage from '@theme/ThemedImage'
import useBaseUrl from '@docusaurus/useBaseUrl'

/**
 * Auto-themed image renderer for diagram and benchmark SVGs.
 *
 * Docusaurus's MDX static-asset transform rewrites markdown image paths
 * (`![alt](/img/diagrams/foo.svg)` or `![alt](/img/evals/bar.svg)`) at build
 * time into either:
 *   1. `/assets/images/<name>-<hash>.svg` (files above webpack's inline threshold),
 *   2. `data:image/svg+xml;base64,...` or `data:image/svg+xml;utf8,...` (files
 *      below webpack's inline threshold, carrying `data-diagram-id="<folder>/<name>"`
 *      on the root `<svg>` tag), or
 *   3. `/img/<folder>/<name>.svg` (explicit JSX `<img>` tags).
 *
 * `resolveThemedSvg()` recognizes all three forms deterministically on both
 * Node SSR and client hydration, then routes registered diagrams and benchmark
 * charts through Docusaurus `<ThemedImage>` targeting `/img/<folder>/<name>.svg`
 * (light) and `/img/<folder>/<name>-dark.svg` (dark) copied verbatim from `static/`.
 */

const DIRECT_SVG_PATTERN = /^\/img\/(diagrams|evals)\/([^./]+)\.svg$/
const HASHED_ASSET_PATTERN = /\/assets\/images\/([a-z0-9-]+)-[0-9a-f]{8,64}\.svg$/i
const WEBPACK_ASSET_SVG = /\/assets\/images\/[^/]+\.svg$/
const INLINE_SVG_PREFIX = 'data:image/svg+xml'
const DATA_ID_RE = /data-diagram-id=["'](diagrams|evals)\/([a-z0-9-]+)["']/i

const THEMED_DIAGRAMS = new Set<string>([
  'rag-memory-pipeline',
  'agent-graph-topology',
  'soul-files-anatomy',
  'citation-verification-flow',
  'hyde-retrieval-flow',
  'multimodal-rag-fanout',
  'document-ingestion-pipeline',
  'adaptive-intelligence',
  'agent-communication-bus',
  'cognitive-memory-architecture',
  'emergent-capabilities-forge-loop',
  'gmi-architecture',
  'hexaco-encoding-weights',
  'hexaco-propagation',
  'hexaco-radar',
  'human-in-the-loop',
  'memory-architecture-layers',
  'memory-system-overview',
  'paracosm-divergence',
  'paracosm-turn-flow',
  'paracosm-world-model-split',
  'planning-engine',
  'system-architecture',
  'system-architecture-layers',
])

const THEMED_EVALS = new Set<string>([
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
])

function normalizeDiagramName(raw: string): string {
  return raw.replace(/-dark$/i, '')
}

function decodeDataSvgHeader(src: string): string {
  const commaIdx = src.indexOf(',')
  if (commaIdx === -1) return ''
  const meta = src.slice(0, commaIdx).toLowerCase()
  const payload = src.slice(commaIdx + 1)
  if (meta.includes(';base64')) {
    // Decode a multiple-of-4 prefix (~1200 chars = 900 UTF-8 bytes) where `<svg data-diagram-id="...">` lives.
    const cap = Math.min(payload.length, 1200)
    const prefix = payload.slice(0, cap - (cap % 4))
    try {
      if (typeof Buffer !== 'undefined') {
        return Buffer.from(prefix, 'base64').toString('utf8')
      }
      if (typeof atob === 'function') {
        return atob(prefix)
      }
    } catch {
      return ''
    }
    return ''
  }
  // Find the closing `>` (raw or `%3E`/`%3e`) of the opening `<svg ...>` tag,
  // and trim any trailing incomplete `%` or `%X` escape so decodeURIComponent never throws.
  const closeTagMatch = payload.match(/^[\s\S]*?(?:%3[Ee]|>)/)
  const rawPrefix = (
    closeTagMatch && closeTagMatch[0].length <= 4096
      ? closeTagMatch[0]
      : payload.slice(0, 1600)
  ).replace(/%[0-9a-fA-F]?$/, '')
  try {
    return decodeURIComponent(rawPrefix)
  } catch {
    try {
      return decodeURIComponent(rawPrefix.replace(/%(?![0-9a-fA-F]{2})/g, '%25'))
    } catch {
      return rawPrefix
    }
  }
}

function resolveThemedSvg(
  src: string | undefined,
): { folder: 'diagrams' | 'evals'; name: string } | null {
  if (typeof src !== 'string') return null

  const direct = src.match(DIRECT_SVG_PATTERN)
  if (direct) {
    const folder = direct[1] as 'diagrams' | 'evals'
    const name = normalizeDiagramName(direct[2])
    const set = folder === 'diagrams' ? THEMED_DIAGRAMS : THEMED_EVALS
    return set.has(name) ? { folder, name } : null
  }

  const hashed = src.match(HASHED_ASSET_PATTERN)
  if (hashed) {
    const candidate = normalizeDiagramName(hashed[1])
    if (THEMED_DIAGRAMS.has(candidate)) return { folder: 'diagrams', name: candidate }
    if (THEMED_EVALS.has(candidate)) return { folder: 'evals', name: candidate }
    return null
  }

  if (src.startsWith(INLINE_SVG_PREFIX)) {
    const header = decodeDataSvgHeader(src)
    const idMatch = header.match(DATA_ID_RE)
    if (idMatch) {
      const folder = idMatch[1].toLowerCase() as 'diagrams' | 'evals'
      const name = normalizeDiagramName(idMatch[2])
      const set = folder === 'diagrams' ? THEMED_DIAGRAMS : THEMED_EVALS
      return set.has(name) ? { folder, name } : null
    }
  }

  return null
}

function isDiagramSrc(src: string | undefined, isThemed: boolean): boolean {
  if (isThemed) return true
  if (typeof src !== 'string') return false
  if (/^\/img\/(diagrams|evals)\/[^/]+\.svg$/.test(src)) return true
  if (WEBPACK_ASSET_SVG.test(src)) return true
  if (src.startsWith(INLINE_SVG_PREFIX)) return true
  return false
}

type Props = React.ImgHTMLAttributes<HTMLImageElement>

function safeImgStyle(style: React.CSSProperties | undefined): React.CSSProperties | undefined {
  if (!style) return style
  if (!('display' in style)) return style
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { display, ...rest } = style
  return rest
}

export default function DiagramImg(props: Props) {
  const { src, alt, title, className, style, ...rest } = props

  const resolved = resolveThemedSvg(typeof src === 'string' ? src : undefined)
  const folder = resolved ? resolved.folder : null
  const name = resolved ? resolved.name : null
  const isThemed = resolved != null

  // Always call useBaseUrl unconditionally so hook order stays identical across renders.
  const lightUrl = useBaseUrl(`/img/${folder ?? 'diagrams'}/${name ?? '__noop'}.svg`)
  const darkUrl = useBaseUrl(`/img/${folder ?? 'diagrams'}/${name ?? '__noop'}-dark.svg`)

  if (process.env.NODE_ENV !== 'production' && (alt == null || alt === '')) {
    // eslint-disable-next-line no-console
    console.warn(
      `[DiagramImg] missing alt text for ${src ?? '(unknown src)'}; add descriptive alt in the MDX source.`,
    )
  }

  const mergedClassName = ['docDiagram', className].filter(Boolean).join(' ')

  const inner = isThemed ? (
    <ThemedImage
      {...rest}
      style={safeImgStyle(style)}
      alt={alt ?? ''}
      title={title}
      sources={{ light: lightUrl, dark: darkUrl }}
      className={mergedClassName}
    />
  ) : (
    // eslint-disable-next-line jsx-a11y/alt-text
    <img {...rest} style={style} src={src} alt={alt} title={title} className={className} />
  )

  if (!isDiagramSrc(typeof src === 'string' ? src : undefined, isThemed)) {
    return inner
  }

  return (
    <span
      className="mer-zoom-wrap"
      data-themed-diagram={isThemed ? 'true' : undefined}
      data-light-src={isThemed ? lightUrl : undefined}
      data-dark-src={isThemed ? darkUrl : undefined}
      role="button"
      tabIndex={0}
      aria-label={alt ? `Expand diagram: ${alt}` : 'Expand diagram'}
    >
      {inner}
      <span className="mer-zoom-badge" aria-hidden="true">
        ⊕ Click to expand
      </span>
    </span>
  )
}
