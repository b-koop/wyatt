CREATE TABLE procurement.purchase_approval_limits (
  organization_id uuid NOT NULL REFERENCES organization.workspaces(organization_id) ON DELETE CASCADE,
  approver_principal_id text NOT NULL CHECK (length(btrim(approver_principal_id)) > 0),
  currency text NOT NULL CHECK (currency ~ '^[A-Z]{3}$'),
  maximum_amount_minor bigint NOT NULL CHECK (maximum_amount_minor >= 0),
  configured_by_principal_id text NOT NULL,
  configured_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, approver_principal_id, currency)
);

ALTER TABLE procurement.purchase_approval_limits ENABLE ROW LEVEL SECURITY;
ALTER TABLE procurement.purchase_approval_limits FORCE ROW LEVEL SECURITY;
CREATE POLICY procurement_purchase_approval_limit_scope ON procurement.purchase_approval_limits
  USING (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid);
GRANT SELECT, INSERT, UPDATE ON procurement.purchase_approval_limits TO wyatt_app;

ALTER TABLE procurement.business_need_requests
  ADD COLUMN rejection_reason text,
  ADD COLUMN rejected_by_principal_id text,
  ADD COLUMN rejected_at timestamptz,
  DROP CONSTRAINT business_need_requests_approval_check,
  ADD CONSTRAINT business_need_requests_approval_check CHECK (
    (status IN ('pending_review', 'returned', 'rejected') AND approved_by_principal_id IS NULL AND approved_at IS NULL)
    OR (status = 'approved' AND approved_by_principal_id IS NOT NULL AND approved_at IS NOT NULL
        AND approved_by_principal_id <> requester_principal_id
        AND estimated_cost_minor IS NOT NULL AND commitment_status = 'none')
  ),
  ADD CONSTRAINT business_need_requests_rejection_check CHECK (
    (status <> 'rejected' AND rejection_reason IS NULL AND rejected_by_principal_id IS NULL AND rejected_at IS NULL)
    OR (status = 'rejected' AND rejection_reason IS NOT NULL AND rejection_reason = 'exceeds_delegated_authority'
        AND rejected_by_principal_id IS NOT NULL AND rejected_by_principal_id <> requester_principal_id
        AND rejected_at IS NOT NULL AND estimated_cost_minor IS NOT NULL)
  );

GRANT UPDATE (rejection_reason, rejected_by_principal_id, rejected_at) ON procurement.business_need_requests TO wyatt_app;
