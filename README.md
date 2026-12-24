# @metricgrid/mcp-server

[![Get Free $5/mo Apify Token](https://img.shields.io/badge/Get_Free_$5%2Fmo_Apify_Token-Start_Here-0f766e?style=for-the-badge)](https://apify.com/)<!-- AFFILIATE_LINK_PLACEHOLDER: append ?fpr=YOUR_CODE once approved -->
[![Open Live Catalog & Guides](https://img.shields.io/badge/Live_Catalog_%26_Guides-metricgrid.github.io-1e293b?style=for-the-badge)](https://metricgrid.github.io/)
[![View 5 Paid Actors on Apify](https://img.shields.io/badge/5_Paid_Actors-Apify_Store-334155?style=for-the-badge)](https://apify.com/metricgrid)

[![Listed on mcpservers.org](https://mcpservers.org/badge.svg)](https://mcpservers.org/servers/metricgrid/metricgrid-mcp)
[![metricgrid-mcp MCP server](https://glama.ai/mcp/servers/metricgrid/metricgrid-mcp/badge)](https://glama.ai/mcp/servers/metricgrid/metricgrid-mcp)

[![npm version](https://img.shields.io/npm/v/@metricgrid/mcp-server?color=0f766e)](https://www.npmjs.com/package/@metricgrid/mcp-server) [![npm downloads](https://img.shields.io/npm/dm/@metricgrid/mcp-server?color=0f766e)](https://www.npmjs.com/package/@metricgrid/mcp-server) [![CI](https://github.com/metricgrid/metricgrid-mcp/actions/workflows/ci.yml/badge.svg)](https://github.com/metricgrid/metricgrid-mcp/actions/workflows/ci.yml) ![License: MIT](https://img.shields.io/badge/License-MIT-0f766e) ![Pay-Per-Event](https://img.shields.io/badge/Apify_Actors-$1.90–$3.00%2F1k-111827) ![Zero Gov API Keys](https://img.shields.io/badge/Gov_API_Keys-None_Required-0369a1)

**MCP server and MIT Agent Skill Packs for MetricGrid v0.2 public-record B2B data pipelines on Apify.**

Query five live government & regulatory data pipelines directly from **Claude Desktop, Claude Code, Cursor, Windsurf, or Codex**—with **zero government API keys**, deterministic intent/risk signals, `$0`-on-unchanged stateful `deltaMode`, and flat Clay/n8n output.

## How It Works

![How MetricGrid MCP works: AI agent to @metricgrid/mcp-server to 5 paid MetricGrid Actors on Apify](https://raw.githubusercontent.com/metricgrid/metricgrid-mcp/main/assets/architecture.svg)

## Tools Included

| MCP Tool | Apify Actor | Pricing (Pay-Per-Event) | Multi-Source Join & Key Signals |
|---|---|---|---|
| `search_sam_gov` | [`metricgrid/sam-gov-contracts-extractor`](https://apify.com/metricgrid/sam-gov-contracts-extractor) | **$2.50 / 1k** | SAM.gov RFPs + notice details (contacts, award winner) & USAspending.gov NAICS market history |
| `search_sec_form_d` | [`metricgrid/sec-form-d-funding-extractor`](https://apify.com/metricgrid/sec-form-d-funding-extractor) | **$3.00 / 1k** | SEC EDGAR Form D & D/A + `excludePooledFunds` + net-new capital raised |
| `lookup_fmcsa_carrier` | [`metricgrid/fmcsa-dot-carrier-extractor`](https://apify.com/metricgrid/fmcsa-dot-carrier-extractor) | **$1.90 / 1k** | FMCSA Census + live 2026 MOTUS insurance, BIPD renewal window & OOS flags |
| `search_eu_uk_tenders` | [`metricgrid/eu-uk-public-tenders-extractor`](https://apify.com/metricgrid/eu-uk-public-tenders-extractor) | **$2.50 / 1k** | EU TED + UK Find a Tender + extracted buyer emails & phones |
| `lookup_uk_company` | [`metricgrid/uk-companies-house-extractor`](https://apify.com/metricgrid/uk-companies-house-extractor) | **$2.50 / 1k** | UK Companies House + London Gazette insolvency notices & 0–100 filing & status risk score |

> **Need an Apify token?** Create a free Apify account ($5/mo free credit, no credit card required) at [apify.com](https://apify.com/)<!-- AFFILIATE_LINK_PLACEHOLDER: append ?fpr=YOUR_CODE once approved --> and copy your API token from **Settings → Integrations**.
>
> **Billing:** This MCP server and its `SKILL.md` packs are free (MIT). The five underlying MetricGrid Actors are paid Apify Actors—usage is billed directly by Apify to your Apify account via your `APIFY_TOKEN` (using Apify's $5/mo free credit first).

---

## Example Prompts (Claude / Cursor / Codex)

Once connected, paste any of these directly into your AI agent:

- **FMCSA + MOTUS:** *"Find Texas trucking carriers with 10–50 trucks that got new authority in the last 30 days or have BIPD insurance renewing soon."*
- **SEC Form D:** *"Pull the last 7 days of SEC Form D filings for operating startups (exclude pooled funds and REITs) raising over $2M in net-new capital."*
- **SAM.gov + USAspending:** *"Search active US federal cybersecurity RFPs closing in the next 30 days and show the top USAspending award recipients in that NAICS."*
- **EU TED & UK Tenders:** *"Find open EU and UK public procurement tenders for cloud infrastructure with buyer email addresses included."*
- **UK Companies House + Gazette:** *"Run a KYB check on UK company number 00000006 and flag any London Gazette insolvency notices or high filing & status risk scores."*

## Real Sample Output (`lookup_fmcsa_carrier`)

Verified flattened output (`includeMotusJoin: true`, `flattenForClay: true`) from `metricgrid/fmcsa-dot-carrier-extractor`:

```json
{
  "dotNumber": "8089104",
  "legalName": "BRON & CLAUDE ENGINEERING, LLC",
  "city": "HOUSTON",
  "state": "TX",
  "powerUnits": 11,
  "drivers": 10,
  "addDate": "20261216",
  "signal_fleet_size_tier": "mid_11_50",
  "signal_authority_age_days": 6,
  "signal_is_new_authority30d": true,
  "signal_has_out_of_service_flag": false,
  "primary_email": "bronandclaude@gmail.com",
  "delta_status": "new"
}
```

---

## Quick Start

### Claude Desktop / Cursor / Windsurf

Add to your MCP config (`claude_desktop_config.json` or `.cursor/mcp.json`):

```json
{
  "mcpServers": {
    "metricgrid": {
      "command": "npx",
      "args": ["-y", "@metricgrid/mcp-server"],
      "env": {
        "APIFY_TOKEN": "YOUR_APIFY_TOKEN"
      }
    }
  }
}
```

### Claude Code

```bash
claude mcp add metricgrid -e APIFY_TOKEN=YOUR_APIFY_TOKEN -- npx -y @metricgrid/mcp-server
```

<details>
<summary><b>Direct REST API (cURL — no MCP client required)</b></summary>

Call any MetricGrid Actor synchronously via Apify's REST endpoint:

```bash
curl -sS -X POST \
  "https://api.apify.com/v2/acts/WDGGrFaaUrFBqWQCS/run-sync-get-dataset-items?clean=true&format=json" \
  -H "Authorization: Bearer $APIFY_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"dotNumber":"8089104","includeMotusJoin":true,"flattenForClay":true,"maxItems":1}'
```

</details>

### Local Development

```bash
npm install
npm run build
npm test
```

---

## MIT Agent Skill Packs (`skills/`)

Copy any folder from `skills/` into your project's `.claude/skills/` or `.cursor/skills/` directory so coding and RevOps agents know the exact 2026 schemas, single-row lookup keys, `deltaMode` cost rules, and `flattenForClay` flags:

- `skills/metricgrid-public-records/SKILL.md` — Combined router across all 5 registries
- `skills/fmcsa-motus-carrier-data/SKILL.md` — 2026 FMCSA MOTUS insurance, authority & OOS compliance
- `skills/sec-form-d-clean-startups/SKILL.md` — SEC Form D operating startups & Form D/A net-new raise math
- `skills/sam-gov-incumbent-intel/SKILL.md` — SAM.gov active RFPs + USAspending NAICS market history
- `skills/eu-uk-public-tenders/SKILL.md` — EU TED + UK Find a Tender buyer contact extraction
- `skills/uk-companies-house-kyb/SKILL.md` — UK Companies House + London Gazette KYB filing & status risk scoring

---

## Documentation & Guides

- Catalog & Technical Guides: [metricgrid.github.io](https://metricgrid.github.io)
- Agent-Readable Catalog: [`llms.txt`](https://metricgrid.github.io/llms.txt) · [`llms-full.txt`](https://metricgrid.github.io/llms-full.txt)

## License

MIT
