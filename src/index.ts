#!/usr/bin/env node
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { createMetricGridServer } from "./server.js";

async function main(): Promise<void> {
  const server = createMetricGridServer();
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((err) => {
  console.error("Fatal error starting metricgrid-mcp:", err);
  process.exit(1);
});
