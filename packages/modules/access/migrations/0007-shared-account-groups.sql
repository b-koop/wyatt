CREATE TABLE access.shared_account_groups (
  organization_id uuid NOT NULL REFERENCES organization.workspaces (organization_id) ON DELETE CASCADE,
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  account_reference text NOT NULL,
  rotate_on_departure boolean NOT NULL,
  authenticator_digest text NOT NULL CHECK (authenticator_digest ~ '^[a-f0-9]{64}$'),
  authenticator_changed_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, id),
  UNIQUE (organization_id, account_reference)
);

CREATE TABLE access.shared_account_group_members (
  organization_id uuid NOT NULL,
  group_id uuid NOT NULL,
  principal_id text NOT NULL,
  added_at timestamptz NOT NULL,
  removed_at timestamptz,
  removed_by text,
  PRIMARY KEY (organization_id, group_id, principal_id),
  FOREIGN KEY (organization_id, group_id) REFERENCES access.shared_account_groups (organization_id, id) ON DELETE CASCADE,
  CHECK ((removed_at IS NULL) = (removed_by IS NULL) AND removed_at >= added_at)
);

ALTER TABLE access.shared_account_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE access.shared_account_groups FORCE ROW LEVEL SECURITY;
CREATE POLICY shared_account_groups_scope ON access.shared_account_groups
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

ALTER TABLE access.shared_account_group_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE access.shared_account_group_members FORCE ROW LEVEL SECURITY;
CREATE POLICY shared_account_group_members_scope ON access.shared_account_group_members
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON access.shared_account_groups, access.shared_account_group_members TO wyatt_app;
GRANT UPDATE (authenticator_digest, authenticator_changed_at) ON access.shared_account_groups TO wyatt_app;
GRANT UPDATE (removed_at, removed_by) ON access.shared_account_group_members TO wyatt_app;
