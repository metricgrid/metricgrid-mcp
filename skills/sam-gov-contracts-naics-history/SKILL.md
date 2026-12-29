---
name: sam-gov-contracts-naics-history
description: Search active US federal contract opportunities on SAM.gov with each notice's detail record, live USAspending.gov NAICS market history and deadline urgency signals without a SAM.gov API key.
license: MIT
---

# SAM.gov Federal RFPs + USAspending NAICS Market History

Use this skill when monitoring US federal solicitations, qualifying GovCon bids, or enriching solicitation numbers with notice details and USAspending NAICS market history.

## Key Domain Gotchas

1. **USAspending adds NAICS market context (not the previous winner of that contract):** Pair each solicitation's NAICS code against live USAspending.gov historical awards (`includePastAwards: true`) to surface `naicsMarketHistory_topRecipient` and `naicsMarketHistory_topAwardUsd`. This is market context, not the previous winner of that contract; the winner of an award notice is in `awardeeName`, `awardeeUei` and `awardAmountUsd`.
2. **Filter out expired noise:** Keep `activeOnly: true` (default) and sort by `_signals.daysToDeadline` and `_signals.urgencyTier` before alerting BD teams.
3. **Zero SAM.gov API key friction:** SAM.gov keys expire every 90 days and throttle at low daily limits; MetricGrid's Actor runs with no SAM.gov API key required.

## Exact Input Parameters (`search_sam_gov`)

- **Single-row lookup:** `solicitationNumber` (overrides `keywords`)
- **Batch filters:** `keywords`, `naicsCodes` (array of 2–6 digit strings), `setAsideTypes` (`SBA`, `8A`, `HZC`, `SDVOSBC`, `WOSB`, `EDWOSB`, `VSA`), `noticeTypes` (`presolicitation`, `solicitation`, `combined`, `award`, `justification`, `sources-sought`, `special-notice`), `postedFrom` / `postedTo` (`YYYY-MM-DD`, UTC day), `pscCodes`, `placeOfPerformanceStates`, `responseDeadlineFrom` / `responseDeadlineTo` (`YYYY-MM-DD`), `agencyNames`, `agencyOrganizationIds` (SAM organization IDs, not names), `activeOnly` (default `true`), `maxItems` (1–2000, default 100)
- **Enrichment & v0.2 controls:** `includePastAwards` (default `true`), `includeDetails` (default `true`), `deltaMode`, `stateStoreName`, `webhookUrl`, `flattenForClay`

## Key Output Signals

- `_signals.daysToDeadline`, `_signals.urgencyTier`, `_signals.isSetAside`
- `naicsMarketHistory_*` (top recipient, top award, median), `awardeeName`, `awardeeUei`, `awardAmountUsd`, `awardDate`
- Detail fields: `pscCode`, `setAsideCode`, `contactName`, `contactEmail`, `contactPhone`, place of performance, `descriptionText`, `attachmentUrls`, `responseDeadlineLocal`

## Cost & Execution Reference

- **MCP tool:** `search_sam_gov` (`@metricgrid/mcp-server`)
- **Apify Actor:** `metricgrid/sam-gov-contracts-extractor` (`rBfY4nammhKe9o21q`) — **$2.50 / 1,000 notices** (`$0` on unchanged rows in `deltaMode`).
