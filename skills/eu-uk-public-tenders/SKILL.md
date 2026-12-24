---
name: eu-uk-public-tenders
description: Search EU Tenders Electronic Daily (TED) and UK Find a Tender (FTS) public procurement notices with extracted buyer emails, phones, CPV prefixes, and single-notice lookup.
license: MIT
---

# EU TED & UK Find a Tender Procurement Intelligence

Use this skill when tracking European Union or UK public-sector tenders, filtering by CPV classification, or extracting buyer contact details.

## Key Domain Gotchas

1. **Country codes:** ISO-3 codes such as `"DEU"`, `"FRA"`, `"POL"`, `"ROU"`, or `"GBR"` work, and so do ISO-2 codes and aliases (`"DE"`, `"UK"`, `"GB"`). UK/GB/GBR queries UK Find a Tender.
4. **Default stage is open tenders:** without `noticeStage`, awards and planning notices are not returned. Each row has a `stage` field.
2. **Prefix-match CPV codes:** Pass `cpvCode` prefixes like `"72"` (IT services) or `"3314"` (medical consumables) rather than full 8-digit codes when scanning a vertical.
3. **Buyer contacts are normalized:** Use `primary_email`, `primary_email_domain`, `buyerPhone`, and `signal_has_buyer_contact` to route directly into outbound or CRM workflows.

## Exact Input Parameters (`search_eu_uk_tenders`)

- **Single-row lookup:** `noticeId` (EU TED publication number like `"850550-2026"` or UK FTS notice ID)
- **Batch filters:** `sourceMode` (`"BOTH" | "EU_TED" | "UK_FTS"`, default `"BOTH"`), `keywords`, `country` (ISO-3), `cpvCode`, `publishedSinceDays` (1–365, default 14), `noticeStage` (`"open_tenders" | "all" | "awards" | "planning"`, default `"open_tenders"`: only active competitions; use `"all"` for every notice type), `maxItems` (1–1000, default 25)
- **v0.2 controls:** `deltaMode`, `stateStoreName`, `webhookUrl`, `flattenForClay`

## Cost & Execution Reference

- **MCP tool:** `search_eu_uk_tenders` (`@metricgrid/mcp-server`)
- **Apify Actor:** `metricgrid/eu-uk-public-tenders-extractor` (`1IME0dAbg0DjdfR1u`) — **$2.50 / 1,000 notices** (`$0` on unchanged rows in `deltaMode`; no API key needed).
