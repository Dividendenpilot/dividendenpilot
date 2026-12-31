import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const FEED_URL = "https://www.globenewswire.com/RssFeed/subjectcode/12-Dividend%20Reports%20and%20Estimates/feedTitle/GlobeNewswire%20-%20Dividend%20Reports%20and%20Estimates";
const MIN_POLL_INTERVAL_MS = 4 * 60_000;
const MAX_FEED_BYTES = 2_000_000;
const MAX_ITEMS = 30;

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-worker-secret",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

type Security = {
  id: string;
  ticker: string;
  company_id: string;
  exchange: string | null;
};

type Company = {
  id: string;
  name: string;
  sec_cik: string | null;
};

type FeedItem = {
  id: string;
  title: string;
  url: string;
  description: string;
  publishedAt: string | null;
  categories: Array<{ domain: string; value: string }>;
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

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function decodeXml(value: string) {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;|&#160;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&#(\d+);/g, (_match, raw) => {
      const code = Number(raw);
      return Number.isInteger(code) && code >= 0 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : " ";
    })
    .replace(/&#x([0-9a-f]+);/gi, (_match, raw) => {
      const code = Number.parseInt(raw, 16);
      return Number.isInteger(code) && code >= 0 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : " ";
    })
    .replace(/\s+/g, " ")
    .trim();
}

function readTag(xml: string, tag: string) {
  const match = xml.match(new RegExp(
    `<${escapeRegExp(tag)}\\b[^>]*>([\\s\\S]*?)<\\/${escapeRegExp(tag)}>`,
    "i",
  ));
  return match ? decodeXml(match[1]) : "";
}

function parseFeed(xml: string): FeedItem[] {
  const itemXml = xml.match(/<item\b[^>]*>[\s\S]*?<\/item>/gi) ?? [];
  return itemXml.slice(0, MAX_ITEMS).map((item) => {
    const categories: Array<{ domain: string; value: string }> = [];
    for (const match of item.matchAll(/<category\b([^>]*)>([\s\S]*?)<\/category>/gi)) {
      const attributes = match[1] ?? "";
      const domain = attributes.match(/\bdomain\s*=\s*["']([^"']+)["']/i)?.[1] ?? "";
      categories.push({ domain, value: decodeXml(match[2] ?? "") });
    }

    const guid = readTag(item, "guid");
    const releaseId = readTag(item, "dc:identifier");
    const url = readTag(item, "link");
    const title = readTag(item, "title");
    const description = readTag(item, "description");
    const pubDate = readTag(item, "pubDate");
    const published = pubDate ? new Date(pubDate) : null;

    return {
      id: releaseId || guid || url,
      title,
      url,
      description,
      publishedAt: published && Number.isFinite(published.getTime())
        ? published.toISOString()
        : null,
      categories,
    };
  }).filter((item) =>
    item.id.length > 0 &&
    item.title.length > 0 &&
    /^https:\/\/www\.globenewswire\.com\/news-release\//i.test(item.url)
  );
}

function exchangeTokens(exchange: string | null): string[] {
  const normalized = (exchange ?? "").toUpperCase().replace(/[^A-Z]/g, "");
  if (normalized.includes("NASDAQ")) return ["NASDAQ", "NASDAQGS", "NASDAQGM", "NASDAQCM"];
  if (normalized === "NYSE") return ["NYSE"];
  if (normalized.includes("NYSEAMERICAN") || normalized === "AMEX") return ["NYSEAMERICAN", "NYSE AMERICAN"];
  return [];
}

function matchSecurity(
  item: FeedItem,
  security: Security,
): "stock_category" | "exchange_ticker_text" | null {
  const ticker = security.ticker.toUpperCase();
  const tokens = exchangeTokens(security.exchange);
  if (!tokens.length) return null;

  for (const category of item.categories) {
    if (!/\/rss\/stock\/?$/i.test(category.domain)) continue;
    const value = category.value.toUpperCase().replace(/\s+/g, "");
    if (tokens.some((token) => value === `${token.replace(/\s+/g, "")}:${ticker}`)) {
      return "stock_category";
    }
  }

  const text = `${item.title} ${item.description}`;
  for (const token of tokens) {
    const pattern = new RegExp(
      `\\b${escapeRegExp(token)}\\s*:\\s*${escapeRegExp(ticker)}(?:\\b|(?=[.-]))`,
      "i",
    );
    if (pattern.test(text)) return "exchange_ticker_text";
  }
  return null;
}

function classifyEvent(text: string): "declared" | "increased" | "cut" | "suspended" | "reinstated" | "other" {
  if (/\b(?:suspend(?:s|ed|ing)?|pause(?:s|d|ing)?|discontinu(?:es|ed|ing))\b[\s\S]{0,100}\b(?:dividend|distribution)\b|\b(?:dividend|distribution)\b[\s\S]{0,100}\b(?:suspended|paused|discontinued)\b/i.test(text)) return "suspended";
  if (/\b(?:reinstat(?:es|ed|ing)|resum(?:es|ed|ing)|restor(?:es|ed|ing))\b[\s\S]{0,100}\b(?:dividend|distribution)\b/i.test(text)) return "reinstated";
  if (/\b(?:cut(?:s)?|reduc(?:es|ed|ing)|lower(?:s|ed|ing)|eliminat(?:es|ed|ing))\b[\s\S]{0,100}\b(?:dividend|distribution)\b/i.test(text)) return "cut";
  if (/\b(?:rais(?:es|ed|ing)|increas(?:es|ed|ing))\b[\s\S]{0,100}\b(?:dividend|distribution)\b/i.test(text)) return "increased";
  if (/\b(?:declar(?:es|ed|ing)|announc(?:es|ed|ing)|approv(?:es|ed|ing))\b[\s\S]{0,100}\b(?:dividend|distribution)\b|\b(?:dividend|distribution)\b[\s\S]{0,100}\b(?:declared|announced)\b/i.test(text)) return "declared";
  return "other";
}

async function loadUniverse(supabase: ReturnType<typeof createClient>) {
  const { data: maps, error: mapError } = await supabase
    .from("provider_symbols")
    .select("security_id")
    .eq("provider", "sparcero_iex")
    .eq("active", true)
    .eq("mapping_status", "verified");
  if (mapError) throw new Error(`Verifizierte MVP-Zuordnungen konnten nicht geladen werden: ${mapError.message}`);

  const ids = [...new Set((maps ?? []).map((row: { security_id: string | null }) => row.security_id).filter((id): id is string => !!id))];
  if (!ids.length) return { securities: [] as Security[], companies: new Map<string, Company>() };

  const { data: rows, error: securityError } = await supabase
    .from("securities")
    .select("id,ticker,company_id,exchange")
    .in("id", ids)
    .eq("active", true);
  if (securityError) throw new Error(`MVP-Wertpapiere konnten nicht geladen werden: ${securityError.message}`);

  const securities = (rows ?? []).filter((row: any) => row.company_id && row.ticker) as Security[];
  const companyIds = [...new Set(securities.map((row) => row.company_id))];
  const { data: companyRows, error: companyError } = await supabase
    .from("companies")
    .select("id,name,sec_cik")
    .in("id", companyIds);
  if (companyError) throw new Error(`Unternehmenszuordnungen konnten nicht geladen werden: ${companyError.message}`);

  const companies = new Map<string, Company>(
    (companyRows ?? []).map((row: Company) => [row.id, row]),
  );
  return { securities, companies };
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

    const now = new Date();
    const { data: state, error: stateError } = await supabase
      .from("dividend_newswire_monitor_state")
      .select("last_checked_at")
      .eq("id", "globenewswire_dividends")
      .single();
    if (stateError) throw new Error(`Monitor-Status konnte nicht gelesen werden: ${stateError.message}`);

    if (state.last_checked_at) {
      const elapsed = now.getTime() - new Date(state.last_checked_at).getTime();
      if (elapsed >= 0 && elapsed < MIN_POLL_INTERVAL_MS) {
        return json({ success: true, skipped: true, reason: "poll_interval", next_poll_in_seconds: Math.ceil((MIN_POLL_INTERVAL_MS - elapsed) / 1000) });
      }
    }

    const { error: startError } = await supabase
      .from("dividend_newswire_monitor_state")
      .update({ last_checked_at: now.toISOString(), last_error: null, updated_at: now.toISOString() })
      .eq("id", "globenewswire_dividends");
    if (startError) throw new Error(`Monitor-Lauf konnte nicht gestartet werden: ${startError.message}`);

    const response = await fetch(FEED_URL, {
      method: "GET",
      headers: {
        "User-Agent": "Dividendenpilot dividendenpilot@web.de",
        "Accept": "application/rss+xml, application/xml, text/xml",
      },
      signal: AbortSignal.timeout(25_000),
    });
    if (!response.ok) {
      await supabase.from("dividend_newswire_monitor_state")
        .update({ last_http_status: response.status, last_error: `GlobeNewswire HTTP ${response.status}`, updated_at: new Date().toISOString() })
        .eq("id", "globenewswire_dividends");
      return json({ success: false, error: `GlobeNewswire HTTP ${response.status}` }, 502);
    }

    const feedXml = (await response.text()).slice(0, MAX_FEED_BYTES);
    const items = parseFeed(feedXml);
    const { securities, companies } = await loadUniverse(supabase);

    const nowMs = Date.now();
    const validItems = items.filter((item) => {
      if (!item.publishedAt) return false;
      const timestamp = new Date(item.publishedAt).getTime();
      return Number.isFinite(timestamp) && timestamp <= nowMs + 24 * 60 * 60_000 && timestamp >= nowMs - 30 * 24 * 60 * 60_000;
    });

    let matchedItems = 0;
    let candidatesAdded = 0;
    const tickerMatches: Array<{ ticker: string; title: string; event_type: string; status: string }> = [];

    for (const item of validItems) {
      const itemText = `${item.title} ${item.description}`;
      if (!/\b(?:dividend|dividends|distribution|distributions)\b/i.test(itemText)) continue;

      const matches = securities
        .map((security) => ({ security, method: matchSecurity(item, security) }))
        .filter((match): match is { security: Security; method: "stock_category" | "exchange_ticker_text" } => match.method !== null);
      if (!matches.length) continue;

      matchedItems++;
      const eventType = classifyEvent(itemText);
      const snippet = item.description.slice(0, 1200);

      for (const match of matches) {
        const company = companies.get(match.security.company_id);
        if (!company?.sec_cik) continue;

        const { data, error } = await supabase
          .from("dividend_newswire_candidates")
          .upsert({
            company_id: company.id,
            security_id: match.security.id,
            ticker: match.security.ticker.toUpperCase(),
            newswire_id: item.id,
            published_at: item.publishedAt,
            title: item.title.slice(0, 500),
            source_url: item.url,
            event_type: eventType,
            match_method: [match.method],
            snippet,
          }, {
            onConflict: "company_id,newswire_id",
            ignoreDuplicates: true,
          })
          .select("id");

        if (error) throw new Error(`Newswire-Kandidat für ${match.security.ticker} konnte nicht gespeichert werden: ${error.message}`);
        const added = Array.isArray(data) ? data.length : 0;
        candidatesAdded += added;
        tickerMatches.push({
          ticker: match.security.ticker.toUpperCase(),
          title: item.title.slice(0, 150),
          event_type: eventType,
          status: added ? "added" : "already_seen",
        });
      }
    }

    const completedAt = new Date().toISOString();
    const { error: finishError } = await supabase
      .from("dividend_newswire_monitor_state")
      .update({
        last_http_status: response.status,
        last_feed_item_count: items.length,
        last_matched_item_count: matchedItems,
        last_candidate_count: candidatesAdded,
        last_error: null,
        updated_at: completedAt,
      })
      .eq("id", "globenewswire_dividends");
    if (finishError) throw new Error(`Monitor-Status konnte nicht abgeschlossen werden: ${finishError.message}`);

    return json({
      success: true,
      source: "GlobeNewswire Dividend Reports and Estimates RSS",
      feed_items: items.length,
      recent_items: validItems.length,
      matched_items: matchedItems,
      candidates_added: candidatesAdded,
      matches: tickerMatches,
      scanned_at: completedAt,
    });
  } catch (error) {
    const message = (error instanceof Error ? error.message : String(error)).slice(0, 1800);
    try {
      const url = Deno.env.get("SUPABASE_URL");
      const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
      if (url && serviceKey) {
        const supabase = createClient(url, serviceKey, {
          auth: { autoRefreshToken: false, persistSession: false },
        });
        await supabase.from("dividend_newswire_monitor_state")
          .update({ last_error: message, updated_at: new Date().toISOString() })
          .eq("id", "globenewswire_dividends");
      }
    } catch {
      // Preserve the original error response if the state update also fails.
    }
    console.error("dp-dividend-newswire-monitor:", message);
    return json({ success: false, error: message }, 500);
  }
});
