-- Classify SEC filing candidates as declarations, increases, cuts, suspensions, or resumptions.
ALTER TABLE public.sec_dividend_filing_candidates
  ADD COLUMN IF NOT EXISTS event_type text NOT NULL DEFAULT 'other';

ALTER TABLE public.sec_dividend_filing_candidates
  DROP CONSTRAINT IF EXISTS sec_dividend_filing_candidates_event_type_check;

ALTER TABLE public.sec_dividend_filing_candidates
  ADD CONSTRAINT sec_dividend_filing_candidates_event_type_check
  CHECK (event_type IN ('declared', 'increased', 'cut', 'suspended', 'reinstated', 'other'));

UPDATE public.sec_dividend_filing_candidates
SET event_type = 'suspended',
    updated_at = now()
WHERE ticker = 'FMC'
  AND accession_number = '0001193125-26-506222'
  AND review_status = 'review_required';
