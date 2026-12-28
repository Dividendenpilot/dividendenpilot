
import { createClient } from "npm:@supabase/supabase-js@2";
import { hasServiceRoleJwt } from "../_shared/auth.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ success: false, error: "Nur POST ist erlaubt." }), {
      status: 405,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
  if (!hasServiceRoleJwt(req)) {
    return new Response(JSON.stringify({ success: false, error: "Nicht autorisiert." }), {
      status: 403,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  try {
    const url = Deno.env.get("SUPABASE_URL");
    const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!url || !key) {
      throw new Error("Supabase Umgebungsvariablen fehlen.");
    }

    const supabase = createClient(url, key);

    const response = await fetch(
      "https://www.sec.gov/files/company_tickers_exchange.json",
      {
        headers: {
          "User-Agent": "Dividendenpilot dividendenpilot@web.de",
          "Accept": "application/json",
        },
      }
    );

    if (!response.ok) {
      throw new Error(`SEC Fehler: ${response.status}`);
    }

    const result = await response.json();

    if (!Array.isArray(result.data)) {
      throw new Error("Unerwartetes SEC-Datenformat.");
    }

    const allCompanies = new Map<string, any>();

    for (const item of result.data) {
      const cik = String(item[0]).padStart(10, "0");

      allCompanies.set(cik, {
        sec_cik: cik,
        name: item[1],
      });
    }

    const companies = Array.from(allCompanies.values());
    const companyMap = new Map<string, string>();

    for (let i = 0; i < companies.length; i += 250) {
      const batch = companies.slice(i, i + 250);

      const { error } = await supabase
        .from("companies")
        .upsert(batch, { onConflict: "sec_cik" });

      if (error) {
        throw new Error(`Unternehmensimport: ${error.message}`);
      }

      const ciks = batch.map((company: any) => company.sec_cik);

      const { data, error: lookupError } = await supabase
        .from("companies")
        .select("id, sec_cik")
        .in("sec_cik", ciks);

      if (lookupError) {
        throw new Error(`Unternehmenssuche: ${lookupError.message}`);
      }

      for (const company of data || []) {
        companyMap.set(company.sec_cik, company.id);
      }
    }

    const securities = result.data.map((item: any) => {
      const cik = String(item[0]).padStart(10, "0");

      return {
        name: item[1],
        ticker: item[2],
        exchange: item[3] || "UNKNOWN",
        company_id: companyMap.get(cik),
        data_source: "SEC",
        listing_type: "unclassified",
        active: true,
      };
    }).filter((item: any) => item.company_id);

    let securitiesImported = 0;

    for (let i = 0; i < securities.length; i += 250) {
      const batch = securities.slice(i, i + 250);

      const { error } = await supabase
        .from("securities")
        .upsert(batch, { onConflict: "ticker,exchange" });

      if (error) {
        throw new Error(`Wertpapierimport: ${error.message}`);
      }

      securitiesImported += batch.length;
    }

    return new Response(JSON.stringify({
      success: true,
      companies_imported: companies.length,
      securities_imported: securitiesImported,
      message: "SEC-Import erfolgreich."
    }), {
      headers: {
        ...corsHeaders,
        "Content-Type": "application/json",
      },
    });

  } catch (error) {
    return new Response(JSON.stringify({
      success: false,
      error: error instanceof Error ? error.message : String(error),
    }), {
      status: 500,
      headers: {
        ...corsHeaders,
        "Content-Type": "application/json",
      },
    });
  }
});
