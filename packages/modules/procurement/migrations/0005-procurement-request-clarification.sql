ALTER TABLE procurement.business_need_requests
  ADD COLUMN clarification_reason text,
  ADD COLUMN returned_by_principal_id text,
  ADD COLUMN returned_at timestamptz,
  DROP CONSTRAINT business_need_requests_approval_check,
  ADD CONSTRAINT business_need_requests_approval_check CHECK (
    (status IN ('pending_review', 'returned') AND approved_by_principal_id IS NULL AND approved_at IS NULL)
    OR (status = 'approved' AND approved_by_principal_id IS NOT NULL AND approved_at IS NOT NULL
        AND approved_by_principal_id <> requester_principal_id
        AND estimated_cost_minor IS NOT NULL AND commitment_status = 'none')
  ),
  ADD CONSTRAINT business_need_requests_clarification_check CHECK (
    (status <> 'returned' AND clarification_reason IS NULL AND returned_by_principal_id IS NULL AND returned_at IS NULL)
    OR (status = 'returned' AND clarification_reason IS NOT NULL AND length(btrim(clarification_reason)) > 0
        AND clarification_reason !~ '[[:cntrl:]]' AND returned_by_principal_id IS NOT NULL
        AND returned_by_principal_id <> requester_principal_id AND returned_at IS NOT NULL)
  );

GRANT UPDATE (clarification_reason, returned_by_principal_id, returned_at) ON procurement.business_need_requests TO wyatt_app;
