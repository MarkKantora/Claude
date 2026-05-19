/**
 * Typed dataLayer push hook for Google Tag Manager.
 *
 * Import and destructure `push` in any component or page to fire GTM events
 * with full TypeScript checking on the event schema.
 *
 * Usage:
 *   const { push } = useDataLayer()
 *   push({ event: 'click_route_pin', location_name: 'Cicada Market', lat: 12.565, lng: 99.958, category: 'market' })
 */

export type DataLayerEvent =
  | { event: 'view_landing_page' }
  | { event: 'begin_checkout' }
  | {
      event: 'purchase_complete';
      transaction_id: string;
      value: number;
      currency: string;
    }
  | {
      event: 'click_route_pin';
      location_name: string;
      lat: number;
      lng: number;
      category: string;
    };

export function useDataLayer() {
  const push = (eventData: DataLayerEvent): void => {
    if (typeof window !== 'undefined') {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push(eventData as Record<string, unknown>);
    }
  };

  return { push };
}
