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

function normalizeCik(value: unknown): string | null {
  const digits = String(value ?? "").replace(/\D/g, "");
  return digits && digits.length <= 10 ? digits.padStart(10, "0") : null;
}

function delay(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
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
    const batchSize = Number(body.batch_size ?? 10);
    const force = body.force === true;
    if (!Number.isInteger(batchSize) || batchSize < 1 || batchSize > 10) {
      return json({ success: false, error: "batch_size muss zwischen 1 und 10 liegen." }, 400);
    }

    const { data: mappings, error: mappingError } = await supabase
      .from("provider_symbols")
      .select("security_id")
      .eq("provider", "sparcero_iex")
      .eq("active", true)
      .eq("mapping_status", "verified");
    if (mappingError) throw new Error("Verifizierte MVP-Zuordnungen: " + mappingError.message);

    const securityIds = [...new Set((mappings ?? []).map((x: any) => x.security_id).filter(Boolean))];
    if (!securityIds.length) return json({ success: true, total: 0, processed: 0, message: "Keine verifizierten MVP-Wertpapiere." });

    const { data: securities, error: securitiesError } = await supabase
      .from("securities")
      .select("id,ticker,company_id")
      .in("id", securityIds)
      .eq("active", true);
    if (securitiesError) throw new Error("MVP-Wertpapiere: " + securitiesError.message);

    const byCompany = new Map<string, { ticker: string; company_id: string }>();
    for (const security of securities ?? []) {
      if (!security.company_id || !security.ticker) continue;
      if (!byCompany.has(security.company_id)) {
        byCompany.set(security.company_id, { ticker: String(security.ticker).toUpperCase(), company_id: security.company_id });
      }
    }
    const companyIds = [...byCompany.keys()];

    const { data: companies, error: companiesError } = await supabase
      .from("companies")
      .select("id,name,sec_cik")
      .in("id", companyIds);
    if (companiesError) throw new Error("MVP-Unternehmen: " + companiesError.message);

    const { data: existingRows, error: existingError } = await supabase
      .from("company_sic_classifications")
      .select("company_id,retrieved_at,mapping_status")
      .in("company_id", companyIds);
    if (existingError) throw new Error("Vorhandene SIC-Daten: " + existingError.message);

    const existing = new Map((existingRows ?? []).map((x: any) => [x.company_id, x]));
    const targets = (companies ?? [])
      .map((company: any) => {
        const security = byCompany.get(company.id);
        return security ? { company, ticker: security.ticker } : null;
      })
      .filter((x: any) => x !== null)
      .filter((x: any) => force || !existing.get(x.company.id)?.retrieved_at)
      .sort((a: any, b: any) => a.ticker.localeCompare(b.ticker));

    const batch = targets.slice(0, batchSize);
    const results: Array<Record<string, unknown>> = [];

    for (let i = 0; i < batch.length; i++) {
      if (i > 0) await delay(150);
      const target = batch[i];
      const company = target.company;
      const cik = normalizeCik(company.sec_cik);
      const sourceUrl = cik ? "https://data.sec.gov/submissions/CIK" + cik + ".json" : "";

      if (!cik) {
        results.push({ ticker: target.ticker, status: "skipped", reason: "Keine gültige SEC-CIK." });
        continue;
      }

      try {
        const response = await fetch(sourceUrl, {
          headers: {
            "User-Agent": "Dividendenpilot dividendenpilot@web.de",
            "Accept": "application/json",
          },
          signal: AbortSignal.timeout(15000),
        });
        if (!response.ok) throw new Error("SEC HTTP " + response.status);
        const data = await response.json();

        const cikFromSec = normalizeCik(data.cik);
        if (cikFromSec !== cik) throw new Error("SEC-CIK stimmt nicht mit der gespeicherten Zuordnung überein.");

        const secTickers = Array.isArray(data.tickers)
          ? data.tickers.map((x: unknown) => String(x).toUpperCase())
          : [];
        const secExchanges = Array.isArray(data.exchanges)
          ? data.exchanges.map((x: unknown) => String(x))
          : [];
        const tickerVerified = secTickers.includes(target.ticker);
        const sicCode = data.sic == null ? null : String(data.sic).trim().padStart(4, "0");
        const sicDescription = typeof data.sicDescription === "string" ? data.sicDescription.trim() : null;

        let status = "pending";
        if (!tickerVerified) status = "ticker_mismatch";
        else if (!sicCode || !sicDescription) status = "not_available";

        const row = {
          company_id: company.id,
          ticker: target.ticker,
          company_name: company.name,
          sec_cik: cik,
          sec_legal_name: typeof data.name === "string" ? data.name : null,
          sic_code: sicCode,
          sic_description: sicDescription,
          entity_type: typeof data.entityType === "string" ? data.entityType : null,
          sec_tickers: secTickers,
          sec_exchanges: secExchanges,
          mapping_status: status,
          source_url: sourceUrl,
          retrieved_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };

        const { error: saveError } = await supabase
          .from("company_sic_classifications")
          .upsert(row, { onConflict: "company_id" });
        if (saveError) throw new Error("SIC-Daten konnten nicht gespeichert werden: " + saveError.message);

        results.push({
          ticker: target.ticker,
          status,
          sic_code: sicCode,
          sic_description: sicDescription,
          ticker_verified: tickerVerified,
        });
      } catch (error) {
        results.push({
          ticker: target.ticker,
          status: "error",
          error: error instanceof Error ? error.message : String(error),
        });
      }
    }

    return json({
      success: results.every(x => x.status !== "error"),
      total_mvp_companies: companies?.length ?? 0,
      already_retrieved: (existingRows ?? []).filter((x: any) => x.retrieved_at).length,
      batch_requested: batchSize,
      processed: results.length,
      pending_before_batch: targets.length,
      results,
    });
  } catch (error) {
    console.error("dp-sec-classification-import:", error);
    return json({ success: false, error: error instanceof Error ? error.message : String(error) }, 500);
  }
});
