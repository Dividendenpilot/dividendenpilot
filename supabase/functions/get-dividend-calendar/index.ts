import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function response(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
      "Cache-Control": "public, max-age=300, stale-while-revalidate=600",
    },
  });
}

function getAllowedClientApiKeys(): Set<string> {
  const allowed = new Set<string>();
  const publishableKeysRaw = Deno.env.get("SUPABASE_PUBLISHABLE_KEYS");
  if (publishableKeysRaw) {
    try {
      const parsed: unknown = JSON.parse(publishableKeysRaw);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        for (const value of Object.values(parsed as Record<string, unknown>)) {
          if (typeof value === "string" && value.trim()) allowed.add(value.trim());
        }
      }
    } catch {
      // Fail closed for malformed key configuration.
    }
  }
  const legacyAnonKey = Deno.env.get("SUPABASE_ANON_KEY");
  if (legacyAnonKey) allowed.add(legacyAnonKey);
  return allowed;
}

type SecurityRow = {
  id: string;
  company_id: string | null;
  ticker: string;
  exchange: string | null;
};

type AnnouncementRow = {
  id: string;
  company_id: string;
  announcement_date: string | null;
  ex_date: string | null;
  record_date: string | null;
  payment_date: string;
  dividend_per_share: number | string;
  currency: string;
  frequency: string;
  source: string | null;
  source_document_url: string | null;
};

type CompanyRow = {
  id: string;
  name: string;
};

function exchangeRank(exchange: string | null): number {
  const value = (exchange || "").toUpperCase();
  if (value === "NYSE") return 0;
  if (value.startsWith("NASDAQ")) return 1;
  return 2;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return response({ success: false, error: "Nur POST ist erlaubt." }, 405);
  }

  const allowedApiKeys = getAllowedClientApiKeys();
  const suppliedApiKey = req.headers.get("apikey") || "";
  if (!suppliedApiKey || !allowedApiKeys.has(suppliedApiKey)) {
    return response({ success: false, error: "Nicht autorisiert." }, 401);
  }

  try {
    let body: Record<string, unknown>;
    try {
      body = await req.json();
    } catch {
      return response({ success: false, error: "Ungültige JSON-Anfrage." }, 400);
    }

    const year = Number(body.year);
    const currentYear = new Date().getUTCFullYear();
    if (!Number.isInteger(year) || year < 2020 || year > currentYear + 5) {
      return response({ success: false, error: "Ungültiges Kalenderjahr." }, 400);
    }

    const url = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !serviceKey) {
      throw new Error("Supabase-Umgebungsvariablen fehlen.");
    }

    const supabase = createClient(url, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const [mappingResult, announcementResult] = await Promise.all([
      supabase
        .from("provider_symbols")
        .select("security_id")
        .eq("provider", "sparcero_iex")
        .eq("active", true)
        .eq("mapping_status", "verified"),
      supabase
        .from("company_dividend_announcements")
        .select("id,company_id,announcement_date,ex_date,record_date,payment_date,dividend_per_share,currency,frequency,source,source_document_url")
        .gte("payment_date", `${year}-01-01`)
        .lt("payment_date", `${year + 1}-01-01`)
        .order("payment_date", { ascending: true }),
    ]);

    if (mappingResult.error) {
      throw new Error(`MVP-Zuordnungen: ${mappingResult.error.message}`);
    }
    if (announcementResult.error) {
      throw new Error(`Dividendenankündigungen: ${announcementResult.error.message}`);
    }

    const securityIds = [...new Set((mappingResult.data || [])
      .map((row: { security_id: string }) => row.security_id)
      .filter(Boolean))];

    if (!securityIds.length || !announcementResult.data?.length) {
      return response({
        success: true,
        year,
        count: 0,
        events: [],
        data_note: "Es liegen für dieses Jahr keine offiziell bestätigten Zahlungstermine aus dem verifizierten MVP-Datenbestand vor.",
        generated_at: new Date().toISOString(),
      });
    }

    const { data: securities, error: securitiesError } = await supabase
      .from("securities")
      .select("id,company_id,ticker,exchange")
      .eq("active", true)
      .in("id", securityIds);

    if (securitiesError) {
      throw new Error(`MVP-Wertpapiere: ${securitiesError.message}`);
    }

    const securityRows = (securities || []) as SecurityRow[];
    const verifiedCompanyIds = new Set(
      securityRows.map((row) => row.company_id).filter((value): value is string => Boolean(value))
    );

    const eligibleAnnouncements = (announcementResult.data as AnnouncementRow[]).filter((row) =>
      verifiedCompanyIds.has(row.company_id) &&
      Number.isFinite(Number(row.dividend_per_share)) &&
      Number(row.dividend_per_share) > 0 &&
      /^\d{4}-\d{2}-\d{2}$/.test(row.payment_date)
    );

    const companyIds = [...new Set(eligibleAnnouncements.map((row) => row.company_id))];
    if (!companyIds.length) {
      return response({
        success: true,
        year,
        count: 0,
        events: [],
        data_note: "Es liegen für dieses Jahr keine offiziell bestätigten Zahlungstermine aus dem verifizierten MVP-Datenbestand vor.",
        generated_at: new Date().toISOString(),
      });
    }

    const { data: companies, error: companiesError } = await supabase
      .from("companies")
      .select("id,name")
      .in("id", companyIds);

    if (companiesError) {
      throw new Error(`Unternehmensnamen: ${companiesError.message}`);
    }

    const companyById = new Map(
      ((companies || []) as CompanyRow[]).map((row) => [row.id, row.name])
    );
    const listingsByCompany = new Map<string, SecurityRow[]>();

    for (const security of securityRows) {
      if (!security.company_id) continue;
      const list = listingsByCompany.get(security.company_id) || [];
      list.push(security);
      listingsByCompany.set(security.company_id, list);
    }

    const events = eligibleAnnouncements.map((row) => {
      const listings = (listingsByCompany.get(row.company_id) || [])
        .slice()
        .sort((a, b) => exchangeRank(a.exchange) - exchangeRank(b.exchange) || a.ticker.localeCompare(b.ticker));
      return {
        id: row.id,
        company_id: row.company_id,
        company_name: companyById.get(row.company_id) || "Unbekanntes Unternehmen",
        ticker: listings[0]?.ticker || null,
        exchange: listings[0]?.exchange || null,
        additional_tickers: listings.slice(1).map((item) => item.ticker),
        announcement_date: row.announcement_date,
        ex_date: row.ex_date,
        record_date: row.record_date,
        payment_date: row.payment_date,
        dividend_per_share: Number(row.dividend_per_share),
        currency: row.currency,
        frequency: row.frequency,
        source: row.source,
        source_document_url: row.source_document_url,
        date_status: "confirmed",
      };
    }).sort((a, b) => a.payment_date.localeCompare(b.payment_date) || String(a.ticker).localeCompare(String(b.ticker)));

    return response({
      success: true,
      year,
      count: events.length,
      events,
      data_note: "Angezeigt werden ausschließlich offiziell hinterlegte Zahlungstermine. Aus Dividendenrenditen, historischen Monaten oder Quartalswerten werden keine zukünftigen Zahlungstage abgeleitet.",
      generated_at: new Date().toISOString(),
    });
  } catch (error) {
    console.error("get-dividend-calendar:", error);
    return response({
      success: false,
      error: error instanceof Error ? error.message : String(error),
    }, 500);
  }
});
