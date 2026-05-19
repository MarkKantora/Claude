'use client';

import React, { useEffect } from 'react';

interface AnalyticsProviderProps {
  /**
   * Called once on mount inside a useEffect. Pass a dataLayer push call here
   * so each page can fire its own mount-time analytics event.
   *
   * Example:
   *   <AnalyticsProvider onMount={() => push({ event: 'view_landing_page' })}>
   */
  onMount?: () => void;
  children: React.ReactNode;
}

/**
 * Transparent wrapper that fires an analytics event once when the page mounts.
 *
 * Keeps layout.tsx clean by delegating the dataLayer push to the caller via
 * the `onMount` prop. Works with any event type from `useDataLayer`.
 */
export function AnalyticsProvider({ onMount, children }: AnalyticsProviderProps) {
  useEffect(() => {
    onMount?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // intentionally empty — fire once on mount only

  return <>{children}</>;
}
