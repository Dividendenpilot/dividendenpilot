


import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

// This public read-only endpoint accepts only the project's public API key.
// The key is not a user credential; it scopes requests to this Supabase project.
// Sensitive database access remains server-side and is further restricted to
// the 200 active, exactly verified MVP listings below.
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

function response(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
    },
  });
}

function normalizeExchange(value: unknown): string | null {
  if (typeof value !== "string" || !value.trim()) return null;
  const normalized = value.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
  const aliases: Record<string, string> = {
    NASDAQ: "NASDAQ",
    NASDAQGS: "NASDAQ",
    NASDAQGM: "NASDAQ",
    NASDAQCM: "NASDAQ",
    NYSE: "NYSE",
    NEWYORKSTOCKEXCHANGE: "NYSE",
    NYSEAMERICAN: "NYSEAMERICAN",
    AMEX: "NYSEAMERICAN",
  };
  return aliases[normalized] || normalized;
}

function getCurrencyFromUnit(value: unknown): string | null {
  if (typeof value !== "string" || !value.trim()) return null;
  const code = value.trim().split("/")[0].toUpperCase();
  return /^[A-Z]{3}$/.test(code) ? code : null;
}

function monthOrdinal(value: unknown): number | null {
  if (typeof value !== "string" || !/^\d{4}-\d{2}/.test(value)) return null;
  const year = Number(value.slice(0, 4));
  const month = Number(value.slice(5, 7));
  if (!Number.isInteger(year) || month < 1 || month > 12) return null;
  return year * 12 + month;
}

function isPreviousQuarter(newer: unknown, older: unknown): boolean {
  if (typeof newer !== "string" || typeof older !== "string") return false;
  const date = new Date(newer + "T00:00:00Z");
  const prior = new Date(older + "T00:00:00Z");
  if (Number.isNaN(date.getTime()) || Number.isNaN(prior.getTime())) return false;
  date.setUTCMonth(date.getUTCMonth() - 3);
  return Math.abs((prior.getTime() - date.getTime()) / 86400000) <= 8;
}

function getUnreliableQuarterDividendKeys(
  secDividends: any[],
  declarations: any[]
): Set<string> {
  const rejected = new Set<string>();
  const safeDividends = Array.isArray(secDividends) ? secDividends : [];
  const safeDeclarations = Array.isArray(declarations) ? declarations : [];

  const sameAmount = (left: unknown, right: unknown): boolean => {
    const a = Number(left);
    const b = Number(right);
    return Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) <= 0.000001;
  };

  const rowKey = (row: any): string => [
    String(row.quarter_start || ""),
    String(row.quarter_end || ""),
    String(row.unit || ""),
    Number(row.declared_dividend_per_share).toFixed(6)
  ].join("|");

  for (const secRow of safeDividends) {
    if (
      !secRow ||
      !secRow.quarter_start ||
      !secRow.quarter_end ||
      !Number.isFinite(Number(secRow.declared_dividend_per_share)) ||
      Number(secRow.declared_dividend_per_share) <= 0
    ) continue;

    const quarterFacts = safeDeclarations.filter(row =>
      row &&
      row.declaration_type === "declared" &&
      row.period_type === "quarterly_period" &&
      String(row.period_start) === String(secRow.quarter_start) &&
      String(row.period_end) === String(secRow.quarter_end) &&
      String(row.unit || "") === String(secRow.unit || "") &&
      sameAmount(row.dividend_per_share, secRow.declared_dividend_per_share)
    );

    for (const quarterFact of quarterFacts) {
      const matchingYtd = safeDeclarations.some(row =>
        row &&
        row.declaration_type === "declared" &&
        row.period_type === "other_period" &&
        row.taxonomy === quarterFact.taxonomy &&
        row.fact_tag === quarterFact.fact_tag &&
        String(row.unit || "") === String(quarterFact.unit || "") &&
        String(row.period_end) === String(quarterFact.period_end) &&
        String(row.period_start) < String(quarterFact.period_start) &&
        sameAmount(row.dividend_per_share, quarterFact.dividend_per_share)
      );
      if (!matchingYtd) continue;

      const priorAnnual = safeDeclarations
        .filter(row =>
          row &&
          row.declaration_type === "declared" &&
          row.period_type === "annual_period" &&
          row.taxonomy === quarterFact.taxonomy &&
          row.fact_tag === quarterFact.fact_tag &&
          String(row.unit || "") === String(quarterFact.unit || "") &&
          Number(row.period_days) >= 350 &&
          Number(row.period_days) <= 380 &&
          String(row.period_end) < String(quarterFact.period_start)
        )
        .slice()
        .sort((a, b) => String(b.period_end).localeCompare(String(a.period_end)))[0];

      if (!priorAnnual) continue;

      const annualEnd = new Date(String(priorAnnual.period_end) + "T00:00:00Z");
      const quarterEnd = new Date(String(quarterFact.period_end) + "T00:00:00Z");
      if (Number.isNaN(annualEnd.getTime()) || Number.isNaN(quarterEnd.getTime())) continue;

      const annualAgeDays = (quarterEnd.getTime() - annualEnd.getTime()) / 86400000;
      if (annualAgeDays < 0 || annualAgeDays > 550) continue;

      const annualAmount = Number(priorAnnual.dividend_per_share);
      const quarterlyAmount = Number(quarterFact.dividend_per_share);
      if (!Number.isFinite(annualAmount) || annualAmount <= 0) continue;

      const shareOfAnnual = quarterlyAmount / annualAmount;

      // A repeated YTD value around half of the latest annual total is a
      // cumulative report value, not a defensible single-quarter dividend.
      // Keep the YTD report row, but suppress the misleading quarter row.
      if (shareOfAnnual >= 0.40 && shareOfAnnual <= 0.60) {
        rejected.add(rowKey(secRow));
      }
    }
  }

  return rejected;
}

function filterRejectedQuarterDividendRows(rows: any[], rejectedKeys: Set<string>): any[] {
  return (Array.isArray(rows) ? rows : []).filter(row => {
    if (!row || row.period_type !== "quarterly_period") return true;
    const key = [
      String(row.period_start || ""),
      String(row.period_end || ""),
      String(row.unit || ""),
      Number(row.dividend_per_share).toFixed(6)
    ].join("|");
    return !rejectedKeys.has(key);
  });
}

function calculateAnnualizedDeclaredDividend(
  secDividends: any[],
  monthlyPayments: any[],
  announcements: any[],
  currency: string
): { amount: number; currency: string; source: string; period: string } | null {
  const now = Date.now();
  const secCandidates = secDividends
    .filter(row => {
      if (!row || !row.quarter_start || !row.quarter_end) return false;
      const amount = Number(row.annualized_current_rate);
      if (!Number.isFinite(amount) || amount <= 0 || getCurrencyFromUnit(row.unit) !== currency) return false;
      const start = new Date(String(row.quarter_start) + "T00:00:00Z");
      const end = new Date(String(row.quarter_end) + "T00:00:00Z");
      if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return false;
      const periodDays = Math.floor((end.getTime() - start.getTime()) / 86400000) + 1;
      if (periodDays < 70 || periodDays > 110 || !row.filed) return false;
      const filedTime = new Date(String(row.filed) + "T00:00:00Z").getTime();
      const ageDays = (now - filedTime) / 86400000;
      return Number.isFinite(ageDays) && ageDays >= 0 && ageDays <= 180 &&
        isWithinFreshnessWindow(row.quarter_end, 180);
    })
    .slice()
    .sort((a, b) => String(b.filed).localeCompare(String(a.filed)) ||
      String(b.quarter_end).localeCompare(String(a.quarter_end)));

  const latestSec = secCandidates[0] ?? null;

  // A company-issued recurring dividend announcement is more current than
  // a payment already made. Special dividends are deliberately excluded.
  const frequencyFactors: Record<string, number> = {
    monthly: 12,
    quarterly: 4,
    semiannual: 2,
    annual: 1,
  };
  const announcementCandidates = announcements
    .filter(row => {
      if (!row || !row.announcement_date) return false;
      const factor = frequencyFactors[String(row.frequency || "").toLowerCase()];
      const amount = Number(row.dividend_per_share);
      if (!factor || !Number.isFinite(amount) || amount <= 0) return false;
      if (String(row.currency || "").toUpperCase() !== currency) return false;
      const announcedAt = new Date(String(row.announcement_date) + "T00:00:00Z").getTime();
      const ageDays = (now - announcedAt) / 86400000;
      return Number.isFinite(announcedAt) && ageDays >= 0 && ageDays <= 550;
    })
    .slice()
    .sort((a, b) => String(b.announcement_date).localeCompare(String(a.announcement_date)));

  const latestAnnouncement = announcementCandidates[0] ?? null;
  const secFiledDate = latestSec?.filed ? String(latestSec.filed) : null;

  if (
    latestAnnouncement &&
    (!latestSec || !secFiledDate ||
      String(latestAnnouncement.announcement_date) >= secFiledDate)
  ) {
    const frequency = String(latestAnnouncement.frequency).toLowerCase();
    const factor = frequencyFactors[frequency];
    const frequencyLabel: Record<string, string> = {
      monthly: "Monatsdividende × 12",
      quarterly: "Quartalsdividende × 4",
      semiannual: "Halbjahresdividende × 2",
      annual: "Jahresdividende × 1",
    };
    return {
      amount: Number(latestAnnouncement.dividend_per_share) * factor,
      currency,
      source: latestAnnouncement.source || "Unternehmensmitteilung",
      period: "annualisiert aus der zuletzt angekündigten " + frequencyLabel[frequency],
    };
  }

  if (latestSec) {
    return {
      amount: Number(latestSec.annualized_current_rate),
      currency,
      source: latestSec.source || "SEC CompanyFacts",
      period: "annualisiert aus der zuletzt gemeldeten Quartalsdividende × 4",
    };
  }

  // Fallback for monthly payers: require twelve consecutive paid months.
  const monthlyRows = monthlyPayments
    .filter(row =>
      row &&
      row.payment_month &&
      isWithinFreshnessWindow(row.payment_month, 180) &&
      Number.isFinite(Number(row.dividend_per_share)) &&
      Number(row.dividend_per_share) > 0 &&
      String(row.currency || "").toUpperCase() === currency
    )
    .slice()
    .sort((a, b) => String(b.payment_month).localeCompare(String(a.payment_month)));

  if (monthlyRows.length >= 12 && isWithinFreshnessWindow(monthlyRows[0].payment_month, 210)) {
    const latestTwelve = monthlyRows.slice(0, 12);
    const months = latestTwelve.map(row => monthOrdinal(String(row.payment_month)));
    const datesAreConsecutive = months.every((value, index) =>
      value !== null && (index === 0 || months[index - 1] !== null && months[index - 1]! - value === 1)
    );
    if (datesAreConsecutive) {
      return {
        amount: Number(latestTwelve[0].dividend_per_share) * 12,
        currency,
        source: latestTwelve[0].source || "Unternehmensberichte",
        period: "annualisiert aus der zuletzt gemeldeten Monatszahlung × 12",
      };
    }
  }

  return null;
}

function isWithinFreshnessWindow(value: unknown, maxAgeDays: number): boolean {
  if (typeof value !== "string" || !value.trim()) return false;
  const raw = value.trim();
  const normalized = /^\d{4}-\d{2}$/.test(raw) ? raw + "-01" : raw.slice(0, 10);
  const timestamp = Date.parse(normalized + "T00:00:00Z");
  const ageDays = (Date.now() - timestamp) / 86400000;
  return Number.isFinite(timestamp) && ageDays >= 0 && ageDays <= maxAgeDays;
}
function getDateOnly(value: unknown): Date | null {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(value + "T00:00:00Z");
  return Number.isNaN(date.getTime()) ? null : date;
}

function calendarDaysBetween(later: Date, earlier: Date): number {
  return Math.round((later.getTime() - earlier.getTime()) / 86400000);
}

function calculateTtmFromAnnualAndYtdDeclarations(
  declarations: any[],
  currency: string
): { amount: number; currency: string; source: string; period: string } | null {
  const valid = declarations.filter(row =>
    row &&
    (row.declaration_type === "declared" || row.declaration_type === "paid") &&
    row.taxonomy &&
    row.fact_tag &&
    Number.isFinite(Number(row.dividend_per_share)) &&
    Number(row.dividend_per_share) > 0 &&
    getCurrencyFromUnit(row.unit) === currency &&
    getDateOnly(row.period_start) &&
    getDateOnly(row.period_end)
  );

  const currentYtdRows = valid
    .filter(row =>
      row.period_type === "other_period" &&
      Number(row.period_days) >= 140 &&
      Number(row.period_days) <= 300 &&
      isWithinFreshnessWindow(row.period_end || row.filed, 210) &&
      (!row.filed || isWithinFreshnessWindow(row.filed, 210))
    )
    .slice()
    .sort((a, b) => String(b.period_end).localeCompare(String(a.period_end)));

  for (const currentYtd of currentYtdRows) {
    const currentStart = getDateOnly(currentYtd.period_start)!;
    const currentEnd = getDateOnly(currentYtd.period_end)!;

    const matchingAnnuals = valid
      .filter(row =>
        row.period_type === "annual_period" &&
        row.taxonomy === currentYtd.taxonomy &&
        row.fact_tag === currentYtd.fact_tag &&
        row.unit === currentYtd.unit &&
        Number(row.period_days) >= 350 &&
        Number(row.period_days) <= 380
      )
      .filter(row => {
        const annualEnd = getDateOnly(row.period_end)!;
        return calendarDaysBetween(currentStart, annualEnd) >= 0 &&
          calendarDaysBetween(currentStart, annualEnd) <= 2;
      })
      .sort((a, b) => String(b.period_end).localeCompare(String(a.period_end)));

    for (const priorAnnual of matchingAnnuals) {
      const priorAnnualStart = getDateOnly(priorAnnual.period_start)!;
      const expectedPriorYtdEnd = new Date(currentEnd.getTime());
      expectedPriorYtdEnd.setUTCFullYear(expectedPriorYtdEnd.getUTCFullYear() - 1);

      const priorYtdRows = valid
        .filter(row =>
          row.period_type === "other_period" &&
          row.taxonomy === currentYtd.taxonomy &&
          row.fact_tag === currentYtd.fact_tag &&
          row.unit === currentYtd.unit &&
          Number(row.period_days) >= 140 &&
          Number(row.period_days) <= 300 &&
          String(row.period_start) === String(priorAnnual.period_start)
        )
        .filter(row => {
          const priorEnd = getDateOnly(row.period_end)!;
          return Math.abs(calendarDaysBetween(expectedPriorYtdEnd, priorEnd)) <= 8;
        });

      for (const priorYtd of priorYtdRows) {
        const annualAmount = Number(priorAnnual.dividend_per_share);
        const priorYtdAmount = Number(priorYtd.dividend_per_share);
        const currentYtdAmount = Number(currentYtd.dividend_per_share);
        const priorFiscalFourthQuarter = annualAmount - priorYtdAmount;
        const ttmAmount = currentYtdAmount + priorFiscalFourthQuarter;

        if (
          annualAmount > priorYtdAmount &&
          priorFiscalFourthQuarter > 0 &&
          Number.isFinite(ttmAmount) &&
          ttmAmount > 0
        ) {
          return {
            amount: ttmAmount,
            currency,
            source: "SEC CompanyFacts",
            period: "TTM aus aktuellem Geschäftsjahres-YTD und Vorjahres-Jahres-/YTD-Vergleich",
          };
        }
      }
    }
  }

  return null;
}

function calculateReportedTtmDividend(
  secDividends: any[],
  reitDividends: any[],
  monthlyPayments: any[],
  dividendDeclarations: any[],
  currency: string
): { amount: number; currency: string; source: string; period: string } | null {
  // Preferred: a recent SEC TTM aggregate in the quote currency.
  // Old rows must not be reused after newer periods become unavailable or are
  // deliberately rejected by the data-quality checks.
  const secRow = secDividends
    .filter(row => {
      if (
        !row ||
        row.dividend_ttm === null ||
        row.dividend_ttm === undefined ||
        !Number.isFinite(Number(row.dividend_ttm)) ||
        Number(row.dividend_ttm) <= 0 ||
        getCurrencyFromUnit(row.unit) !== currency
      ) return false;

      const periodIsFresh = isWithinFreshnessWindow(row.quarter_end || row.filed, 210);
      const filingIsFresh = !row.filed || isWithinFreshnessWindow(row.filed, 210);
      return periodIsFresh && filingIsFresh;
    })
    .slice()
    .sort((a, b) =>
      String(b.filed || b.quarter_end).localeCompare(String(a.filed || a.quarter_end))
    )[0] ?? null;
  if (secRow) {
    return {
      amount: Number(secRow.dividend_ttm),
      currency,
      source: secRow.source || "SEC CompanyFacts",
      period: "letzte 12 Monate (SEC-TTM)",
    };
  }

  // Fiscal-year reporters sometimes disclose only the cumulative YTD amount,
  // not a discrete Q4 value. Current YTD data must be recent to reconstruct TTM from
  // current YTD + prior annual total - prior-year comparable YTD.
  const ytdTtm = calculateTtmFromAnnualAndYtdDeclarations(dividendDeclarations, currency);
  if (ytdTtm) return ytdTtm;

  // SEC quarterly declarations: accept four sequential fiscal quarters even when
  // a company's fiscal calendar shifts by a day around leap years.
  const secQuarterlyRows = secDividends
    .filter(row =>
      row &&
      row.quarter_end &&
      Number.isFinite(Number(row.declared_dividend_per_share)) &&
      Number(row.declared_dividend_per_share) > 0 &&
      getCurrencyFromUnit(row.unit) === currency
    )
    .slice()
    .sort((a, b) => String(b.quarter_end).localeCompare(String(a.quarter_end)));

  if (secQuarterlyRows.length >= 4 && isWithinFreshnessWindow(secQuarterlyRows[0].quarter_end || secQuarterlyRows[0].filed, 210) &&
    (!secQuarterlyRows[0].filed || isWithinFreshnessWindow(secQuarterlyRows[0].filed, 210))) {
    const latestFour = secQuarterlyRows.slice(0, 4);
    const consecutive = latestFour.every((row, index) =>
      index === 0 || isPreviousQuarter(latestFour[index - 1].quarter_end, row.quarter_end)
    );
    if (consecutive) {
      return {
        amount: latestFour.reduce((sum, row) => sum + Number(row.declared_dividend_per_share), 0),
        currency,
        source: "SEC CompanyFacts",
        period: "vier aufeinanderfolgende SEC-Quartale",
      };
    }
  }

  // Monthly payment history: only accept 12 distinct consecutive calendar months.
  const monthlyRows = monthlyPayments
    .filter(row => row && row.payment_month && Number.isFinite(Number(row.dividend_per_share)) && Number(row.dividend_per_share) > 0)
    .slice()
    .sort((a, b) => String(b.payment_month).localeCompare(String(a.payment_month)));
  if (monthlyRows.length >= 12 && isWithinFreshnessWindow(monthlyRows[0].payment_month, 210)) {
    const latest12 = monthlyRows.slice(0, 12);
    const months = latest12.map(row => monthOrdinal(String(row.payment_month)));
    const currencies = new Set(latest12.map(row => String(row.currency || "").toUpperCase()));
    const datesAreConsecutive = months.every((value, index) =>
      value !== null && (index === 0 || months[index - 1] !== null && months[index - 1]! - value === 1)
    );
    if (datesAreConsecutive && currencies.size === 1 && currencies.has(currency)) {
      return {
        amount: latest12.reduce((sum, row) => sum + Number(row.dividend_per_share), 0),
        currency,
        source: latest12[0].source || "Unternehmensberichte",
        period: "12 aufeinanderfolgende Monatszahlungen",
      };
    }
  }

  // Quarterly REIT history: only accept four consecutive reported quarters.
  const quarterlyRows = reitDividends
    .filter(row => row && row.period_start && row.period_end && Number.isFinite(Number(row.dividend_per_share)) && Number(row.dividend_per_share) > 0)
    .slice()
    .sort((a, b) => String(b.period_end).localeCompare(String(a.period_end)));
  if (quarterlyRows.length >= 4 && isWithinFreshnessWindow(quarterlyRows[0].period_end, 210)) {
    const latest4 = quarterlyRows.slice(0, 4);
    const currencies = new Set(latest4.map(row => String(row.currency || "").toUpperCase()));
    const consecutive = latest4.every((row, index) =>
      index === 0 || isPreviousQuarter(latest4[index - 1].period_end, row.period_end)
    );
    if (consecutive && currencies.size === 1 && currencies.has(currency)) {
      return {
        amount: latest4.reduce((sum, row) => sum + Number(row.dividend_per_share), 0),
        currency,
        source: latest4[0].source || "Unternehmensberichte",
        period: "vier aufeinanderfolgende Quartale",
      };
    }
  }

  return null;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", {
      headers: corsHeaders,
    });
  }

  if (req.method !== "POST") {
    return response(
      { error: "Nur POST ist erlaubt." },
      405
    );
  }

  const suppliedApiKey = req.headers.get("apikey") || "";
  const allowedApiKeys = getAllowedClientApiKeys();
  if (!suppliedApiKey || !allowedApiKeys.has(suppliedApiKey)) {
    return response({ success: false, error: "Nicht autorisiert." }, 401);
  }

  try {
    const { ticker, exchange, include_iex_daily } = await req.json();
    const useIexDaily = include_iex_daily === true;
    // This endpoint is public. A client-supplied flag is not an access boundary.
    // Always restrict analysis to active, exactly verified MVP listings.
    const mvpOnly = true;

    if (
      typeof ticker !== "string" ||
      !/^[A-Za-z0-9.^=-]{1,20}$/.test(ticker)
    ) {
      return response(
        { error: "Ungültiger Aktien-Ticker." },
        400
      );
    }

    if (
      exchange !== undefined &&
      (
        typeof exchange !== "string" ||
        exchange.length > 64
      )
    ) {
      return response(
        { error: "Ungültiger Börsenplatz." },
        400
      );
    }

    const url = Deno.env.get("SUPABASE_URL");
    const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!url || !key) {
      throw new Error(
        "Supabase Umgebungsvariablen fehlen."
      );
    }

    const supabase = createClient(url, key);
    const symbol = ticker.toUpperCase();

    // Wertpapier suchen
    let securityQuery = supabase
      .from("securities")
      .select(
        "id, ticker, name, exchange, currency, asset_type, company_id"
      )
      .eq("ticker", symbol)
      .eq("active", true)
      .limit(2);

    if (exchange) {
      securityQuery = securityQuery.eq(
        "exchange",
        exchange.trim()
      );
    }

    const {
      data: securities,
      error: securityError,
    } = await securityQuery;

    if (securityError) {
      throw new Error(
        `Wertpapiersuche: ${securityError.message}`
      );
    }

    if (!securities || securities.length === 0) {
      return response(
        { error: `${symbol} wurde nicht gefunden.` },
        404
      );
    }

    if (securities.length > 1) {
      return response(
        {
          error:
            "Mehrere Wertpapiere gefunden. Bitte exchange angeben.",
        },
        409
      );
    }

    const security = securities[0];

    // Enforce the curated MVP scope for every public caller. The publishable
    // API key is intentionally public, so the request body cannot widen access.
    if (mvpOnly) {
      const {
        data: verifiedMvpMapping,
        error: mappingError,
      } = await supabase
        .from("provider_symbols")
        .select("id")
        .eq("provider", "sparcero_iex")
        .eq("security_id", security.id)
        .eq("active", true)
        .eq("mapping_status", "verified")
        .maybeSingle();

      if (mappingError) {
        throw new Error(`MVP-Zuordnung: ${mappingError.message}`);
      }

      if (!verifiedMvpMapping) {
        return response(
          { success: false, error: `${symbol} gehört nicht zum freigegebenen 200-Aktien-MVP.` },
          404
        );
      }
    }

    if (!security.company_id) {
      return response(
        {
          error:
            "Für dieses Wertpapier ist kein Unternehmen hinterlegt.",
        },
        404
      );
    }

    // Unternehmensdaten abrufen
    const {
      data: company,
      error: companyError,
    } = await supabase
      .from("companies")
      .select("id, name, sec_cik, sector, industry, industry_de, website")
      .eq("id", security.company_id)
      .maybeSingle();

    if (companyError) {
      throw new Error(
        `Unternehmensdaten: ${companyError.message}`
      );
    }

    // Data quality status for the two core research domains.
    const {
      data: companyDataQuality,
      error: companyDataQualityError,
    } = await supabase
      .from("company_data_status")
      .select("data_type,status,source,latest_period_end,records_count,last_success_at")
      .eq("company_id", security.company_id)
      .in("data_type", ["fundamentals", "dividends"]);

    if (companyDataQualityError) {
      throw new Error(`Datenqualitätsstatus: ${companyDataQualityError.message}`);
    }

    // Fundamentaldaten abrufen
    const {
      data: fundamentals,
      error: fundamentalError,
    } = await supabase.rpc("dp_get_company_fundamentals", {
      p_company_id: security.company_id,
      p_limit: 12,
    });

    if (fundamentalError) {
      throw new Error(
        `Fundamentalanalyse: ${fundamentalError.message}`
      );
    }

    // Raw source facts needed for a future, explicitly quality-gated FCF/DCF
    // analysis. These are exposed as evidence only; no DCF value is inferred
    // until share-count, currency, period and filing consistency are checked.
    // Keep EPS in a separate, bounded query: otherwise unrelated cash-flow,
    // debt and share-count facts can push the annual EPS selected by the
    // stock-finder P/E calculation beyond the general 200-row response limit.
    const valuationFactTags = [
      "NetCashProvidedByUsedInOperatingActivities",
      "CashFlowsFromUsedInOperatingActivities",
      "PaymentsToAcquirePropertyPlantAndEquipment",
      "AdditionsOtherThanThroughBusinessCombinationsPropertyPlantAndEquipment",
      "EntityCommonStockSharesOutstanding",
      "CommonStockSharesOutstanding",
      "SharesOutstanding",
      "WeightedAverageNumberOfSharesOutstandingBasic",
      "WeightedAverageNumberOfDilutedSharesOutstanding",
      "CashAndCashEquivalentsAtCarryingValue",
      "CashAndCashEquivalents",
      "LongTermDebtCurrent",
      "LongTermDebtNoncurrent",
      "ShortTermBorrowings",
      "BorrowingsCurrent",
      "BorrowingsNoncurrent",
    ];
    const valuationEpsFactTags = [
      "EarningsPerShareDiluted",
      "DilutedEarningsLossPerShare",
      "EarningsPerShareBasic",
      "BasicEarningsLossPerShare",
    ];
    const valuationFactsCutoff = new Date(
      Date.now() - 548 * 24 * 60 * 60 * 1000
    ).toISOString().slice(0, 10);
    const {
      data: valuationFacts,
      error: valuationFactsError,
    } = await supabase
      .from("company_facts")
      .select("taxonomy,fact_tag,unit,period_start,period_end,fact_value,form,filed,accession_number,frame")
      .eq("company_id", security.company_id)
      .in("fact_tag", valuationFactTags)
      .in("unit", ["shares", "USD", "EUR", "GBP", "CAD", "CHF", "USD/shares", "EUR/shares", "GBP/shares", "CAD/shares", "CHF/shares"])
      .order("period_end", { ascending: false })
      .order("filed", { ascending: false })
      .limit(200);

    if (valuationFactsError) {
      throw new Error(`Bewertungsdaten: ${valuationFactsError.message}`);
    }

    // Mirror the stock-finder EPS eligibility window and currency. In the
    // live 200-company MVP audit, at most 36 EPS rows per company existed in
    // the rolling 548-day window, so 50 rows provide headroom while keeping
    // EPS independent from the general raw-fact limit.
    const epsFactCurrency = String(security.currency || "").toUpperCase();
    let valuationEpsFacts: any[] = [];
    if (epsFactCurrency) {
      const {
        data: epsFacts,
        error: epsFactsError,
      } = await supabase
        .from("company_facts")
        .select("taxonomy,fact_tag,unit,period_start,period_end,fact_value,form,filed,accession_number,frame")
        .eq("company_id", security.company_id)
        .in("fact_tag", valuationEpsFactTags)
        .eq("unit", `${epsFactCurrency}/shares`)
        .not("period_start", "is", null)
        .not("fact_value", "is", null)
        .gte("filed", valuationFactsCutoff)
        .gte("period_end", valuationFactsCutoff)
        .order("period_end", { ascending: false })
        .order("filed", { ascending: false })
        .limit(50);

      if (epsFactsError) {
        throw new Error(`SEC-EPS-Rohdaten: ${epsFactsError.message}`);
      }
      valuationEpsFacts = epsFacts || [];
    }

    const combinedValuationFacts = [
      ...(valuationFacts || []),
      ...valuationEpsFacts,
    ];

    // Separate industry metrics for banks; never merge these into generic revenue.
    let bankMetrics: any[] = [];
    if (["FITB", "GS", "RF"].includes(String(security.ticker || "").toUpperCase())) {
      const {
        data: bankMetricRows,
        error: bankMetricError,
      } = await supabase
        .from("company_bank_metric_quarters")
        .select("quarter_start,quarter_end,metric_code,metric_label,metric_value,unit,calculation_method,source_fact_tags,source_form,source_filed,source_accession_number")
        .eq("company_id", security.company_id)
        .order("quarter_end", { ascending: false })
        .order("metric_code", { ascending: true })
        .limit(72);

      if (bankMetricError) {
        throw new Error(`Bankkennzahlen: ${bankMetricError.message}`);
      }
      bankMetrics = bankMetricRows || [];
    }

    // SEC-Dividendenanalyse
    const {
      data: dividends,
      error: dividendError,
    } = await supabase
      .from("company_dividend_analysis")
      .select("*")
      .eq("company_id", security.company_id)
      .order("quarter_end", {
        ascending: false,
      })
      .limit(20);

    if (dividendError) {
      throw new Error(
        `Dividendenanalyse: ${dividendError.message}`
      );
    }

    // Erklärte bzw. im Geschäftsbericht ausgewiesene Dividenden je Aktie (US-GAAP / IFRS)
    const {
      data: dividendDeclarations,
      error: dividendDeclarationsError,
    } = await supabase
      .from("company_dividend_declarations")
      .select("taxonomy, fact_tag, declaration_type, unit, period_start, period_end, period_days, dividend_per_share, period_type, fiscal_year, fiscal_period, form, filed, accession_number, source")
      .eq("company_id", security.company_id)
      .order("period_end", { ascending: false })
      .limit(40);

    if (dividendDeclarationsError) {
      throw new Error(
        `Dividendenangaben aus Geschäftsberichten: ${dividendDeclarationsError.message}`
      );
    }

    // REIT-Kennzahlen
    const {
      data: reitMetrics,
      error: reitError,
    } = await supabase
      .from("reit_metrics")
      .select(
        "metric_type, period_start, period_end, metric_value, currency, unit, source, source_document_url, reported_at"
      )
      .eq("company_id", security.company_id)
      .order("period_end", {
        ascending: false,
      })
      .limit(60);

    if (reitError) {
      throw new Error(
        `REIT-Kennzahlen: ${reitError.message}`
      );
    }

    // REIT-Quartalsdividenden
    const {
      data: reitDividends,
      error: reitDividendError,
    } = await supabase
      .from("reit_dividends")
      .select(
        "period_start, period_end, dividend_per_share, currency, payment_frequency, source, source_document_url, reported_at"
      )
      .eq("company_id", security.company_id)
      .order("period_end", {
        ascending: false,
      })
      .limit(20);

    if (reitDividendError) {
      throw new Error(
        `REIT-Dividenden: ${reitDividendError.message}`
      );
    }

    // NEU: Monatliche REIT-Dividendenzahlungen
    const {
      data: reitDividendPayments,
      error: reitDividendPaymentsError,
    } = await supabase
      .from("reit_dividend_payments")
      .select(
        "payment_month, dividend_per_share, currency, source, source_document_url"
      )
      .eq("company_id", security.company_id)
      .order("payment_month", {
        ascending: false,
      })
      .limit(60);

    if (reitDividendPaymentsError) {
      throw new Error(
        `Monatliche REIT-Dividenden: ${reitDividendPaymentsError.message}`
      );
    }


    // Vom Unternehmen angekündigte Dividenden einschließlich Record- und Zahlungstag.
    const {
      data: dividendAnnouncements,
      error: dividendAnnouncementsError,
    } = await supabase
      .from("company_dividend_announcements")
      .select("announcement_date, record_date, payment_date, dividend_per_share, currency, frequency, source, source_document_url")
      .eq("company_id", security.company_id)
      .order("announcement_date", { ascending: false })
      .limit(30);

    if (dividendAnnouncementsError) {
      throw new Error(
        `Dividendenankündigungen: ${dividendAnnouncementsError.message}`
      );
    }

    // Offiziell angekündigte Dividendenaussetzung oder Wiederaufnahme.
    // Das Ereignis ist backend-only und wird erst nach der zugehörigen DB-Migration abgefragt.
    const dividendStatusToday = new Date().toISOString().slice(0, 10);
    const {
      data: dividendStatusEvent,
      error: dividendStatusEventError,
    } = await supabase
      .from("company_dividend_status_events")
      .select("event_type, announcement_date, effective_date, source, source_document_url")
      .eq("company_id", security.company_id)
      .lte("effective_date", dividendStatusToday)
      .order("effective_date", { ascending: false })
      .order("announcement_date", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (dividendStatusEventError) {
      throw new Error(`Dividendenstatus: ${dividendStatusEventError.message}`);
    }

    // Letzter gespeicherter Sparcero-IEX-Tageskurs als kostenloser Fallback.
    // daily_prices ist nach security_id + price_date indiziert.
    const {
      data: latestDailyPrice,
      error: latestDailyPriceError,
    } = await supabase
      .from("daily_prices")
      .select("price_date, close_price, currency, volume, provider_timestamp, fetched_at, source")
      .eq("security_id", security.id)
      .order("price_date", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (latestDailyPriceError) {
      throw new Error(`Historischer Tageskurs: ${latestDailyPriceError.message}`);
    }

    // Gecachter letzter Profilkurs von FMP. Dieser Endpunkt liefert einen Preis,
    // aber keinen separaten Börsenzeitstempel; deshalb bleibt provider_timestamp NULL.
    let marketQuote: Record<string, unknown> | null = null;
    let marketDataStatus = "not_configured";
    let marketDataMessage: string | null = null;

    const {
      data: cachedMarketQuote,
      error: marketQuoteReadError,
    } = await supabase
      .from("security_market_quotes")
      .select("provider, provider_symbol, price, currency, change_value, change_percentage, market_cap, volume, year_low, year_high, last_dividend, provider_timestamp, fetched_at")
      .eq("security_id", security.id)
      .eq("provider", "FMP_PROFILE")
      .maybeSingle();

    if (marketQuoteReadError) {
      throw new Error(`Kurscache: ${marketQuoteReadError.message}`);
    }

    const fmpApiKey = Deno.env.get("FMP_API_KEY");
    const cacheAgeMs = cachedMarketQuote?.fetched_at
      ? Date.now() - new Date(cachedMarketQuote.fetched_at).getTime()
      : Number.POSITIVE_INFINITY;
    const cacheIsFresh = Number.isFinite(cacheAgeMs) && cacheAgeMs >= 0 && cacheAgeMs < 60 * 60 * 1000;

    if (cacheIsFresh) {
      marketQuote = cachedMarketQuote;
      marketDataStatus = "cached";
    } else if (fmpApiKey) {
      try {
        const profileUrl = new URL("https://financialmodelingprep.com/stable/profile");
        profileUrl.searchParams.set("symbol", security.ticker);
        profileUrl.searchParams.set("apikey", fmpApiKey);
        const profileResponse = await fetch(profileUrl, {
          signal: AbortSignal.timeout(12000),
        });

        if (profileResponse.ok) {
          const profilePayload = await profileResponse.json();
          const profileRows = Array.isArray(profilePayload) ? profilePayload : [];
          const profile = profileRows.find((row: any) =>
            String(row?.symbol || "").toUpperCase() === String(security.ticker).toUpperCase()
          );
          const price = Number(profile?.price);
          const quoteCurrency = String(profile?.currency || security.currency || "").toUpperCase();
          const validCurrency = /^[A-Z]{3}$/.test(quoteCurrency);
          const expectedExchange = normalizeExchange(security.exchange);
          const returnedExchange = normalizeExchange(profile?.exchange);
          const exchangeMustMatch = expectedExchange && expectedExchange !== "UNKNOWN";
          const exchangeMatches = !exchangeMustMatch || returnedExchange === expectedExchange;

          if (profile && !exchangeMatches) {
            marketDataStatus = "symbol_exchange_mismatch";
            marketDataMessage = "Der Anbieter hat einen anderen Börsenplatz für dieses Kürzel zurückgegeben. Der Kurs wurde deshalb nicht übernommen.";
            marketQuote = cachedMarketQuote ?? null;
          } else if (profile && Number.isFinite(price) && price > 0 && validCurrency) {
            const rangeMatch = typeof profile.range === "string"
              ? profile.range.match(/^\s*([0-9]+(?:\.[0-9]+)?)\s*-\s*([0-9]+(?:\.[0-9]+)?)\s*$/)
              : null;
            const fetchedAt = new Date().toISOString();
            const quoteToSave = {
              security_id: security.id,
              provider: "FMP_PROFILE",
              provider_symbol: String(profile.symbol),
              price,
              currency: quoteCurrency,
              change_value: Number.isFinite(Number(profile.change)) ? Number(profile.change) : null,
              change_percentage: Number.isFinite(Number(profile.changePercentage)) ? Number(profile.changePercentage) : null,
              market_cap: Number.isFinite(Number(profile.marketCap)) ? Number(profile.marketCap) : null,
              volume: Number.isFinite(Number(profile.volume)) ? Number(profile.volume) : null,
              year_low: rangeMatch ? Number(rangeMatch[1]) : null,
              year_high: rangeMatch ? Number(rangeMatch[2]) : null,
              last_dividend: Number.isFinite(Number(profile.lastDividend)) ? Number(profile.lastDividend) : null,
              provider_timestamp: null,
              fetched_at: fetchedAt,
            };

            const { data: savedQuote, error: quoteSaveError } = await supabase
              .from("security_market_quotes")
              .upsert(quoteToSave, { onConflict: "security_id,provider" })
              .select("provider, provider_symbol, price, currency, change_value, change_percentage, market_cap, volume, year_low, year_high, last_dividend, provider_timestamp, fetched_at")
              .single();

            if (quoteSaveError) throw new Error(`Kurscache speichern: ${quoteSaveError.message}`);
            marketQuote = savedQuote;
            marketDataStatus = "refreshed";
          } else {
            marketDataStatus = "unavailable";
            marketDataMessage = "Der Anbieter hat für dieses Wertpapier keinen gültigen Profilkurs geliefert.";
            marketQuote = cachedMarketQuote ?? null;
          }
        } else {
          const providerStatus = profileResponse.status;
          marketDataStatus = providerStatus === 402 ? "plan_restricted" : providerStatus === 429 ? "rate_limited" : "unavailable";
          marketDataMessage = providerStatus === 402
            ? "Der aktuelle Datenvertrag erlaubt diesen Kursabruf nicht."
            : providerStatus === 429
              ? "Das tägliche Anfragekontingent des Kursanbieters ist vorerst ausgeschöpft."
              : "Der Kursanbieter ist aktuell nicht erreichbar.";
          marketQuote = cachedMarketQuote ?? null;
        }
      } catch (marketError) {
        console.error("FMP profile quote:", marketError);
        marketDataStatus = "unavailable";
        marketDataMessage = "Der Kurs konnte aktuell nicht aktualisiert werden.";
        marketQuote = cachedMarketQuote ?? null;
      }
    } else {
      marketDataStatus = "not_configured";
      marketDataMessage = "Für FMP-Profilkurse ist kein Anbieter-Schlüssel hinterlegt.";
    }

    // Prefer a fresh FMP profile quote when present. Otherwise use the latest
    // stored IEX daily close, provided its currency matches the listing.
    const dailyCurrency = String(latestDailyPrice?.currency || "").toUpperCase();
    const listingCurrency = String(security.currency || "").toUpperCase();
    const dailyClose = Number(latestDailyPrice?.close_price);
    const validDailyPrice = useIexDaily && latestDailyPrice &&
      Number.isFinite(dailyClose) && dailyClose > 0 &&
      /^[A-Z]{3}$/.test(dailyCurrency) &&
      (!listingCurrency || dailyCurrency === listingCurrency);

    if (validDailyPrice && marketDataStatus !== "cached" && marketDataStatus !== "refreshed") {
      marketQuote = {
        provider: "SPARCERO_IEX_DAILY",
        provider_symbol: security.ticker,
        price: dailyClose,
        currency: dailyCurrency,
        change_value: null,
        change_percentage: null,
        market_cap: null,
        volume: latestDailyPrice.volume ?? null,
        year_low: null,
        year_high: null,
        last_dividend: null,
        provider_timestamp: latestDailyPrice.provider_timestamp ?? null,
        fetched_at: latestDailyPrice.fetched_at,
      };
      marketDataStatus = "daily_history";
      marketDataMessage = "Historischer IEX-Tageskurs. IEX ist ein einzelner US-Handelsplatz, kein konsolidierter US-Marktfeed; Tageskurse sind nicht um Splits oder Dividenden bereinigt.";
    }

    const quoteCurrency = String(marketQuote?.currency || "").toUpperCase();
    const rejectedQuarterDividendKeys = mvpOnly
      ? getUnreliableQuarterDividendKeys(dividends || [], dividendDeclarations || [])
      : new Set<string>();
    const analysisDividends = (dividends || []).filter(row => {
      const key = [
        String(row?.quarter_start || ""),
        String(row?.quarter_end || ""),
        String(row?.unit || ""),
        Number(row?.declared_dividend_per_share).toFixed(6)
      ].join("|");
      return !rejectedQuarterDividendKeys.has(key);
    });
    const analysisDividendDeclarations = filterRejectedQuarterDividendRows(
      dividendDeclarations || [],
      rejectedQuarterDividendKeys
    );
    const quarterDividendWarning = rejectedQuarterDividendKeys.size
      ? "SEC-Berichtsdaten enthalten für einzelne Quartale einen Wert, der zugleich als kumulierter Jahres-/YTD-Wert ausgewiesen wird. Der Einzelquartalswert wird deshalb nicht als Dividende je Quartal dargestellt. Vorhandene Jahres-/YTD-Angaben bleiben getrennt sichtbar."
      : null;
    const currentSharePrice = marketQuote && Number.isFinite(Number(marketQuote.price)) && Number(marketQuote.price) > 0
      ? Number(marketQuote.price)
      : null;
    const reportedTtmCandidate = currentSharePrice !== null && /^[A-Z]{3}$/.test(quoteCurrency)
      ? calculateReportedTtmDividend(
          analysisDividends,
          reitDividends || [],
          reitDividendPayments || [],
          analysisDividendDeclarations,
          quoteCurrency
        )
      : null;
    const validReportedDividend = reportedTtmCandidate &&
      Number.isFinite(Number(reportedTtmCandidate.amount)) &&
      Number(reportedTtmCandidate.amount) > 0 &&
      currentSharePrice !== null &&
      Number(reportedTtmCandidate.amount) <= currentSharePrice
      ? reportedTtmCandidate
      : null;
    const dividendYieldTtmPct = validReportedDividend && currentSharePrice !== null
      ? Number((validReportedDividend.amount / currentSharePrice * 100).toFixed(2))
      : null;
    const annualizedCandidate = currentSharePrice !== null
      ? calculateAnnualizedDeclaredDividend(analysisDividends, reitDividendPayments || [], dividendAnnouncements || [], quoteCurrency)
      : null;
    const isDividendSuspended = dividendStatusEvent?.event_type === "suspended";
    const annualizedReportedDividend = !isDividendSuspended && annualizedCandidate &&
      Number.isFinite(Number(annualizedCandidate.amount)) &&
      Number(annualizedCandidate.amount) > 0 &&
      currentSharePrice !== null &&
      Number(annualizedCandidate.amount) <= currentSharePrice
      ? annualizedCandidate
      : null;
    const annualizedDividendYieldPct = annualizedReportedDividend && currentSharePrice !== null
      ? Number((annualizedReportedDividend.amount / currentSharePrice * 100).toFixed(2))
      : null;
    const hasImplausibleDividendRate =
      Boolean(reportedTtmCandidate && Number(reportedTtmCandidate.amount) > (currentSharePrice ?? 0)) ||
      Boolean(annualizedCandidate && Number(annualizedCandidate.amount) > (currentSharePrice ?? 0));
    const dividendDataWarning = [
      isDividendSuspended
        ? "Das Unternehmen hat die reguläre Dividende offiziell ausgesetzt" +
          (dividendStatusEvent.announcement_date ? " (Unternehmensmitteilung vom " + dividendStatusEvent.announcement_date + ")" : "") +
          ". Eine annualisierte laufende Rendite und der nächste Zahlungstermin werden deshalb ausgeblendet. Die TTM-Summe bleibt nur als historische Zahlungshistorie sichtbar."
        : null,
      quarterDividendWarning,
      hasImplausibleDividendRate
        ? "Eine gemeldete wiederkehrende Dividendenrate oder TTM-Summe würde mehr als 100 % des aktuellen Aktienkurses betragen. Der betroffene Dividendenbetrag und die daraus abgeleitete Rendite werden bis zur Quellenprüfung ausgeblendet; die SEC-Rohdaten bleiben unverändert."
        : null
    ].filter(Boolean).join(" ") || null;

    return response({
      success: true,

      security: {
        ticker: security.ticker,
        name: security.name,
        exchange: security.exchange,
        currency: security.currency,
        asset_type: security.asset_type,
      },

      company: company,

      data_quality: companyDataQuality || [],

      fundamentals: fundamentals || [],

      valuation_facts: combinedValuationFacts,

      bank_metrics: bankMetrics,

      dividends: analysisDividends,

      dividend_declarations: analysisDividendDeclarations,
      dividend_data_warning: dividendDataWarning,

      market_quote: marketQuote,
      market_data_status: marketDataStatus,
      market_data_message: marketDataMessage,
      dividend_ttm_per_share: validReportedDividend?.amount ?? null,
      dividend_ttm_currency: validReportedDividend?.currency ?? null,
      dividend_ttm_source: validReportedDividend?.source ?? null,
      dividend_ttm_period: validReportedDividend?.period ?? null,
      dividend_yield_ttm_pct: dividendYieldTtmPct,
      annualized_dividend_per_share: annualizedReportedDividend?.amount ?? null,
      annualized_dividend_currency: annualizedReportedDividend?.currency ?? null,
      annualized_dividend_source: annualizedReportedDividend?.source ?? null,
      annualized_dividend_period: annualizedReportedDividend?.period ?? null,
      dividend_yield_annualized_pct: annualizedDividendYieldPct,
      dividend_data_status: isDividendSuspended ? "suspended" : null,
      dividend_status_event: dividendStatusEvent ? {
        event_type: dividendStatusEvent.event_type,
        announcement_date: dividendStatusEvent.announcement_date,
        effective_date: dividendStatusEvent.effective_date,
        source: dividendStatusEvent.source,
        source_document_url: dividendStatusEvent.source_document_url,
      } : null,
      dividend_announcements: dividendAnnouncements || [],
      next_dividend_payment: isDividendSuspended ? null : (() => {
        const today = new Date().toISOString().slice(0, 10);
        const nextPayment = (dividendAnnouncements || [])
          .filter(row =>
            row &&
            row.payment_date &&
            String(row.payment_date) >= today &&
            Number.isFinite(Number(row.dividend_per_share)) &&
            Number(row.dividend_per_share) > 0 &&
            String(row.currency || "").toUpperCase() === quoteCurrency &&
            String(row.frequency || "").toLowerCase() !== "special"
          )
          .slice()
          .sort((a, b) => String(a.payment_date).localeCompare(String(b.payment_date)))[0];
        return nextPayment ? {
          payment_date: nextPayment.payment_date,
          record_date: nextPayment.record_date ?? null,
          dividend_per_share: Number(nextPayment.dividend_per_share),
          currency: String(nextPayment.currency).toUpperCase(),
          frequency: nextPayment.frequency,
          source: nextPayment.source ?? null,
          source_document_url: nextPayment.source_document_url ?? null,
        } : null;
      })(),

      reit_metrics: reitMetrics || [],

      reit_dividends: reitDividends || [],

      reit_dividend_payments:
        reitDividendPayments || [],

      sources: {
        fundamentals: "SEC CompanyFacts",
        valuation_facts: "SEC CompanyFacts (Rohfakten, noch keine DCF-Bewertung)",
        dividends: "SEC CompanyFacts und Unternehmensberichte",
        market_quote: "Financial Modeling Prep Company Profile (kein separater Börsenzeitstempel)",
        reit_metrics:
          "Unternehmensberichte und Finanz-Supplements",
        reit_dividends:
          "Unternehmensberichte und Dividendendaten",
        reit_dividend_payments:
          "Monatliche Unternehmensangaben",
      },

      message:
        "Fundamentaldaten, Dividendenanalyse, REIT-Kennzahlen und monatliche Dividendenzahlungen erfolgreich abgerufen.",
    });

  } catch (error) {
    console.error(
      "get-company-analysis:",
      error
    );

    return response(
      {
        success: false,
        error: error instanceof Error
          ? error.message
          : "Unbekannter Fehler",
      },
      500
    );
  }
});
