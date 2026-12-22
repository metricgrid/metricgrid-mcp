import { describe, it, expect, vi } from "vitest";
import { readFileSync, existsSync } from "node:fs";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { METRICGRID_TOOLS } from "../src/actors.js";
import { runMetricGridActor, ApifyClientError } from "../src/apify-client.js";
import { createMetricGridServer } from "../src/server.js";

const LIVE_SCHEMA_PATHS: Record<string, string> = {
  search_sam_gov:
    "/workspace/metricgrid-wave1/apify-actor-portfolio/actors/sam-gov-contracts-extractor/.actor/input_schema.json",
  search_sec_form_d:
    "/workspace/metricgrid-wave1/apify-actor-portfolio/actors/sec-form-d-funding-extractor/.actor/input_schema.json",
  lookup_fmcsa_carrier:
    "/workspace/metricgrid-wave1/apify-actor-portfolio/actors/fmcsa-dot-carrier-extractor/.actor/input_schema.json",
  search_eu_uk_tenders:
    "/workspace/metricgrid-wave2/actors/eu-uk-public-tenders-extractor/.actor/input_schema.json",
  lookup_uk_company:
    "/workspace/metricgrid-wave2/actors/uk-companies-house-extractor/.actor/input_schema.json",
};

describe("MetricGrid MCP Server — Tool Registration & Schema Parity", () => {
  it("registers all 5 MetricGrid tools over MCP protocol", async () => {
    const server = createMetricGridServer({ token: "test-token" });
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    const client = new Client({ name: "test-client", version: "1.0.0" });

    await Promise.all([server.connect(serverTransport), client.connect(clientTransport)]);

    const { tools } = await client.listTools();
    const names = tools.map((t) => t.name).sort();
    expect(names).toEqual([
      "lookup_fmcsa_carrier",
      "lookup_uk_company",
      "search_eu_uk_tenders",
      "search_sam_gov",
      "search_sec_form_d",
    ]);

    for (const tool of tools) {
      expect(tool.description).toBeTruthy();
      expect(tool.inputSchema.type).toBe("object");
    }

    await client.close();
    await server.close();
  });

  it("matches every live v0.2 Actor input_schema.json field name 1-to-1", () => {
    for (const tool of METRICGRID_TOOLS) {
      const schemaPath = LIVE_SCHEMA_PATHS[tool.toolName];
      if (!schemaPath || !existsSync(schemaPath)) continue;

      const liveSchema = JSON.parse(readFileSync(schemaPath, "utf8")) as {
        properties: Record<string, unknown>;
      };
      const liveKeys = Object.keys(liveSchema.properties).sort();
      const mcpKeys = Object.keys(tool.inputShape).sort();

      expect(mcpKeys, `Field mismatch for ${tool.toolName}`).toEqual(liveKeys);
    }
  });
});

describe("MetricGrid Apify Client & Mocked MCP Invocation", () => {
  it("calls Apify run-sync-get-dataset-items with Bearer auth and exact payload", async () => {
    const mockFetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify([
          {
            dotNumber: "1234567",
            legalName: "ACME FREIGHT LLC",
            delta_status: "new",
          },
        ]),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );

    const server = createMetricGridServer({
      token: "apify_api_mock_token",
      fetchImpl: mockFetch as unknown as typeof fetch,
    });
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    const client = new Client({ name: "test-client", version: "1.0.0" });
    await Promise.all([server.connect(serverTransport), client.connect(clientTransport)]);

    const res = await client.callTool({
      name: "lookup_fmcsa_carrier",
      arguments: {
        dotNumber: "1234567",
        includeMotusJoin: true,
        flattenForClay: true,
        deltaMode: "new_and_changed",
      },
    });

    expect(mockFetch).toHaveBeenCalledTimes(1);
    const [url, init] = mockFetch.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(
      "https://api.apify.com/v2/acts/WDGGrFaaUrFBqWQCS/run-sync-get-dataset-items?clean=true&format=json"
    );
    expect((init.headers as Record<string, string>).Authorization).toBe(
      "Bearer apify_api_mock_token"
    );
    expect(JSON.parse(init.body as string)).toEqual({
      dotNumber: "1234567",
      includeMotusJoin: true,
      flattenForClay: true,
      deltaMode: "new_and_changed",
    });

    expect(res.isError).toBeFalsy();
    const text = (res.content as { type: string; text: string }[])[0].text;
    const parsed = JSON.parse(text);
    expect(parsed.status).toBe("ok");
    expect(parsed.count).toBe(1);
    expect(parsed.items[0].dotNumber).toBe("1234567");

    await client.close();
    await server.close();
  });

  it("handles deltaMode _status: no_changes cleanly", async () => {
    const mockFetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify([{ _status: "no_changes" }]), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    );

    const result = await runMetricGridActor(
      "rBfY4nammhKe9o21q",
      "metricgrid/sam-gov-contracts-extractor",
      { deltaMode: "new_only" },
      { token: "tok", fetchImpl: mockFetch as unknown as typeof fetch }
    );
    expect(result.noChanges).toBe(true);
  });

  it("throws clear ApifyClientError when APIFY_TOKEN is missing", async () => {
    const prev = process.env.APIFY_TOKEN;
    delete process.env.APIFY_TOKEN;
    try {
      await expect(
        runMetricGridActor("rBfY4nammhKe9o21q", "metricgrid/sam-gov-contracts-extractor", {})
      ).rejects.toThrow(ApifyClientError);
    } finally {
      if (prev !== undefined) process.env.APIFY_TOKEN = prev;
    }
  });

  it("surfaces HTTP 401/429 errors cleanly", async () => {
    const mockFetch = vi
      .fn()
      .mockResolvedValue(new Response("Invalid token", { status: 401 }));

    await expect(
      runMetricGridActor(
        "dprP72ocPDHIp5Y5b",
        "metricgrid/sec-form-d-funding-extractor",
        { excludePooledFunds: true },
        { token: "bad", fetchImpl: mockFetch as unknown as typeof fetch }
      )
    ).rejects.toThrow(/HTTP 401/);
  });
});

describe("MetricGrid MCP Resources & Workflow Prompts", () => {
  it("exposes metricgrid://catalog resource and 5 workflow prompts", async () => {
    const server = createMetricGridServer({ token: "test-token" });
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    const client = new Client({ name: "test-client", version: "1.0.0" });
    await Promise.all([server.connect(serverTransport), client.connect(clientTransport)]);

    const { resources } = await client.listResources();
    expect(resources.map((r) => r.uri)).toContain("metricgrid://catalog");

    const catalogRes = await client.readResource({ uri: "metricgrid://catalog" });
    const catalogJson = JSON.parse((catalogRes.contents[0] as { text: string }).text);
    expect(catalogJson.tools).toHaveLength(5);
    expect(catalogJson.startFeeUsd).toBe(0);

    const { prompts } = await client.listPrompts();
    expect(prompts.map((p) => p.name).sort()).toEqual([
      "find_eu_uk_tenders",
      "find_federal_contracts",
      "find_funded_startups",
      "screen_uk_company",
      "vet_us_carrier",
    ]);

    const promptRes = await client.getPrompt({
      name: "vet_us_carrier",
      arguments: { dotNumber: "2845120" },
    });
    expect((promptRes.messages[0].content as { text: string }).text).toContain("2845120");

    await client.close();
    await server.close();
  });
});
