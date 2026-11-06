CREATE OR REPLACE FUNCTION recruiting.lock_record_for_legal_hold(p_organization_id uuid, p_record_type text, p_record_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, recruiting
AS $$
DECLARE
  record_table text;
  record_id_column text;
  locked_id uuid;
  matched_count integer;
BEGIN
  IF NULLIF(current_setting('app.organization_id', true), '')::uuid IS DISTINCT FROM p_organization_id THEN
    RAISE EXCEPTION 'Recruiting legal-hold organization scope mismatch' USING ERRCODE = '42501';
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
  GET DIAGNOSTICS matched_count = ROW_COUNT;
  RETURN matched_count > 0;
END;
$$;
REVOKE ALL ON FUNCTION recruiting.lock_record_for_legal_hold(uuid, text, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION recruiting.lock_record_for_legal_hold(uuid, text, uuid) TO wyatt_app;

CREATE OR REPLACE FUNCTION recruiting.purge_record(p_organization_id uuid, p_record_type text, p_record_id uuid)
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
  locked_count integer;
  deleted_count integer;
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
