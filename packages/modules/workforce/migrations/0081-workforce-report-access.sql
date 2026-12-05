CREATE TABLE workforce.report_access_requests (
  organization_id uuid NOT NULL,
  id uuid NOT NULL,
  profile_id uuid NOT NULL,
  purpose text NOT NULL CHECK (purpose IN ('assignment_review', 'staffing_planning')),
  requested_by text NOT NULL,
  requested_at timestamptz NOT NULL,
  requester_had_detail_permission boolean NOT NULL,
  reviewed_by text,
  reviewed_at timestamptz,
  outcome text CHECK (outcome IN ('granted', 'denied')),
  PRIMARY KEY (organization_id, id),
  CHECK ((outcome IS NULL) = (reviewed_by IS NULL)),
  CHECK ((outcome IS NULL) = (reviewed_at IS NULL)),
  CHECK (reviewed_by <> requested_by AND reviewed_at >= requested_at),
  CHECK (outcome <> 'granted' OR (requester_had_detail_permission AND purpose = 'assignment_review'))
);

ALTER TABLE workforce.report_access_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE workforce.report_access_requests FORCE ROW LEVEL SECURITY;
CREATE POLICY report_access_requests_scope ON workforce.report_access_requests
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);
GRANT SELECT, INSERT ON workforce.report_access_requests TO wyatt_app;
GRANT UPDATE (reviewed_by, reviewed_at, outcome) ON workforce.report_access_requests TO wyatt_app;
