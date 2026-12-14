CREATE TABLE workforce.contractor_profile_correction_requests (
  organization_id uuid NOT NULL,
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  contractor_profile_id uuid NOT NULL,
  field text NOT NULL CHECK (field IN ('workDetails', 'occupation')),
  proposed_value text NOT NULL CHECK (char_length(btrim(proposed_value)) BETWEEN 1 AND 2000),
  submitted_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, id),
  UNIQUE (organization_id, contractor_profile_id, field),
  FOREIGN KEY (organization_id, contractor_profile_id)
    REFERENCES workforce.contractor_profile_account_links (organization_id, contractor_profile_id) ON DELETE CASCADE
);

ALTER TABLE workforce.contractor_profile_correction_requests OWNER TO wyatt_owner;
ALTER TABLE workforce.contractor_profile_correction_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE workforce.contractor_profile_correction_requests FORCE ROW LEVEL SECURITY;

CREATE POLICY organization_isolation ON workforce.contractor_profile_correction_requests
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON workforce.contractor_profile_correction_requests TO wyatt_app;
