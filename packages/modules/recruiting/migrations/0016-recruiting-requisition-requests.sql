ALTER TABLE recruiting.requisitions
  ALTER COLUMN approved_budget_reference DROP NOT NULL,
  ALTER COLUMN opened_at DROP NOT NULL,
  ALTER COLUMN opened_by_principal_id DROP NOT NULL,
  DROP CONSTRAINT requisitions_status_check;

ALTER TABLE recruiting.requisitions
  ADD COLUMN business_need text,
  ADD COLUMN duties text,
  ADD COLUMN requester_principal_id text,
  ADD COLUMN requested_at timestamptz,
  ADD CONSTRAINT requisitions_request_fields_check CHECK (
    (status = 'sourcing' AND approved_budget_reference IS NOT NULL
      AND opened_at IS NOT NULL AND opened_by_principal_id IS NOT NULL
      AND business_need IS NULL AND duties IS NULL AND requester_principal_id IS NULL
      AND requested_at IS NULL)
    OR
    (status = 'awaiting_review' AND approved_budget_reference IS NULL
      AND opened_at IS NULL AND opened_by_principal_id IS NULL
      AND business_need IS NOT NULL AND length(btrim(business_need)) > 0
      AND duties IS NOT NULL AND length(btrim(duties)) > 0
      AND requester_principal_id IS NOT NULL AND length(btrim(requester_principal_id)) > 0
      AND requested_at IS NOT NULL)
  );
