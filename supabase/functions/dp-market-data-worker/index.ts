import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-worker-secret",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

type MarketDataJob = {
  job_id: string;
  provider: string;
  provider_symbol_id: number;
  security_id: string;
  provider_symbol: string;
  exchange: string | null;
  currency: string | null;
  period_start: string;
  period_end: string;
  attempt_count: number;
  max_attempts: number;
};

type NormalizedPrice = {
  date: string;
  open?: number | string | null;
  high?: number | string | null;
  low?: number | string | null;
  close: number | string;
  adjusted_close?: number | string | null;
  volume?: number | string | null;
  currency?: string | null;
  // Only populate this when the provider supplies an actual market timestamp.
  provider_timestamp?: string | null;
};

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

function normalizeNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function normalizeDate(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const date = value.slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : null;
}

async function fetchSparceroIexPrices(
  job: MarketDataJob,
  apiKey: string,
): Promise<NormalizedPrice[]> {
  const endpoint = new URL(
    `https://iex.sparcero.com/api/1.0/files/ticker/ohclv/${encodeURIComponent(job.provider_symbol)}.jsonl`,
  );
  endpoint.searchParams.set("from", job.period_start);
  endpoint.searchParams.set("to", job.period_end);
  endpoint.searchParams.set("prices", "decimal");
  endpoint.searchParams.set("api_key", apiKey);

  const response = await fetch(endpoint, {
    headers: { Accept: "application/json, application/x-ndjson" },
    signal: AbortSignal.timeout(25_000),
  });
  const body = await response.text();
  if (!response.ok) {
    throw new Error(`Sparcero IEX antwortete mit HTTP ${response.status}.`);
  }

  return body.split(/\r?\n/).filter((line) => line.trim().length > 0).map((line) => {
    let item: unknown;
    try {
      item = JSON.parse(line);
    } catch {
      throw new Error("Sparcero IEX lieferte eine ungültige JSON-Lines-Antwort.");
    }
    if (!isRecord(item)) throw new Error("Sparcero IEX lieferte einen ungültigen Kursdatensatz.");
    const date = normalizeDate(item.date);
    const close = normalizeNumber(item.close);
    if (!date || close === null) {
      throw new Error("Sparcero-IEX-Datensatz ohne gültiges Datum oder Schlusskurs.");
    }
    const timestampNs = normalizeNumber(item.last_timestamp);
    return {
      date,
      open: normalizeNumber(item.open),
      high: normalizeNumber(item.high),
      low: normalizeNumber(item.low),
      close,
      volume: normalizeNumber(item.volume),
      currency: "USD",
      provider_timestamp: timestampNs !== null && timestampNs > 0
        ? new Date(timestampNs / 1_000_000).toISOString()
        : null,
    };
  });
}

async function fetchSparceroMifidPrices(
  job: MarketDataJob,
  apiKey: string,
): Promise<NormalizedPrice[]> {
  // The internal provider symbol is stored as ISIN@MIC because the
  // queue's exchange field is the canonical Dividendenpilot exchange label.
  const [isin, operatingVenue, ...extra] = job.provider_symbol.split("@");
  if (!isin || !operatingVenue || extra.length > 0) {
    throw new Error("Sparcero MiFID benötigt ein verifiziertes Provider-Symbol im Format ISIN@MIC.");
  }
  const endpoint = new URL("https://mifid.sparcero.com/api/1.0/cgi/eod/");
  endpoint.searchParams.set("isin", isin);
  endpoint.searchParams.set("operatingVenue", operatingVenue);
  endpoint.searchParams.set("from", job.period_start);
  endpoint.searchParams.set("to", job.period_end);
  endpoint.searchParams.set("api_key", apiKey);

  const response = await fetch(endpoint, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(25_000),
  });
  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const message = isRecord(payload) && typeof payload.error === "string"
      ? payload.error
      : `HTTP ${response.status}`;
    throw new Error(`Sparcero MiFID: ${message.slice(0, 500)}`);
  }
  if (!isRecord(payload)) throw new Error("Sparcero MiFID lieferte keine gültige JSON-Antwort.");

  let currency = job.currency ?? "";
  let rows = currency && isRecord(payload[currency]) ? payload[currency] as Record<string, unknown> : null;
  if (!rows) {
    const entries = Object.entries(payload).filter((entry) => isRecord(entry[1]));
    if (entries.length === 1) {
      currency = entries[0][0];
      rows = entries[0][1] as Record<string, unknown>;
    }
  }
  if (!rows) {
    throw new Error("Sparcero MiFID lieferte keine Kursreihe in der erwarteten Wertpapierwährung.");
  }

  const prices: NormalizedPrice[] = [];
  for (const [dateValue, raw] of Object.entries(rows)) {
    if (!isRecord(raw) || raw.incomplete === true) continue;
    const date = normalizeDate(dateValue);
    const close = normalizeNumber(raw.c);
    if (!date || close === null) continue;
    const closeTimestamp = normalizeNumber(raw.ct);
    prices.push({
      date,
      open: normalizeNumber(raw.o),
      high: normalizeNumber(raw.h),
      low: normalizeNumber(raw.l),
      close,
      volume: normalizeNumber(raw.v),
      currency,
      provider_timestamp: closeTimestamp !== null && closeTimestamp > 0
        ? new Date(closeTimestamp * 1000).toISOString()
        : null,
    });
  }
  return prices;
}

async function fetchProviderPrices(
  job: MarketDataJob,
  apiKey: string,
): Promise<NormalizedPrice[]> {
  const provider = job.provider.toLowerCase();
  let endpoint: URL;

  if (provider === "sparcero_iex") {
    return await fetchSparceroIexPrices(job, apiKey);
  } else if (provider === "sparcero_mifid") {
    return await fetchSparceroMifidPrices(job, apiKey);
  } else if (provider === "twelve_data") {
    endpoint = new URL("https://api.twelvedata.com/time_series");
    endpoint.searchParams.set("symbol", job.provider_symbol);
    endpoint.searchParams.set("interval", "1day");
    endpoint.searchParams.set("start_date", job.period_start);
    endpoint.searchParams.set("end_date", job.period_end);
    endpoint.searchParams.set("outputsize", "5000");
    endpoint.searchParams.set("apikey", apiKey);
  } else if (provider === "eodhd") {
    endpoint = new URL(
      `https://eodhd.com/api/eod/${encodeURIComponent(job.provider_symbol)}`,
    );
    endpoint.searchParams.set("from", job.period_start);
    endpoint.searchParams.set("to", job.period_end);
    endpoint.searchParams.set("period", "d");
    endpoint.searchParams.set("fmt", "json");
    endpoint.searchParams.set("api_token", apiKey);
  } else {
    throw new Error(`Nicht unterstützter Kursanbieter: ${job.provider}`);
  }

  const response = await fetch(endpoint, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(25_000),
  });
  const payload: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(`${provider} antwortete mit HTTP ${response.status}.`);
  }

  if (provider === "eodhd") {
    if (!Array.isArray(payload)) {
      const providerMessage = isRecord(payload) && typeof payload.message === "string"
        ? payload.message
        : "Unerwartete Antwortstruktur.";
      throw new Error(`EODHD: ${providerMessage}`);
    }

    return payload.map((item): NormalizedPrice => {
      if (!isRecord(item)) throw new Error("EODHD lieferte einen ungültigen Datensatz.");
      const date = normalizeDate(item.date);
      const close = normalizeNumber(item.close);
      if (!date || close === null) {
        throw new Error("EODHD-Datensatz ohne gültiges Datum oder Schlusskurs.");
      }
      return {
        date,
        open: normalizeNumber(item.open),
        high: normalizeNumber(item.high),
        low: normalizeNumber(item.low),
        close,
        adjusted_close: normalizeNumber(item.adjusted_close),
        volume: normalizeNumber(item.volume),
        currency: job.currency,
      };
    });
  }

  if (!isRecord(payload)) throw new Error("Twelve Data lieferte keine gültige JSON-Antwort.");
  if (payload.status === "error" || typeof payload.code === "number") {
    const message = typeof payload.message === "string" ? payload.message : "API-Fehler.";
    throw new Error(`Twelve Data: ${message.slice(0, 500)}`);
  }
  if (!Array.isArray(payload.values)) {
    throw new Error("Twelve Data lieferte keine Kursreihe.");
  }

  const meta = isRecord(payload.meta) ? payload.meta : {};
  const currency = typeof meta.currency === "string" ? meta.currency : job.currency;

  return payload.values.map((item): NormalizedPrice => {
    if (!isRecord(item)) throw new Error("Twelve Data lieferte einen ungültigen Kursdatensatz.");
    const date = normalizeDate(item.datetime);
    const close = normalizeNumber(item.close);
    if (!date || close === null) {
      throw new Error("Twelve-Data-Datensatz ohne gültiges Datum oder Schlusskurs.");
    }
    return {
      date,
      open: normalizeNumber(item.open),
      high: normalizeNumber(item.high),
      low: normalizeNumber(item.low),
      close,
      volume: normalizeNumber(item.volume),
      currency,
      // Daily time-series values contain a trading date, not a verified
      // exchange timestamp. Do not invent one from the date.
    };
  });
}

function retryDelaySeconds(attempt: number): number {
  return Math.min(21_600, 60 * (2 ** Math.max(0, Math.min(attempt - 1, 8))));
}

async function processJob(
  supabase: ReturnType<typeof createClient>,
  job: MarketDataJob,
  apiKey: string,
) {
  try {
    const prices = await fetchProviderPrices(job, apiKey);
    const { data, error } = await supabase.rpc("dp_store_market_data_job_prices", {
      p_job_id: job.job_id,
      p_rows: prices,
    });
    if (error) throw new Error(`Kursdaten konnten nicht gespeichert werden: ${error.message}`);
    return { job_id: job.job_id, status: "succeeded", rows_upserted: data?.rows_upserted ?? 0 };
  } catch (error) {
    const message = (error instanceof Error ? error.message : String(error)).slice(0, 2000);
    const delay = retryDelaySeconds(job.attempt_count);
    const { data, error: finishError } = await supabase.rpc("dp_finish_market_data_job", {
      p_job_id: job.job_id,
      p_success: false,
      p_result: {},
      p_error: message,
      p_retry_delay_seconds: delay,
    });
    if (finishError) {
      console.error("Market-data job retry update failed:", job.job_id, finishError.message);
      return { job_id: job.job_id, status: "worker_error", error: message };
    }
    return { job_id: job.job_id, status: data?.status ?? "retry_scheduled", error: message };
  }
}

async function mapWithConcurrency<T, R>(
  items: T[],
  concurrency: number,
  callback: (item: T) => Promise<R>,
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let nextIndex = 0;
  const workers = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (true) {
      const index = nextIndex++;
      if (index >= items.length) return;
      results[index] = await callback(items[index]);
    }
  });
  await Promise.all(workers);
  return results;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ success: false, error: "Nur POST ist erlaubt." }, 405);

  try {
    const url = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !serviceKey) throw new Error("Supabase-Umgebungsvariablen fehlen.");

    const supabase = createClient(url, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { data: expectedSecret, error: secretError } = await supabase.rpc("dp_get_worker_secret");
    if (secretError || typeof expectedSecret !== "string" || expectedSecret.length < 32) {
      throw new Error("Worker-Authentifizierung konnte nicht geladen werden.");
    }

    const suppliedSecret = req.headers.get("x-worker-secret")
      ?? req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
    if (!suppliedSecret || suppliedSecret !== expectedSecret) {
      return json({ success: false, error: "Nicht autorisiert." }, 401);
    }

    let body: Record<string, unknown> = {};
    try {
      const parsed = await req.json();
      if (isRecord(parsed)) body = parsed;
    } catch {
      // An empty request body is allowed.
    }

    // Authenticated, read-only provider smoke test. This intentionally bypasses
    // the public-display gate but never claims jobs or writes market data.
    const diagnosticProvider = typeof body.diagnostic_provider === "string"
      ? body.diagnostic_provider.toLowerCase()
      : "";
    if (diagnosticProvider) {
      if (!["sparcero_iex", "sparcero_usage"].includes(diagnosticProvider)) {
        return json({ success: false, error: "Für den Diagnosemodus ist nur sparcero_iex oder sparcero_usage freigegeben." }, 400);
      }
      const diagnosticKey = Deno.env.get("SPARCERO_API_KEY");
      if (!diagnosticKey) {
        return json({ success: false, provider: diagnosticProvider, api_key_configured: false }, 503);
      }
      if (diagnosticProvider === "sparcero_usage") {
        const usageUrl = new URL("https://usage.sparcero.com/api/1.0/usage");
        usageUrl.searchParams.set("api_key", diagnosticKey);
        const usageResponse = await fetch(usageUrl, {
          headers: { Accept: "application/json" },
          signal: AbortSignal.timeout(15_000),
        });
        const usagePayload: unknown = await usageResponse.json().catch(() => null);
        if (!usageResponse.ok || !isRecord(usagePayload)) {
          return json({
            success: false,
            diagnostic: true,
            provider: "sparcero_usage",
            http_status: usageResponse.status,
            error: "Sparcero Usage API lieferte keine gültige Antwort.",
          }, 502);
        }
        const apis = Array.isArray(usagePayload.apis) ? usagePayload.apis : [];
        const iex = apis.find((item) => isRecord(item) && item.api === "us-stocks");
        if (!isRecord(iex)) {
          return json({ success: false, diagnostic: true, provider: "sparcero_usage", error: "US-IEX-Verbrauchsdaten fehlen in der Usage-Antwort." }, 502);
        }
        const usage = isRecord(iex.usage) ? iex.usage : {};
        const limits = isRecord(iex.limits) ? iex.limits : {};
        const remaining = isRecord(iex.remaining) ? iex.remaining : {};
        return json({
          success: true,
          diagnostic: true,
          provider: "sparcero_usage",
          plan: isRecord(usagePayload.plan) ? usagePayload.plan : null,
          day: usagePayload.day ?? null,
          api_key_configured: true,
          api: iex.api,
          usage: {
            requests_today: usage.requests_today ?? null,
            bytes_today: usage.bytes_today ?? null,
          },
          limits: {
            requests_per_day: limits.requests_per_day ?? null,
            bytes_per_day: limits.bytes_per_day ?? null,
          },
          remaining: {
            requests_today: remaining.requests_today ?? null,
            bytes_today: remaining.bytes_today ?? null,
          },
        });
      }
      const rawSymbols = Array.isArray(body.symbols) ? body.symbols : ["AAPL", "MSFT", "VICI", "KO", "PEP"];
      if (rawSymbols.length < 1 || rawSymbols.length > 200) {
        return json({ success: false, error: "Der Diagnosemodus erlaubt 1 bis 200 Symbole." }, 400);
      }
      const symbols = rawSymbols.map((item) => String(item).trim().toUpperCase());
      if (symbols.some((symbol) => !/^[A-Z0-9.-]{1,12}$/.test(symbol))) {
        return json({ success: false, error: "Ungültiges Tickersymbol im Diagnosemodus." }, 400);
      }
      const from = typeof body.from === "string" && /^\\d{4}-\\d{2}-\\d{2}$/.test(body.from)
        ? body.from
        : "2026-12-14";
      const to = typeof body.to === "string" && /^\\d{4}-\\d{2}-\\d{2}$/.test(body.to)
        ? body.to
        : "2026-12-21";
      const jobs: MarketDataJob[] = symbols.map((symbol) => ({
        job_id: `diagnostic:${symbol}`,
        provider: "sparcero_iex",
        provider_symbol_id: 0,
        security_id: "diagnostic",
        provider_symbol: symbol,
        exchange: null,
        currency: "USD",
        period_start: from,
        period_end: to,
        attempt_count: 1,
        max_attempts: 1,
      }));
      const results = await mapWithConcurrency(jobs, 8, async (job) => {
        try {
          const prices = await fetchProviderPrices(job, diagnosticKey);
          return {
            symbol: job.provider_symbol,
            success: true,
            rows: prices.length,
            latest_date: prices[prices.length - 1]?.date ?? null,
          };
        } catch (error) {
          return {
            symbol: job.provider_symbol,
            success: false,
            error: (error instanceof Error ? error.message : String(error)).slice(0, 300),
          };
        }
      });
      return json({
        success: results.every((item) => item.success),
        diagnostic: true,
        provider: diagnosticProvider,
        api_key_configured: true,
        persisted: false,
        provider_gate_changed: false,
        requested: symbols.length,
        succeeded: results.filter((item) => item.success).length,
        failed: results.filter((item) => !item.success).length,
        results,
      });
    }

    const requestedBatch = Number(body.batch_size ?? 50);
    if (!Number.isInteger(requestedBatch) || requestedBatch < 1 || requestedBatch > 100) {
      return json({ success: false, error: "batch_size muss zwischen 1 und 100 liegen." }, 400);
    }

    const { data: config, error: configError } = await supabase
      .from("market_data_provider_config")
      .select("provider, enabled, external_display_authorized")
      .eq("id", 1)
      .maybeSingle();

    if (configError) throw new Error(`Provider-Konfiguration: ${configError.message}`);

    if (!config || config.enabled !== true || config.external_display_authorized !== true) {
      return json({
        success: true,
        provider_enabled: false,
        claimed: 0,
        processed: 0,
        message: "Kein Kursanbieter für externe Anzeige freigegeben. Es wurden keine externen Kursdaten abgerufen.",
      });
    }

    const provider = String(config.provider ?? "").toLowerCase();
    const apiKey = provider === "sparcero_iex" || provider === "sparcero_mifid"
      ? Deno.env.get("SPARCERO_API_KEY")
      : provider === "twelve_data"
        ? Deno.env.get("TWELVE_DATA_API_KEY")
        : provider === "eodhd"
          ? Deno.env.get("EODHD_API_TOKEN")
          : null;

    if (!["sparcero_iex", "sparcero_mifid", "twelve_data", "eodhd"].includes(provider)) {
      return json({ success: false, error: "Der freigegebene Kursanbieter besitzt noch keinen Worker-Adapter." }, 503);
    }
    if (!apiKey) {
      return json({ success: false, error: `API-Schlüssel für ${provider} fehlt in Supabase.` }, 503);
    }

    let effectiveBatchLimit = requestedBatch;
    let quotaSnapshot: Record<string, number> | null = null;
    if (provider === "sparcero_iex") {
      // Check the provider's free-plan quota before claiming any jobs.
      // Keep reserves for reporting lag and use a conservative byte estimate.
      const usageUrl = new URL("https://usage.sparcero.com/api/1.0/usage");
      usageUrl.searchParams.set("api_key", apiKey);
      const usageResponse = await fetch(usageUrl, {
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(15_000),
      });
      const usagePayload: unknown = await usageResponse.json().catch(() => null);
      if (!usageResponse.ok || !isRecord(usagePayload) || !Array.isArray(usagePayload.apis)) {
        return json({
          success: false,
          provider,
          claimed: 0,
          error: "Sparcero-Kontingent konnte nicht geprüft werden; vorsorglich wurden keine Kursaufträge gestartet.",
        }, 503);
      }
      const iexUsage = usagePayload.apis.find((item) => isRecord(item) && item.api === "us-stocks");
      if (!isRecord(iexUsage) || !isRecord(iexUsage.remaining)) {
        return json({
          success: false,
          provider,
          claimed: 0,
          error: "Sparcero-IEX-Kontingent fehlt in der Usage-Antwort; vorsorglich wurden keine Kursaufträge gestartet.",
        }, 503);
      }
      const remainingRequests = normalizeNumber(iexUsage.remaining.requests_today);
      const remainingBytes = normalizeNumber(iexUsage.remaining.bytes_today);
      if (remainingRequests === null || remainingBytes === null) {
        return json({
          success: false,
          provider,
          claimed: 0,
          error: "Sparcero meldet kein gültiges Restkontingent; vorsorglich wurden keine Kursaufträge gestartet.",
        }, 503);
      }
      const safeRequests = Math.max(0, Math.floor(remainingRequests) - 100);
      const safeBytes = Math.max(0, Math.floor(remainingBytes) - 5_000_000);
      const bytesPerRequestReserve = 25_000;
      const byteLimitedBatch = Math.floor(safeBytes / bytesPerRequestReserve);
      effectiveBatchLimit = Math.min(requestedBatch, safeRequests, byteLimitedBatch);
      quotaSnapshot = {
        remaining_requests_reported: Math.floor(remainingRequests),
        remaining_bytes_reported: Math.floor(remainingBytes),
        conservative_batch_limit: effectiveBatchLimit,
      };
      if (effectiveBatchLimit < 1) {
        return json({
          success: true,
          provider,
          claimed: 0,
          processed: 0,
          quota_limited: true,
          quota: quotaSnapshot,
          message: "Tageskontingent nähert sich der Grenze; Kursaufträge bleiben in der Warteschlange.",
        });
      }
    }

    const { data: jobs, error: claimError } = await supabase.rpc("dp_claim_market_data_jobs", {
      p_provider: provider,
      p_limit: effectiveBatchLimit,
      p_worker_id: `dp-market-data-worker:${crypto.randomUUID()}`,
    });
    if (claimError) throw new Error(`Kursaufträge konnten nicht reserviert werden: ${claimError.message}`);

    const claimedJobs = (jobs ?? []) as MarketDataJob[];
    if (claimedJobs.length === 0) {
      return json({ success: true, provider, claimed: 0, processed: 0, quota: quotaSnapshot, message: "Keine fälligen Kursaufträge." });
    }

    const results = await mapWithConcurrency(
      claimedJobs,
      8,
      (job) => processJob(supabase, job, apiKey),
    );

    return json({
      success: true,
      provider,
      claimed: claimedJobs.length,
      quota: quotaSnapshot,
      processed: results.filter((item: any) => item.status === "succeeded").length,
      retry_scheduled: results.filter((item: any) => item.status === "queued").length,
      failed: results.filter((item: any) => item.status === "failed" || item.status === "worker_error").length,
      results,
    });
  } catch (error) {
    console.error("dp-market-data-worker:", error);
    return json({
      success: false,
      error: error instanceof Error ? error.message : "Unbekannter Fehler.",
    }, 500);
  }
});
