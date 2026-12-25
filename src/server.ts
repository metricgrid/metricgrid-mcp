import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { METRICGRID_TOOLS } from "./actors.js";
import { runMetricGridActor, type ApifyClientOptions } from "./apify-client.js";

export function createMetricGridServer(clientOptions: ApifyClientOptions = {}): McpServer {
  const server = new McpServer({
    name: "metricgrid-mcp",
    version: "0.2.2",
  });

  // 1. Tools (5 live v0.2 Actors)
  for (const tool of METRICGRID_TOOLS) {
    server.tool(
      tool.toolName,
      tool.description,
      tool.inputShape,
      async (args) => {
        try {
          const result = await runMetricGridActor(
            tool.actorId,
            tool.actorSlug,
            args as Record<string, unknown>,
            clientOptions
          );

          const summary = result.noChanges
            ? {
                actor: tool.actorSlug,
                pricePer1k: tool.pricePer1k,
                status: "no_changes",
                count: 0,
                items: [],
              }
            : {
                actor: tool.actorSlug,
                pricePer1k: tool.pricePer1k,
                status: "ok",
                count: result.items.length,
                items: result.items,
              };

          return {
            content: [
              {
                type: "text",
                text: JSON.stringify(summary, null, 2),
              },
            ],
          };
        } catch (err) {
          return {
            isError: true,
            content: [
              {
                type: "text",
                text: err instanceof Error ? err.message : String(err),
              },
            ],
          };
        }
      }
    );
  }

  // 2. Resource: machine-readable catalog & pricing reference
  server.resource(
    "metricgrid-catalog",
    "metricgrid://catalog",
    {
      description:
        "Live catalog of MetricGrid public-record B2B data tools, Pay-Per-Event pricing, and zero-key endpoints.",
      mimeType: "application/json",
    },
    async () => ({
      contents: [
        {
          uri: "metricgrid://catalog",
          mimeType: "application/json",
          text: JSON.stringify(
            {
              provider: "MetricGrid",
              website: "https://metricgrid.github.io/",
              catalogUrl: "https://metricgrid.github.io/catalog.json",
              openApiUrl: "https://metricgrid.github.io/openapi.json",
              startFeeUsd: 0,
              unchangedDeltaRowUsd: 0,
              governmentApiKeysRequired: false,
              tools: METRICGRID_TOOLS.map((t) => ({
                toolName: t.toolName,
                actorSlug: t.actorSlug,
                pricePer1k: t.pricePer1k,
                description: t.description,
              })),
            },
            null,
            2
          ),
        },
      ],
    })
  );

  // 3. Built-in Workflow Prompts for Claude Desktop, Cursor & MCP Clients
  server.prompt(
    "vet_us_carrier",
    "Vet a US trucking carrier by USDOT number with FMCSA census + 2026 MOTUS insurance join.",
    { dotNumber: z.string().describe("7-digit USDOT number, e.g. 2845120") },
    ({ dotNumber }) => ({
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: `Call lookup_fmcsa_carrier with dotNumber="${dotNumber}", includeMotusJoin=true, and flattenForClay=true. Summarize operating authority status, BIPD insurance coverage & renewal window, fleet size, and any safety or out-of-service flags.`,
          },
        },
      ],
    })
  );

  server.prompt(
    "screen_uk_company",
    "Run a UK KYB check on a company name or number (Companies House + PSCs + London Gazette insolvency).",
    { query: z.string().describe("UK company name or 8-char Companies House number") },
    ({ query }) => ({
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: `Call lookup_uk_company for "${query}" with includeOfficersAndPsc=true and includeGazetteInsolvency=true. Return company status, active directors, persons with significant control (PSCs), and any London Gazette insolvency notices.`,
          },
        },
      ],
    })
  );

  server.prompt(
    "find_funded_startups",
    "Find recently funded US operating startups from SEC Form D filings (excluding pooled investment funds).",
    {
      state: z.string().optional().describe("Optional 2-letter US state code, e.g. CA or NY"),
      minAmountUsd: z.string().optional().describe("Optional minimum offering amount in USD"),
    },
    ({ state, minAmountUsd }) => ({
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: `Call search_sec_form_d with excludePooledFunds=true, maxItems=20${state ? `, state="${state}"` : ""}${minAmountUsd ? `, minOfferingAmount=${Number(minAmountUsd) || 1000000}` : ""}. Present a clean table of net-new operating startups, amount sold, industry group, and executive contacts.`,
          },
        },
      ],
    })
  );

  server.prompt(
    "find_federal_contracts",
    "Find active US federal procurement opportunities on SAM.gov with notice details and USAspending NAICS market award history.",
    { keyword: z.string().describe("Procurement keyword or NAICS focus, e.g. cybersecurity or logistics") },
    ({ keyword }) => ({
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: `Call search_sam_gov with keyword="${keyword}", includePastAwards=true, and maxItems=15. Summarize top open opportunities, response deadlines, set-aside type, agency, and the NAICS market award history.`,
          },
        },
      ],
    })
  );

  server.prompt(
    "find_eu_uk_tenders",
    "Find live EU TED and UK Find a Tender public procurement notices.",
    { keyword: z.string().describe("Tender keyword or CPV topic, e.g. cloud infrastructure or medical devices") },
    ({ keyword }) => ({
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: `Call search_eu_uk_tenders with keyword="${keyword}" and maxItems=15. Summarize buyer country, estimated value, submission deadline, CPV codes, and direct notice links.`,
          },
        },
      ],
    })
  );

  return server;
}
