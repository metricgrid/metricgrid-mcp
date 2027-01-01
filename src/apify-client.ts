import { VERSION } from "./cli.js";

/** Total time budget for one tool call. Kept under the 60 s default request timeout of MCP clients. */
export const DEFAULT_TIMEOUT_MS = 50_000;

const TERMINAL_STATUSES = new Set(["SUCCEEDED", "FAILED", "TIMED-OUT", "ABORTED"]);

export interface ApifyClientOptions {
  token?: string;
  baseUrl?: string;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
}

export interface RunHooks {
  /** Aborts the Apify run when the MCP client cancels the call. */
  signal?: AbortSignal;
  onProgress?: (elapsedMs: number, totalMs: number, message: string) => void;
}

export interface RunActorResult {
  actorId: string;
  actorSlug: string;
  runId: string;
  datasetId: string;
  runStatus: string;
  statusMessage?: string;
  /** True when the run did not finish normally; items holds whatever it saved. */
  partial: boolean;
  partialReason?: string;
  items: Record<string, unknown>[];
  noChanges: boolean;
}

interface ApifyRun {
  id: string;
  status: string;
  defaultDatasetId: string;
  statusMessage?: string | null;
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

export function runConsoleUrl(runId: string): string {
  return `https://console.apify.com/view/runs/${runId}`;
}

function resolveTimeout(option?: number): number {
  const value = option ?? Number(process.env.METRICGRID_TIMEOUT_MS ?? DEFAULT_TIMEOUT_MS);
  return Number.isFinite(value) && value > 0 ? value : DEFAULT_TIMEOUT_MS;
}

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    if (ms <= 0 || signal?.aborted) return resolve();
    const done = () => {
      clearTimeout(timer);
      signal?.removeEventListener("abort", done);
      resolve();
    };
    const timer = setTimeout(done, ms);
    signal?.addEventListener("abort", done, { once: true });
  });
}

const isTerminal = (run: ApifyRun) => TERMINAL_STATUSES.has(run.status);
const errorText = (err: unknown) => (err instanceof Error ? err.message : String(err));

export async function runMetricGridActor(
  actorId: string,
  actorSlug: string,
  input: Record<string, unknown>,
  options: ApifyClientOptions = {},
  hooks: RunHooks = {}
): Promise<RunActorResult> {
  const token = options.token ?? process.env.APIFY_TOKEN;
  if (!token || !token.trim()) {
    throw new ApifyClientError(
      "Missing APIFY_TOKEN environment variable. Set APIFY_TOKEN to your Apify API token (https://console.apify.com/settings/integrations)."
    );
  }

  const baseUrl = (options.baseUrl ?? "https://api.apify.com").replace(/\/$/, "");
  const timeoutMs = resolveTimeout(options.timeoutMs);
  const fetchImpl = options.fetchImpl ?? fetch;

  // Time kept back for stopping the run and reading its dataset.
  const cleanupMs = Math.min(8_000, timeoutMs * 0.15);
  const waitMs = timeoutMs - cleanupMs;
  // The Actor's own timeout ends before our wait does, so Actors that watch it save their rows in time.
  const actorTimeoutSecs = Math.max(1, Math.floor((waitMs * 0.9) / 1000));
  const startedAt = Date.now();
  const waitDeadline = startedAt + waitMs;

  async function api<T>(path: string, init: RequestInit, limitMs: number, cancel?: AbortSignal): Promise<T> {
    const controller = new AbortController();
    const abort = () => controller.abort();
    const timer = setTimeout(abort, Math.max(1, limitMs));
    cancel?.addEventListener("abort", abort, { once: true });
    if (cancel?.aborted) abort();
    try {
      const response = await fetchImpl(`${baseUrl}${path}`, {
        ...init,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
          "User-Agent": `@metricgrid/mcp-server/${VERSION}`,
        },
        signal: controller.signal,
      });
      if (!response.ok) {
        const bodyText = (await response.text().catch(() => "")).slice(0, 500);
        throw new ApifyClientError(
          `Apify API returned HTTP ${response.status} for ${actorSlug}${bodyText ? `: ${bodyText}` : ""}`,
          response.status
        );
      }
      return (await response.json()) as T;
    } catch (err) {
      if (err instanceof ApifyClientError) throw err;
      throw new ApifyClientError(
        controller.signal.aborted
          ? `Apify request for ${actorSlug} was interrupted or timed out.`
          : `Network error calling Apify Actor ${actorSlug}: ${errorText(err)}`
      );
    } finally {
      clearTimeout(timer);
      cancel?.removeEventListener("abort", abort);
    }
  }

  const getRun = async (path: string, method: string, limitMs: number, cancel?: AbortSignal) =>
    (await api<{ data: ApifyRun }>(path, { method }, limitMs, cancel)).data;

  // Start without waiting, so the run ID is known even if the client cancels meanwhile.
  let run = (
    await api<{ data: ApifyRun }>(
      `/v2/acts/${encodeURIComponent(actorId)}/runs?timeout=${actorTimeoutSecs}`,
      { method: "POST", body: JSON.stringify(stripUndefined(input)) },
      Math.min(waitMs, 30_000)
    )
  ).data;
  const runPath = `/v2/actor-runs/${encodeURIComponent(run.id)}`;

  let stopReason: string | undefined;
  let pollFailures = 0;
  while (!isTerminal(run) && !hooks.signal?.aborted) {
    const remaining = waitDeadline - Date.now();
    if (remaining <= 0) break;
    hooks.onProgress?.(Date.now() - startedAt, timeoutMs, `Waiting for Apify run ${run.id} (${run.status})`);
    const pollSecs = Math.min(10, Math.floor(remaining / 1000));
    const pollStart = Date.now();
    try {
      run = await getRun(`${runPath}?waitForFinish=${pollSecs}`, "GET", remaining + cleanupMs / 4, hooks.signal);
      pollFailures = 0;
    } catch (err) {
      if (hooks.signal?.aborted) break;
      if (++pollFailures >= 3) {
        stopReason = `Lost contact with the Apify run (${errorText(err)})`;
        break;
      }
    }
    if (!isTerminal(run) && Date.now() - pollStart < 500) {
      await sleep(Math.min(500, waitDeadline - Date.now()), hooks.signal);
    }
  }

  if (!isTerminal(run)) {
    stopReason ??= hooks.signal?.aborted
      ? "The tool call was cancelled"
      : `The run did not finish within ${timeoutMs}ms`;
    for (let attempt = 0; attempt < 2 && !isTerminal(run); attempt++) {
      try {
        run = await getRun(`${runPath}/abort`, "POST", cleanupMs / 2);
      } catch {
        run = await getRun(runPath, "GET", cleanupMs / 4).catch(() => run);
      }
    }
    if (!isTerminal(run)) {
      const settleSecs = Math.max(0, Math.floor(cleanupMs / 4000));
      run = await getRun(`${runPath}?waitForFinish=${settleSecs}`, "GET", cleanupMs / 2).catch(() => run);
    }
  }

  if (hooks.signal?.aborted) {
    throw new ApifyClientError(`Tool call cancelled; Apify run ${run.id} is ${run.status}.`);
  }

  const fetchMs = Math.max(cleanupMs / 2, Math.min(15_000, (startedAt + timeoutMs - Date.now()) / 2));
  const itemsPath = `/v2/datasets/${encodeURIComponent(run.defaultDatasetId)}/items?clean=true&format=json`;
  let data: unknown;
  try {
    data = await api<unknown>(itemsPath, { method: "GET" }, fetchMs).catch(() =>
      api<unknown>(itemsPath, { method: "GET" }, fetchMs)
    );
  } catch (err) {
    throw new ApifyClientError(
      `Could not read results of Apify run ${run.id} (dataset ${run.defaultDatasetId}): ${errorText(err)} Open ${runConsoleUrl(run.id)} to see them.`
    );
  }

  const items = Array.isArray(data) ? (data as Record<string, unknown>[]) : [];
  const noChanges = items.length === 0 || (items.length === 1 && items[0]?._status === "no_changes");
  const partial = run.status !== "SUCCEEDED";

  return {
    actorId,
    actorSlug,
    runId: run.id,
    datasetId: run.defaultDatasetId,
    runStatus: run.status,
    ...(run.statusMessage ? { statusMessage: run.statusMessage } : {}),
    partial,
    ...(partial
      ? {
          partialReason:
            stopReason ??
            (run.status === "TIMED-OUT"
              ? `The run reached its ${actorTimeoutSecs}s time limit`
              : `The run ended with status ${run.status}`),
        }
      : {}),
    items,
    noChanges,
  };
}
