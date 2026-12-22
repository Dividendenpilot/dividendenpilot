INSERT INTO public.reit_dividend_payments (
  company_id,
  payment_month,
  dividend_per_share,
  currency,
  source,
  source_document_url
)
SELECT
  s.company_id,
  v.payment_month,
  v.amount,
  'USD',
  v.source,
  v.url
FROM public.securities s
JOIN public.provider_symbols ps
  ON ps.security_id = s.id
 AND ps.provider = 'sparcero_iex'
 AND ps.active = true
 AND ps.mapping_status = 'verified'
CROSS JOIN (
  VALUES
    (
      DATE '2026-10-01',
      0.2715::numeric,
      'Realty Income Press Release 08.09.2026',
      'https://www.prnewswire.com/news-releases/136th-common-stock-monthly-dividend-increase-declared-by-realty-income-302872745.html'
    ),
    (
      DATE '2026-11-01',
      0.2715::numeric,
      'Realty Income Press Release 13.10.2026',
      'https://www.realtyincome.com/generation/pdf/document-file.pdf?path=%2Finvestors%2Fpress-releases%2Frealty-income-announces-676th-consecutive-common-stock-monthly-dividend'
    ),
    (
      DATE '2026-12-01',
      0.2740::numeric,
      'Realty Income Press Release 10.11.2026',
      'https://www.realtyincome.com/sites/realty-income/files/realty-income/press-releases/11%2010%2026%20137th%20Common%20Stock%20Monthly%20Dividend%20Increase%20Declared%20by%20Realty%20Income.pdf'
    )
) AS v(payment_month, amount, source, url)
WHERE s.ticker = 'O'
  AND s.active = true
ON CONFLICT (company_id, payment_month)
DO UPDATE SET
  dividend_per_share = EXCLUDED.dividend_per_share,
  currency = EXCLUDED.currency,
  source = EXCLUDED.source,
  source_document_url = EXCLUDED.source_document_url;
