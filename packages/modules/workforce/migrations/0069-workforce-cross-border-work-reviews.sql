CREATE TABLE workforce.local_work_review_owners (
  organization_id uuid NOT NULL,
  country text NOT NULL CHECK (country ~ '^[A-Z]{2}$'),
  topic text NOT NULL CHECK (topic IN ('payroll','tax','social_security','immigration','employment')),
  reviewer_principal_id text NOT NULL,
  designated_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, country, topic)
);

CREATE TABLE workforce.cross_border_work_proposals (
  organization_id uuid NOT NULL,
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  facts jsonb NOT NULL,
  recorded_by text NOT NULL,
  recorded_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, id)
);

CREATE TABLE workforce.cross_border_work_review_tasks (
  organization_id uuid NOT NULL,
  proposal_id uuid NOT NULL,
  country text NOT NULL,
  topic text NOT NULL,
  reviewer_principal_id text NOT NULL,
  question text NOT NULL,
  PRIMARY KEY (organization_id, proposal_id, country, topic),
  FOREIGN KEY (organization_id, proposal_id) REFERENCES workforce.cross_border_work_proposals (organization_id, id),
  FOREIGN KEY (organization_id, country, topic) REFERENCES workforce.local_work_review_owners (organization_id, country, topic)
);

DO $$
DECLARE table_name text;
BEGIN
  FOREACH table_name IN ARRAY ARRAY['local_work_review_owners', 'cross_border_work_proposals', 'cross_border_work_review_tasks']
  LOOP
    EXECUTE format('ALTER TABLE workforce.%I OWNER TO wyatt_owner', table_name);
    EXECUTE format('ALTER TABLE workforce.%I ENABLE ROW LEVEL SECURITY', table_name);
    EXECUTE format('ALTER TABLE workforce.%I FORCE ROW LEVEL SECURITY', table_name);
    EXECUTE format('CREATE POLICY organization_isolation ON workforce.%I
      USING (organization_id = nullif(current_setting(''app.organization_id'', true), '''')::uuid)
      WITH CHECK (organization_id = nullif(current_setting(''app.organization_id'', true), '''')::uuid)', table_name);
  END LOOP;
END
$$;
GRANT SELECT, INSERT ON workforce.local_work_review_owners, workforce.cross_border_work_proposals, workforce.cross_border_work_review_tasks TO wyatt_app;
GRANT UPDATE (reviewer_principal_id, designated_at) ON workforce.local_work_review_owners TO wyatt_app;
