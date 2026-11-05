CREATE TABLE workflow.approval_groups (
  organization_id uuid NOT NULL,
  id uuid NOT NULL,
  name text NOT NULL CHECK (length(btrim(name)) > 0),
  approver_principal_ids uuid[] NOT NULL CHECK (cardinality(approver_principal_ids) > 0),
  configured_by_principal_id uuid NOT NULL,
  configured_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, id),
  UNIQUE (organization_id, name),
  FOREIGN KEY (organization_id) REFERENCES organization.workspaces (organization_id) ON DELETE CASCADE
);
CREATE TABLE workflow.approval_policies (
  organization_id uuid NOT NULL,
  action text NOT NULL CHECK (action ~ '^[a-z][a-z0-9]*([.][a-z][a-z0-9_-]*)+$'),
  expression jsonb NOT NULL,
  configured_by_principal_id uuid NOT NULL,
  configured_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, action),
  FOREIGN KEY (organization_id) REFERENCES organization.workspaces (organization_id) ON DELETE CASCADE
);
CREATE TABLE workflow.approval_policy_requests (
  organization_id uuid NOT NULL,
  id uuid NOT NULL,
  action text NOT NULL,
  subject_id uuid NOT NULL,
  requested_by_principal_id uuid NOT NULL,
  requested_at timestamptz NOT NULL,
  expression jsonb NOT NULL,
  decision text CHECK (decision IN ('approved', 'rejected')),
  decided_at timestamptz,
  reasons jsonb NOT NULL DEFAULT '[]'::jsonb,
  PRIMARY KEY (organization_id, id),
  UNIQUE (organization_id, action, subject_id),
  FOREIGN KEY (organization_id, action) REFERENCES workflow.approval_policies (organization_id, action) ON DELETE CASCADE,
  CHECK ((decision IS NULL) = (decided_at IS NULL)),
  CHECK (jsonb_typeof(reasons) = 'array')
);
CREATE TABLE workflow.approval_policy_assignments (
  organization_id uuid NOT NULL,
  request_id uuid NOT NULL,
  group_id uuid NOT NULL,
  approver_principal_id uuid NOT NULL,
  mode text NOT NULL CHECK (mode IN ('allOf', 'oneOf')),
  decision text CHECK (decision IN ('approved', 'rejected')),
  reason text,
  decided_at timestamptz,
  actionable boolean NOT NULL DEFAULT true,
  PRIMARY KEY (organization_id, request_id, group_id, approver_principal_id),
  FOREIGN KEY (organization_id, request_id) REFERENCES workflow.approval_policy_requests (organization_id, id) ON DELETE CASCADE,
  FOREIGN KEY (organization_id, group_id) REFERENCES workflow.approval_groups (organization_id, id) ON DELETE CASCADE,
  CHECK ((decision IS NULL) = (decided_at IS NULL)),
  CHECK (reason IS NULL OR length(btrim(reason)) > 0)
);
ALTER TABLE workflow.approval_requirements NO FORCE ROW LEVEL SECURITY;
ALTER TABLE workflow.approval_requests NO FORCE ROW LEVEL SECURITY;
INSERT INTO workflow.approval_groups (
  organization_id, id, name, approver_principal_ids, configured_by_principal_id, configured_at
)
SELECT organization_id, id, action || ': ' || name, ARRAY[approver_principal_id], configured_by_principal_id, configured_at
FROM workflow.approval_requirements;

INSERT INTO workflow.approval_policies (organization_id, action, expression, configured_by_principal_id, configured_at)
SELECT organization_id, action,
  jsonb_build_object('allOf', jsonb_agg(jsonb_build_object('groupId', id, 'mode', 'allOf') ORDER BY id)),
  (array_agg(configured_by_principal_id ORDER BY id))[1],
  (array_agg(configured_at ORDER BY id))[1]
FROM workflow.approval_requirements
GROUP BY organization_id, action;

INSERT INTO workflow.approval_policy_requests (
  organization_id, id, action, subject_id, requested_by_principal_id, requested_at, expression, decision, decided_at
)
SELECT r.organization_id, min(r.id::text)::uuid, r.action, r.subject_id,
  min(r.requested_by_principal_id::text)::uuid, min(r.requested_at), p.expression,
  CASE
    WHEN bool_or(r.decision = 'rejected') THEN 'rejected'
    WHEN count(*) = count(r.decision) AND bool_and(r.decision = 'approved') THEN 'approved'
    ELSE NULL
  END,
  CASE
    WHEN bool_or(r.decision = 'rejected') THEN min(r.decided_at) FILTER (WHERE r.decision = 'rejected')
    WHEN count(*) = count(r.decision) AND bool_and(r.decision = 'approved') THEN max(r.decided_at)
    ELSE NULL
  END
FROM workflow.approval_requests r
JOIN workflow.approval_policies p ON p.organization_id = r.organization_id AND p.action = r.action
GROUP BY r.organization_id, r.action, r.subject_id, p.expression;

INSERT INTO workflow.approval_policy_assignments (
  organization_id, request_id, group_id, approver_principal_id, mode, decision, decided_at, actionable
)
SELECT r.organization_id, policy_request.id, r.requirement_id, r.approver_principal_id, 'allOf', r.decision, r.decided_at,
  policy_request.decision IS NULL
FROM workflow.approval_requests r
JOIN workflow.approval_policy_requests policy_request
  ON policy_request.organization_id = r.organization_id
  AND policy_request.action = r.action AND policy_request.subject_id = r.subject_id;

DROP TABLE workflow.approval_requests;
DROP TABLE workflow.approval_requirements;

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['approval_groups', 'approval_policies', 'approval_policy_requests', 'approval_policy_assignments'] LOOP
    EXECUTE format('ALTER TABLE workflow.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('ALTER TABLE workflow.%I FORCE ROW LEVEL SECURITY', t);
    EXECUTE format('CREATE POLICY %I ON workflow.%I USING (organization_id = NULLIF(current_setting(''app.organization_id'', true), '''')::uuid) WITH CHECK (organization_id = NULLIF(current_setting(''app.organization_id'', true), '''')::uuid)', t || '_tenant_scope', t);
  END LOOP;
END $$;
GRANT SELECT, INSERT, UPDATE ON workflow.approval_groups, workflow.approval_policies, workflow.approval_policy_requests, workflow.approval_policy_assignments TO wyatt_app;
