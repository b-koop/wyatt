CREATE TABLE recruiting.legal_holds (
  organization_id uuid NOT NULL,
  id uuid NOT NULL,
  claim_id uuid NOT NULL,
  record_type text NOT NULL CHECK (record_type IN (
    'requisition', 'vacancy', 'shortlist_decision', 'assessment_decision', 'accommodation_request',
    'accommodation_assignment', 'candidate_application', 'selection_decision', 'offer_terms', 'offer'
  )),
  record_id uuid NOT NULL,
  created_by_principal_id text NOT NULL CHECK (length(btrim(created_by_principal_id)) > 0),
  created_at timestamptz NOT NULL,
  released_by_principal_id text CHECK (released_by_principal_id IS NULL OR length(btrim(released_by_principal_id)) > 0),
  released_at timestamptz,
  PRIMARY KEY (organization_id, id),
  CHECK ((released_at IS NULL AND released_by_principal_id IS NULL) OR (released_at IS NOT NULL AND released_by_principal_id IS NOT NULL))
);

CREATE UNIQUE INDEX recruiting_legal_holds_active_claim_record_idx
  ON recruiting.legal_holds (organization_id, claim_id, record_type, record_id)
  WHERE released_at IS NULL;
CREATE INDEX recruiting_legal_holds_active_record_idx
  ON recruiting.legal_holds (organization_id, record_type, record_id)
  WHERE released_at IS NULL;

ALTER TABLE recruiting.legal_holds ENABLE ROW LEVEL SECURITY;
ALTER TABLE recruiting.legal_holds FORCE ROW LEVEL SECURITY;
CREATE POLICY recruiting_legal_holds_tenant_scope ON recruiting.legal_holds
  USING (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid);
GRANT SELECT, INSERT ON recruiting.legal_holds TO wyatt_app;
GRANT UPDATE (released_by_principal_id, released_at) ON recruiting.legal_holds TO wyatt_app;

CREATE FUNCTION recruiting.prevent_held_record_delete()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, recruiting
AS $$
DECLARE
  v_hold_id uuid;
  v_record_id uuid;
BEGIN
  v_record_id := (to_jsonb(OLD) ->> TG_ARGV[1])::uuid;
  SELECT h.id INTO v_hold_id
  FROM recruiting.legal_holds h
  WHERE h.organization_id = OLD.organization_id
    AND h.record_type = TG_ARGV[0]
    AND h.record_id = v_record_id
    AND h.released_at IS NULL
  FOR UPDATE;
  IF FOUND THEN
    RAISE EXCEPTION 'Recruiting record is protected by active legal hold'
      USING ERRCODE = 'P0001';
  END IF;
  RETURN OLD;
END;
$$;
REVOKE ALL ON FUNCTION recruiting.prevent_held_record_delete() FROM PUBLIC;

DO $$
DECLARE
  record_table text;
  record_type text;
  record_id_column text;
BEGIN
  FOR record_table, record_type, record_id_column IN
    SELECT * FROM (VALUES
      ('requisitions', 'requisition', 'id'),
      ('vacancies', 'vacancy', 'id'),
      ('shortlist_decisions', 'shortlist_decision', 'id'),
      ('assessment_decisions', 'assessment_decision', 'id'),
      ('accommodation_requests', 'accommodation_request', 'id'),
      ('accommodation_assignments', 'accommodation_assignment', 'application_id'),
      ('candidate_applications', 'candidate_application', 'id'),
      ('selection_decisions', 'selection_decision', 'id'),
      ('offer_terms', 'offer_terms', 'id'),
      ('offers', 'offer', 'id')
    ) AS records(table_name, record_type, record_id_column)
  LOOP
    EXECUTE format(
      'CREATE TRIGGER %I BEFORE DELETE ON recruiting.%I FOR EACH ROW EXECUTE FUNCTION recruiting.prevent_held_record_delete(%L, %L)',
      'recruiting_' || record_table || '_legal_hold', record_table, record_type, record_id_column
    );
  END LOOP;
END;
$$;

CREATE FUNCTION recruiting.purge_record(p_organization_id uuid, p_record_type text, p_record_id uuid)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, recruiting
AS $$
DECLARE
  record_table text;
  record_id_column text;
  locked_id uuid;
  active_hold_id uuid;
  deleted_count integer;
  locked_count integer;
BEGIN
  IF NULLIF(current_setting('app.organization_id', true), '')::uuid IS DISTINCT FROM p_organization_id THEN
    RAISE EXCEPTION 'Recruiting retention purge organization scope mismatch' USING ERRCODE = '42501';
  END IF;
  IF current_setting('app.recruiting_retention_worker', true) IS DISTINCT FROM 'enabled' THEN
    RAISE EXCEPTION 'Recruiting retention purge is restricted to the retention worker' USING ERRCODE = '42501';
  END IF;

  CASE p_record_type
    WHEN 'requisition' THEN record_table := 'requisitions'; record_id_column := 'id';
    WHEN 'vacancy' THEN record_table := 'vacancies'; record_id_column := 'id';
    WHEN 'shortlist_decision' THEN record_table := 'shortlist_decisions'; record_id_column := 'id';
    WHEN 'assessment_decision' THEN record_table := 'assessment_decisions'; record_id_column := 'id';
    WHEN 'accommodation_request' THEN record_table := 'accommodation_requests'; record_id_column := 'id';
    WHEN 'accommodation_assignment' THEN record_table := 'accommodation_assignments'; record_id_column := 'application_id';
    WHEN 'candidate_application' THEN record_table := 'candidate_applications'; record_id_column := 'id';
    WHEN 'selection_decision' THEN record_table := 'selection_decisions'; record_id_column := 'id';
    WHEN 'offer_terms' THEN record_table := 'offer_terms'; record_id_column := 'id';
    WHEN 'offer' THEN record_table := 'offers'; record_id_column := 'id';
    ELSE RAISE EXCEPTION 'Unsupported recruiting record type' USING ERRCODE = '22023';
  END CASE;

  EXECUTE format(
    'SELECT %I FROM recruiting.%I WHERE organization_id = $1 AND %I = $2 FOR UPDATE',
    record_id_column, record_table, record_id_column
  ) INTO locked_id USING p_organization_id, p_record_id;
  GET DIAGNOSTICS locked_count = ROW_COUNT;
  IF locked_count = 0 THEN RETURN 'not_found'; END IF;

  SELECT h.id INTO active_hold_id
  FROM recruiting.legal_holds h
  WHERE h.organization_id = p_organization_id
    AND h.record_type = p_record_type
    AND h.record_id = p_record_id
    AND h.released_at IS NULL
  FOR UPDATE;
  IF FOUND THEN RETURN 'preserved'; END IF;

  EXECUTE format(
    'DELETE FROM recruiting.%I WHERE organization_id = $1 AND %I = $2',
    record_table, record_id_column
  ) USING p_organization_id, p_record_id;
  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  IF deleted_count = 0 THEN RETURN 'not_found'; END IF;
  RETURN 'purged';
END;
$$;
REVOKE ALL ON FUNCTION recruiting.purge_record(uuid, text, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION recruiting.purge_record(uuid, text, uuid) TO wyatt_app;
