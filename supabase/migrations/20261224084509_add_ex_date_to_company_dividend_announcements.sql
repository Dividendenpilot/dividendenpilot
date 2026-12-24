-- The ex-dividend date is part of the individual dividend entitlement calculation.
-- Keep it nullable: the source often publishes only the record and payment dates.
ALTER TABLE public.company_dividend_announcements
  ADD COLUMN IF NOT EXISTS ex_date date;

COMMENT ON COLUMN public.company_dividend_announcements.ex_date IS
  'Officially announced ex-dividend date. NULL means the source did not provide a confirmed date; never infer it from the record date.';
