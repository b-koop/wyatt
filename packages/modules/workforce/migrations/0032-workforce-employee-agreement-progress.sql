CREATE TABLE workforce.employee_agreement_progress (
  organization_id uuid NOT NULL,
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  employee_profile_id uuid NOT NULL,
  review_status text NOT NULL CHECK (review_status IN ('unknown', 'preparing', 'in_review', 'reviewed')),
  response_status text NOT NULL CHECK (response_status IN ('unknown', 'awaiting_response', 'response_received')),
  revision integer NOT NULL DEFAULT 1 CHECK (revision > 0),
  recorded_at timestamptz NOT NULL,
  recorded_by text NOT NULL,
  PRIMARY KEY (organization_id, id),
  FOREIGN KEY (organization_id, employee_profile_id)
    REFERENCES workforce.employee_profiles (organization_id, id)
);

ALTER TABLE workforce.employee_agreement_progress OWNER TO wyatt_owner;
ALTER TABLE workforce.employee_agreement_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE workforce.employee_agreement_progress FORCE ROW LEVEL SECURITY;
CREATE POLICY organization_isolation ON workforce.employee_agreement_progress
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON workforce.employee_agreement_progress TO wyatt_app;
GRANT UPDATE (review_status, response_status, revision, recorded_at, recorded_by)
  ON workforce.employee_agreement_progress TO wyatt_app;
