---
name: sam-gov-incumbent-intel
description: Search active US federal contract opportunities on SAM.gov joined with live USAspending.gov incumbent award history and deadline urgency signals without a SAM.gov API key.
license: MIT
---

# SAM.gov Federal RFPs + USAspending Incumbent Intel

Use this skill when monitoring US federal solicitations, qualifying GovCon bids, or enriching solicitation numbers with incumbent award history.

## Key Domain Gotchas

1. **SAM.gov alone hides who holds the contract:** Pair each solicitation's NAICS code against live USAspending.gov historical awards (`includePastAwards: true`) to surface `topIncumbent` and `awardCount`.
2. **Filter out expired noise:** Keep `activeOnly: true` (default) and sort by `_signals.daysToDeadline` and `_signals.urgencyTier` before alerting BD teams.
3. **Zero SAM.gov API key friction:** SAM.gov keys expire every 90 days and throttle at low daily limits; MetricGrid's Actor runs with no SAM.gov API key required.

## Exact Input Parameters (`search_sam_gov`)

- **Single-row lookup:** `solicitationNumber` (overrides `keywords`)
- **Batch filters:** `keywords`, `naicsCodes` (array of 2–6 digit strings), `setAsideTypes` (`SBA`, `8A`, `HZC`, `SDVOSBC`, `WOSB`, `EDWOSB`, `VSA`), `noticeTypes` (`presolicitation`, `solicitation`, `combined`, `award`, `justification`, `sources-sought`, `special-notice`), `postedFrom` / `postedTo` (`YYYY-MM-DD`), `activeOnly` (default `true`), `maxItems` (1–2000, default 100)
- **Enrichment & v0.2 controls:** `includePastAwards` (default `true`), `deltaMode`, `stateStoreName`, `webhookUrl`, `flattenForClay`

## Key Output Signals

- `_signals.daysToDeadline`, `_signals.urgencyTier`, `_signals.isSetAside`
- `_signals.hasIncumbentHistory`, `_signals.incumbentName`
- `pastAwardsBrief`, `contactHygiene.email`

## Cost & Execution Reference

- **MCP tool:** `search_sam_gov` (`@metricgrid/mcp-server`)
- **Apify Actor:** `metricgrid/sam-gov-contracts-extractor` (`rBfY4nammhKe9o21q`) — **$2.50 / 1,000 notices** (`$0` on unchanged rows in `deltaMode`).
