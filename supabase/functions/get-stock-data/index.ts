
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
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
    return Response.json({ success: false, error: "Nur POST ist erlaubt." }, { status: 405, headers: corsHeaders });
  }
  if (!hasServiceRoleJwt(req)) {
    return Response.json({ success: false, error: "Nicht autorisiert." }, { status: 403, headers: corsHeaders });
  }

  try {
    const { ticker } = await req.json();

    if (
      typeof ticker !== "string" ||
      !/^[A-Za-z0-9.^=-]{1,20}$/.test(ticker)
    ) {
      return Response.json(
        { error: "Ungültiger Aktien-Ticker." },
        { status: 400, headers: corsHeaders }
      );
    }

    const apiKey = Deno.env.get("FMP_API_KEY");

    if (!apiKey) {
      throw new Error("FMP_API_KEY fehlt in Supabase.");
    }

    const symbol = ticker.toUpperCase();

    const quoteUrl = new URL(
      "https://financialmodelingprep.com/stable/quote"
    );
    quoteUrl.searchParams.set("symbol", symbol);
    quoteUrl.searchParams.set("apikey", apiKey);

    const dividendUrl = new URL(
      "https://financialmodelingprep.com/stable/dividends"
    );
    dividendUrl.searchParams.set("symbol", symbol);
    dividendUrl.searchParams.set("limit", "20");
    dividendUrl.searchParams.set("apikey", apiKey);

    const [quoteResponse, dividendResponse] =
      await Promise.all([
        fetch(quoteUrl),
        fetch(dividendUrl),
      ]);

    if (!quoteResponse.ok || !dividendResponse.ok) {
      throw new Error(
        `FMP API Fehler: Quote ${quoteResponse.status}, Dividends ${dividendResponse.status}`
      );
    }

    const quoteData = await quoteResponse.json();
    const dividendData = await dividendResponse.json();

    return Response.json(
      {
        success: true,
        ticker: symbol,
        quote: Array.isArray(quoteData)
          ? quoteData[0] ?? null
          : quoteData,
        dividends: dividendData,
        source: "Financial Modeling Prep",
      },
      { headers: corsHeaders }
    );

  } catch (error) {
    console.error("get-stock-data error:", error);

    return Response.json(
      {
        success: false,
        error: error instanceof Error
          ? error.message
          : "Unbekannter Fehler",
      },
      { status: 500, headers: corsHeaders }
    );
  }
});
