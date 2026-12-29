/**
 * sidebar-active-scroll.js — keep the active sidebar item visible inside
 * `.theme-doc-sidebar-container` on initial load and client-side navigation.
 *
 * Without this helper, landing directly on a category further down the
 * navigation tree leaves the active category and active link scrolled below
 * the sidebar fold while top categories fill the visible rail.
 */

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

function scheduleActiveSidebarScroll() {
  if (typeof window === 'undefined') return;
  requestAnimationFrame(() => {
    requestAnimationFrame(scrollActiveSidebarItemIntoView);
  });
  setTimeout(scrollActiveSidebarItemIntoView, 120);
}

if (typeof window !== 'undefined') {
  if (document.readyState === 'complete' || document.readyState === 'interactive') {
    scheduleActiveSidebarScroll();
  } else {
    window.addEventListener('DOMContentLoaded', scheduleActiveSidebarScroll, { once: true });
  }
}

export function onRouteDidUpdate({ location, previousLocation }) {
  if (typeof window === 'undefined') return;
  if (previousLocation && location.pathname === previousLocation.pathname) return;
  scheduleActiveSidebarScroll();
}
