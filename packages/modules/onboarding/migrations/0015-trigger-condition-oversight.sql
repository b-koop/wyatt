ALTER TABLE onboarding.trigger_conditions
  ADD COLUMN oversight_owner text,
  ADD COLUMN oversight_status text NOT NULL DEFAULT 'active' CHECK (oversight_status IN ('active', 'suspended')),
  ADD COLUMN oversight_changed_at timestamptz,
  ADD COLUMN oversight_changed_by text,
  ADD CHECK ((oversight_changed_at IS NULL) = (oversight_changed_by IS NULL) AND oversight_changed_at >= configured_at);

GRANT UPDATE (oversight_owner, oversight_status, oversight_changed_at, oversight_changed_by)
  ON onboarding.trigger_conditions TO wyatt_app;
