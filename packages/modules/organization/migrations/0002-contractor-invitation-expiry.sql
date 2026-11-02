ALTER TABLE organization.workspaces
  ADD COLUMN contractor_invitation_expiry_days integer
  CHECK (contractor_invitation_expiry_days IS NULL OR contractor_invitation_expiry_days BETWEEN 1 AND 90);

GRANT UPDATE (contractor_invitation_expiry_days) ON organization.workspaces TO wyatt_app;
