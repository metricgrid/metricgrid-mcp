# @metricgrid/mcp-server

[![Get Free $5/mo Apify Token](https://img.shields.io/badge/Get_Free_$5%2Fmo_Apify_Token-Start_Here-0f766e?style=for-the-badge)](https://apify.com/)<!-- AFFILIATE_LINK_PLACEHOLDER: append ?fpr=YOUR_CODE once approved -->
[![Open Live Catalog & Guides](https://img.shields.io/badge/Live_Catalog_%26_Guides-metricgrid.github.io-1e293b?style=for-the-badge)](https://metricgrid.github.io/)
[![View 4 Paid Actors on Apify](https://img.shields.io/badge/4_Paid_Actors-Apify_Store-334155?style=for-the-badge)](https://apify.com/metricgrid)

[![Listed on mcpservers.org](https://mcpservers.org/badge.svg)](https://mcpservers.org/servers/metricgrid/metricgrid-mcp)
[![metricgrid-mcp MCP server](https://glama.ai/mcp/servers/metricgrid/metricgrid-mcp/badge)](https://glama.ai/mcp/servers/metricgrid/metricgrid-mcp)

[![npm version](https://img.shields.io/npm/v/@metricgrid/mcp-server?color=0f766e)](https://www.npmjs.com/package/@metricgrid/mcp-server) [![npm downloads](https://img.shields.io/npm/dm/@metricgrid/mcp-server?color=0f766e)](https://www.npmjs.com/package/@metricgrid/mcp-server) [![CI](https://github.com/metricgrid/metricgrid-mcp/actions/workflows/ci.yml/badge.svg)](https://github.com/metricgrid/metricgrid-mcp/actions/workflows/ci.yml) ![License: MIT](https://img.shields.io/badge/License-MIT-0f766e) ![Pay-Per-Event](https://img.shields.io/badge/Apify_Actors-$2.50–$3.00%2F1k-111827) ![Zero Gov API Keys](https://img.shields.io/badge/Gov_API_Keys-None_Required-0369a1)
[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-metricgrid-metricgrid-mcp-e60949c8/badge.svg)](https://www.tensorblock.co/mcp/servers/github-metricgrid-metricgrid-mcp-e60949c8)


**MCP server and MIT Agent Skill Packs for MetricGrid v0.2 public-record B2B data pipelines on Apify.**

Query four live government & regulatory data pipelines directly from **Claude Desktop, Claude Code, Cursor, Windsurf, or Codex**—with **zero government API keys**, deterministic intent/risk signals, `$0`-on-unchanged stateful `deltaMode`, and flat Clay/n8n output.

## How It Works

![How MetricGrid MCP works: AI agent to @metricgrid/mcp-server to 4 paid MetricGrid Actors on Apify](https://raw.githubusercontent.com/metricgrid/metricgrid-mcp/main/assets/architecture.svg)

## Tools Included

| MCP Tool | Apify Actor (Store title) | Pricing (Pay-Per-Event, free tier) | Multi-Source Join & Key Signals |
|---|---|---|---|
| `search_sam_gov` | [`metricgrid/sam-gov-contracts-extractor`](https://apify.com/metricgrid/sam-gov-contracts-extractor): SAM.gov RFPs with Contracting Officer Email and Phone | **$2.50 / 1k** | SAM.gov RFPs + notice details (contacts, award winner) & USAspending.gov NAICS market history |
| `search_sec_form_d` | [`metricgrid/sec-form-d-funding-extractor`](https://apify.com/metricgrid/sec-form-d-funding-extractor): SEC Form D Operating Startups, Executives and Amount Sold | **$3.00 / 1k** | SEC EDGAR Form D & D/A + `excludePooledFunds` + net-new capital raised |
| `search_eu_uk_tenders` | [`metricgrid/eu-uk-public-tenders-extractor`](https://apify.com/metricgrid/eu-uk-public-tenders-extractor): EU TED and UK Find a Tender Notices with Buyer Email and Phone | **$2.50 / 1k** | EU TED + UK Find a Tender + extracted buyer emails & phones |
| `lookup_uk_company` | [`metricgrid/uk-companies-house-extractor`](https://apify.com/metricgrid/uk-companies-house-extractor): UK Companies House Directors, PSCs and Gazette Insolvency Check | **$2.50 / 1k** | UK Companies House + London Gazette insolvency notices & 0–100 filing & status risk score |

> **Need an Apify token?** Create a free Apify account ($5/mo free credit, no credit card required) at [apify.com](https://apify.com/)<!-- AFFILIATE_LINK_PLACEHOLDER: append ?fpr=YOUR_CODE once approved --> and copy your API token from **Settings → Integrations**.
>
> **Billing:** This MCP server and its `SKILL.md` packs are free (MIT). The four underlying MetricGrid Actors are paid Apify Actors—usage is billed directly by Apify to your Apify account via your `APIFY_TOKEN` (using Apify's $5/mo free credit first).

---

## Example Prompts (Claude / Cursor / Codex)

Once connected, paste any of these directly into your AI agent:

- **SEC Form D:** *"Pull the last 7 days of SEC Form D filings for operating startups (exclude pooled funds and REITs) raising over $2M in net-new capital."*
- **SAM.gov + USAspending:** *"Search active US federal cybersecurity RFPs closing in the next 30 days and show the top USAspending award recipients in that NAICS."*
- **EU TED & UK Tenders:** *"Find open EU and UK public procurement tenders for cloud infrastructure with buyer email addresses included."*
- **UK Companies House + Gazette:** *"Run a KYB check on UK company number 00000006 and flag any London Gazette insolvency notices or high filing & status risk scores."*

## Real Sample Output (`search_sec_form_d`)

Flattened output (`flattenForClay: true`) from `metricgrid/sec-form-d-funding-extractor`:

```json
{
  "accessionNumber": "0002171147-26-000002",
  "cik": "0002171147",
  "issuerName": "Siftsy, LLC",
  "formType": "D/A",
  "filedAt": "2026-12-23",
  "industryGroup": "Other Technology",
  "state": "NY",
  "totalOfferingAmount": 395000,
  "totalAmountSold": 395000,
  "investorsCount": 11,
  "priorAmountSold": 395000,
  "netNewAmountSold": 0,
  "issuerPhone": "6463896186",
  "signal_entity_class": "operating_startup",
  "signal_percent_sold": 100,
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
  "https://api.apify.com/v2/acts/dprP72ocPDHIp5Y5b/run-sync-get-dataset-items?clean=true&format=json" \
  -H "Authorization: Bearer $APIFY_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"cik":"0002171147","flattenForClay":true,"maxItems":1}'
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

- `skills/metricgrid-public-records/SKILL.md` — Combined router across all 4 registries
- `skills/sec-form-d-clean-startups/SKILL.md` — SEC Form D operating startups & Form D/A net-new raise math
- `skills/sam-gov-contracts-naics-history/SKILL.md` — SAM.gov active RFPs + USAspending NAICS market history
- `skills/eu-uk-public-tenders/SKILL.md` — EU TED + UK Find a Tender buyer contact extraction
- `skills/uk-companies-house-kyb/SKILL.md` — UK Companies House + London Gazette KYB filing & status risk scoring

---

## Documentation & Guides

- Catalog & Technical Guides: [metricgrid.github.io](https://metricgrid.github.io)
- Agent-Readable Catalog: [`llms.txt`](https://metricgrid.github.io/llms.txt) · [`llms-full.txt`](https://metricgrid.github.io/llms-full.txt)

## License

MIT
