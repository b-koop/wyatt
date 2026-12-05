CREATE TABLE talent.critical_succession_roles (
  organization_id uuid NOT NULL REFERENCES organization.workspaces(organization_id) ON DELETE CASCADE,
  id uuid NOT NULL,
  title text NOT NULL CHECK (length(btrim(title)) BETWEEN 1 AND 200),
  recorded_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, id)
);

CREATE TABLE talent.succession_evidence (
  organization_id uuid NOT NULL,
  role_id uuid NOT NULL,
  kind text NOT NULL CHECK (kind IN ('readiness_assessment', 'confirmed_appointment')),
  record_reference text NOT NULL CHECK (length(btrim(record_reference)) BETWEEN 1 AND 200),
  recorded_by text NOT NULL,
  recorded_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, role_id, kind, record_reference),
  FOREIGN KEY (organization_id, role_id) REFERENCES talent.critical_succession_roles (organization_id, id) ON DELETE CASCADE
);

ALTER TABLE talent.critical_succession_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE talent.critical_succession_roles FORCE ROW LEVEL SECURITY;
CREATE POLICY talent_critical_succession_roles_tenant_scope ON talent.critical_succession_roles
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

ALTER TABLE talent.succession_evidence ENABLE ROW LEVEL SECURITY;
ALTER TABLE talent.succession_evidence FORCE ROW LEVEL SECURITY;
CREATE POLICY talent_succession_evidence_tenant_scope ON talent.succession_evidence
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON talent.critical_succession_roles, talent.succession_evidence TO wyatt_app;
