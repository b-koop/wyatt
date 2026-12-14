ALTER TABLE access.joiner_access_requests
  ADD COLUMN recovery_owner_principal_id text,
  ADD COLUMN reviewed_at timestamptz,
  ADD COLUMN denied_at timestamptz,
  ADD COLUMN denial_reason text,
  ADD CONSTRAINT joiner_access_recovery_owner CHECK (
    (reviewed_at IS NULL) = (recovery_owner_principal_id IS NULL)
    AND (reviewed_at IS NULL OR last_failed_at IS NOT NULL)
  ),
  ADD CONSTRAINT joiner_access_denial CHECK (
    (denied_at IS NULL) = (denial_reason IS NULL)
    AND (denied_at IS NULL OR (reviewed_at IS NOT NULL AND denied_at >= reviewed_at AND provisioned_at IS NULL))
  );
GRANT UPDATE (recovery_owner_principal_id, reviewed_at, denied_at, denial_reason) ON access.joiner_access_requests TO wyatt_app;
