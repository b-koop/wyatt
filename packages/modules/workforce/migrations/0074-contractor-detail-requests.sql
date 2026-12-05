CREATE TABLE workforce.contractor_detail_requests (
  organization_id uuid NOT NULL,
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  contractor_profile_id uuid NOT NULL,
  field text NOT NULL,
  requested_by text NOT NULL,
  requested_at timestamptz NOT NULL,
  submitted_value text,
  submitted_at timestamptz,
  PRIMARY KEY (organization_id, id),
  UNIQUE (organization_id, contractor_profile_id, field),
  FOREIGN KEY (organization_id, contractor_profile_id)
    REFERENCES workforce.contractor_profile_account_links (organization_id, contractor_profile_id) ON DELETE CASCADE,
  CHECK ((submitted_value IS NULL) = (submitted_at IS NULL) AND submitted_at >= requested_at)
);

ALTER TABLE workforce.contractor_detail_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE workforce.contractor_detail_requests FORCE ROW LEVEL SECURITY;
CREATE POLICY contractor_detail_requests_scope ON workforce.contractor_detail_requests
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON workforce.contractor_detail_requests TO wyatt_app;
GRANT UPDATE (submitted_value, submitted_at) ON workforce.contractor_detail_requests TO wyatt_app;
