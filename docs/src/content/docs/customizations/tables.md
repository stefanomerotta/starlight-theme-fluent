---
title: Enhanced Tables
---

Markdown tables use the Fluent layout. The **Expand table** button opens a larger view in a dialog; use the close button or press Escape to return to the page. Wide tables can be scrolled horizontally. The expand button is hidden when printing.

Table enhancements require Astro's Sätteri Markdown processor. If another processor is configured, the theme skips these enhancements.

The enhancement is controlled by `features.enhancedTables`, which defaults to `true`. Set it to `false` to disable it; see [Customization: Theme options](/start-here/customization/#theme-options) for the configuration reference.

Readers can make tables use the full page width from the [Settings Panel](/customizations/settings-panel/).

## Standard table

| Service | Coverage | Plan |
| --- | --- | --- |
| Front Door | Global | Standard |
| CDN | Regional | Standard |
| Traffic Manager | Global | Performance |

## Column alignment

Use colons in the separator row to center a column (`:---:`) or align it to the right (`---:`).

| Service | Category | Availability | Monthly price |
| --- | :---: | :---: | ---: |
| Front Door | Global | 99.99% | $35.00 |
| CDN | Distributed | 99.95% | $12.50 |
| Traffic Manager | Global | 99.99% | $8.00 |

## Wide table

Cells with long values retain their intrinsic width. Scroll horizontally when the table exceeds the available content area.

| Feature | Behavior | Configuration policy | Operational notes | Status |
| --- | --- | --- | --- | --- |
| GlobalRoutingAndHealthProbeFailoverAcrossMultipleEdgeLocations | Selects a healthy low-latency backend | probe-interval=30s;healthy-threshold=3;latency-window=5m | Routes change after the health probe policy completes | Available |
| AutomaticRegionalOriginFailoverWithConnectionRecovery | Redirects requests to the next available origin | priority=1;failover-timeout=00:00:30;retry-count=4 | Existing sessions can reconnect through the replacement origin | Available |
| StaleResponseRevalidationAndLongLivedDistributedCacheRules | Distributes eligible cached responses across edge locations | cache-control=public;max-age=86400;stale-while-revalidate=3600 | Route rules take precedence over the default profile configuration | Configurable |
