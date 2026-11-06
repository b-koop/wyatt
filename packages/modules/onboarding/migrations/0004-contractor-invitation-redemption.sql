ALTER TABLE onboarding.contractor_invitations
  DROP CONSTRAINT contractor_invitations_status_check;

ALTER TABLE onboarding.contractor_invitations
  ADD CONSTRAINT contractor_invitations_status_check
    CHECK (status IN ('pending', 'redeemed')),
  ADD COLUMN redeemed_by_principal_id text,
  ADD COLUMN redeemed_at timestamptz,
  ADD CONSTRAINT contractor_invitations_redemption_state_check CHECK (
    (status = 'pending' AND redeemed_by_principal_id IS NULL AND redeemed_at IS NULL)
    OR (status = 'redeemed' AND redeemed_by_principal_id IS NOT NULL AND length(btrim(redeemed_by_principal_id)) > 0 AND redeemed_at IS NOT NULL)
  );

CREATE INDEX contractor_invitations_pending_token
  ON onboarding.contractor_invitations (organization_id, token_hash)
  WHERE status = 'pending';

GRANT UPDATE (status, redeemed_by_principal_id, redeemed_at)
  ON onboarding.contractor_invitations TO wyatt_app;
