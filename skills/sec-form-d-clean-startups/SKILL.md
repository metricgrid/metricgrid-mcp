---
name: sec-form-d-clean-startups
description: Extract SEC EDGAR Form D and Form D/A private funding filings, strip out ~60-70% pooled investment funds/REITs/SPVs, and calculate net-new capital raised on amendments.
license: MIT
---

# SEC Form D Operating Startups & Net-New Raise Math

Use this skill when building startup funding trackers, VC/GTM lead feeds, or SEC EDGAR Form D parsers.

## Key Domain Gotchas

1. **60–70% of Form D filings are not startups:** Hedge funds, private equity funds, REITs, and SPVs file Form D under pooled investment fund classifications. Always set `excludePooledFunds: true` when sourcing operating startups.
2. **Form D/A amendments report cumulative totals:** A Form D/A `totalAmountSold` is cumulative across the offering, not the incremental check size. To avoid double-counting, look up the prior filing for that CIK and compute `netNewAmountSold = currentTotalSold - priorAmountSold`.
3. **Date windows vs. single-company lookup:** Batch runs use `startDate` and `endDate` (`YYYY-MM-DD`); single-company enrichment passes `cik` (digits only, leading zeros optional).

## Exact Input Parameters (`search_sec_form_d`)

- **Single-row lookup:** `cik`
- **Batch filters:** `startDate`, `endDate` (`YYYY-MM-DD`), `minOfferingAmount`, `maxOfferingAmount` (USD integer), `industryGroup` (e.g., `"Other Technology"`), `state` (2-letter code, e.g., `"CA"`), `minAmountSold`, `minInvestors`, `filingType` (`"all" | "new_only" | "amendments_only"`), `latestPerIssuer`, `maxItems` (1–500, default 50)
- **Filtering & v0.2 controls:** `excludePooledFunds` (default `false` — set `true` for operating startups; applied before `maxItems` is counted), `deltaMode` (`"off" | "new_only" | "new_and_changed"`), `stateStoreName`, `webhookUrl`, `flattenForClay` (default `false`)

## Key Output Signals

- `_signals.entityClass`, `_signals.isOperatingStartup`, `_signals.isAmendment`
- `_signals.priorAmountSold`, `_signals.netNewAmountSold`, `_signals.percentSold`, `_signals.roundSizeTier`
- `priorFilingAccession`
- Amounts (`totalOfferingAmount`, `totalAmountSold`, `totalRemaining`, `minimumInvestment`) are numbers or `null` when "Indefinite"
- `issuerPhone`, `investorsCount`, `federalExemptions`, `securityTypes`, `signerName`, structured `relatedPersons`

## Cost & Execution Reference

- **MCP tool:** `search_sec_form_d` (`@metricgrid/mcp-server`)
- **Apify Actor:** `metricgrid/sec-form-d-funding-extractor` (`dprP72ocPDHIp5Y5b`) — **$3.00 / 1,000 filings** (`$0` on unchanged rows in `deltaMode`; no SEC API key needed).
