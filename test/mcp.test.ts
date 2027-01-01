import { describe, it, expect, vi } from "vitest";
import { readFileSync, existsSync } from "node:fs";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { METRICGRID_TOOLS } from "../src/actors.js";
import { runMetricGridActor, ApifyClientError, DEFAULT_TIMEOUT_MS } from "../src/apify-client.js";
import { z } from "zod";
import { createMetricGridServer } from "../src/server.js";

const LIVE_SCHEMA_PATHS: Record<string, string> = {
  search_sam_gov:
    "/workspace/metricgrid-wave1/apify-actor-portfolio/actors/sam-gov-contracts-extractor/.actor/input_schema.json",
  search_sec_form_d:
    "/workspace/metricgrid-wave1/apify-actor-portfolio/actors/sec-form-d-funding-extractor/.actor/input_schema.json",
  search_eu_uk_tenders:
    "/workspace/metricgrid-wave2/actors/eu-uk-public-tenders-extractor/.actor/input_schema.json",
  lookup_uk_company:
    "/workspace/metricgrid-wave2/actors/uk-companies-house-extractor/.actor/input_schema.json",
};

describe("MetricGrid MCP Server — Tool Registration & Schema Parity", () => {
  it("registers exactly the 4 live MetricGrid tools over MCP protocol", async () => {
    const server = createMetricGridServer({ token: "test-token" });
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    const client = new Client({ name: "test-client", version: "1.0.0" });

    await Promise.all([server.connect(serverTransport), client.connect(clientTransport)]);

    const { tools } = await client.listTools();
    const names = tools.map((t) => t.name).sort();
    expect(names).toEqual([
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

type FakeOptions = {
  items?: Record<string, unknown>[];
  /** Status returned by each poll; the last one repeats. */
  polls?: string[];
  startStatus?: number;
  itemsStatus?: number;
};

function fakeApify({ items = [], polls = ["SUCCEEDED"], startStatus = 201, itemsStatus = 200 }: FakeOptions = {}) {
  let status = "RUNNING";
  let pollIndex = 0;
  const calls: { method: string; url: URL; init: RequestInit }[] = [];
  const json = (body: unknown, code = 200) =>
    new Response(JSON.stringify(body), { status: code, headers: { "Content-Type": "application/json" } });
  const run = () => ({ data: { id: "run123", status, defaultDatasetId: "ds456" } });

  const fetchImpl = vi.fn(async (input: string | URL | Request, init: RequestInit = {}) => {
    const url = new URL(String(input));
    const method = init.method ?? "GET";
    calls.push({ method, url, init });
    if (method === "POST" && url.pathname.endsWith("/runs")) {
      return startStatus >= 400 ? new Response("Invalid token", { status: startStatus }) : json(run(), startStatus);
    }
    if (method === "POST" && url.pathname === "/v2/actor-runs/run123/abort") {
      status = "ABORTED";
      return json(run());
    }
    if (method === "GET" && url.pathname === "/v2/actor-runs/run123") {
      if (status === "RUNNING") status = polls[Math.min(pollIndex++, polls.length - 1)];
      return json(run());
    }
    if (method === "GET" && url.pathname === "/v2/datasets/ds456/items") {
      return itemsStatus >= 400 ? new Response("nope", { status: itemsStatus }) : json(items);
    }
    return new Response("unexpected " + url.pathname, { status: 404 });
  }) as unknown as typeof fetch;

  const aborted = () => calls.some((c) => c.url.pathname.endsWith("/abort"));
  return { fetchImpl, calls, aborted };
}

async function connect(options: Parameters<typeof createMetricGridServer>[0]) {
  const server = createMetricGridServer(options);
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  const client = new Client({ name: "test-client", version: "1.0.0" });
  await Promise.all([server.connect(serverTransport), client.connect(clientTransport)]);
  const close = async () => {
    await client.close();
    await server.close();
  };
  return { client, close };
}

const body = (res: { content?: unknown }) => JSON.parse((res.content as { text: string }[])[0].text);

describe("MetricGrid Apify Client & Mocked MCP Invocation", () => {
  it("starts a time-limited Apify run with Bearer auth and exact payload, then returns its dataset", async () => {
    const apify = fakeApify({
      items: [{ solicitationNumber: "W912DY26R0001", title: "Example opportunity", delta_status: "new" }],
    });
    const { client, close } = await connect({ token: "apify_api_mock_token", fetchImpl: apify.fetchImpl });

    const input = { solicitationNumber: "W912DY26R0001", flattenForClay: true, deltaMode: "new_and_changed" };
    const res = await client.callTool({ name: "search_sam_gov", arguments: input });

    const start = apify.calls[0];
    expect(start.url.pathname).toBe("/v2/acts/rBfY4nammhKe9o21q/runs");
    const actorTimeout = Number(start.url.searchParams.get("timeout"));
    expect(actorTimeout).toBeGreaterThan(0);
    expect(actorTimeout * 1000).toBeLessThan(DEFAULT_TIMEOUT_MS);
    expect((start.init.headers as Record<string, string>).Authorization).toBe("Bearer apify_api_mock_token");
    expect(JSON.parse(start.init.body as string)).toEqual(input);

    const read = apify.calls.at(-1)!;
    expect(read.url.pathname).toBe("/v2/datasets/ds456/items");
    expect(read.url.searchParams.get("clean")).toBe("true");
    expect(apify.aborted()).toBe(false);

    expect(res.isError).toBeFalsy();
    const parsed = body(res);
    expect(parsed.status).toBe("ok");
    expect(parsed.count).toBe(1);
    expect(parsed.items[0].solicitationNumber).toBe("W912DY26R0001");
    await close();
  });

  it("keeps the default time budget under the 60 s MCP client default", () => {
    expect(DEFAULT_TIMEOUT_MS).toBeLessThan(60_000);
  });

  it("aborts a run that outlives the wait and returns the rows it saved", async () => {
    const apify = fakeApify({ items: [{ cik: "1" }, { cik: "2" }], polls: ["RUNNING"] });
    const { client, close } = await connect({ token: "tok", timeoutMs: 300, fetchImpl: apify.fetchImpl });

    const began = Date.now();
    const res = await client.callTool({ name: "search_sec_form_d", arguments: { maxItems: 500 } });
    expect(Date.now() - began).toBeLessThan(2_000);

    expect(apify.aborted()).toBe(true);
    const abortAt = apify.calls.findIndex((c) => c.url.pathname.endsWith("/abort"));
    const readAt = apify.calls.findIndex((c) => c.url.pathname.startsWith("/v2/datasets/"));
    expect(readAt).toBeGreaterThan(abortAt);

    expect(res.isError).toBeFalsy();
    const parsed = body(res);
    expect(parsed).toMatchObject({ status: "partial", runId: "run123", datasetId: "ds456", runStatus: "ABORTED", count: 2 });
    expect(parsed.runUrl).toContain("run123");
    expect(parsed.message).toMatch(/did not finish/);
    await close();
  });

  it("returns rows saved by a run that hit its own time limit or failed", async () => {
    for (const finalStatus of ["TIMED-OUT", "FAILED"]) {
      const apify = fakeApify({ items: [{ cik: "1" }], polls: [finalStatus] });
      const { client, close } = await connect({ token: "tok", fetchImpl: apify.fetchImpl });
      const res = await client.callTool({ name: "search_sec_form_d", arguments: {} });
      expect(res.isError).toBeFalsy();
      expect(body(res)).toMatchObject({ status: "partial", runStatus: finalStatus, count: 1 });
      expect(apify.aborted()).toBe(false);
      await close();
    }
  });

  it("flags a stopped run with no saved rows as an error that names the run", async () => {
    const apify = fakeApify({ items: [], polls: ["RUNNING"] });
    const { client, close } = await connect({ token: "tok", timeoutMs: 200, fetchImpl: apify.fetchImpl });
    const res = await client.callTool({ name: "lookup_uk_company", arguments: { searchQuery: "tesco" } });
    expect(apify.aborted()).toBe(true);
    expect(res.isError).toBe(true);
    expect(body(res)).toMatchObject({ status: "partial", runId: "run123", datasetId: "ds456", count: 0 });
    await close();
  });

  it("aborts the Apify run when the MCP client cancels the call", async () => {
    const apify = fakeApify({ polls: ["RUNNING"] });
    const { client, close } = await connect({ token: "tok", timeoutMs: 30_000, fetchImpl: apify.fetchImpl });
    const controller = new AbortController();
    const call = client.callTool({ name: "search_eu_uk_tenders", arguments: {} }, undefined, { signal: controller.signal });
    await vi.waitFor(() => expect(apify.calls.length).toBeGreaterThan(1));
    controller.abort();
    await expect(call).rejects.toThrow();
    await vi.waitFor(() => expect(apify.aborted()).toBe(true));
    await close();
  });

  it("aborts the run when polling keeps failing", async () => {
    const apify = fakeApify({ items: [{ cik: "1" }], polls: ["RUNNING"] });
    const flaky = (async (input: string, init: RequestInit = {}) => {
      if (init.method === "GET" && String(input).includes("/actor-runs/") && !apify.aborted()) {
        throw new Error("socket hang up");
      }
      return apify.fetchImpl(input, init);
    }) as unknown as typeof fetch;
    const result = await runMetricGridActor("dprP72ocPDHIp5Y5b", "metricgrid/sec-form-d-funding-extractor", {}, {
      token: "tok",
      timeoutMs: 20_000,
      fetchImpl: flaky,
    });
    expect(apify.aborted()).toBe(true);
    expect(result.partial).toBe(true);
    expect(result.items).toHaveLength(1);
  });

  it("names the run and dataset when results cannot be read", async () => {
    const apify = fakeApify({ itemsStatus: 500 });
    await expect(
      runMetricGridActor("dprP72ocPDHIp5Y5b", "metricgrid/sec-form-d-funding-extractor", {}, {
        token: "tok",
        fetchImpl: apify.fetchImpl,
      })
    ).rejects.toThrow(/run123.*ds456/);
  });

  it("sends progress notifications when the client asks for them", async () => {
    const apify = fakeApify({ items: [{ cik: "1" }], polls: ["RUNNING", "SUCCEEDED"] });
    const { client, close } = await connect({ token: "tok", fetchImpl: apify.fetchImpl });
    const seen: number[] = [];
    await client.callTool({ name: "search_sec_form_d", arguments: {} }, undefined, {
      onprogress: (p) => seen.push(p.progress),
    });
    expect(seen.length).toBeGreaterThanOrEqual(2);
    expect(seen[1]).toBeGreaterThan(seen[0]);
    await close();
  });

  it("handles deltaMode _status: no_changes cleanly", async () => {
    const apify = fakeApify({ items: [{ _status: "no_changes" }] });
    const result = await runMetricGridActor(
      "rBfY4nammhKe9o21q",
      "metricgrid/sam-gov-contracts-extractor",
      { deltaMode: "new_only" },
      { token: "tok", fetchImpl: apify.fetchImpl }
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
    const apify = fakeApify({ startStatus: 401 });
    await expect(
      runMetricGridActor(
        "dprP72ocPDHIp5Y5b",
        "metricgrid/sec-form-d-funding-extractor",
        { excludePooledFunds: true },
        { token: "bad", fetchImpl: apify.fetchImpl }
      )
    ).rejects.toThrow(/HTTP 401/);
  });
});

describe("MetricGrid MCP Resources & Workflow Prompts", () => {
  it("exposes metricgrid://catalog resource and 4 workflow prompts", async () => {
    const server = createMetricGridServer({ token: "test-token" });
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    const client = new Client({ name: "test-client", version: "1.0.0" });
    await Promise.all([server.connect(serverTransport), client.connect(clientTransport)]);

    const { resources } = await client.listResources();
    expect(resources.map((r) => r.uri)).toContain("metricgrid://catalog");

    const catalogRes = await client.readResource({ uri: "metricgrid://catalog" });
    const catalogJson = JSON.parse((catalogRes.contents[0] as { text: string }).text);
    expect(catalogJson.tools).toHaveLength(4);
    expect(catalogJson.startFeeUsd).toBe(0);

    const { prompts } = await client.listPrompts();
    expect(prompts.map((p) => p.name).sort()).toEqual([
      "find_eu_uk_tenders",
      "find_federal_contracts",
      "find_funded_startups",
      "screen_uk_company",
    ]);

    const promptRes = await client.getPrompt({
      name: "screen_uk_company",
      arguments: { query: "00445790" },
    });
    expect((promptRes.messages[0].content as { text: string }).text).toContain("00445790");

    await client.close();
    await server.close();
  });

  it("only references parameters that exist in the called tool's schema, in every prompt", async () => {
    const { client, close } = await connect({ token: "test-token" });
    const { prompts } = await client.listPrompts();
    expect(prompts.length).toBeGreaterThan(0);

    for (const prompt of prompts) {
      for (const sample of ["1000000", "cybersecurity"]) {
        const args = Object.fromEntries((prompt.arguments ?? []).map((a) => [a.name, sample]));
        const res = await client.getPrompt({ name: prompt.name, arguments: args });
        const text = res.messages.map((m) => (m.content as { text: string }).text).join("\n");

        const toolName = /Call (\w+) with /.exec(text)?.[1];
        const tool = METRICGRID_TOOLS.find((t) => t.toolName === toolName);
        expect(tool, `${prompt.name} calls unknown tool ${toolName}`).toBeDefined();

        const refs = [...text.matchAll(/\b([A-Za-z_]\w*)=((?:"(?:[^"\\]|\\.)*")|\[[^\]]*\]|[^,\s]+?)(?=, |\. |$)/g)];
        expect(refs.length, `${prompt.name} references no parameters`).toBeGreaterThan(0);
        expect(refs.length).toBe((text.match(/\w=/g) ?? []).length);

        for (const [, name, raw] of refs) {
          expect(Object.keys(tool!.inputShape), `${prompt.name}: ${name}`).toContain(name);
          const schema = tool!.inputShape[name] as z.ZodTypeAny;
          expect(schema.safeParse(JSON.parse(raw)).success, `${prompt.name}: ${name}=${raw}`).toBe(true);
        }
      }
    }
    await close();
  });

  it("uses keywords in the search prompts and open notice types for SAM.gov", async () => {
    const { client, close } = await connect({ token: "test-token" });
    const textOf = async (name: string) =>
      ((await client.getPrompt({ name, arguments: { keyword: "cloud" } })).messages[0].content as { text: string }).text;
    const sam = await textOf("find_federal_contracts");
    expect(sam).toContain('keywords="cloud"');
    expect(sam).toContain('"solicitation"');
    expect(sam).not.toContain('"award"');
    expect(await textOf("find_eu_uk_tenders")).toContain('keywords="cloud"');
    await close();
  });
});
