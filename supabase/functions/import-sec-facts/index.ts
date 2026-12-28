import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2";
import { hasServiceRoleJwt } from "../_shared/auth.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

// Standardisierte US-GAAP- und IFRS-Felder für vergleichbare Fundamentaldaten.
const allowedTaxonomyTags: Record<string, string[]> = {
  // DEI cover-page share count, reported as an instant fact when it applies
  // to the filing entity as a whole.
  "dei": [
    "EntityCommonStockSharesOutstanding",
  ],
  "us-gaap": [
    "RevenueFromContractWithCustomerExcludingAssessedTax",
    "RevenueFromContractWithCustomerIncludingAssessedTax",
    "Revenues",
    "SalesRevenueNet",
    "InterestIncomeExpenseNet",
    "NoninterestIncome",
    "NoninterestExpense",
    "ProvisionForLoanLeaseAndOtherLosses",
    "NetIncomeLoss",
    "Assets",
    "Liabilities",
    "StockholdersEquity",
    "NetCashProvidedByUsedInOperatingActivities",
    "NetCashProvidedByUsedInInvestingActivities",
    "PaymentsToAcquirePropertyPlantAndEquipment",
    "EarningsPerShareDiluted",
    "EarningsPerShareBasic",
    // Share-count facts: weighted-average shares are duration facts; the
    // outstanding-share facts are instant facts. CompanyFacts only exposes
    // standard-taxonomy facts applying to the reporting entity as a whole.
    "WeightedAverageNumberOfSharesOutstandingBasic",
    "WeightedAverageNumberOfDilutedSharesOutstanding",
    "CommonStockSharesOutstanding",
    "SharesOutstanding",
    "CashAndCashEquivalentsAtCarryingValue",
    "LongTermDebtCurrent",
    "LongTermDebtNoncurrent",
    "ShortTermBorrowings",
    "CommonStockDividendsPerShareDeclared",
    "CommonStockDividendsPerShareCashPaid",
    "CommonStockDividendsPerShareCashPaid",
  ],
  "ifrs-full": [
    "Revenue",
    "RevenueFromContractsWithCustomers",
    "ProfitLoss",
    "ProfitLossAttributableToOwnersOfParent",
    "Assets",
    "Liabilities",
    "Equity",
    "CashAndCashEquivalents",
    "CashFlowsFromUsedInOperatingActivities",
    "CashFlowsFromUsedInInvestingActivities",
    "AdditionsOtherThanThroughBusinessCombinationsPropertyPlantAndEquipment",
    "BorrowingsCurrent",
    "BorrowingsNoncurrent",
    "BasicEarningsLossPerShare",
    "DilutedEarningsLossPerShare",
    "DividendsRecognisedAsDistributionsToOwnersPerShare",
    "DividendsProposedOrDeclaredBeforeFinancialStatementsAuthorisedForIssueButNotRecognisedAsDistributionToOwnersPerShare",
  ],
};

// 8-K enthält häufig zeitnahe Ergebnis- und Dividendenerklärungen.
// Amendments werden ebenfalls berücksichtigt; die Views deduplizieren
// identische Perioden anhand Filing-Datum und accession_number.
const allowedForms = new Set([
  "10-K", "10-Q", "8-K",
  "10-K/A", "10-Q/A", "8-K/A",
  "20-F", "40-F", "6-K", "6-K/A",
]);
const MAX_BATCH_SIZE = 3;
const INSERT_BATCH_SIZE = 250;
const SEC_REQUEST_DELAY_MS = 150;

// The project has no generated Database type yet. Keep the public schema
// generic explicitly so the legacy importer can query and upsert dynamic rows.
type SupabaseAdminClient = SupabaseClient<any, "public", "public", any, any>;

type ImportTarget = {
  ticker: string;
  exchange?: string;
};

type CompanyCikMapping = {
  sec_cik: string;
  is_primary: boolean;
  valid_from: string | null;
  valid_to: string | null;
  notes: string | null;
};

type CikImportResult = {
  sec_cik: string;
  is_primary: boolean;
  valid_from: string | null;
  valid_to: string | null;
  success: boolean;
  facts_found: number;
  imported: number;
  tags: string[];
  error?: string;
};

type ImportResult = {
  ticker: string;
  exchange?: string;
  success: boolean;
  partial_success?: boolean;
  company?: string;
  ciks_requested?: number;
  ciks_succeeded?: number;
  ciks_failed?: number;
  facts_found?: number;
  imported?: number;
  tags?: string[];
  cik_results?: CikImportResult[];
  error?: string;
};

function jsonResponse(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
    },
  });
}

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function normalizeCik(value: unknown): string | null {
  const digits = String(value ?? "").replace(/\D/g, "");
  if (!digits || digits.length > 10) return null;
  return digits.padStart(10, "0");
}

function parseTargets(body: Record<string, unknown>): ImportTarget[] {
  // Rückwärtskompatibilität: Einzelaufrufe { ticker, exchange } bleiben möglich.
  // Sammelaufrufe verwenden { tickers: [{ ticker, exchange }, ...] }.
  const rawTargets = Array.isArray(body.tickers)
    ? body.tickers
    : typeof body.ticker === "string"
      ? [{ ticker: body.ticker, exchange: body.exchange }]
      : null;

  if (!rawTargets || rawTargets.length === 0) {
    throw new Error(
      'Bitte einen Ticker oder eine Liste unter "tickers" übergeben.',
    );
  }

  if (rawTargets.length > MAX_BATCH_SIZE) {
    throw new Error(
      `Aus Sicherheitsgründen maximal ${MAX_BATCH_SIZE} Unternehmen je Aufruf. Bitte größere Listen in kleinere Pakete aufteilen.`,
    );
  }

  const unique = new Map<string, ImportTarget>();

  for (const raw of rawTargets) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
      throw new Error("Jeder Eintrag muss ein Objekt mit ticker sein.");
    }

    const item = raw as Record<string, unknown>;
    if (
      typeof item.ticker !== "string" ||
      !/^[A-Za-z0-9.^=-]{1,20}$/.test(item.ticker.trim())
    ) {
      throw new Error("Mindestens ein Eintrag enthält einen ungültigen Ticker.");
    }

    let exchange: string | undefined;
    if (item.exchange !== undefined && item.exchange !== null) {
      if (
        typeof item.exchange !== "string" ||
        item.exchange.trim().length > 40
      ) {
        throw new Error(`Ungültiger Börsenplatz für ${item.ticker}.`);
      }
      exchange = item.exchange.trim() || undefined;
    }

    const target = {
      ticker: item.ticker.trim().toUpperCase(),
      exchange,
    };
    const key = `${target.ticker}|${(target.exchange || "").toUpperCase()}`;
    unique.set(key, target);
  }

  return Array.from(unique.values());
}

async function getCompanyCikMappings(
  supabase: SupabaseAdminClient,
  company: { id: string; sec_cik: string | null },
): Promise<CompanyCikMapping[]> {
  const { data, error } = await supabase
    .from("company_sec_ciks")
    .select("sec_cik, is_primary, valid_from, valid_to, notes")
    .eq("company_id", company.id)
    .order("is_primary", { ascending: false })
    .order("valid_from", { ascending: true, nullsFirst: true });

  if (error) {
    throw new Error(`SEC-Kennungen konnten nicht geladen werden: ${error.message}`);
  }

  const mappings: CompanyCikMapping[] = [];
  for (const rawRow of data ?? []) {
    const row = rawRow as Record<string, unknown>;
    const cik = normalizeCik(row.sec_cik);
    if (!cik) continue;
    mappings.push({
      sec_cik: cik,
      is_primary: row.is_primary === true,
      valid_from: typeof row.valid_from === "string" ? row.valid_from : null,
      valid_to: typeof row.valid_to === "string" ? row.valid_to : null,
      notes: typeof row.notes === "string" ? row.notes : null,
    });
  }

  // Doppelte Kennungen vermeiden.
  const unique = new Map<string, CompanyCikMapping>();
  for (const mapping of mappings) unique.set(mapping.sec_cik, mapping);

  // Rückfall für Unternehmen, deren Zuordnungstabelle noch nicht befüllt ist.
  if (unique.size === 0) {
    const fallbackCik = normalizeCik(company.sec_cik);
    if (fallbackCik) {
      unique.set(fallbackCik, {
        sec_cik: fallbackCik,
        is_primary: true,
        valid_from: null,
        valid_to: null,
        notes: "Fallback aus companies.sec_cik",
      });
    }
  }

  if (unique.size === 0) {
    throw new Error("Für dieses Unternehmen ist keine gültige SEC-Kennung hinterlegt.");
  }

  return Array.from(unique.values()).sort((a, b) =>
    Number(b.is_primary) - Number(a.is_primary)
  );
}

async function importOneCik(
  supabase: SupabaseAdminClient,
  companyId: string,
  mapping: CompanyCikMapping,
): Promise<CikImportResult> {
  const cik = mapping.sec_cik;

  const secResponse = await fetch(
    `https://data.sec.gov/api/xbrl/companyfacts/CIK${cik}.json`,
    {
      headers: {
        "User-Agent": "Dividendenpilot dividendenpilot@web.de",
        "Accept": "application/json",
      },
    },
  );

  if (!secResponse.ok) {
    throw new Error(`SEC Fehler für CIK ${cik}: HTTP ${secResponse.status}`);
  }

  const secData = await secResponse.json();
  const taxonomyFacts = secData.facts ?? {};
  const records = new Map<string, Record<string, unknown>>();

  for (const [taxonomy, tagNames] of Object.entries(allowedTaxonomyTags)) {
    const facts = taxonomyFacts[taxonomy] as Record<string, any> | undefined;
    if (!facts) continue;

    for (const tagName of tagNames) {
      const fact = facts[tagName];
      if (!fact?.units) continue;

      for (const [unit, observations] of Object.entries(
        fact.units as Record<string, any[]>,
      )) {
        for (const observation of observations) {
          if (
            !observation.end ||
            !observation.form ||
            !allowedForms.has(observation.form)
          ) {
            continue;
          }

          const periodEnd = String(observation.end);
          if (mapping.valid_from && periodEnd < mapping.valid_from) continue;
          if (mapping.valid_to && periodEnd > mapping.valid_to) continue;

          const value = Number(observation.val);
          if (!Number.isFinite(value)) continue;

          const start = typeof observation.start === "string"
            ? observation.start
            : null;
          const accession = String(observation.accn ?? "");
          const uniqueKey = JSON.stringify([
            cik, taxonomy, tagName, unit, start, observation.end, accession,
          ]);

          records.set(uniqueKey, {
            company_id: companyId,
            source_cik: cik,
            taxonomy,
            fact_tag: tagName,
            label: fact.label ?? tagName,
            unit,
            period_start: start,
            period_end: observation.end,
            fact_value: value,
            fiscal_year: observation.fy == null ? null : Number(observation.fy),
            fiscal_period: observation.fp ?? null,
            form: observation.form,
            filed: observation.filed ?? null,
            accession_number: accession,
            frame: observation.frame ?? null,
            source: "SEC CompanyFacts",
          });
        }
      }
    }
  }

  const rows = Array.from(records.values());

  if (rows.length === 0) {
    return {
      sec_cik: cik,
      is_primary: mapping.is_primary,
      valid_from: mapping.valid_from,
      valid_to: mapping.valid_to,
      success: true,
      facts_found: 0,
      imported: 0,
      tags: [],
    };
  }

  let imported = 0;
  for (let i = 0; i < rows.length; i += INSERT_BATCH_SIZE) {
    const batch = rows.slice(i, i + INSERT_BATCH_SIZE);
    const { error: insertError } = await supabase
      .from("company_facts")
      .upsert(batch, {
        onConflict:
          "company_id,taxonomy,fact_tag,unit,period_start_key,period_end,accession_number",
      });

    if (insertError) {
      throw new Error(
        `Speichern für CIK ${cik} fehlgeschlagen nach ${imported} Datensätzen: ${insertError.message}`,
      );
    }

    imported += batch.length;
  }

  return {
    sec_cik: cik,
    is_primary: mapping.is_primary,
    valid_from: mapping.valid_from,
    valid_to: mapping.valid_to,
    success: true,
    facts_found: rows.length,
    imported,
    tags: [...new Set(rows.map((row) => String(row.fact_tag)))],
  };
}

async function importOneCompany(
  supabase: SupabaseAdminClient,
  target: ImportTarget,
): Promise<ImportResult> {
  const symbol = target.ticker;

  let securityQuery = supabase
    .from("securities")
    .select("id, ticker, exchange, company_id")
    .eq("ticker", symbol)
    .eq("active", true)
    .limit(2);

  if (target.exchange) {
    securityQuery = securityQuery.eq("exchange", target.exchange);
  }

  const { data: securities, error: securityError } = await securityQuery;
  if (securityError) {
    throw new Error(`Wertpapiersuche: ${securityError.message}`);
  }
  if (!securities || securities.length === 0) {
    throw new Error(`Wertpapier ${symbol} wurde nicht gefunden.`);
  }
  if (securities.length > 1) {
    throw new Error("Mehrere Wertpapiere gefunden. Bitte die Börse angeben.");
  }

  const security = securities[0];
  if (!security.company_id) {
    throw new Error("Wertpapier ist keinem Unternehmen zugeordnet.");
  }

  const { data: company, error: companyError } = await supabase
    .from("companies")
    .select("id, name, sec_cik")
    .eq("id", security.company_id)
    .maybeSingle();

  if (companyError) {
    throw new Error(`Unternehmenssuche: ${companyError.message}`);
  }
  if (!company) {
    throw new Error("Unternehmen wurde nicht gefunden.");
  }

  const mappings = await getCompanyCikMappings(supabase, company);
  const cikResults: CikImportResult[] = [];

  for (let index = 0; index < mappings.length; index++) {
    if (index > 0) await delay(SEC_REQUEST_DELAY_MS);
    const mapping = mappings[index];
    try {
      cikResults.push(await importOneCik(supabase, company.id, mapping));
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unbekannter Fehler";
      cikResults.push({
        sec_cik: mapping.sec_cik,
        is_primary: mapping.is_primary,
        valid_from: mapping.valid_from,
        valid_to: mapping.valid_to,
        success: false,
        facts_found: 0,
        imported: 0,
        tags: [],
        error: message,
      });
      console.error(`import-sec-facts ${symbol} CIK ${mapping.sec_cik}:`, error);
    }
  }

  const ciksSucceeded = cikResults.filter((item) => item.success).length;
  const ciksFailed = cikResults.length - ciksSucceeded;
  const totalFacts = cikResults.reduce((sum, item) => sum + item.facts_found, 0);
  const totalImported = cikResults.reduce((sum, item) => sum + item.imported, 0);
  const allTags = [...new Set(cikResults.flatMap((item) => item.tags))];

  return {
    ticker: symbol,
    exchange: security.exchange ?? target.exchange,
    success: ciksFailed === 0,
    partial_success: ciksSucceeded > 0 && ciksFailed > 0,
    company: company.name,
    ciks_requested: mappings.length,
    ciks_succeeded: ciksSucceeded,
    ciks_failed: ciksFailed,
    facts_found: totalFacts,
    imported: totalImported,
    tags: allTags,
    cik_results: cikResults,
    error: ciksSucceeded === 0
      ? "Keine der hinterlegten SEC-Kennungen konnte importiert werden."
      : undefined,
  };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return jsonResponse({ error: "Nur POST ist erlaubt." }, 405);
  }
  if (!hasServiceRoleJwt(req)) {
    return jsonResponse({ error: "Nicht autorisiert." }, 403);
  }

  try {
    let body: Record<string, unknown>;
    try {
      body = await req.json();
    } catch {
      return jsonResponse({ error: "Ungültiger JSON-Request." }, 400);
    }

    const targets = parseTargets(body);
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!supabaseUrl || !serviceKey) {
      throw new Error("Supabase Umgebungsvariablen fehlen.");
    }

    const supabase = createClient(supabaseUrl, serviceKey) as SupabaseAdminClient;
    const results: ImportResult[] = [];

    // Unternehmen und ihre SEC-Kennungen werden seriell verarbeitet.
    // So bleiben die Aufrufe überschaubar und SEC wird nicht überlastet.
    for (let index = 0; index < targets.length; index++) {
      if (index > 0) await delay(SEC_REQUEST_DELAY_MS);
      const target = targets[index];
      try {
        results.push(await importOneCompany(supabase, target));
      } catch (error) {
        results.push({
          ticker: target.ticker,
          exchange: target.exchange,
          success: false,
          error: error instanceof Error ? error.message : "Unbekannter Fehler",
        });
        console.error(`import-sec-facts ${target.ticker}:`, error);
      }
    }

    const succeeded = results.filter((result) => result.success).length;
    const failed = results.filter((result) => !result.success && !result.partial_success).length;
    const partialCompanies = results.filter((result) => result.partial_success).length;
    const totalImported = results.reduce(
      (sum, result) => sum + (result.imported ?? 0),
      0,
    );

    return jsonResponse({
      success: failed === 0 && partialCompanies === 0,
      partial_success: partialCompanies > 0 || (succeeded > 0 && failed > 0),
      requested: targets.length,
      max_batch_size: MAX_BATCH_SIZE,
      succeeded,
      partially_succeeded: partialCompanies,
      failed,
      total_facts_found: results.reduce(
        (sum, result) => sum + (result.facts_found ?? 0),
        0,
      ),
      total_imported: totalImported,
      results,
      note: "SEC CompanyFacts wurden für alle hinterlegten SEC-Kennungen und die unterstützten Formulare 10-K, 10-Q und 8-K (einschließlich Amendments) abgerufen. Historische Kennungen werden auf ihren Gültigkeitszeitraum begrenzt; source_cik dokumentiert die jeweilige Datenherkunft.",
    });
  } catch (error) {
    console.error("import-sec-facts:", error);
    return jsonResponse(
      {
        success: false,
        error: error instanceof Error ? error.message : "Unbekannter Fehler",
      },
      400,
    );
  }
});
