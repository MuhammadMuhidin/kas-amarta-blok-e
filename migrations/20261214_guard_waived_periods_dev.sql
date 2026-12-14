-- Development only. Run after 20261214_add_waived_periods.sql.
-- No payment or cashflow data is deleted or created by this migration.
BEGIN;

CREATE OR REPLACE FUNCTION public.kas_normalize_waived_dev(value jsonb)
RETURNS jsonb LANGUAGE plpgsql IMMUTABLE SET search_path = pg_catalog, public AS $$
BEGIN
  IF jsonb_typeof(value) = 'string' THEN
    BEGIN value := (value #>> '{}')::jsonb;
    EXCEPTION WHEN invalid_text_representation THEN
      RAISE EXCEPTION 'Invalid legacy waived_periods JSON';
    END;
  END IF;
  IF value IS NULL OR value = 'null'::jsonb THEN RETURN '[]'::jsonb; END IF;
  IF jsonb_typeof(value) <> 'array' OR EXISTS (
    SELECT 1 FROM jsonb_array_elements(value) AS item(v)
    WHERE jsonb_typeof(v) <> 'string' OR (v #>> '{}') !~ '^[0-9]{4}-(0[1-9]|1[0-2])$'
  ) THEN RAISE EXCEPTION 'Invalid waived_periods array'; END IF;
  RETURN COALESCE((SELECT jsonb_agg(DISTINCT v ORDER BY v) FROM jsonb_array_elements(value) AS item(v)), '[]'::jsonb);
END;
$$;

-- Lock both obligation tables while installing constraints and checking old data.
LOCK TABLE public.personal_dev, public.payment_dev, public.deposit_dev, public.payment_proofs_dev IN SHARE ROW EXCLUSIVE MODE;
UPDATE public.personal_dev
SET waived_periods = public.kas_normalize_waived_dev(waived_periods)
WHERE waived_periods IS DISTINCT FROM public.kas_normalize_waived_dev(waived_periods);

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM public.personal_dev m JOIN public.payment_dev p
    ON (p.person_id = m.id OR p.person_house = m.house)
    WHERE m.waived_periods ? left(p.period::text, 7)
  ) THEN
    RAISE EXCEPTION 'Existing paid/waived conflict; reconcile manually before installing waiver guards';
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.kas_guard_member_waiver_dev()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public AS $$
BEGIN
  NEW.waived_periods := public.kas_normalize_waived_dev(NEW.waived_periods);
  IF TG_OP = 'UPDATE' THEN
    -- Merge concurrent additive waiver requests; never silently restore a waived obligation.
    NEW.waived_periods := public.kas_normalize_waived_dev(
      public.kas_normalize_waived_dev(OLD.waived_periods) || NEW.waived_periods
    );
  END IF;
  IF EXISTS (
    SELECT 1 FROM public.payment_dev p
    WHERE (p.person_id = NEW.id OR p.person_house = NEW.house)
      AND NEW.waived_periods ? left(p.period::text, 7)
  ) THEN
    RAISE EXCEPTION 'Paid period cannot be waived' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.kas_guard_waived_transaction_dev()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public AS $$
DECLARE
  member_waived jsonb;
  member_id text := to_jsonb(NEW)->>'person_id';
  member_house text := COALESCE(to_jsonb(NEW)->>'person_house', to_jsonb(NEW)->>'house');
  payment_period text := left(to_jsonb(NEW)->>'period', 7);
BEGIN
  -- Rejection/cancellation of existing proof or booking remains available.
  IF TG_TABLE_NAME = 'payment_proofs_dev' AND (to_jsonb(NEW)->>'status') = 'rejected' THEN RETURN NEW; END IF;
  IF TG_TABLE_NAME = 'deposit_dev' AND (to_jsonb(NEW)->>'status') = 'cancelled' THEN RETURN NEW; END IF;
  -- Serialize payment/booking/proof writes with member waiver updates.
  FOR member_waived IN
    SELECT m.waived_periods FROM public.personal_dev m
    WHERE m.id::text = member_id OR (member_house IS NOT NULL AND m.house::text = member_house)
    ORDER BY m.id FOR UPDATE
  LOOP
    IF public.kas_normalize_waived_dev(member_waived) ? payment_period THEN
      RAISE EXCEPTION 'Waived period cannot be paid, booked or approved' USING ERRCODE = '23514';
    END IF;
  END LOOP;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS kas_guard_member_waiver ON public.personal_dev;
CREATE TRIGGER kas_guard_member_waiver BEFORE INSERT OR UPDATE OF waived_periods, id, house ON public.personal_dev
FOR EACH ROW EXECUTE FUNCTION public.kas_guard_member_waiver_dev();

DROP TRIGGER IF EXISTS kas_guard_waived_payment ON public.payment_dev;
CREATE TRIGGER kas_guard_waived_payment BEFORE INSERT OR UPDATE ON public.payment_dev
FOR EACH ROW EXECUTE FUNCTION public.kas_guard_waived_transaction_dev();

DROP TRIGGER IF EXISTS kas_guard_waived_booking ON public.deposit_dev;
CREATE TRIGGER kas_guard_waived_booking BEFORE INSERT OR UPDATE ON public.deposit_dev
FOR EACH ROW EXECUTE FUNCTION public.kas_guard_waived_transaction_dev();

DROP TRIGGER IF EXISTS kas_guard_waived_proof ON public.payment_proofs_dev;
CREATE TRIGGER kas_guard_waived_proof BEFORE INSERT OR UPDATE ON public.payment_proofs_dev
FOR EACH ROW EXECUTE FUNCTION public.kas_guard_waived_transaction_dev();

REVOKE ALL ON FUNCTION public.kas_guard_member_waiver_dev() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.kas_guard_waived_transaction_dev() FROM PUBLIC;
COMMIT;
