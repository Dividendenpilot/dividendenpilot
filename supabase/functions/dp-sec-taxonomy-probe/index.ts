import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-worker-secret",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const allowedForms = new Set(["10-K","10-Q","8-K","10-K/A","10-Q/A","8-K/A","20-F","40-F","6-K","6-K/A"]);
const focusPattern = /^(RevenueFromContractWithCustomerIncludingAssessedTax|RevenueFromContractWithCustomerExcludingAssessedTax|SalesRevenueGoodsNet|SalesRevenueNet|Revenues|RefiningAndMarketingRevenue|InterestAndDividendIncomeOperating|InterestAndDividendIncomeSecurities|InterestIncomeExpenseAfterProvisionForLoanLoss|InterestRevenueExpense|InterestRevenueExpenseNet|OtherInterestAndDividendIncome)$/i;

function json(body: unknown, status=200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...headers, "Content-Type": "application/json" },
  });
}

function normalizeCik(value: unknown): string {
  return String(value ?? "").replace(/\D/g,"").padStart(10,"0");
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers });
  if (req.method !== "POST") return json({success:false,error:"POST only"},405);
  try {
    const url=Deno.env.get("SUPABASE_URL"), key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if(!url||!key) throw new Error("Missing Supabase environment");
    const db=createClient(url,key,{auth:{autoRefreshToken:false,persistSession:false}});
    const {data:secret,error:secretError}=await db.rpc("dp_get_worker_secret");
    if(secretError||typeof secret!=="string"||secret.length<32) throw new Error("Worker auth unavailable");
    if(req.headers.get("x-worker-secret")!==secret) return json({success:false,error:"Unauthorized"},401);

    const body=await req.json().catch(()=>({}));
    const requested=Array.isArray(body.tickers) ? body.tickers : [body];
    if(requested.length<1||requested.length>5) return json({success:false,error:"1 bis 5 Ticker erforderlich."},400);
    const targets=requested.map((item:any)=>({
      ticker:String(item?.ticker??"").trim().toUpperCase(),
      exchange:String(item?.exchange??"").trim().toUpperCase(),
    }));
    if(targets.some((t:any)=>! /^[A-Z0-9.^=-]{1,20}$/.test(t.ticker)||!t.exchange)) {
      return json({success:false,error:"Ticker und Börse fehlen oder sind ungültig."},400);
    }

    const output=[];
    for(const target of targets) {
      const {data:security,error:secErr}=await db.from("securities")
        .select("company_id")
        .eq("ticker",target.ticker)
        .eq("exchange",target.exchange)
        .eq("active",true)
        .maybeSingle();
      if(secErr||!security?.company_id) throw new Error(secErr?.message??`Security/company not found: ${target.ticker}`);
      const {data:mappings,error:mapErr}=await db.from("company_sec_ciks")
        .select("sec_cik,is_primary,valid_from,valid_to")
        .eq("company_id",security.company_id)
        .order("is_primary",{ascending:false});
      if(mapErr) throw mapErr;
      const cikResults=[];
      for(const mapping of mappings??[]) {
        const cik=normalizeCik(mapping.sec_cik);
        const response=await fetch(`https://data.sec.gov/api/xbrl/companyfacts/CIK${cik}.json`,{
          headers:{
            "User-Agent":"Dividendenpilot dividendenpilot@web.de",
            "Accept":"application/json",
          },
          signal:AbortSignal.timeout(20000),
        });
        if(!response.ok) {
          cikResults.push({cik,http_status:response.status});
          continue;
        }
        const data=await response.json();
        const usgaap=data?.facts?.["us-gaap"]??{};
        const taxonomyCounts=Object.fromEntries(
          Object.entries(data?.facts??{}).map(([name,facts]:any)=>[name,Object.keys(facts??{}).length])
        );
        const facts=[];
        for(const [tag,fact] of Object.entries(usgaap) as [string,any][]) {
          if(!focusPattern.test(tag) && !/^(Noninterest|NonInterest|NetInterest)/.test(tag)) continue;
          const units=[];
          for(const [unit,observations] of Object.entries(fact?.units??{}) as [string,any[]][]) {
            const filtered=(observations??[])
              .filter((o:any)=>o?.end&&o?.form&&allowedForms.has(o.form))
              .filter((o:any)=>!mapping.valid_from||String(o.end)>=mapping.valid_from)
              .filter((o:any)=>!mapping.valid_to||String(o.end)<=mapping.valid_to)
              .sort((a:any,b:any)=>String(b.filed??"").localeCompare(String(a.filed??""))||String(b.end).localeCompare(String(a.end)));
            units.push({
              unit,
              observation_count:filtered.length,
              observations:filtered.slice(0,24).map((o:any)=>({
                start:o.start??null,
                end:o.end,
                value:o.val,
                form:o.form,
                filed:o.filed??null,
                fiscal_year:o.fy??null,
                fiscal_period:o.fp??null,
                frame:o.frame??null,
              })),
            });
          }
          facts.push({
            taxonomy:"us-gaap",
            tag,
            label:fact?.label??tag,
            description:fact?.description??null,
            units,
          });
        }
        cikResults.push({
          cik,
          is_primary:mapping.is_primary,
          taxonomy_counts:taxonomyCounts,
          focus_facts:facts,
        });
      }
      output.push({ticker:target.ticker,results:cikResults});
    }
    return json({success:true,targets:output});
  } catch(error) {
    return json({success:false,error:error instanceof Error?error.message:String(error)},500);
  }
});
