CREATE EXTENSION IF NOT EXISTS pgcrypto;
DO $$ BEGIN
  IF (SELECT count(*) FROM pg_roles WHERE rolname = ANY(ARRAY['wyatt_owner','wyatt_app','wyatt_worker','wyatt_auth'])) <> 4 THEN
    RAISE EXCEPTION 'wyatt_owner, wyatt_app, wyatt_worker, and wyatt_auth roles must be provisioned before migration';
  END IF;
END $$;
CREATE SCHEMA IF NOT EXISTS platform;
REVOKE ALL ON SCHEMA platform FROM PUBLIC;
GRANT USAGE ON SCHEMA platform TO wyatt_app, wyatt_worker;
CREATE TABLE IF NOT EXISTS platform.outbox (
  organization_id uuid NOT NULL, id uuid NOT NULL DEFAULT gen_random_uuid(), aggregate_id uuid NOT NULL,
  event_id uuid NOT NULL, event_type text NOT NULL, payload jsonb NOT NULL, occurred_at timestamptz NOT NULL,
  attempts integer NOT NULL DEFAULT 0, available_at timestamptz NOT NULL DEFAULT now(), claimed_at timestamptz,
  completed_at timestamptz, dead_lettered_at timestamptz, PRIMARY KEY (organization_id,id), UNIQUE (organization_id,event_id)
);
CREATE TABLE IF NOT EXISTS platform.inbox (
  organization_id uuid NOT NULL, handler text NOT NULL, event_id uuid NOT NULL, processed_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id,handler,event_id)
);
CREATE TABLE IF NOT EXISTS platform.jobs (
  organization_id uuid NOT NULL, id uuid NOT NULL DEFAULT gen_random_uuid(), name text NOT NULL, payload jsonb NOT NULL,
  available_at timestamptz NOT NULL, attempts integer NOT NULL DEFAULT 0, claimed_at timestamptz,
  completed_at timestamptz, dead_lettered_at timestamptz, PRIMARY KEY (organization_id,id)
);
CREATE TABLE IF NOT EXISTS platform.deliveries (
  organization_id uuid NOT NULL, id uuid NOT NULL DEFAULT gen_random_uuid(), event_id uuid NOT NULL, target text NOT NULL,
  payload jsonb NOT NULL, available_at timestamptz NOT NULL, attempts integer NOT NULL DEFAULT 0, claimed_at timestamptz,
  completed_at timestamptz, dead_lettered_at timestamptz, PRIMARY KEY (organization_id,id)
);
DO $$ DECLARE t text; BEGIN
  FOREACH t IN ARRAY ARRAY['outbox','inbox','jobs','deliveries'] LOOP
    EXECUTE format('ALTER TABLE platform.%I OWNER TO wyatt_owner',t);
    EXECUTE format('ALTER TABLE platform.%I ENABLE ROW LEVEL SECURITY',t);
    EXECUTE format('ALTER TABLE platform.%I FORCE ROW LEVEL SECURITY',t);
    EXECUTE format('CREATE POLICY organization_isolation ON platform.%I USING (organization_id = nullif(current_setting(''app.organization_id'', true), '''')::uuid) WITH CHECK (organization_id = nullif(current_setting(''app.organization_id'', true), '''')::uuid)',t);
  END LOOP;
END $$;
CREATE POLICY worker_claim ON platform.outbox FOR SELECT TO wyatt_worker USING (true);
CREATE POLICY worker_update ON platform.outbox FOR UPDATE TO wyatt_worker USING (true) WITH CHECK (true);
CREATE POLICY worker_jobs_claim ON platform.jobs FOR SELECT TO wyatt_worker USING (true);
CREATE POLICY worker_jobs_update ON platform.jobs FOR UPDATE TO wyatt_worker USING (true) WITH CHECK (true);
CREATE POLICY worker_deliveries_claim ON platform.deliveries FOR SELECT TO wyatt_worker USING (true);
CREATE POLICY worker_deliveries_update ON platform.deliveries FOR UPDATE TO wyatt_worker USING (true) WITH CHECK (true);
GRANT SELECT, INSERT, UPDATE, DELETE ON platform.outbox, platform.inbox, platform.jobs, platform.deliveries TO wyatt_app;
GRANT SELECT ON platform.outbox, platform.jobs, platform.deliveries TO wyatt_worker;
GRANT UPDATE (claimed_at) ON platform.outbox, platform.jobs, platform.deliveries TO wyatt_worker;
