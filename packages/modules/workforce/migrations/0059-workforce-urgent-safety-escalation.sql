CREATE TABLE workforce.urgent_safety_channels (
  organization_id uuid PRIMARY KEY,
  responder_principal_id text NOT NULL,
  designated_at timestamptz NOT NULL
);

CREATE TABLE workforce.urgent_safety_alerts (
  organization_id uuid NOT NULL REFERENCES workforce.urgent_safety_channels (organization_id),
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  location text NOT NULL CHECK (char_length(btrim(location)) BETWEEN 1 AND 200),
  immediate_risk text NOT NULL CHECK (char_length(btrim(immediate_risk)) BETWEEN 1 AND 1000),
  received_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, id)
);

ALTER TABLE workforce.urgent_safety_channels OWNER TO wyatt_owner;
ALTER TABLE workforce.urgent_safety_channels ENABLE ROW LEVEL SECURITY;
ALTER TABLE workforce.urgent_safety_channels FORCE ROW LEVEL SECURITY;
CREATE POLICY organization_isolation ON workforce.urgent_safety_channels
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

ALTER TABLE workforce.urgent_safety_alerts OWNER TO wyatt_owner;
ALTER TABLE workforce.urgent_safety_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE workforce.urgent_safety_alerts FORCE ROW LEVEL SECURITY;
CREATE POLICY organization_isolation ON workforce.urgent_safety_alerts
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON workforce.urgent_safety_channels, workforce.urgent_safety_alerts TO wyatt_app;
GRANT UPDATE (responder_principal_id, designated_at) ON workforce.urgent_safety_channels TO wyatt_app;
