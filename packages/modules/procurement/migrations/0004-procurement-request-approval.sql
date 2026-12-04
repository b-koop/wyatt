ALTER TABLE procurement.business_need_requests
  ADD COLUMN estimated_cost_minor bigint,
  ADD COLUMN estimated_cost_currency text,
  ADD COLUMN approved_by_principal_id text,
  ADD COLUMN approved_at timestamptz,
  DROP CONSTRAINT business_need_requests_status_check,
  ADD CONSTRAINT business_need_requests_cost_check CHECK (
    (estimated_cost_minor IS NULL AND estimated_cost_currency IS NULL)
    OR (estimated_cost_minor IS NOT NULL AND estimated_cost_minor > 0
        AND estimated_cost_currency IS NOT NULL AND estimated_cost_currency ~ '^[A-Z]{3}$')
  ),
  ADD CONSTRAINT business_need_requests_approval_check CHECK (
    (status = 'pending_review' AND approved_by_principal_id IS NULL AND approved_at IS NULL)
    OR (status = 'approved' AND approved_by_principal_id IS NOT NULL AND approved_at IS NOT NULL
        AND approved_by_principal_id <> requester_principal_id
        AND estimated_cost_minor IS NOT NULL AND commitment_status = 'none')
  );

GRANT UPDATE (status, approved_by_principal_id, approved_at) ON procurement.business_need_requests TO wyatt_app;
