export interface ApifyClientOptions {
  token?: string;
  baseUrl?: string;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
}

export interface RunActorResult {
  actorId: string;
  actorSlug: string;
  items: Record<string, unknown>[];
  noChanges: boolean;
}

export class ApifyClientError extends Error {
  readonly status?: number;
  constructor(message: string, status?: number) {
    super(message);
    this.name = "ApifyClientError";
    this.status = status;
  }
}

export function stripUndefined(obj: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) out[k] = v;
  }
  return out;
}

export async function runMetricGridActor(
  actorId: string,
  actorSlug: string,
  input: Record<string, unknown>,
  options: ApifyClientOptions = {}
): Promise<RunActorResult> {
  const token = options.token ?? process.env.APIFY_TOKEN;
  if (!token || !token.trim()) {
    throw new ApifyClientError(
      "Missing APIFY_TOKEN environment variable. Set APIFY_TOKEN to your Apify API token (https://console.apify.com/settings/integrations)."
    );
  }

  const baseUrl = (options.baseUrl ?? "https://api.apify.com").replace(/\/$/, "");
  const timeoutMs = options.timeoutMs ?? Number(process.env.METRICGRID_TIMEOUT_MS ?? 120_000);
  const fetchImpl = options.fetchImpl ?? fetch;

  const url = `${baseUrl}/v2/acts/${encodeURIComponent(actorId)}/run-sync-get-dataset-items?clean=true&format=json`;
  const payload = stripUndefined(input);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  let response: Response;
  try {
    response = await fetchImpl(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        "User-Agent": "@metricgrid/mcp-server/0.2.0",
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
  } catch (err) {
    const isAbort = err instanceof Error && err.name === "AbortError";
    if (isAbort) {
      throw new ApifyClientError(
        `Apify Actor ${actorSlug} timed out after ${timeoutMs}ms. Try lowering maxItems or increasing METRICGRID_TIMEOUT_MS.`
      );
    }
    throw new ApifyClientError(
      `Network error calling Apify Actor ${actorSlug}: ${err instanceof Error ? err.message : String(err)}`
    );
  } finally {
    clearTimeout(timer);
  }

  if (!response.ok) {
    let bodyText = "";
    try {
      bodyText = (await response.text()).slice(0, 500);
    } catch {
      bodyText = "";
    }
    throw new ApifyClientError(
      `Apify API returned HTTP ${response.status} for ${actorSlug}${bodyText ? `: ${bodyText}` : ""}`,
      response.status
    );
  }

  const data = await response.json();
  const items = Array.isArray(data) ? (data as Record<string, unknown>[]) : [];
  const noChanges =
    items.length === 0 ||
    (items.length === 1 && items[0]?._status === "no_changes");

  return {
    actorId,
    actorSlug,
    items,
    noChanges,
  };
}
