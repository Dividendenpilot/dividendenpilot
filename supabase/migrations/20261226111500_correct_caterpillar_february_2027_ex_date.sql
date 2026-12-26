-- Correct Caterpillar's already recorded February 2027 dividend ex-date.
-- Caterpillar's Dec. 15, 2026 declaration confirms amount, record date and payment date.
-- Its official dividend history explicitly lists Jan. 22, 2027 as both ex-date and record date.
-- Sources:
-- https://investors.caterpillar.com/news/news-details/2026/Caterpillar-Inc--Maintains-Dividend/default.aspx
-- https://investors.caterpillar.com/stock-info/dividend-history/default.aspx
UPDATE public.company_dividend_announcements a
SET ex_date = DATE '2027-01-22',
    source = 'Caterpillar Investor Relations · 15.12.2026; official dividend history confirms ex-date 22.01.2027',
    source_document_url = 'https://investors.caterpillar.com/stock-info/dividend-history/default.aspx'
FROM public.securities s
JOIN public.provider_symbols ps
  ON ps.security_id = s.id
 AND ps.provider = 'sparcero_iex'
 AND ps.active = true
 AND ps.mapping_status = 'verified'
WHERE a.company_id = s.company_id
  AND s.ticker = 'CAT'
  AND s.exchange = 'NYSE'
  AND s.active = true
  AND a.announcement_date = DATE '2026-12-15'
  AND a.record_date = DATE '2027-01-22'
  AND a.payment_date = DATE '2027-02-19'
  AND a.dividend_per_share = 1.63
  AND a.currency = 'USD'
  AND a.frequency = 'quarterly'
  AND a.ex_date IS DISTINCT FROM DATE '2027-01-22';
