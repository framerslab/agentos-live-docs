/**
 * Brand-aware theming for Mermaid diagrams.
 *
 * Mermaid bakes themeVariables hex values directly into the rendered SVG's
 * inline style attributes and direct fill/stroke attributes. To make them
 * follow the Docusaurus color-mode toggle without forcing a re-render, we
 * walk every rendered Mermaid SVG once and rewrite specific brand hex
 * values to var(--mer-*) references. The vars themselves are defined in
 * src/css/custom.css and flip between light and dark values via
 * [data-theme='dark']. Color-mode toggle then repaints the diagram via CSS
 * alone — no Mermaid re-render needed.
 *
 * Loaded as a Docusaurus clientModule. Idempotent: each SVG is patched
 * once (gated by the `data-mer-patched` attribute).
 *
 * @module mermaid-theme
 */

if (typeof window !== 'undefined') {
  /**
   * Light-mode hex → CSS var name. Mermaid emits these exact values when
   * configured with the themeVariables in docusaurus.config.ts. If a hex
   * isn't in the map, it passes through unchanged.
   */
  const FILL_MAP = {
    '#ffffff': '--mer-bg',
    '#eef2ff': '--mer-primary-fill',
    '#3730a3': '--mer-primary-text',
    '#6366f1': '--mer-primary-border',
    '#f1f5f9': '--mer-secondary-fill',
    '#475569': '--mer-secondary-text',
    '#94a3b8': '--mer-line',
    '#f8fafc': '--mer-tertiary',
    '#1e293b': '--mer-text',
    '#cffafe': '--mer-input-fill',
    '#0891b2': '--mer-input-border',
    '#0e7490': '--mer-input-text',
    '#fef3c7': '--mer-data-fill',
    '#f59e0b': '--mer-data-border',
    '#92400e': '--mer-data-text',
    '#dcfce7': '--mer-output-fill',
    '#10b981': '--mer-output-border',
    '#047857': '--mer-output-text',
    '#fee2e2': '--mer-warning-fill',
    '#f43f5e': '--mer-warning-border',
    '#9f1239': '--mer-warning-text',
    '#f3e8ff': '--mer-external-fill',
    '#8b5cf6': '--mer-external-border',
    '#5b21b6': '--mer-external-text',
    // Hardcoded accent colors emitted by `classDef` directives in older
    // diagrams. Map to existing brand vars so dark mode flips them.
    '#0041ff': '--mer-primary-border', // accent class — bright blue
    '#c9a227': '--mer-data-border',     // gold accent
    '#00f5ff': '--mer-input-border',    // cyan accent
    // Mermaid 11 base-theme defaults that aren't covered by themeVariables.
    // Mermaid computes these internally from primaryTextColor / textColor
    // and emits them in the inline <style> block for cluster labels,
    // arrowhead paths, and error text. Without these mappings the
    // patcher leaves them as near-black, which is invisible in dark mode.
    '#070503': '--mer-text',            // cluster-label text/span, error text
    '#0b0b0b': '--mer-line',            // arrowheadPath fill
  };

  const SHAPE_TAGS = new Set(['rect', 'polygon', 'circle', 'ellipse', 'path']);

  function isNonMarkerShape(el) {
    if (!el || !el.tagName) return false;
    const tag = el.tagName.toLowerCase();
    if (!SHAPE_TAGS.has(tag)) return false;
    return !(typeof el.closest === 'function' && el.closest('marker'));
  }

  const HEX_RE = new RegExp(
    Object.keys(FILL_MAP)
      .map((h) => h.replace('#', '\\#'))
      .join('|'),
    'gi',
  );

  function rewriteHex(str, skipDarkSlateFill = false) {
    return str.replace(HEX_RE, (m) => {
      const key = m.toLowerCase();
      if (skipDarkSlateFill && key === '#1e293b') return m;
      const varName = FILL_MAP[key];
      return varName ? `var(${varName})` : m;
    });
  }

  function rewriteInlineStyle(style, isShape) {
    if (!isShape) return rewriteHex(style, false);
    return style
      .split(';')
      .map((decl) => {
        const colonIdx = decl.indexOf(':');
        if (colonIdx === -1) return decl;
        const prop = decl.slice(0, colonIdx).trim().toLowerCase();
        const val = decl.slice(colonIdx + 1);
        return `${decl.slice(0, colonIdx)}:${rewriteHex(val, prop === 'fill')}`;
      })
      .join(';');
  }

  function isShapeCssSelector(selector) {
    const s = selector.toLowerCase();
    if (/\b(?:marker|arrowhead|arrowmarkerpath)\b/.test(s)) return false;
    return (
      />\s*\*/.test(s) ||
      /\b(?:rect|polygon|circle|ellipse|path|label-container)\b/.test(s)
    );
  }

  function rewriteStyleSheet(css) {
    return css.replace(/([^{}]+)\{([^{}]*)\}/g, (full, selector, body) => {
      if (!isShapeCssSelector(selector)) {
        return `${selector}{${rewriteHex(body, false)}}`;
      }
      const nextBody = body
        .split(';')
        .map((decl) => {
          const colonIdx = decl.indexOf(':');
          if (colonIdx === -1) return rewriteHex(decl, false);
          const prop = decl.slice(0, colonIdx).trim().toLowerCase();
          const val = decl.slice(colonIdx + 1);
          return `${decl.slice(0, colonIdx)}:${rewriteHex(val, prop === 'fill')}`;
        })
        .join(';');
      return `${selector}{${nextBody}}`;
    });
  }

  function patchSvgs() {
    const svgs = document.querySelectorAll(
      '.docusaurus-mermaid-container svg, svg[id^="mermaid-"]:not(#mermaid-zoom-modal svg)',
    );
    svgs.forEach((svg) => {
      if (svg.closest('#mermaid-zoom-modal')) return;
      // Gate attribute-level rewrites per-SVG. These walk the element tree
      // once and only need to run once per SVG (attrs don't change after
      // Mermaid finishes mounting).
      if (!svg.hasAttribute('data-mer-attr-patched')) {
        svg.setAttribute('data-mer-attr-patched', '1');
        // Keep the legacy attribute too so any external code or tests that
        // look for `data-mer-patched` continue to work.
        svg.setAttribute('data-mer-patched', '1');
        svg.querySelectorAll('[style]').forEach((el) => {
          const style = el.getAttribute('style');
          if (!style) return;
          const next = rewriteInlineStyle(style, isNonMarkerShape(el));
          if (next !== style) el.setAttribute('style', next);
        });
        svg.querySelectorAll('[fill], [stroke]').forEach((el) => {
          const shape = isNonMarkerShape(el);
          ['fill', 'stroke'].forEach((attr) => {
            const v = el.getAttribute(attr);
            if (!v) return;
            const key = v.toLowerCase();
            if (shape && attr === 'fill' && key === '#1e293b') return;
            const varName = FILL_MAP[key];
            if (varName) el.setAttribute(attr, `var(${varName})`);
          });
        });
      }
      // Gate inner <style> rewrites PER-ELEMENT, not per-SVG. Mermaid 11
      // mounts the root <svg> first and injects the inline <style> block
      // afterwards on the next animation frame. Marking the SVG as patched
      // on first visit caused the style block to be skipped permanently
      // for whichever SVGs were observed in that early window, leaving
      // their hex colors un-swapped and the diagram unreadable in dark
      // mode. Per-style gating lets the MutationObserver pick up the
      // late-injected style block on a subsequent tick.
      svg.querySelectorAll('style:not([data-mer-style-patched])').forEach((styleEl) => {
        styleEl.setAttribute('data-mer-style-patched', '1');
        const css = styleEl.textContent;
        if (!css) return;
        const next = rewriteStyleSheet(css);
        if (next !== css) styleEl.textContent = next;
      });
    });
  }

  let patchScheduled = false;
  function schedulePatch() {
    if (patchScheduled) return;
    patchScheduled = true;
    requestAnimationFrame(() => {
      patchScheduled = false;
      patchSvgs();
    });
  }

  if (document.readyState !== 'loading') {
    schedulePatch();
  } else {
    document.addEventListener('DOMContentLoaded', schedulePatch);
  }

  const observer = new MutationObserver(schedulePatch);
  observer.observe(document.body, { childList: true, subtree: true });
}
