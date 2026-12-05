CREATE TABLE workforce.employee_concern_conflicts (
  organization_id uuid NOT NULL,
  concern_id uuid NOT NULL,
  handler_principal_id text NOT NULL,
  kind text NOT NULL CHECK (kind IN ('personal', 'reporting_line')),
  disclosed_at timestamptz NOT NULL,
  reassigned_to text,
  reassigned_by text,
  reassigned_at timestamptz,
  PRIMARY KEY (organization_id, concern_id, handler_principal_id),
  FOREIGN KEY (organization_id, concern_id) REFERENCES workforce.employee_manager_concerns (organization_id, id),
  FOREIGN KEY (organization_id, handler_principal_id) REFERENCES workforce.employee_concern_contacts (organization_id, principal_id),
  FOREIGN KEY (organization_id, reassigned_to) REFERENCES workforce.employee_concern_contacts (organization_id, principal_id),
  CHECK ((reassigned_at IS NULL) = (reassigned_by IS NULL) AND (reassigned_at IS NULL) = (reassigned_to IS NULL)),
  CHECK (reassigned_at >= disclosed_at AND reassigned_to <> handler_principal_id)
);

ALTER TABLE workforce.employee_concern_conflicts OWNER TO wyatt_owner;
ALTER TABLE workforce.employee_concern_conflicts ENABLE ROW LEVEL SECURITY;
ALTER TABLE workforce.employee_concern_conflicts FORCE ROW LEVEL SECURITY;
CREATE POLICY organization_isolation ON workforce.employee_concern_conflicts
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON workforce.employee_concern_conflicts TO wyatt_app;
GRANT UPDATE (reassigned_to, reassigned_by, reassigned_at) ON workforce.employee_concern_conflicts TO wyatt_app;
ALTER TABLE workforce.employee_manager_concerns ADD COLUMN handling_suspended boolean NOT NULL DEFAULT false;
GRANT UPDATE (contact_principal_id, handling_suspended) ON workforce.employee_manager_concerns TO wyatt_app;
