/**
 * sidebar-active-scroll.js — keep the active sidebar item visible inside
 * `.theme-doc-sidebar-container` on initial load, client-side navigation, and
 * post-collapse height transitions, and collapse open categories when
 * navigating back to a root doc item (such as `Overview`).
 */

let lastRouteSyncAt = 0;
let transitionListenerBound = false;

/**
 * Docusaurus's `autoCollapseCategories: true` only collapses an open category
 * when another sibling category opens. Navigating from an open category (such
 * as `Getting Started`) to a root doc link (such as `Overview`) leaves the
 * previous category expanded unless cleared explicitly on route change.
 */
function collapseCategoriesWhenRootDocActive() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  const rootMenu = document.querySelector('.theme-doc-sidebar-menu');
  if (!(rootMenu instanceof HTMLElement)) return;

  const rootDocActive = rootMenu.querySelector(
    ':scope > .theme-doc-sidebar-item-link > .menu__link--active',
  );
  if (!(rootDocActive instanceof HTMLElement)) return;

  const anyActiveCategory = rootMenu.querySelector(
    '.theme-doc-sidebar-item-category .menu__link--active',
  );
  if (anyActiveCategory) return;

  const expandedCategories = rootMenu.querySelectorAll(
    ':scope > .theme-doc-sidebar-item-category:not(.menu__list-item--collapsed)',
  );

  for (const cat of expandedCategories) {
    if (!(cat instanceof HTMLElement)) continue;
    const toggleBtn = cat.querySelector(
      ':scope > .menu__list-item-collapsible > .menu__caret[aria-expanded="true"], :scope > .menu__link--sublist-caret[aria-expanded="true"]',
    );
    if (toggleBtn instanceof HTMLElement) {
      toggleBtn.click();
    }
  }
}

function scrollActiveSidebarItemIntoView() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.innerWidth < 997) return;

  const menu = document.querySelector('.theme-doc-sidebar-container .menu');
  if (!(menu instanceof HTMLElement)) return;

  // Prefer the active leaf doc link; fall back to the active category header.
  const activeLeaf = menu.querySelector(
    '.theme-doc-sidebar-menu .menu__link--active:not(.menu__link--sublist)',
  );
  const activeTarget =
    activeLeaf instanceof HTMLElement
      ? activeLeaf
      : menu.querySelector('.theme-doc-sidebar-menu .menu__link--active');

  if (!(activeTarget instanceof HTMLElement)) return;

  const menuRect = menu.getBoundingClientRect();
  const itemRect = activeTarget.getBoundingClientRect();
  if (menuRect.height <= 0) return;

  const topComfort = menuRect.top + 56;
  const bottomComfort = menuRect.bottom - 72;

  if (itemRect.top >= topComfort && itemRect.bottom <= bottomComfort) {
    return;
  }

  const offsetWithinMenu = itemRect.top - menuRect.top + menu.scrollTop;
  const desiredScrollTop = Math.max(0, offsetWithinMenu - menuRect.height * 0.32);
  menu.scrollTo({ top: desiredScrollTop, behavior: 'auto' });
}

function bindSidebarTransitionListener() {
  if (transitionListenerBound || typeof document === 'undefined') return;
  transitionListenerBound = true;

  document.addEventListener('transitionend', (event) => {
    if (event.propertyName !== 'height') return;
    if (Date.now() - lastRouteSyncAt > 900) return;
    const target = event.target;
    if (!(target instanceof Element)) return;
    if (!target.closest('.theme-doc-sidebar-container .menu')) return;
    requestAnimationFrame(scrollActiveSidebarItemIntoView);
  });
}

function scheduleActiveSidebarScroll({ collapseOnRootDoc = false } = {}) {
  if (typeof window === 'undefined') return;
  bindSidebarTransitionListener();
  lastRouteSyncAt = Date.now();

  requestAnimationFrame(() => {
    if (collapseOnRootDoc) {
      collapseCategoriesWhenRootDocActive();
    }
    requestAnimationFrame(scrollActiveSidebarItemIntoView);
  });
  setTimeout(scrollActiveSidebarItemIntoView, 120);
  setTimeout(scrollActiveSidebarItemIntoView, 280);
}

if (typeof window !== 'undefined') {
  if (document.readyState === 'complete' || document.readyState === 'interactive') {
    scheduleActiveSidebarScroll({ collapseOnRootDoc: true });
  } else {
    window.addEventListener(
      'DOMContentLoaded',
      () => scheduleActiveSidebarScroll({ collapseOnRootDoc: true }),
      { once: true },
    );
  }
}

export function onRouteDidUpdate({ location, previousLocation }) {
  if (typeof window === 'undefined') return;
  if (previousLocation && location.pathname === previousLocation.pathname) return;
  scheduleActiveSidebarScroll({ collapseOnRootDoc: true });
}
