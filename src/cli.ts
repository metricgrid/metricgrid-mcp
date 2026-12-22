import { readFileSync } from "node:fs";

export const VERSION: string = JSON.parse(
  readFileSync(new URL("../package.json", import.meta.url), "utf8"),
).version;

export const HELP = `metricgrid-mcp ${VERSION}
MCP server (stdio) for MetricGrid public-record B2B data on Apify.

Usage:
  APIFY_TOKEN=<token> npx -y @metricgrid/mcp-server

Options:
  -h, --help      Show this help
  -v, --version   Show version

Environment:
  APIFY_TOKEN            Apify API token (required): https://console.apify.com/settings/integrations
  METRICGRID_TIMEOUT_MS  Request timeout in ms (default 120000)

Docs: https://metricgrid.github.io
`;

/** Text to print for an informational flag, or null to start the MCP server. */
export function cliOutput(args: readonly string[]): string | null {
  if (args.includes("--help") || args.includes("-h")) return HELP;
  if (args.includes("--version") || args.includes("-v")) return VERSION;
  return null;
}
