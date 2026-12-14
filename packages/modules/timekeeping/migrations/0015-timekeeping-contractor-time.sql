CREATE TABLE timekeeping.contractor_time_engagements (
  organization_id uuid NOT NULL REFERENCES organization.workspaces(organization_id) ON DELETE CASCADE,
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  contractor_principal_id text NOT NULL,
  reviewer_principal_id text NOT NULL CHECK (reviewer_principal_id <> contractor_principal_id),
  starts_on date NOT NULL,
  ends_on date NOT NULL CHECK (ends_on >= starts_on),
  PRIMARY KEY (organization_id, id)
);

CREATE TABLE timekeeping.contractor_time_records (
  organization_id uuid NOT NULL,
  engagement_id uuid NOT NULL,
  work_date date NOT NULL,
  minutes integer NOT NULL CHECK (minutes BETWEEN 1 AND 1440),
  submitted_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, engagement_id, work_date),
  FOREIGN KEY (organization_id, engagement_id)
    REFERENCES timekeeping.contractor_time_engagements (organization_id, id) ON DELETE CASCADE
);

CREATE TABLE timekeeping.contractor_time_corrections (
  organization_id uuid NOT NULL,
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  engagement_id uuid NOT NULL,
  work_date date NOT NULL,
  proposed_minutes integer NOT NULL CHECK (proposed_minutes BETWEEN 1 AND 1440),
  reason text NOT NULL CHECK (char_length(btrim(reason)) BETWEEN 1 AND 2000),
  requested_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, id),
  UNIQUE (organization_id, engagement_id, work_date),
  FOREIGN KEY (organization_id, engagement_id)
    REFERENCES timekeeping.contractor_time_engagements (organization_id, id) ON DELETE CASCADE
);

CREATE TABLE timekeeping.contractor_time_correction_decisions (
  organization_id uuid NOT NULL,
  correction_id uuid NOT NULL,
  outcome text NOT NULL CHECK (outcome IN ('accepted', 'needs_more_information')),
  reason text NOT NULL CHECK (char_length(btrim(reason)) BETWEEN 1 AND 2000),
  decided_at timestamptz NOT NULL,
  decided_by text NOT NULL,
  PRIMARY KEY (organization_id, correction_id),
  FOREIGN KEY (organization_id, correction_id)
    REFERENCES timekeeping.contractor_time_corrections (organization_id, id) ON DELETE CASCADE
);

ALTER TABLE timekeeping.contractor_time_engagements ENABLE ROW LEVEL SECURITY;
ALTER TABLE timekeeping.contractor_time_engagements FORCE ROW LEVEL SECURITY;
CREATE POLICY organization_isolation ON timekeeping.contractor_time_engagements
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);
GRANT SELECT, INSERT ON timekeeping.contractor_time_engagements TO wyatt_app;

ALTER TABLE timekeeping.contractor_time_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE timekeeping.contractor_time_records FORCE ROW LEVEL SECURITY;
CREATE POLICY organization_isolation ON timekeeping.contractor_time_records
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);
GRANT SELECT, INSERT ON timekeeping.contractor_time_records TO wyatt_app;

ALTER TABLE timekeeping.contractor_time_corrections ENABLE ROW LEVEL SECURITY;
ALTER TABLE timekeeping.contractor_time_corrections FORCE ROW LEVEL SECURITY;
CREATE POLICY organization_isolation ON timekeeping.contractor_time_corrections
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);
GRANT SELECT, INSERT ON timekeeping.contractor_time_corrections TO wyatt_app;

ALTER TABLE timekeeping.contractor_time_correction_decisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE timekeeping.contractor_time_correction_decisions FORCE ROW LEVEL SECURITY;
CREATE POLICY organization_isolation ON timekeeping.contractor_time_correction_decisions
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);
GRANT SELECT, INSERT ON timekeeping.contractor_time_correction_decisions TO wyatt_app;
