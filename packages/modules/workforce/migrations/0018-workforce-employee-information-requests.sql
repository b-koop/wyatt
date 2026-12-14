CREATE TABLE workforce.employee_information_requests (
  organization_id uuid NOT NULL,
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  employee_profile_id uuid NOT NULL,
  requested_information text NOT NULL CHECK (char_length(btrim(requested_information)) BETWEEN 1 AND 2000),
  submitted_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, id),
  FOREIGN KEY (organization_id, employee_profile_id)
    REFERENCES workforce.employee_profile_account_links (organization_id, employee_profile_id) ON DELETE CASCADE
);

CREATE TABLE workforce.employee_information_request_decisions (
  organization_id uuid NOT NULL,
  request_id uuid NOT NULL,
  outcome text NOT NULL CHECK (outcome IN ('unavailable', 'provided_separately')),
  decided_by text NOT NULL,
  decided_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, request_id),
  FOREIGN KEY (organization_id, request_id)
    REFERENCES workforce.employee_information_requests (organization_id, id) ON DELETE CASCADE
);

ALTER TABLE workforce.employee_information_requests OWNER TO wyatt_owner;
ALTER TABLE workforce.employee_information_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE workforce.employee_information_requests FORCE ROW LEVEL SECURITY;
CREATE POLICY organization_isolation ON workforce.employee_information_requests
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

ALTER TABLE workforce.employee_information_request_decisions OWNER TO wyatt_owner;
ALTER TABLE workforce.employee_information_request_decisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE workforce.employee_information_request_decisions FORCE ROW LEVEL SECURITY;
CREATE POLICY organization_isolation ON workforce.employee_information_request_decisions
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON workforce.employee_information_requests, workforce.employee_information_request_decisions TO wyatt_app;
