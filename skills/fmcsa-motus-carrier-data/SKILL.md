---
name: fmcsa-motus-carrier-data
description: Query US trucking carriers, 2026 FMCSA MOTUS insurance renewals, carrier authority status, and Out-of-Service orders without relying on legacy SAFER HTML scrapers.
license: MIT
---

# FMCSA 2026 MOTUS Carrier & Insurance Compliance

Use this skill whenever working with USDOT numbers, freight broker carrier onboarding, trucking insurance renewal pipelines, or replacing broken legacy SAFER scrapers.

## 2026 Domain Gotchas

1. **Legacy SAFER HTML is stale/unreliable post-MOTUS:** Always join FMCSA census data against live 2026 DOT Socrata MOTUS Complete Insurance (`6w58-hmdi`), MOTUS Complete Carrier authority (`b7hi-urve`), and Out-of-Service Orders rather than scraping legacy SAFER tables.
2. **Fleet size filters must be numeric:** Socrata stores several census fields as strings; numeric bounds (`minPowerUnits`, `maxPowerUnits`, `minDrivers`, `maxDrivers`) must be compared numerically.
3. **Renewal timing drives conversion:** Compute days until annual BIPD insurance renewal from the MOTUS policy `effectiveDate` (`bipdRenewalWindowDays`, `daysToBipdRenewal`) to spot 30/60-day renewal windows.

## Exact Input Parameters (`lookup_fmcsa_carrier`)

- **Single-row lookup (Clay/n8n):** `dotNumber` (exact USDOT number)
- **Batch filters:** `phyState` (2-letter code, e.g. `"TX"`), `minPowerUnits`, `maxPowerUnits`, `minDrivers`, `maxDrivers`, `carrierOperation` (`"A"` interstate, `"B"` intrastate hazmat, `"C"` intrastate non-hazmat), `addedAfter` / `addedBefore` (`YYYY-MM-DD`), `cargo` (string array), `usdotStatus` (`"A"`/`"I"`), `authorityStatus`, `hasInsurance`, `renewalWithinDays`, `entityType` (`"carrier"`/`"broker"`/`"freight_forwarder"`), `maxItems` (1–5000, default 100)
- **Enrichment & v0.2 controls:** `includeMotusJoin` (default `true`), `deltaMode` (`"off" | "new_only" | "new_and_changed"`), `stateStoreName`, `webhookUrl`, `flattenForClay` (default `false`)

## Key Output Signals

- `_signals.fleetSizeTier`, `_signals.usdotAgeDays`, `_signals.isNewUsdot30d` (renamed from `authorityAgeDays` / `isNewAuthority30d`)
- `_signals.bipdRenewalWindowDays`, `_signals.daysToBipdRenewal`
- `_signals.hasOutOfServiceFlag`, `_signals.motusAuthorityStatus`
- `motusInsurance` (incl. `insurerName`), `motusAuthority`, `outOfServiceOrder`, `contactHygiene`
- `officer1`, `officer2`, `cellPhone`, `usdotStatus`, `docketNumber`, `safetyRating`, `mcs150Date`, labels; `addDate` as `YYYY-MM-DD`

## Cost & Execution Reference

- **MCP tool:** `lookup_fmcsa_carrier` (`@metricgrid/mcp-server`)
- **Apify Actor:** `metricgrid/fmcsa-dot-carrier-extractor` (`WDGGrFaaUrFBqWQCS`) — **$1.90 / 1,000 carriers** (`$0` on unchanged rows when `deltaMode` is enabled; no API key needed).
