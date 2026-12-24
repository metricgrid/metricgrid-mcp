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
3. **No API key required:** Companies House authentication is built into the Actor—no user API key parameter is needed.

## Exact Input Parameters (`lookup_uk_company`)

- **Single-row lookup:** `companyNumber` (8-character UK company number)
- **Batch search:** `searchQuery`, `sicCodes`, `location`, `incorporatedFrom`, `incorporatedTo`, `companyNumbers`, `companyStatus` (`"all" | "active" | "dissolved" | "liquidation"`), `includeOfficers` (default `true`), `maxOfficersPerCompany` (0–25, default 5), `includeFilings` (default `true`), `maxFilingsPerCompany` (0–25, default 5), `maxItems` (1–500, default 25), `currentNameOnly` (default `false`), `includePsc` (default `true`)
- **Enrichment & v0.2 controls:** `includeGazetteInsolvency` (default `true`), `deltaMode`, `stateStoreName`, `webhookUrl`, `flattenForClay`

## Key Output Signals

- Filing & status risk score (0–100, higher = lower risk): `filing_status_risk_score`, `filing_status_risk_band` (`low_risk`, `moderate_risk`, `elevated_risk`, `high_risk`), `filing_status_risk_deductions` in flat output; `_signals.filingStatusRiskScore` / `filingStatusRiskBand` / `filingStatusRiskDeductions` in nested output. Nested output still includes the old names `_signals.healthScore`, `healthBand`, `healthDeductions`.
- `company_age_years`, officer totals (`officers_total`, `officers_active_total`, `officers_resigned_total`), charge counts, PSC columns
- `gazetteInsolvency` (`source: "thegazette.co.uk"`, `noticeCount`, `latestNoticeDate`)
- `accountsOverdue`, `confirmationOverdue`, `hasCharges`

## Cost & Execution Reference

- **MCP tool:** `lookup_uk_company` (`@metricgrid/mcp-server`)
- **Apify Actor:** `metricgrid/uk-companies-house-extractor` (`sEd1yI3BxAykiWEP0`) — **$2.50 / 1,000 companies** (`$0` on unchanged rows in `deltaMode`).
