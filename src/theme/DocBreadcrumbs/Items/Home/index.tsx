import React, { type ReactNode } from 'react';
import Link from '@docusaurus/Link';
import useBaseUrl from '@docusaurus/useBaseUrl';

/**
 * Swizzle of `@docusaurus/theme-classic` HomeBreadcrumbItem.
 *
 * Renders the root breadcrumb link as real text ("Docs") with a matching
 * accessible name ("Docs home") so speech-input and screen-reader users satisfy
 * WCAG 2.5.3 Label in Name without relying on CSS pseudo-element text.
 */
export default function HomeBreadcrumbItem(): ReactNode {
  const homeHref = useBaseUrl('/');

  return (
    <li className="breadcrumbs__item">
      <Link aria-label="Docs home" className="breadcrumbs__link" href={homeHref}>
        Docs
      </Link>
    </li>
  );
}
