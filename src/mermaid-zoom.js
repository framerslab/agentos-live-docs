/**
 * Global click-to-zoom viewer for diagrams in Docusaurus.
 *
 * Catches:
 * - Inline Mermaid SVGs rendered by @docusaurus/theme-mermaid
 * - <img> tags pointing at /img/diagrams/*.svg or /img/evals/*.svg (hand-crafted SVGs)
 *
 * Features:
 * - Click any diagram to open full-screen modal
 * - Default zoom: 100%
 * - +/- zoom controls (10% steps, range 50%-400%)
 * - Mouse wheel zoom
 * - Pan with click-drag
 * - Reset button returns to 100%
 * - Close: X button, Escape key, click backdrop
 *
 * Loaded as a Docusaurus clientModule.
 *
 * @module mermaid-zoom
 */

if (typeof window !== 'undefined') {
  let modal = null;
  let lastClickedImg = null;
  let lastZoomWrap = null;
  let lastOpenerEl = null;
  let currentZoom = 100;
  let panX = 0;
  let panY = 0;
  let isPanning = false;
  let panStartX = 0;
  let panStartY = 0;

  const MIN_ZOOM = 50;
  const MAX_ZOOM = 400;
  const DEFAULT_ZOOM = 100;
  const ZOOM_STEP = 10;

  function getModal() {
    if (modal) return modal;

    /* ---- Backdrop ---- */
    modal = document.createElement('div');
    modal.id = 'mermaid-zoom-modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', 'Expanded diagram viewer');
    Object.assign(modal.style, {
      position: 'fixed', inset: '0', zIndex: '99999',
      background: 'rgba(0, 0, 0, 0.92)', backdropFilter: 'blur(8px)',
      display: 'none', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center',
    });

    /* ---- Toolbar ---- */
    const toolbar = document.createElement('div');
    Object.assign(toolbar.style, {
      display: 'flex', alignItems: 'center', gap: '0.5rem',
      padding: '0.5rem 1rem', background: 'rgba(255,255,255,0.08)',
      borderRadius: '8px', marginBottom: '0.75rem', userSelect: 'none',
    });

    const btnStyle = {
      background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.2)',
      borderRadius: '6px', padding: '0.4rem 0.75rem', cursor: 'pointer',
      color: '#fff', fontSize: '0.85rem', fontWeight: '600',
      transition: 'background 0.15s',
    };

    const zoomOut = document.createElement('button');
    zoomOut.textContent = '−';
    zoomOut.title = 'Zoom out';
    Object.assign(zoomOut.style, btnStyle);
    zoomOut.addEventListener('click', () => setZoom(currentZoom - ZOOM_STEP));
    zoomOut.addEventListener('mouseenter', () => zoomOut.style.background = 'rgba(255,255,255,0.2)');
    zoomOut.addEventListener('mouseleave', () => zoomOut.style.background = 'rgba(255,255,255,0.1)');

    const zoomLabel = document.createElement('span');
    zoomLabel.id = 'mermaid-zoom-label';
    Object.assign(zoomLabel.style, {
      color: '#fff', fontSize: '0.8rem', minWidth: '3.5rem',
      textAlign: 'center', fontFamily: 'monospace',
    });
    zoomLabel.textContent = '100%';

    const zoomIn = document.createElement('button');
    zoomIn.textContent = '+';
    zoomIn.title = 'Zoom in';
    Object.assign(zoomIn.style, btnStyle);
    zoomIn.addEventListener('click', () => setZoom(currentZoom + ZOOM_STEP));
    zoomIn.addEventListener('mouseenter', () => zoomIn.style.background = 'rgba(255,255,255,0.2)');
    zoomIn.addEventListener('mouseleave', () => zoomIn.style.background = 'rgba(255,255,255,0.1)');

    const resetBtn = document.createElement('button');
    resetBtn.textContent = 'Reset';
    resetBtn.title = 'Reset to 100%';
    Object.assign(resetBtn.style, { ...btnStyle, marginLeft: '0.25rem' });
    resetBtn.addEventListener('click', () => { setZoom(DEFAULT_ZOOM); panX = 0; panY = 0; applyTransform(); });
    resetBtn.addEventListener('mouseenter', () => resetBtn.style.background = 'rgba(255,255,255,0.2)');
    resetBtn.addEventListener('mouseleave', () => resetBtn.style.background = 'rgba(255,255,255,0.1)');

    const sep = document.createElement('span');
    Object.assign(sep.style, { width: '1px', height: '1.2rem', background: 'rgba(255,255,255,0.2)', margin: '0 0.25rem' });

    const closeBtn = document.createElement('button');
    closeBtn.id = 'mermaid-zoom-close';
    closeBtn.textContent = '✕ Close';
    closeBtn.title = 'Close (Escape)';
    Object.assign(closeBtn.style, { ...btnStyle, marginLeft: '0.5rem' });
    closeBtn.addEventListener('click', () => hideModal());
    closeBtn.addEventListener('mouseenter', () => closeBtn.style.background = 'rgba(255,255,255,0.2)');
    closeBtn.addEventListener('mouseleave', () => closeBtn.style.background = 'rgba(255,255,255,0.1)');

    toolbar.append(zoomOut, zoomLabel, zoomIn, resetBtn, sep.cloneNode(), closeBtn);

    /* ---- SVG container ---- */
    /* Background follows Docusaurus' data-theme (applied in showModal via
     * applyThemeToModal). We also set color-scheme so inlined SVGs that use
     * @media (prefers-color-scheme) inside their own <style> blocks resolve
     * against this property rather than the OS preference. The combination
     * keeps modal background and SVG render mode aligned even when the OS
     * scheme and the Docusaurus toggle disagree. */
    const container = document.createElement('div');
    container.id = 'mermaid-zoom-container';
    Object.assign(container.style, {
      overflow: 'hidden', borderRadius: '12px',
      maxWidth: '95vw', maxHeight: 'calc(90vh - 4rem)',
      width: '100%', cursor: 'grab', position: 'relative',
      touchAction: 'none',
    });

    const svgWrap = document.createElement('div');
    svgWrap.id = 'mermaid-zoom-svg-wrap';
    Object.assign(svgWrap.style, {
      transformOrigin: '0 0', transition: 'transform 0.1s ease-out',
      padding: '2rem',
    });
    container.appendChild(svgWrap);

    /* Pan handlers (mouse + single-finger touch) */
    container.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return;
      isPanning = true;
      panStartX = e.clientX - panX;
      panStartY = e.clientY - panY;
      container.style.cursor = 'grabbing';
      e.preventDefault();
    });
    window.addEventListener('mousemove', (e) => {
      if (!isPanning) return;
      panX = e.clientX - panStartX;
      panY = e.clientY - panStartY;
      applyTransform();
    });
    window.addEventListener('mouseup', () => {
      if (isPanning) {
        isPanning = false;
        container.style.cursor = 'grab';
      }
    });
    container.addEventListener('touchstart', (e) => {
      if (e.touches.length !== 1) return;
      isPanning = true;
      panStartX = e.touches[0].clientX - panX;
      panStartY = e.touches[0].clientY - panY;
    }, { passive: true });
    container.addEventListener('touchmove', (e) => {
      if (!isPanning || e.touches.length !== 1) return;
      panX = e.touches[0].clientX - panStartX;
      panY = e.touches[0].clientY - panStartY;
      applyTransform();
      e.preventDefault();
    }, { passive: false });
    container.addEventListener('touchend', () => {
      isPanning = false;
    });
    container.addEventListener('touchcancel', () => {
      isPanning = false;
    });

    /* Mouse wheel zoom */
    container.addEventListener('wheel', (e) => {
      e.preventDefault();
      const delta = e.deltaY > 0 ? -ZOOM_STEP : ZOOM_STEP;
      setZoom(currentZoom + delta);
    }, { passive: false });

    modal.append(toolbar, container);
    document.body.appendChild(modal);

    /* Click backdrop to close */
    modal.addEventListener('click', (e) => {
      if (e.target === modal) hideModal();
    });

    return modal;
  }

  function applyTransform() {
    const wrap = document.getElementById('mermaid-zoom-svg-wrap');
    if (wrap) {
      const scale = currentZoom / 100;
      wrap.style.transform = `translate(${panX}px, ${panY}px) scale(${scale})`;
    }
  }

  function setZoom(value) {
    currentZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, value));
    const label = document.getElementById('mermaid-zoom-label');
    if (label) label.textContent = currentZoom + '%';
    applyTransform();
  }

  function resolveActiveImgForTheme(imgNode, zoomWrap, isDark) {
    const wrap = zoomWrap || (imgNode && typeof imgNode.closest === 'function' ? imgNode.closest('.mer-zoom-wrap') : null);
    if (!wrap) return imgNode;
    const imgs = Array.from(wrap.querySelectorAll('img'));
    if (imgs.length === 0) return imgNode;
    if (imgs.length === 1) return imgs[0];
    const visible = imgs.find((el) => window.getComputedStyle(el).display !== 'none');
    if (visible) return visible;
    const byTheme = imgs.find((el) => {
      const cls = el.className || '';
      const srcAttr = el.getAttribute('src') || '';
      return isDark
        ? /dark/i.test(cls) || /-dark\.svg/i.test(srcAttr)
        : (/light/i.test(cls) || !/-dark\.svg/i.test(srcAttr)) && !/dark/i.test(cls);
    });
    return byTheme || imgs[0];
  }

  function deriveThemedFallbackSrc(rawSrc, isDark) {
    if (!rawSrc || typeof rawSrc !== 'string') return rawSrc;
    const m = rawSrc.match(/^(.*\/img\/(?:diagrams|evals)\/[^/?#]+?)(-dark)?(\.svg(?:[?#].*)?)$/i);
    if (!m) return rawSrc;
    return `${m[1]}${isDark ? '-dark' : ''}${m[3]}`;
  }

  function resolveDiagramSrcForTheme(imgNode, zoomWrap, isDark) {
    if (zoomWrap && zoomWrap.dataset) {
      const datasetSrc = isDark ? zoomWrap.dataset.darkSrc : zoomWrap.dataset.lightSrc;
      if (datasetSrc) return datasetSrc;
    }
    const nextNode = resolveActiveImgForTheme(imgNode, zoomWrap, isDark);
    const candidateSrc =
      (nextNode && (nextNode.getAttribute('src') || nextNode.currentSrc || nextNode.src)) || '';
    return deriveThemedFallbackSrc(candidateSrc, isDark);
  }

  /* Apply Docusaurus theme to the modal container + svgWrap so the modal
   * background matches the page UI and any zoomed <ThemedImage> swaps to the
   * active theme sibling if data-theme changes while the modal is open. */
  function applyThemeToModal() {
    const container = document.getElementById('mermaid-zoom-container');
    const svgWrap = document.getElementById('mermaid-zoom-svg-wrap');
    if (!container) return;
    const dsTheme = document.documentElement.getAttribute('data-theme') || 'light';
    const isDark = dsTheme === 'dark';
    container.style.background = isDark ? '#0f172a' : '#ffffff';
    container.style.colorScheme = isDark ? 'dark' : 'light';
    if (svgWrap) {
      svgWrap.style.colorScheme = isDark ? 'dark' : 'light';
      const zoomImg = svgWrap.querySelector('img');
      if (zoomImg && (lastZoomWrap || lastClickedImg)) {
        const nextSrc = resolveDiagramSrcForTheme(lastClickedImg, lastZoomWrap, isDark);
        if (nextSrc && zoomImg.getAttribute('src') !== nextSrc) {
          zoomImg.setAttribute('src', nextSrc);
        }
        const nextNode = resolveActiveImgForTheme(lastClickedImg, lastZoomWrap, isDark);
        if (nextNode) lastClickedImg = nextNode;
      }
    }
  }

  function showModal(node) {
    if (!node) return;
    const m = getModal();
    const wrap = document.getElementById('mermaid-zoom-svg-wrap');

    /* Reset state */
    currentZoom = DEFAULT_ZOOM;
    panX = 0;
    panY = 0;

    /* Clear any prior content (svg or img) */
    while (wrap.firstChild) wrap.removeChild(wrap.firstChild);

    const isWrapNode = node.classList && node.classList.contains('mer-zoom-wrap');
    const zoomWrap = isWrapNode
      ? node
      : typeof node.closest === 'function'
        ? node.closest('.mer-zoom-wrap')
        : null;
    const targetNode = isWrapNode ? (node.querySelector('img') || node.querySelector('svg')) : node;
    if (!targetNode) return;

    /* For <img> sources, render a clean <img> element pointing at the active
     * theme variant (<name>.svg in light mode, <name>-dark.svg in dark mode)
     * rather than fetching and inlining raw <svg> into document.body (where
     * global Docusaurus/Infima classes like .badge, .panel, .section, .table
     * collide with SVG stylesheet classes). */
    if (targetNode.tagName === 'IMG') {
      const dsTheme = document.documentElement.getAttribute('data-theme') || 'light';
      const isDark = dsTheme === 'dark';
      const activeNode = resolveActiveImgForTheme(targetNode, zoomWrap, isDark) || targetNode;
      lastZoomWrap = zoomWrap;
      lastClickedImg = activeNode;
      const activeSrc =
        resolveDiagramSrcForTheme(activeNode, zoomWrap, isDark) ||
        activeNode.currentSrc ||
        activeNode.getAttribute('src') ||
        activeNode.src;
      const imgEl = document.createElement('img');
      imgEl.setAttribute('src', activeSrc);
      imgEl.alt = activeNode.alt || targetNode.alt || '';
      Object.assign(imgEl.style, {
        maxWidth: '100%',
        maxHeight: 'calc(90vh - 8rem)',
        width: 'auto',
        height: 'auto',
        objectFit: 'contain',
        display: 'block',
        borderRadius: '8px',
        margin: '0 auto',
        pointerEvents: 'none',
      });
      imgEl.draggable = false;
      wrap.appendChild(imgEl);
    } else {
      /* Mermaid SVG already lives in the document — clone it as before. */
      lastZoomWrap = null;
      lastClickedImg = null;
      const clone = targetNode.cloneNode(true);
      clone.style.width = '100%';
      clone.style.height = 'auto';
      clone.style.display = 'block';
      clone.removeAttribute('width');
      clone.removeAttribute('height');
      clone.style.borderRadius = '0';
      clone.style.margin = '0';
      clone.style.pointerEvents = 'none';
      wrap.appendChild(clone);
    }

    /* Match modal background + color-scheme to Docusaurus theme. */
    applyThemeToModal();

    /* Update label */
    const label = document.getElementById('mermaid-zoom-label');
    if (label) label.textContent = DEFAULT_ZOOM + '%';

    applyTransform();
    const activeEl = document.activeElement;
    if (activeEl && (!m.contains(activeEl))) {
      lastOpenerEl = activeEl;
    }
    m.style.display = 'flex';
    document.body.style.overflow = 'hidden';
    const closeControl = document.getElementById('mermaid-zoom-close');
    if (closeControl && typeof closeControl.focus === 'function') {
      closeControl.focus();
    }
  }

  function hideModal() {
    lastClickedImg = null;
    lastZoomWrap = null;
    if (modal) {
      modal.style.display = 'none';
      document.body.style.overflow = '';
      isPanning = false;
    }
    const opener = lastOpenerEl;
    lastOpenerEl = null;
    if (opener && typeof opener.focus === 'function' && document.contains(opener)) {
      opener.focus();
    }
  }

  /* Keyboard shortcuts: Enter/Space opens focused .mer-zoom-wrap; Escape closes; Tab stays inside modal; +/-/0 zoom */
  document.addEventListener('keydown', (e) => {
    const isModalOpen = Boolean(modal && modal.style.display !== 'none');
    if (!isModalOpen && (e.key === 'Enter' || e.key === ' ')) {
      const target = e.target;
      if (target && typeof target.closest === 'function' && !target.closest('a, button')) {
        const zoomWrap = target.closest('.mer-zoom-wrap');
        if (zoomWrap) {
          e.preventDefault();
          e.stopPropagation();
          showModal(zoomWrap);
          return;
        }
      }
    }
    if (isModalOpen && e.key === 'Tab') {
      const focusable = Array.from(modal.querySelectorAll('button'));
      if (focusable.length > 0) {
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && (document.activeElement === first || !modal.contains(document.activeElement))) {
          e.preventDefault();
          last.focus();
          return;
        }
        if (!e.shiftKey && (document.activeElement === last || !modal.contains(document.activeElement))) {
          e.preventDefault();
          first.focus();
          return;
        }
      }
    }
    if (e.key === 'Escape' && isModalOpen) {
      hideModal();
      return;
    }
    if (!isModalOpen) return;
    if (e.key === '+' || e.key === '=') setZoom(currentZoom + ZOOM_STEP);
    if (e.key === '-' || e.key === '_') setZoom(currentZoom - ZOOM_STEP);
    if (e.key === '0') { setZoom(DEFAULT_ZOOM); panX = 0; panY = 0; applyTransform(); }
  });

  /* Delegated click on any mermaid SVG, .mer-zoom-wrap, or hero diagram <img> */
  document.addEventListener('click', (e) => {
    if (e.target.closest('a')) return;

    const svg = e.target.closest('.docusaurus-mermaid-container svg, [class*="mermaid"] svg');
    if (svg && !svg.closest('#mermaid-zoom-modal')) {
      e.preventDefault();
      e.stopPropagation();
      showModal(svg);
      return;
    }

    const zoomWrap = e.target.closest('.mer-zoom-wrap');
    if (zoomWrap) {
      e.preventDefault();
      e.stopPropagation();
      showModal(zoomWrap);
      return;
    }

    /* Hand-crafted hero diagrams outside DiagramImg (e.g. direct JSX <img>). */
    const img = e.target.closest(
      'img[src*="/img/diagrams/"], ' +
      'img[src*="/img/evals/"], ' +
      'img[src^="data:image/svg+xml"], ' +
      'img[src*="/assets/images/"][src$=".svg"]'
    );
    if (img && !img.closest('#mermaid-zoom-modal')) {
      e.preventDefault();
      e.stopPropagation();
      showModal(img);
      return;
    }
  });

  /* Cursor + hover styles for both diagram surfaces, plus the modal background */
  const style = document.createElement('style');
  style.textContent = `
    .docusaurus-mermaid-container svg,
    [class*="mermaid"] svg,
    img[src*="/img/diagrams/"],
    img[src*="/img/evals/"],
    img[src^="data:image/svg+xml"],
    img[src*="/assets/images/"][src$=".svg"] {
      cursor: zoom-in;
      transition: opacity 0.15s ease, box-shadow 0.15s ease;
      border-radius: 8px;
    }
    .docusaurus-mermaid-container svg:hover,
    [class*="mermaid"] svg:hover,
    img[src*="/img/diagrams/"]:hover,
    img[src*="/img/evals/"]:hover,
    img[src^="data:image/svg+xml"]:hover,
    img[src*="/assets/images/"][src$=".svg"]:hover {
      opacity: 0.92;
      box-shadow: 0 0 0 2px var(--ifm-color-primary-light, #6366f1);
    }

    /* Zoom-hint wrapper. The script wraps every diagram img/svg in this
     * container on init so we can render a persistent corner badge that
     * says the image is interactive. The badge is pointer-events: none
     * so clicks fall through to the delegated zoom handler. */
    .mer-zoom-wrap {
      position: relative;
      display: inline-block;
      max-width: 100%;
      line-height: 0;
      cursor: zoom-in;
    }
    .mer-zoom-wrap:focus-visible {
      outline: 2px solid var(--ifm-color-primary-light, #6366f1);
      outline-offset: 2px;
      border-radius: 8px;
    }
    .mer-zoom-wrap > svg,
    .mer-zoom-wrap:not([data-themed-diagram="true"]) > img {
      display: block;
    }
    .mer-zoom-wrap > img,
    .mer-zoom-wrap > svg {
      max-width: 100%;
      height: auto;
    }
    [data-theme='dark'] .mer-zoom-wrap[data-themed-diagram="true"] > img:not([src$="-dark.svg"]),
    [data-theme='light'] .mer-zoom-wrap[data-themed-diagram="true"] > img[src$="-dark.svg"] {
      display: none !important;
    }
    [data-theme='dark'] .mer-zoom-wrap[data-themed-diagram="true"] > img[src$="-dark.svg"],
    [data-theme='light'] .mer-zoom-wrap[data-themed-diagram="true"] > img:not([src$="-dark.svg"]) {
      display: block;
    }
    .mer-zoom-badge {
      position: absolute;
      bottom: 10px;
      right: 10px;
      display: inline-flex;
      align-items: center;
      gap: 0.35rem;
      padding: 0.3rem 0.55rem;
      font-size: 11px;
      font-weight: 600;
      line-height: 1;
      color: #ffffff;
      background: rgba(15, 23, 42, 0.78);
      backdrop-filter: blur(4px);
      border-radius: 6px;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.18);
      pointer-events: none;
      user-select: none;
      letter-spacing: 0.02em;
      opacity: 0;
      transition: opacity 0.15s ease, transform 0.15s ease;
    }
    .mer-zoom-wrap:hover .mer-zoom-badge,
    .mer-zoom-wrap:focus-visible .mer-zoom-badge {
      opacity: 1;
      transform: scale(1.04);
    }
    [data-theme='light'] .mer-zoom-badge {
      background: rgba(99, 102, 241, 0.92);
    }

    /* Mermaid containers get the same hint via ::after pseudo. The container
     * already has position: relative from Docusaurus theme styles. */
    .docusaurus-mermaid-container[data-mer-zoom-hint] {
      position: relative;
    }
    .docusaurus-mermaid-container[data-mer-zoom-hint]::after {
      content: '⊕ Click to expand';
      position: absolute;
      bottom: 10px;
      right: 10px;
      padding: 0.3rem 0.55rem;
      font-size: 11px;
      font-weight: 600;
      line-height: 1;
      color: #ffffff;
      background: rgba(15, 23, 42, 0.78);
      backdrop-filter: blur(4px);
      border-radius: 6px;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.18);
      pointer-events: none;
      user-select: none;
      letter-spacing: 0.02em;
      opacity: 0;
      transition: opacity 0.15s ease, transform 0.15s ease;
    }
    .docusaurus-mermaid-container[data-mer-zoom-hint]:hover::after {
      opacity: 1;
      transform: scale(1.04);
    }
    [data-theme='light'] .docusaurus-mermaid-container[data-mer-zoom-hint]::after {
      background: rgba(99, 102, 241, 0.92);
    }
    @media (max-width: 768px) {
      .mer-zoom-badge,
      .docusaurus-mermaid-container[data-mer-zoom-hint]::after {
        display: none !important;
      }
    }

    /* Modal canvas background: fallback only. The actual background is set
     * via JS in applyThemeToModal() based on Docusaurus' data-theme so the
     * modal matches the page UI regardless of OS prefers-color-scheme. */
    #mermaid-zoom-container {
      background: #ffffff;
    }
    [data-theme='dark'] #mermaid-zoom-container {
      background: #0f172a;
    }
  `;
  document.head.appendChild(style);

  /* Mermaid containers: add a corner badge via class flip so the existing
   * container layout stays intact. The CSS adds the badge with ::after.
   *
   * Diagram <img> tags are NOT wrapped here anymore. Imperatively inserting
   * a parent <span> around React-owned <img> nodes caused React reconciliation
   * to throw `Failed to execute 'removeChild' on 'Node'` on subsequent
   * renders (route change, theme toggle, hydration) — surfacing as React
   * errors #418 and #423 in the prod console. The wrap + badge now ship
   * from inside the React-owned DiagramImg component
   * (`src/components/DiagramImg/index.tsx`), so the tree stays consistent
   * with React's vDOM. */
  function tagMermaidContainers() {
    document.querySelectorAll('.docusaurus-mermaid-container:not([data-mer-zoom-hint])').forEach((c) => {
      c.dataset.merZoomHint = '1';
    });
  }

  if (document.readyState !== 'loading') {
    tagMermaidContainers();
  } else {
    document.addEventListener('DOMContentLoaded', tagMermaidContainers);
  }
  const themeObserver = new MutationObserver(() => {
    if (modal) applyThemeToModal();
  });
  if (typeof document !== 'undefined' && document.documentElement) {
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });
  }

  /* Mermaid SVGs render client-side after page mount, so re-scan when
   * the DOM changes. Attribute-only mutation — never reparents nodes. */
  const wrapObserver = new MutationObserver(() => tagMermaidContainers());
  if (typeof document !== 'undefined' && document.body) {
    wrapObserver.observe(document.body, { childList: true, subtree: true });
  } else {
    document.addEventListener('DOMContentLoaded', () => {
      wrapObserver.observe(document.body, { childList: true, subtree: true });
    });
  }
}
