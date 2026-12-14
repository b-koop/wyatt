ALTER TABLE procurement.business_need_requests
  ADD COLUMN requesting_team text CHECK (requesting_team IS NULL OR (length(btrim(requesting_team)) > 0 AND requesting_team !~ '[[:cntrl:]]')),
  ADD COLUMN assigned_approver_principal_id text CHECK (assigned_approver_principal_id IS NULL OR length(btrim(assigned_approver_principal_id)) > 0);

CREATE INDEX business_need_requests_assigned_queue_idx
  ON procurement.business_need_requests (organization_id, assigned_approver_principal_id, created_at DESC, id)
  WHERE status = 'pending_review';

GRANT UPDATE (requesting_team, assigned_approver_principal_id) ON procurement.business_need_requests TO wyatt_app;
