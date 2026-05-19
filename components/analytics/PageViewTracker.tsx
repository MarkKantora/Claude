'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { useDataLayer } from '@/hooks/useDataLayer';

/**
 * Tracks SPA route changes in GTM by pushing a `page_view` event whenever
 * the Next.js pathname changes. Mount this once inside the root layout so it
 * monitors every navigation without re-mounting.
 *
 * In app/layout.tsx:
 *   import { PageViewTracker } from '@/components/analytics/PageViewTracker'
 *   // Inside <body>:
 *   <PageViewTracker />
 */
export function PageViewTracker() {
  const pathname = usePathname();
  // useDataLayer is referenced here to keep the hook dependency consistent,
  // but we push directly to window.dataLayer so the event is not constrained
  // to the DataLayerEvent union type (page_view is a generic housekeeping event).
  useDataLayer(); // ensures window.dataLayer is initialized if not already set

  useEffect(() => {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({
      event: 'page_view',
      page_path: pathname,
    });
  }, [pathname]);

  return null;
}
