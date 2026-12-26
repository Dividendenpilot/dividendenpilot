import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const SEC_USER_AGENT = "Dividendenpilot dividendenpilot@web.de";
const SEC_REQUEST_DELAY_MS = 180;
const MAX_BATCH_SIZE = 10;
const MAX_FILINGS_PER_COMPANY = 8;
const MAX_DOCUMENTS_PER_FILING = 2;
const FIRST_SCAN_LOOKBACK_DAYS = 30;
const OVERLAP_DAYS = 3;
const NEXT_SCAN_HOURS = 24;
const ALLOWED_FORMS = new Set(["8-K", "8-K/A", "6-K", "6-K/A"]);

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-worker-secret",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

type ScanJob = {
  id: number;
  company_id: string;
  sec_cik: string;
  ticker: string;
  attempt_count: number;
  last_scanned_at: string | null;
};

type Filing = {
  form: string;
  filingDate: string;
  reportDate: string | null;
  accessionNumber: string;
  primaryDocument: string;
  primaryDocDescription: string | null;
};

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function retryMinutes(attempt: number) {
  return Math.min(360, 10 * (2 ** Math.min(Math.max(attempt - 1, 0), 5)));
}

function normalizeHtml(input: string) {
  return input
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;|&#160;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&#(\d+);/g, (_match, value) => {
      const code = Number(value);
      return Number.isInteger(code) && code >= 0 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : " ";
    })
    .replace(/&#x([0-9a-f]+);/gi, (_match, value) => {
      const code = Number.parseInt(value, 16);
      return Number.isInteger(code) && code >= 0 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : " ";
    })
    .replace(/\s+/g, " ")
    .trim();
}

function findDividendSignal(text: string): {
  eventType: "declared" | "increased" | "cut" | "suspended" | "reinstated" | "other";
  terms: string[];
  snippet: string;
} | null {
  const eventPatterns: Array<{
    eventType: "declared" | "increased" | "cut" | "suspended" | "reinstated";
    label: string;
    pattern: RegExp;
  }> = [
    {
      eventType: "suspended",
      label: "dividend_suspended",
      pattern: /\b(?:suspends?|suspended|suspension|pauses?|paused|discontinues?|discontinued)\s+(?:(?:a|an|the|its|their|company['’]s|of|quarterly|monthly|annual|regular|special|cash|common stock)\s+){0,4}dividend\b|\bdividend\b[\s\S]{0,80}\b(?:was|has been|is)\s+(?:suspended|paused|discontinued)\b/i,
    },
    {
      eventType: "reinstated",
      label: "dividend_reinstated",
      pattern: /\b(?:reinstates?|reinstated|resumes?|resumed|restores?|restored)\s+(?:(?:a|an|the|its|their|company['’]s|of|quarterly|monthly|cash)\s+){0,4}dividend\b|\bdividend\b[\s\S]{0,80}\b(?:was|has been|is)\s+(?:reinstated|restored|resumed)\b/i,
    },
    {
      eventType: "cut",
      label: "dividend_cut",
      pattern: /\b(?:cuts?|reduces?|lowers?|eliminates?)\s+(?:(?:a|an|the|its|their|company['’]s|quarterly|monthly|annual|cash|common stock)\s+){0,3}dividend\b|\bdividend\b[\s\S]{0,60}\b(?:was|has been|is)\s+(?:cut|reduced|lowered|eliminated)\b/i,
    },
    {
      eventType: "increased",
      label: "dividend_increased",
      pattern: /\b(?:raises?|increases?)\s+(?:(?:a|an|the|its|their|company['’]s|quarterly|monthly|annual|regular|cash|common stock)\s+){0,3}dividend\b|\bdividend\b[\s\S]{0,60}\b(?:was|has been|is)\s+(?:raised|increased)\b/i,
    },
    {
      eventType: "declared",
      label: "dividend_declared",
      pattern: /\b(?:has\s+)?(?:declares?|declared|announces?|announced|approves?|approved)\s+(?:(?:a|an|the|its|their|company['’]s|quarterly|monthly|annual|regular|special|cash|common stock)\s+){0,3}dividend\b/i,
    },
  ];

  const eventMatches = eventPatterns
    .map((item) => ({ ...item, match: item.pattern.exec(text) }))
    .filter((item) => item.match !== null)
    .sort((a, b) => (a.match?.index ?? Number.MAX_SAFE_INTEGER) - (b.match?.index ?? Number.MAX_SAFE_INTEGER));

  const amountAfterPattern =
    /\bdividend\b[\s\S]{0,180}(?:\$\s?\d+(?:\.\d+)?|\b\d+(?:\.\d+)?\s*(?:cents?|dollars?)\b|\b\d+(?:\.\d+)?\s*(?:USD|EUR|GBP)\b)/i;
  const amountBeforePattern =
    /(?:\$\s?\d+(?:\.\d+)?|\b\d+(?:\.\d+)?\s*(?:cents?|dollars?)\b|\b\d+(?:\.\d+)?\s*(?:USD|EUR|GBP)\b)[\s\S]{0,80}\bdividend\b/i;
  const datePattern =
    /\bdividend\b[\s\S]{0,650}\b(?:record date|ex[- ]dividend|payable on|payment date|payable date)\b/i;
  const amountMatch = amountAfterPattern.exec(text) ?? amountBeforePattern.exec(text);
  const dateMatch = datePattern.exec(text);
  const primaryEvent = eventMatches[0] ?? null;

  // Declarations/increases need a nearby amount or record/payment detail.
  // Suspensions, cuts and reinstatements are valid review alerts even without
  // a new per-share amount. Matching requires an explicit verb immediately
  // adjacent to "dividend", not broad proximity to unrelated capital terms.
  const changeWithoutAmount = primaryEvent?.eventType === "suspended"
    || primaryEvent?.eventType === "cut"
    || primaryEvent?.eventType === "reinstated";
  if (!changeWithoutAmount && !amountMatch) return null;
  if (!primaryEvent && !(amountMatch && dateMatch)) return null;

  const eventType = primaryEvent?.eventType ?? "other";
  const terms: string[] = [];
  if (primaryEvent) terms.push(primaryEvent.label);
  if (amountMatch) terms.push("dividend_amount");
  if (dateMatch) terms.push("record_or_payment_date");

  const anchor = primaryEvent?.match?.index
    ?? amountMatch?.index
    ?? dateMatch?.index
    ?? 0;
  const start = Math.max(0, anchor - 240);
  const end = Math.min(text.length, anchor + 900);
  return { eventType, terms, snippet: text.slice(start, end).trim() };
}
function getRecentFilings(payload: Record<string, unknown>, cutoffDate: string): Filing[] {
  const filingsRoot = payload.filings as Record<string, unknown> | undefined;
  const recent = filingsRoot?.recent as Record<string, unknown> | undefined;
  if (!recent) return [];

  const forms = Array.isArray(recent.form) ? recent.form : [];
  const filingDates = Array.isArray(recent.filingDate) ? recent.filingDate : [];
  const reportDates = Array.isArray(recent.reportDate) ? recent.reportDate : [];
  const accessions = Array.isArray(recent.accessionNumber) ? recent.accessionNumber : [];
  const primaryDocs = Array.isArray(recent.primaryDocument) ? recent.primaryDocument : [];
  const primaryDescriptions = Array.isArray(recent.primaryDocDescription)
    ? recent.primaryDocDescription
    : [];

  const results: Filing[] = [];
  for (let i = 0; i < forms.length; i++) {
    const form = String(forms[i] ?? "");
    const filingDate = String(filingDates[i] ?? "");
    const accessionNumber = String(accessions[i] ?? "");
    const primaryDocument = String(primaryDocs[i] ?? "");
    if (!ALLOWED_FORMS.has(form) || filingDate < cutoffDate) continue;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(filingDate)) continue;
    if (!/^\d{10}-\d{2}-\d{6}$/.test(accessionNumber)) continue;
    if (!/^[A-Za-z0-9._-]{1,180}$/.test(primaryDocument)) continue;

    results.push({
      form,
      filingDate,
      reportDate: typeof reportDates[i] === "string" && reportDates[i]
        ? String(reportDates[i])
        : null,
      accessionNumber,
      primaryDocument,
      primaryDocDescription: typeof primaryDescriptions[i] === "string"
        ? String(primaryDescriptions[i])
        : null,
    });
  }

  return results
    .sort((a, b) => b.filingDate.localeCompare(a.filingDate))
    .slice(0, MAX_FILINGS_PER_COMPANY);
}

let lastSecRequestAt = 0;

async function secGet(url: string, accept: string) {
  const wait = SEC_REQUEST_DELAY_MS - (Date.now() - lastSecRequestAt);
  if (wait > 0) await delay(wait);
  lastSecRequestAt = Date.now();

  const response = await fetch(url, {
    method: "GET",
    headers: {
      "User-Agent": SEC_USER_AGENT,
      "Accept": accept,
      "Accept-Encoding": "gzip, deflate",
    },
    signal: AbortSignal.timeout(25_000),
  });
  if (!response.ok) {
    throw new Error(`SEC HTTP ${response.status} für ${url.slice(0, 180)}`);
  }
  return response;
}

function secFilingUrls(cik: string, filing: Filing) {
  const numericCik = String(Number(cik));
  const accessionFolder = filing.accessionNumber.replace(/-/g, "");
  const base = `https://www.sec.gov/Archives/edgar/data/${numericCik}/${accessionFolder}/`;
  return {
    base,
    filingUrl: base + encodeURIComponent(filing.primaryDocument),
    indexUrl: base + "index.json",
  };
}

async function getFilingDocuments(cik: string, filing: Filing) {
  const urls = secFilingUrls(cik, filing);
  const indexResponse = await secGet(urls.indexUrl, "application/json");
  const indexPayload = await indexResponse.json() as {
    directory?: { item?: Array<{ name?: string; type?: string }> };
  };
  const items = Array.isArray(indexPayload.directory?.item)
    ? indexPayload.directory!.item!
    : [];

  const exhibitNames = items
    .map((item) => String(item.name ?? ""))
    .filter((name) =>
      /\.(?:htm|html|txt)$/i.test(name) &&
      /(?:ex(?:hibit)?[-_]?99|99[._-]1)/i.test(name) &&
      !/(?:index|header|summary)/i.test(name)
    )
    .slice(0, MAX_DOCUMENTS_PER_FILING);

  const names = exhibitNames.length ? exhibitNames : [filing.primaryDocument];
  return names.map((name) => ({
    name,
    url: urls.base + encodeURIComponent(name),
    filingUrl: urls.filingUrl,
  }));
}

async function processCompany(
  supabase: ReturnType<typeof createClient>,
  job: ScanJob,
) {
  const submissionsUrl = `https://data.sec.gov/submissions/CIK${job.sec_cik}.json`;
  const submissionsResponse = await secGet(submissionsUrl, "application/json");
  const submissions = await submissionsResponse.json() as Record<string, unknown>;

  const cutoff = job.last_scanned_at
    ? new Date(new Date(job.last_scanned_at).getTime() - OVERLAP_DAYS * 86_400_000)
    : new Date(Date.now() - FIRST_SCAN_LOOKBACK_DAYS * 86_400_000);
  const cutoffDate = cutoff.toISOString().slice(0, 10);
  const filings = getRecentFilings(submissions, cutoffDate);

  let candidatesInserted = 0;
  let filingErrors: string[] = [];

  for (const filing of filings) {
    try {
      let docs: Array<{ name: string; url: string; filingUrl: string }> = [];
      try {
        docs = await getFilingDocuments(job.sec_cik, filing);
      } catch (error) {
        const urls = secFilingUrls(job.sec_cik, filing);
        docs = [{
          name: filing.primaryDocument,
          url: urls.filingUrl,
          filingUrl: urls.filingUrl,
        }];
        filingErrors.push(
          `${filing.accessionNumber}: Exhibit-Index nicht abrufbar; Hauptdokument als Fallback geprüft: ${error instanceof Error ? error.message : String(error)}`
        );
      }
      for (const doc of docs) {
        try {
          const response = await secGet(doc.url, "text/html, text/plain, */*");
          const rawText = await response.text();
          const plainText = normalizeHtml(rawText.slice(0, 2_000_000));
          const signal = findDividendSignal(plainText);
          if (!signal) continue;

          const { data, error } = await supabase
            .from("sec_dividend_filing_candidates")
            .upsert({
              company_id: job.company_id,
              sec_cik: job.sec_cik,
              ticker: job.ticker,
              event_type: signal.eventType,
              accession_number: filing.accessionNumber,
              form: filing.form,
              filing_date: filing.filingDate,
              report_date: filing.reportDate,
              filing_url: doc.filingUrl,
              source_document: doc.name,
              source_document_url: doc.url,
              match_terms: signal.terms,
              snippet: signal.snippet.slice(0, 1200),
            }, {
              onConflict: "company_id,accession_number,source_document",
              ignoreDuplicates: true,
            })
            .select("id");

          if (error) {
            throw new Error(`Kandidat konnte nicht gespeichert werden: ${error.message}`);
          }
          candidatesInserted += Array.isArray(data) ? data.length : 0;
        } catch (error) {
          filingErrors.push(
            `${filing.accessionNumber}/${doc.name}: ${error instanceof Error ? error.message : String(error)}`
          );
        }
      }
    } catch (error) {
      filingErrors.push(
        `${filing.accessionNumber}: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }

  const scannedAt = new Date().toISOString();
  // Partial SEC failures are retried after one hour; clean scans run daily.
  const nextDelayMs = filingErrors.length > 0
    ? 60 * 60_000
    : NEXT_SCAN_HOURS * 3_600_000;
  const nextAttempt = new Date(Date.now() + nextDelayMs).toISOString();
  const lastError = filingErrors.length
    ? filingErrors.slice(0, 5).join(" | ").slice(0, 1800)
    : null;

  const { error: updateError } = await supabase
    .from("sec_dividend_filing_scan_jobs")
    .update({
      status: "queued",
      next_attempt_at: nextAttempt,
      lease_until: null,
      last_scanned_at: scannedAt,
      attempt_count: 0,
      last_filing_count: filings.length,
      last_candidate_count: candidatesInserted,
      last_error: lastError,
      updated_at: scannedAt,
    })
    .eq("id", job.id);

  if (updateError) {
    throw new Error(`Scan-Status konnte nicht gespeichert werden: ${updateError.message}`);
  }

  return {
    ticker: job.ticker,
    filings_scanned: filings.length,
    candidates_added: candidatesInserted,
    partial_errors: filingErrors.length,
  };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return json({ success: false, error: "Nur POST ist erlaubt." }, 405);
  }

  try {
    const url = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !serviceKey) {
      throw new Error("Supabase-Umgebungsvariablen fehlen.");
    }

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
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        body = parsed as Record<string, unknown>;
      }
    } catch {
      // Ein leerer JSON-Body ist zulässig.
    }

    const requestedBatch = Number(body.batch_size ?? 10);
    if (!Number.isInteger(requestedBatch) || requestedBatch < 1 || requestedBatch > MAX_BATCH_SIZE) {
      return json({ success: false, error: "batch_size muss zwischen 1 und 10 liegen." }, 400);
    }

    const { data: jobs, error: claimError } = await supabase.rpc(
      "dp_claim_sec_dividend_scan_jobs",
      { p_limit: requestedBatch },
    );
    if (claimError) {
      throw new Error(`SEC-Scan-Aufträge konnten nicht reserviert werden: ${claimError.message}`);
    }

    if (!Array.isArray(jobs) || jobs.length === 0) {
      return json({ success: true, claimed: 0, processed: 0, candidates_added: 0 });
    }

    lastSecRequestAt = 0;
    const results: Array<Record<string, unknown>> = [];
    let failed = 0;

    for (const job of jobs as ScanJob[]) {
      try {
        const result = await processCompany(supabase, job);
        results.push({ ...result, status: "succeeded" });
      } catch (error) {
        failed++;
        const message = (error instanceof Error ? error.message : String(error)).slice(0, 1800);
        const retryAt = new Date(Date.now() + retryMinutes(job.attempt_count) * 60_000).toISOString();
        await supabase
          .from("sec_dividend_filing_scan_jobs")
          .update({
            status: "queued",
            next_attempt_at: retryAt,
            lease_until: null,
            last_error: message,
            updated_at: new Date().toISOString(),
          })
          .eq("id", job.id);
        results.push({ ticker: job.ticker, status: "retry_scheduled", retry_at: retryAt, error: message });
      }
    }

    return json({
      success: true,
      claimed: jobs.length,
      processed: jobs.length - failed,
      failed,
      candidates_added: results.reduce((sum, item) => sum + Number(item.candidates_added ?? 0), 0),
      results,
    });
  } catch (error) {
    console.error("dp-sec-dividend-monitor-worker:", error);
    return json({
      success: false,
      error: error instanceof Error ? error.message : String(error),
    }, 500);
  }
});
