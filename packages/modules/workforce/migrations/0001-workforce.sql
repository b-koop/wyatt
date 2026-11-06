REVOKE ALL ON SCHEMA workforce FROM PUBLIC;
GRANT USAGE ON SCHEMA workforce TO wyatt_app;

CREATE TABLE workforce.organization_units (
  organization_id uuid NOT NULL,
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  name text NOT NULL,
  update_owner_name text NOT NULL,
  PRIMARY KEY (organization_id, id)
);

CREATE TABLE workforce.positions (
  organization_id uuid NOT NULL,
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  organization_unit_id uuid NOT NULL,
  name text NOT NULL,
  update_owner_name text NOT NULL,
  PRIMARY KEY (organization_id, id),
  FOREIGN KEY (organization_id, organization_unit_id)
    REFERENCES workforce.organization_units (organization_id, id)
);

ALTER TABLE workforce.organization_units OWNER TO wyatt_owner;
ALTER TABLE workforce.positions OWNER TO wyatt_owner;
ALTER TABLE workforce.organization_units ENABLE ROW LEVEL SECURITY;
ALTER TABLE workforce.organization_units FORCE ROW LEVEL SECURITY;
ALTER TABLE workforce.positions ENABLE ROW LEVEL SECURITY;
ALTER TABLE workforce.positions FORCE ROW LEVEL SECURITY;

CREATE POLICY organization_isolation ON workforce.organization_units
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);
CREATE POLICY organization_isolation ON workforce.positions
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON workforce.organization_units, workforce.positions TO wyatt_app;
