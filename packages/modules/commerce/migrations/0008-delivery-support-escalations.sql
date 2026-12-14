CREATE TABLE commerce.delivery_support_response_commitments (
  organization_id uuid NOT NULL,
  request_id uuid NOT NULL,
  response_due_at timestamptz NOT NULL,
  reviewer_principal_id text NOT NULL CHECK (length(btrim(reviewer_principal_id)) > 0),
  next_update_within_minutes integer NOT NULL CHECK (next_update_within_minutes > 0),
  recorded_at timestamptz NOT NULL,
  recorded_by text NOT NULL,
  PRIMARY KEY (organization_id, request_id),
  FOREIGN KEY (organization_id, request_id)
    REFERENCES commerce.delivery_support_requests (organization_id, id) ON DELETE CASCADE,
  CHECK (response_due_at > recorded_at)
);

CREATE TABLE commerce.delivery_support_escalations (
  organization_id uuid NOT NULL,
  request_id uuid NOT NULL,
  escalated_at timestamptz NOT NULL,
  next_update_at timestamptz NOT NULL,
  escalated_by text NOT NULL,
  PRIMARY KEY (organization_id, request_id),
  FOREIGN KEY (organization_id, request_id)
    REFERENCES commerce.delivery_support_response_commitments (organization_id, request_id) ON DELETE CASCADE,
  CHECK (next_update_at > escalated_at)
);

ALTER TABLE commerce.delivery_support_response_commitments ENABLE ROW LEVEL SECURITY;
ALTER TABLE commerce.delivery_support_response_commitments FORCE ROW LEVEL SECURITY;
CREATE POLICY delivery_support_response_commitments_scope ON commerce.delivery_support_response_commitments
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

ALTER TABLE commerce.delivery_support_escalations ENABLE ROW LEVEL SECURITY;
ALTER TABLE commerce.delivery_support_escalations FORCE ROW LEVEL SECURITY;
CREATE POLICY delivery_support_escalations_scope ON commerce.delivery_support_escalations
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON commerce.delivery_support_response_commitments, commerce.delivery_support_escalations TO wyatt_app;
