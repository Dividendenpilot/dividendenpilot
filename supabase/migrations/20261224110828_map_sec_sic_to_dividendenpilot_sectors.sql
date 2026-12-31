update public.company_sic_classifications
set
  sector = case
    when ticker in ('AAPL','ACN','ADP','APH','AVGO','CSCO','FDS','HPQ','IBM','INTC','MCHP','MSFT','NVDA','ORCL','QCOM','TXN','PAYX') then 'Technologie'
    when ticker in ('ABBV','ABT','AMGN','BDX','BMY','CVS','DHR','GILD','JNJ','LLY','MDT','MMM','MRK','PFE','RMD','SYK','TMO','UNH','ZBH') then 'Gesundheitswesen'
    when ticker in ('AFL','AIG','AIZ','ALL','AMP','AON','AXP','BAC','BEN','BLK','BRO','C','CB','CME','FITB','GL','GPN','GS','HIG','ICE','JPM','KEY','L','LNC','MA','MET','MS','PNC','PGR','PRU','RF','SCHW','STT','USB','V','WFC') then 'Finanzen'
    when ticker in ('AMT','BXP','CCI','ESS','FRT','GLPI','IRM','O','PSA','REG','SPG','UDR','VICI','VNO') then 'Immobilien'
    when ticker in ('AEP','ATO','AWK','CNP','CMS','D','ED','EIX','ES','ETR','EVRG','EXC','FE','LNT','NEE','PNW','SO','SRE','WEC','XEL') then 'Versorger'
    when ticker in ('CMCSA','GOOG','T','VZ') then 'Kommunikationsdienste'
    when ticker in ('COP','CVX','EOG','KMI','OKE','OXY','SLB','VLO','WMB','XOM') then 'Energie'
    when ticker in ('AMCR','APD','DOW','FCX','FMC','GLW','IFF','IP','LYB','MOS','NEM','NUE','SHW','VMC') then 'Rohstoffe'
    when ticker in ('CAG','CHD','CL','CLX','CPB','ECL','GIS','HSY','HRL','KDP','KHC','KMB','KO','KR','MKC','MO','PEP','PG','PM','SJM','COST','TGT','WMT') then 'Basiskonsumgüter'
    when ticker in ('BBY','DHI','F','GPC','HAS','HD','LEN','LOW','MCD','NKE','SBUX','TJX','TSCO','VFC') then 'Zyklischer Konsum'
    when ticker in ('AME','CAT','CMI','DE','DOV','ETN','EMR','FDX','FAST','GD','GWW','HII','HON','IR','ITW','JCI','LMT','NOC','NSC','PH','ROP','RSG','RTX','SNA','SWK','UPS','UNP','WM','CSX') then 'Industrie'
    when substring(sic_code,1,2) in ('10','14','26','28','30','31','33') then 'Rohstoffe'
    when substring(sic_code,1,2) in ('13','29','46') then 'Energie'
    when substring(sic_code,1,2) in ('15','23','39','55','56','57','58') then 'Zyklischer Konsum'
    when substring(sic_code,1,2) in ('20','21','22','24','25','54') then 'Basiskonsumgüter'
    when substring(sic_code,1,2) in ('35','36','73','87') then 'Technologie'
    when substring(sic_code,1,2) in ('37','38','40','41','42','43','44','45','50','51','34') then 'Industrie'
    when substring(sic_code,1,2) = '48' then 'Kommunikationsdienste'
    when substring(sic_code,1,2) = '49' and sic_code not in ('4922','4923','4953') then 'Versorger'
    when substring(sic_code,1,2) = '49' and sic_code in ('4922','4923') then 'Energie'
    when substring(sic_code,1,2) = '49' and sic_code = '4953' then 'Industrie'
    when substring(sic_code,1,2) in ('60','61','62','63','64') then 'Finanzen'
    when substring(sic_code,1,2) in ('65','66','67') then 'Immobilien'
    when substring(sic_code,1,2) in ('52','53','59') then 'Zyklischer Konsum'
    else null
  end,
  industry = sic_description,
  mapping_method = 'SEC SIC description + Dividendenpilot sector taxonomy v1',
  mapping_notes = 'Industry übernimmt die originale SEC-SIC-Beschreibung. Sector ist eine eigene grobe Dividendenpilot-Zuordnung, keine GICS-Klassifikation.',
  reviewed_at = now(),
  updated_at = now()
where retrieved_at is not null;

update public.company_sic_classifications
set mapping_status = case when sector is not null and industry is not null then 'mapped' else 'review_required' end,
    updated_at = now()
where retrieved_at is not null;

update public.companies c
set sector = x.sector,
    industry = x.industry,
    updated_at = now()
from public.company_sic_classifications x
where x.company_id = c.id
  and x.mapping_status = 'mapped'
  and x.sector is not null
  and x.industry is not null;

update public.securities s
set sector = x.sector,
    updated_at = now()
from public.company_sic_classifications x
where s.company_id = x.company_id
  and x.mapping_status = 'mapped'
  and x.sector is not null;
