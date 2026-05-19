declare global {
  interface Window {
    dataLayer: Record<string, unknown>[];
  }
}

export function pushToDataLayer(event: Record<string, unknown>): void {
  if (typeof window !== 'undefined') {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push(event);
  }
}

export function trackEvent(
  eventName: string,
  params?: Record<string, unknown>
): void {
  pushToDataLayer({
    event: eventName,
    ...params,
  });
}
