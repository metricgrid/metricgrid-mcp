---
name: metricgrid-public-records
description: Route B2B public-record queries (FMCSA 2026 MOTUS carriers, SEC Form D startups, SAM.gov federal RFPs, EU/UK tenders, UK Companies House KYB) to the right MetricGrid v0.2 Apify Actor or MCP tool with zero government API keys.
license: MIT
---

# MetricGrid Public-Record Pipelines (Router Skill)

Use this skill when building RevOps enrichment, compliance monitoring, procurement tracking, or KYB pipelines over public government registries.

## Registry Router

| Need | MCP Tool | Apify Actor Slug (ID) | Single-Row Lookup Field | Base Price |
|---|---|---|---|---|
| US trucking carriers, 2026 MOTUS insurance renewals, OOS flags | `lookup_fmcsa_carrier` | `metricgrid/fmcsa-dot-carrier-extractor` (`WDGGrFaaUrFBqWQCS`) | `dotNumber` | $1.90 / 1k |
| US private startup raises, Form D/A net-new capital, pooled-fund filter | `search_sec_form_d` | `metricgrid/sec-form-d-funding-extractor` (`dprP72ocPDHIp5Y5b`) | `cik` | $3.00 / 1k |
| US federal RFPs + notice details + USAspending NAICS market history | `search_sam_gov` | `metricgrid/sam-gov-contracts-extractor` (`rBfY4nammhKe9o21q`) | `solicitationNumber` | $2.50 / 1k |
| EU TED & UK Find a Tender procurement + buyer emails/phones | `search_eu_uk_tenders` | `metricgrid/eu-uk-public-tenders-extractor` (`1IME0dAbg0DjdfR1u`) | `noticeId` | $2.50 / 1k |
| UK company KYB, directors, filings, London Gazette insolvency score | `lookup_uk_company` | `metricgrid/uk-companies-house-extractor` (`sEd1yI3BxAykiWEP0`) | `companyNumber` | $2.50 / 1k |

## Shared v0.2 Controls (All 5 Actors)

- **Stateful Delta Mode (`$0` on unchanged rows):** Set `deltaMode: "new_only"` or `"new_and_changed"` with a persistent `stateStoreName`. When nothing changed, the run emits `[{ "_status": "no_changes" }]` at zero event charge.
- **Clay / n8n / Sheets Flattening:** Set `flattenForClay: true` to hoist `_signals`, `_delta`, contacts, and join summaries to flat top-level columns.
- **Change Alert Webhook:** Pass `webhookUrl` (HTTPS) to fire a JSON POST only when new/changed rows exist.
- **No Government API Keys:** All five pipelines run without SAM.gov, Companies House, EDGAR, or FMCSA API keys.

## Reference

- MCP server: `npx -y @metricgrid/mcp-server` (requires `APIFY_TOKEN`)
- Docs & schemas: `https://metricgrid.github.io/llms-full.txt`
