import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-worker-secret",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function retryDelayMinutes(attempt: number) {
  return Math.min(360, Math.max(2, 2 ** Math.min(attempt, 8)));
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
    try { body = await req.json(); } catch { /* empty body is allowed */ }
    const requestedBatch = Number(body.batch_size ?? 10);
    if (!Number.isInteger(requestedBatch) || requestedBatch < 1 || requestedBatch > 10) {
      return json({ success: false, error: "batch_size muss zwischen 1 und 10 liegen." }, 400);
    }

    const { data: jobs, error: claimError } = await supabase.rpc("dp_claim_sec_facts_jobs", {
      p_limit: requestedBatch,
    });
    if (claimError) throw new Error(`Aufträge konnten nicht reserviert werden: ${claimError.message}`);

    if (!jobs || jobs.length === 0) {
      return json({ success: true, claimed: 0, processed: 0, message: "Keine fälligen SEC-Aufträge." });
    }

    const results: Array<Record<string, unknown>> = [];

    for (const job of jobs) {
      await supabase.from("data_import_runs")
        .update({ status: "running", started_at: new Date().toISOString() })
        .eq("id", job.run_id)
        .eq("status", "queued");

      try {
        const response = await fetch(`${url}/functions/v1/import-sec-facts`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "apikey": serviceKey,
            "Authorization": `Bearer ${serviceKey}`,
          },
          body: JSON.stringify({ ticker: job.ticker, exchange: job.exchange }),
          signal: AbortSignal.timeout(100_000),
        });
        const payload = await response.json().catch(() => ({}));

        if (!response.ok || payload?.success !== true) {
          const nestedErrors = payload?.results?.flatMap((x: any) => [
            x.error,
            ...(x.cik_results ?? []).map((c: any) => c.error),
          ]).filter(Boolean).join("; ");
          const message = payload?.error
            ?? nestedErrors
            ?? `SEC-Importer antwortete mit HTTP ${response.status}`;
          throw new Error(String(message).slice(0, 2000));
        }

        if (Number(payload.total_imported ?? 0) === 0) {
          throw new Error("UNSUPPORTED_NO_STANDARD_FACTS: Keine passenden US-GAAP- oder IFRS-Standardfakten vorhanden.");
        }

        const completedAt = new Date().toISOString();
        await supabase.from("data_import_jobs").update({
          status: "succeeded",
          result: payload,
          error_message: null,
          completed_at: completedAt,
          next_attempt_at: null,
          updated_at: completedAt,
        }).eq("id", job.id);

        const { data: facts, count: factCount, error: factsError } = await supabase
          .from("company_facts")
          .select("id, period_end", { count: "exact" })
          .eq("company_id", job.company_id)
          .order("period_end", { ascending: false })
          .limit(1);
        if (factsError) throw factsError;

        const { data: approvedRevenueTags, error: approvedRevenueTagsError } = await supabase
          .from("company_revenue_tag_approvals")
          .select("fact_tag")
          .eq("company_id", job.company_id);
        if (approvedRevenueTagsError) throw approvedRevenueTagsError;

        const acceptedRevenueTags = new Set([
          "RevenueFromContractWithCustomerExcludingAssessedTax",
          "Revenues",
          "SalesRevenueNet",
          "Revenue",
          "RevenueFromContractsWithCustomers",
          "RevenueFromSaleOfGoods",
          ...(approvedRevenueTags ?? []).map((row: { fact_tag: string }) => row.fact_tag),
        ]);

        const { count: revenueCount, error: revenueError } = await supabase
          .from("company_facts")
          .select("id", { count: "exact", head: true })
          .eq("company_id", job.company_id)
          .in("fact_tag", [...acceptedRevenueTags]);
        if (revenueError) throw revenueError;
        const fundamentalsStatus = (revenueCount ?? 0) > 0 ? "current" : "partial";

        await supabase.from("company_data_status").upsert({
          company_id: job.company_id,
          data_type: "fundamentals",
          status: fundamentalsStatus,
          source: "SEC CompanyFacts",
          latest_period_end: facts?.[0]?.period_end ?? null,
          records_count: factCount ?? 0,
          last_attempted_at: completedAt,
          last_success_at: completedAt,
          last_run_id: job.run_id,
          error_message: fundamentalsStatus === "current" ? null : "Finanzdaten importiert, aber kein passender Umsatz-Standardtag gefunden; Kennzahlen bleiben teilweise unvollständig.",
          updated_at: completedAt,
        }, { onConflict: "company_id,data_type" });

        const { data: dividendFacts, count: dividendCount, error: dividendError } = await supabase
          .from("company_facts")
          .select("id, period_end", { count: "exact" })
          .eq("company_id", job.company_id)
          .in("fact_tag", ["CommonStockDividendsPerShareDeclared", "CommonStockDividendsPerShareCashPaid"])
          .eq("unit", "USD/shares")
          .not("period_start", "is", null)
          .order("period_end", { ascending: false })
          .limit(1);
        if (dividendError) throw dividendError;

        const latestDividendPeriod = dividendFacts?.[0]?.period_end ?? null;
        const latestDividendPeriodMs = latestDividendPeriod
          ? Date.parse(`${latestDividendPeriod}T00:00:00Z`)
          : Number.NaN;
        const dividendAgeDays = Number.isFinite(latestDividendPeriodMs)
          ? (Date.now() - latestDividendPeriodMs) / 86_400_000
          : null;
        // Eighteen months tolerate annual/semiannual reporting cadences while
        // preventing very old per-share facts from being presented as current.
        const dividendHistoryCurrent =
          (dividendCount ?? 0) > 0 &&
          latestDividendPeriod !== null &&
          dividendAgeDays !== null &&
          dividendAgeDays >= 0 &&
          dividendAgeDays <= 548;
        const dividendHistoryStatus = dividendHistoryCurrent ? "current" : "partial";
        const dividendHistoryMessage = (dividendCount ?? 0) === 0
          ? "Keine geeigneten SEC-Dividendenangaben je Aktie gefunden; weitere Quelle erforderlich."
          : !latestDividendPeriod
            ? "SEC-Dividendenangaben vorhanden, aber kein auswertbarer letzter Berichtszeitraum."
            : dividendAgeDays === null || dividendAgeDays < 0
              ? "Der letzte SEC-Dividendenzeitraum konnte nicht zuverlässig eingeordnet werden."
              : dividendAgeDays > 548
                ? "Die letzte geeignete SEC-Dividendenangabe liegt mehr als 18 Monate zurück; die historische Reihe ist wahrscheinlich unvollständig und muss ergänzt werden."
                : null;

        await supabase.from("company_data_status").upsert({
          company_id: job.company_id,
          data_type: "dividends",
          status: dividendHistoryStatus,
          source: "SEC CompanyFacts",
          latest_period_end: latestDividendPeriod,
          records_count: dividendCount ?? 0,
          last_attempted_at: completedAt,
          last_success_at: completedAt,
          last_run_id: job.run_id,
          error_message: dividendHistoryMessage,
          updated_at: completedAt,
        }, { onConflict: "company_id,data_type" });

        results.push({ job_id: job.id, ticker: job.ticker, status: "succeeded", facts_imported: payload.total_imported ?? 0, revenue_records: revenueCount ?? 0, fundamentals_status: fundamentalsStatus });
      } catch (error) {
        const message = (error instanceof Error ? error.message : String(error)).slice(0, 2000);
        const permanentNotFound = /SEC Fehler für CIK [0-9]+: HTTP 404/.test(message);
        const unsupported = message.startsWith("UNSUPPORTED_NO_STANDARD_FACTS:") || permanentNotFound;
        const finalFailure = Number(job.attempt_count) >= Number(job.max_attempts);
        const shouldRetry = !unsupported && !finalFailure;
        const updatedAt = new Date().toISOString();
        const retryAt = new Date(Date.now() + retryDelayMinutes(Number(job.attempt_count)) * 60_000).toISOString();

        await supabase.from("data_import_jobs").update({
          status: unsupported ? "skipped" : (finalFailure ? "failed" : "queued"),
          error_message: message,
          completed_at: (unsupported || finalFailure) ? updatedAt : null,
          next_attempt_at: shouldRetry ? retryAt : null,
          updated_at: updatedAt,
        }).eq("id", job.id);

        await supabase.from("company_data_status").upsert({
          company_id: job.company_id,
          data_type: "fundamentals",
          status: unsupported ? "unsupported" : (finalFailure ? "error" : "queued"),
          source: "SEC CompanyFacts",
          last_attempted_at: updatedAt,
          last_run_id: job.run_id,
          error_message: message,
          updated_at: updatedAt,
        }, { onConflict: "company_id,data_type" });

        results.push({ job_id: job.id, ticker: job.ticker, status: unsupported ? "skipped" : (finalFailure ? "failed" : "retry_scheduled"), error: message, retry_at: shouldRetry ? retryAt : null });
      }

      const { data: runJobs, error: runJobsError } = await supabase
        .from("data_import_jobs").select("status").eq("run_id", job.run_id);
      if (!runJobsError && runJobs) {
        const unfinished = runJobs.some((x: any) => x.status === "queued" || x.status === "running");
        const hasFailures = runJobs.some((x: any) => x.status === "failed");
        await supabase.from("data_import_runs").update({
          status: unfinished ? "running" : (hasFailures ? "completed_with_errors" : "completed"),
          finished_at: unfinished ? null : new Date().toISOString(),
        }).eq("id", job.run_id);
      }
    }

    return json({
      success: true,
      claimed: jobs.length,
      processed: results.filter((x) => x.status === "succeeded").length,
      retry_scheduled: results.filter((x) => x.status === "retry_scheduled").length,
      skipped: results.filter((x) => x.status === "skipped").length,
      failed: results.filter((x) => x.status === "failed").length,
      results,
    });
  } catch (error) {
    console.error("dp-sec-facts-worker:", error);
    return json({ success: false, error: error instanceof Error ? error.message : String(error) }, 500);
  }
});
