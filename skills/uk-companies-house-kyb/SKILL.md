---
name: uk-companies-house-kyb
description: Run automated UK KYB and credit/insolvency risk checks combining UK Companies House profiles, officers, filings, and London Gazette insolvency notices with zero API key.
license: MIT
---

# UK Companies House + London Gazette KYB Scoring

Use this skill when verifying UK B2B counterparties, onboarding suppliers/merchants, or monitoring portfolio companies for overdue filings and winding-up petitions.

## Key Domain Gotchas

1. **Companies House status lags insolvency petitions:** Winding-up petitions and administrator appointments often appear in **The Gazette (London Gazette)** before a company's Companies House status flips from `active`. Always keep `includeGazetteInsolvency: true`.
2. **8-character company numbers:** Pad numeric UK company numbers with leading zeros (e.g., `"00445790"` for TESCO PLC) when doing single-row KYB lookups via `companyNumber`.
3. **No API key required:** Leave `apiKey` empty to run via public endpoints, or pass an official key if you have one.

## Exact Input Parameters (`lookup_uk_company`)

- **Single-row lookup:** `companyNumber` (8-character UK company number)
- **Batch search:** `searchQuery`, `companyStatus` (`"all" | "active" | "dissolved" | "liquidation"`), `includeOfficers` (default `true`), `maxOfficersPerCompany` (0–50, default 5), `includeFilings` (default `true`), `maxFilingsPerCompany` (0–50, default 5), `apiKey` (optional), `maxItems` (1–1000, default 25)
- **Enrichment & v0.2 controls:** `includeGazetteInsolvency` (default `true`), `deltaMode`, `stateStoreName`, `webhookUrl`, `flattenForClay`

## Key Output Signals

- `signal_health_score` (0–100), `signal_health_band` (`strong`, `moderate`, `watch`, `distressed`), `signal_company_age_years`
- `gazetteInsolvency` (`source: "thegazette.co.uk"`, `noticeCount`, `latestNoticeDate`)
- `accountsOverdue`, `confirmationOverdue`, `hasCharges`

## Cost & Execution Reference

- **MCP tool:** `lookup_uk_company` (`@metricgrid/mcp-server`)
- **Apify Actor:** `metricgrid/uk-companies-house-extractor` (`sEd1yI3BxAykiWEP0`) — **$2.50 / 1,000 companies** (`$0` on unchanged rows in `deltaMode`).
