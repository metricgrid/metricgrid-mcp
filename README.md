# @metricgrid/mcp-server

[![Get Free $5/mo Apify Token](https://img.shields.io/badge/Get_Free_$5%2Fmo_Apify_Token-Start_Here-0f766e?style=for-the-badge)](https://apify.com/)<!-- AFFILIATE_LINK_PLACEHOLDER: append ?fpr=YOUR_CODE once approved -->
[![Open Live Catalog & Guides](https://img.shields.io/badge/Live_Catalog_%26_Guides-metricgrid.github.io-1e293b?style=for-the-badge)](https://metricgrid.github.io/)
[![View 5 Paid Actors on Apify](https://img.shields.io/badge/5_Paid_Actors-Apify_Store-334155?style=for-the-badge)](https://apify.com/metricgrid)

![License: MIT](https://img.shields.io/badge/License-MIT-0f766e) ![Pay-Per-Event](https://img.shields.io/badge/Apify_Actors-$2.50–$4.00%2F1k-111827) ![Zero Gov API Keys](https://img.shields.io/badge/Gov_API_Keys-None_Required-0369a1)

**MCP server and MIT Agent Skill Packs for MetricGrid v0.2 public-record B2B data pipelines on Apify.**

Query five live government & regulatory data pipelines directly from **Claude Desktop, Claude Code, Cursor, Windsurf, or Codex**—with **zero government API keys**, deterministic intent/risk signals, `$0`-on-unchanged stateful `deltaMode`, and flat Clay/n8n output.

## How It Works

```mermaid
flowchart LR
    A["AI Agent / IDE<br/>Claude · Cursor · Codex · n8n"] -->|stdio MCP| B["@metricgrid/mcp-server<br/>Free · MIT License"]
    B -->|Your APIFY_TOKEN<br/>Billed by Apify| C["MetricGrid Paid Actors<br/>Pay-Per-Event · $5/mo free credit"]
    C --> D1["FMCSA + 2026 MOTUS<br/>$3.00 / 1k"]
    C --> D2["SEC Form D + D/A<br/>$3.00 / 1k"]
    C --> D3["SAM.gov + USAspending<br/>$2.50 / 1k"]
    C --> D4["EU TED + UK Tenders<br/>$4.00 / 1k"]
    C --> D5["UK Companies House + Gazette<br/>$2.50 / 1k"]
```

## Tools Included

| MCP Tool | Apify Actor | Pricing (Pay-Per-Event) | Multi-Source Join & Key Signals |
|---|---|---|---|
| `search_sam_gov` | [`metricgrid/sam-gov-contracts-extractor`](https://apify.com/metricgrid/sam-gov-contracts-extractor) | **$2.50 / 1k** | SAM.gov RFPs + live USAspending.gov top incumbent & past award count |
| `search_sec_form_d` | [`metricgrid/sec-form-d-funding-extractor`](https://apify.com/metricgrid/sec-form-d-funding-extractor) | **$3.00 / 1k** | SEC EDGAR Form D & D/A + `excludePooledFunds` + net-new capital raised |
| `lookup_fmcsa_carrier` | [`metricgrid/fmcsa-dot-carrier-extractor`](https://apify.com/metricgrid/fmcsa-dot-carrier-extractor) | **$3.00 / 1k** | FMCSA Census + live 2026 MOTUS insurance, BIPD renewal window & OOS flags |
| `search_eu_uk_tenders` | [`metricgrid/eu-uk-public-tenders-extractor`](https://apify.com/metricgrid/eu-uk-public-tenders-extractor) | **$4.00 / 1k** | EU TED + UK Find a Tender + extracted buyer emails & phones |
| `lookup_uk_company` | [`metricgrid/uk-companies-house-extractor`](https://apify.com/metricgrid/uk-companies-house-extractor) | **$2.50 / 1k** | UK Companies House + London Gazette insolvency notices & 0–100 health score |

> **Need an Apify token?** Create a free Apify account ($5/mo free credit, no credit card required) at [apify.com](https://apify.com/)<!-- AFFILIATE_LINK_PLACEHOLDER: append ?fpr=YOUR_CODE once approved --> and copy your API token from **Settings → Integrations**.
>
> **Billing:** This MCP server and its `SKILL.md` packs are free (MIT). The five underlying MetricGrid Actors are paid Apify Actors—usage is billed directly by Apify to your Apify account via your `APIFY_TOKEN` (using Apify's $5/mo free credit first).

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
- `skills/sam-gov-incumbent-intel/SKILL.md` — SAM.gov active RFPs + USAspending incumbent matching
- `skills/eu-uk-public-tenders/SKILL.md` — EU TED + UK Find a Tender buyer contact extraction
- `skills/uk-companies-house-kyb/SKILL.md` — UK Companies House + London Gazette KYB health scoring

---

## Documentation & Guides

- Catalog & Technical Guides: [metricgrid.github.io](https://metricgrid.github.io)
- Agent-Readable Catalog: [`llms.txt`](https://metricgrid.github.io/llms.txt) · [`llms-full.txt`](https://metricgrid.github.io/llms-full.txt)

## License

MIT
