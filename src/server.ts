import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { METRICGRID_TOOLS } from "./actors.js";
import { runMetricGridActor, type ApifyClientOptions } from "./apify-client.js";

export function createMetricGridServer(clientOptions: ApifyClientOptions = {}): McpServer {
  const server = new McpServer({
    name: "metricgrid-mcp",
    version: "0.2.1",
  });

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

  return server;
}
