# Analytics Reference — Hua Hin PWA Map

## DataLayer Events

### `view_landing_page`
Fired once when the landing/home page mounts.

| Field | Type | Value |
|-------|------|-------|
| `event` | `string` | `"view_landing_page"` |

**Fires in:** `app/page.tsx` via `<AnalyticsProvider onMount={...}>`

---

### `begin_checkout`
Fired when the user initiates the checkout flow.

| Field | Type | Value |
|-------|------|-------|
| `event` | `string` | `"begin_checkout"` |

**Fires in:** `app/checkout/page.tsx` (checkout initiation step)

---

### `purchase_complete`
Fired on the success page after a confirmed Stripe payment.

| Field | Type | Description |
|-------|------|-------------|
| `event` | `string` | `"purchase_complete"` |
| `transaction_id` | `string` | Stripe Payment Intent ID |
| `value` | `number` | Order total in major currency units (e.g. `149.00`) |
| `currency` | `string` | ISO 4217 code, e.g. `"THB"` |

**Fires in:** `app/success/page.tsx` via `<AnalyticsProvider onMount={...}>`

---

### `click_route_pin`
Fired when the user taps a location pin on the map.

| Field | Type | Description |
|-------|------|-------------|
| `event` | `string` | `"click_route_pin"` |
| `location_name` | `string` | Display name of the location |
| `lat` | `number` | Latitude (WGS84) |
| `lng` | `number` | Longitude (WGS84) |
| `category` | `string` | Location category, e.g. `"beach"`, `"market"`, `"restaurant"` |

**Fires in:** `app/map/page.tsx` (pin click handler) via `useDataLayer`

---

### `page_view` *(housekeeping)*
Fired on every client-side route change by `PageViewTracker`.

| Field | Type | Description |
|-------|------|-------------|
| `event` | `string` | `"page_view"` |
| `page_path` | `string` | Next.js pathname, e.g. `"/map"` |

**Fires in:** `components/analytics/PageViewTracker.tsx` — mounted once in `app/layout.tsx`

---

## File Map

| File | Purpose |
|------|---------|
| `components/analytics/GTMScript.tsx` | Injects GTM head snippet + noscript iframe; reads `NEXT_PUBLIC_GTM_ID` |
| `components/analytics/AnalyticsProvider.tsx` | Transparent wrapper that fires an `onMount` callback once per page |
| `components/analytics/PageViewTracker.tsx` | Fires `page_view` on every SPA navigation |
| `hooks/useDataLayer.ts` | Typed `push()` helper; enforces `DataLayerEvent` union |
| `types/gtm.d.ts` | Global `window.dataLayer` TypeScript declaration |

---

## Environment Variables

| Variable | Example | Notes |
|----------|---------|-------|
| `NEXT_PUBLIC_GTM_ID` | `GTM-XXXXXXX` | Required. GTM container ID. Exposed to browser. |

Add to `.env.local` for local dev and to the hosting platform's environment config for production.

---

## Verifying in GTM Preview Mode

1. Open **GTM → Workspace → Preview** and enter the production URL (or use the GTM browser extension for localhost).
2. Perform the action that should fire the event (e.g. tap a map pin).
3. In the **Tag Assistant** panel, confirm the event appears under **Data Layer** with the correct fields.
4. Check **Tags Fired** to verify any GTM tags triggered by the event.
5. For `purchase_complete`, confirm `transaction_id`, `value`, and `currency` are all populated correctly before publishing.

---

## Google Ads Conversion Setup

### Primary conversion — `purchase_complete` → "Purchase"

| Setting | Value |
|---------|-------|
| Conversion name | Purchase |
| Category | Purchase |
| Trigger (GTM) | Custom Event: `purchase_complete` |
| Conversion value | Dynamic — map from `{{DL - value}}` data layer variable |
| Currency | Dynamic — map from `{{DL - currency}}` data layer variable |
| Transaction ID | Deduplication — map from `{{DL - transaction_id}}` |
| Count | One (per unique transaction ID) |

### Secondary conversion — `begin_checkout` → "Begin Checkout"

| Setting | Value |
|---------|-------|
| Conversion name | Begin Checkout |
| Category | Begin checkout |
| Trigger (GTM) | Custom Event: `begin_checkout` |
| Conversion value | No value (or a fixed estimated value) |
| Count | Every |

### Micro-conversion — `click_route_pin` → "Route Pin Click"

| Setting | Value |
|---------|-------|
| Conversion name | Route Pin Click |
| Category | Other |
| Trigger (GTM) | Custom Event: `click_route_pin` |
| Conversion value | No value |
| Count | Every |
| Notes | Use `{{DL - category}}` to segment by location type in reports |

---

## Creating GTM Data Layer Variables

For each dynamic field referenced above, create a **Data Layer Variable** in GTM:

1. **Variables → New → Variable Type: Data Layer Variable**
2. Set **Data Layer Variable Name** to the exact field name (e.g. `transaction_id`, `value`, `currency`, `page_path`).
3. Name the variable with the `DL - ` prefix for easy identification (e.g. `DL - transaction_id`).
