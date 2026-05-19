'use client';

import { useEffect } from 'react';
import { trackEvent } from '@/lib/gtm';

export function GTMPageView() {
  useEffect(() => {
    trackEvent('view_landing_page');
  }, []);

  return null;
}
