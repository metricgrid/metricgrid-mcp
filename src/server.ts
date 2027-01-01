import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { METRICGRID_TOOLS } from "./actors.js";
import { runConsoleUrl, runMetricGridActor, type ApifyClientOptions } from "./apify-client.js";
import { VERSION } from "./cli.js";

/** Renders a tool call for a prompt as `Call tool with name=value, ...`. */
function callText(toolName: string, args: Record<string, unknown>): string {
  const params = Object.entries(args).map(([name, value]) => `${name}=${JSON.stringify(value)}`);
  return `Call ${toolName} with ${params.join(", ")}.`;
}

function ukLookupArgs(query: string): Record<string, string> {
  const q = query.trim();
  if (/^\d{1,8}$/.test(q)) return { companyNumber: q.padStart(8, "0") };
  if (/^[A-Za-z]{2}\d{6}$/.test(q)) return { companyNumber: q.toUpperCase() };
  return { searchQuery: q };
}

export function createMetricGridServer(clientOptions: ApifyClientOptions = {}): McpServer {
  const server = new McpServer({
    name: "metricgrid-mcp",
    version: VERSION,
  });

  // 1. Tools (4 live v0.2 Actors)
  for (const tool of METRICGRID_TOOLS) {
    server.tool(
      tool.toolName,
      tool.description,
      tool.inputShape,
      async (args, extra) => {
        try {
          const progressToken = extra._meta?.progressToken;
          let lastProgress = -1;
          const result = await runMetricGridActor(
            tool.actorId,
            tool.actorSlug,
            args as Record<string, unknown>,
            clientOptions,
            {
              signal: extra.signal,
              onProgress:
                progressToken === undefined
                  ? undefined
                  : (elapsedMs, totalMs, message) => {
                      lastProgress = Math.max(elapsedMs, lastProgress + 1);
                      extra
                        .sendNotification({
                          method: "notifications/progress",
                          params: { progressToken, progress: lastProgress, total: totalMs, message },
                        })
                        .catch(() => {});
                    },
            }
          );

          const items = result.noChanges ? [] : result.items;
          const base = {
            actor: tool.actorSlug,
            pricePer1k: tool.pricePer1k,
            runId: result.runId,
            datasetId: result.datasetId,
            ...(result.statusMessage ? { statusMessage: result.statusMessage } : {}),
          };
          const summary = result.partial
            ? {
                ...base,
                status: "partial",
                runStatus: result.runStatus,
                runUrl: runConsoleUrl(result.runId),
                message: `${result.partialReason}. ${["FAILED", "TIMED-OUT", "ABORTED"].includes(result.runStatus) ? "The run has stopped" : "The run could not be confirmed stopped and will end at its own time limit"}; these are the ${items.length} rows it saved. For more, retry with a lower maxItems or narrower filters, or raise METRICGRID_TIMEOUT_MS if your MCP client allows longer calls.`,
                count: items.length,
                items,
              }
            : {
                ...base,
                status: result.noChanges ? "no_changes" : "ok",
                count: items.length,
                items,
              };

          return {
            ...(result.partial && items.length === 0 ? { isError: true } : {}),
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
    "screen_uk_company",
    "Run a UK KYB check on a company name or number (Companies House + PSCs + London Gazette insolvency).",
    { query: z.string().describe("UK company name or 8-char Companies House number") },
    ({ query }) => ({
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: `${callText("lookup_uk_company", { ...ukLookupArgs(query), includeOfficers: true, includePsc: true, includeGazetteInsolvency: true })} Return company status, active directors, persons with significant control (PSCs), and any London Gazette insolvency notices.`,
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
            text: `${callText("search_sec_form_d", { excludePooledFunds: true, maxItems: 20, ...(state ? { state } : {}), ...(minAmountUsd ? { minOfferingAmount: Math.max(0, Math.round(Number(minAmountUsd) || 1000000)) } : {}) })} Present a clean table of net-new operating startups, amount sold, industry group, and executive contacts.`,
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
            text: `${callText("search_sam_gov", { keywords: keyword, noticeTypes: ["solicitation", "combined", "presolicitation", "sources-sought"], includePastAwards: true, maxItems: 15 })} Summarize top open opportunities, response deadlines, set-aside type, agency, and the NAICS market award history.`,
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
            text: `${callText("search_eu_uk_tenders", { keywords: keyword, maxItems: 15 })} Summarize buyer country, estimated value, submission deadline, CPV codes, and direct notice links.`,
          },
        },
      ],
    })
  );

  return server;
}
