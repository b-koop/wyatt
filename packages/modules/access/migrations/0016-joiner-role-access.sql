ALTER TABLE access.authorized_joiner_starts ADD COLUMN assigned_role text;
ALTER TABLE access.authorized_joiner_starts ADD COLUMN role_access_purposes jsonb;

ALTER TABLE access.authorized_joiner_starts ADD CHECK (
  (assigned_role IS NULL AND role_access_purposes IS NULL)
  OR (assigned_role IS NOT NULL AND role_access_purposes IS NOT NULL AND jsonb_typeof(role_access_purposes) = 'object')
);
