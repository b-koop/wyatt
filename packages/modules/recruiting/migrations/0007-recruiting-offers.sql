CREATE TABLE recruiting.candidate_applications (
  organization_id uuid NOT NULL,
  id uuid NOT NULL,
  vacancy_id uuid NOT NULL,
  candidate_principal_id uuid NOT NULL,
  verified_email text NOT NULL CHECK (verified_email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'),
  applied_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, id),
  UNIQUE (organization_id, vacancy_id, candidate_principal_id),
  FOREIGN KEY (organization_id, vacancy_id) REFERENCES recruiting.vacancies (organization_id, id)
);
CREATE TABLE recruiting.selection_decisions (
  organization_id uuid NOT NULL,
  id uuid NOT NULL,
  application_id uuid NOT NULL,
  decision text NOT NULL CHECK (decision IN ('selected', 'not_selected')),
  recorded_by_principal_id uuid NOT NULL,
  recorded_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, id),
  UNIQUE (organization_id, application_id),
  FOREIGN KEY (organization_id, application_id) REFERENCES recruiting.candidate_applications (organization_id, id)
);
CREATE TABLE recruiting.offer_terms (
  organization_id uuid NOT NULL,
  id uuid NOT NULL,
  selection_decision_id uuid NOT NULL,
  title text NOT NULL CHECK (length(btrim(title)) > 0),
  document text NOT NULL CHECK (length(btrim(document)) > 0),
  respond_by timestamptz NOT NULL,
  created_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, id),
  UNIQUE (organization_id, selection_decision_id),
  FOREIGN KEY (organization_id, selection_decision_id) REFERENCES recruiting.selection_decisions (organization_id, id)
);
CREATE TABLE recruiting.offers (
  organization_id uuid NOT NULL,
  id uuid NOT NULL,
  offer_terms_id uuid NOT NULL,
  token_hash text CHECK (token_hash IS NULL OR token_hash ~ '^[0-9a-f]{64}$'),
  status text NOT NULL DEFAULT 'pending_response' CHECK (status IN ('pending_response', 'accepted', 'declined', 'requests_changes')),
  responded_at timestamptz,
  sent_at timestamptz NOT NULL,
  PRIMARY KEY (organization_id, id),
  UNIQUE (organization_id, offer_terms_id),
  FOREIGN KEY (organization_id, offer_terms_id) REFERENCES recruiting.offer_terms (organization_id, id),
  CHECK ((status = 'pending_response' AND responded_at IS NULL AND token_hash IS NOT NULL) OR (status <> 'pending_response' AND responded_at IS NOT NULL AND token_hash IS NULL))
);
DO $$
DECLARE table_name text;
BEGIN
  FOREACH table_name IN ARRAY ARRAY['candidate_applications', 'selection_decisions', 'offer_terms', 'offers'] LOOP
    EXECUTE format('ALTER TABLE recruiting.%I ENABLE ROW LEVEL SECURITY', table_name);
    EXECUTE format('ALTER TABLE recruiting.%I FORCE ROW LEVEL SECURITY', table_name);
    EXECUTE format('CREATE POLICY %I ON recruiting.%I USING (organization_id = NULLIF(current_setting(''app.organization_id'', true), '''')::uuid) WITH CHECK (organization_id = NULLIF(current_setting(''app.organization_id'', true), '''')::uuid)', 'recruiting_' || table_name || '_tenant_scope', table_name);
  END LOOP;
END $$;
GRANT SELECT, INSERT ON recruiting.candidate_applications, recruiting.selection_decisions, recruiting.offer_terms TO wyatt_app;
GRANT SELECT, INSERT ON recruiting.offers TO wyatt_app;
GRANT UPDATE (status, responded_at) ON recruiting.offers TO wyatt_app;
CREATE FUNCTION recruiting.consume_offer_token(p_organization_id uuid, p_offer_id uuid, p_token_hash text, p_response text, p_at timestamptz)
RETURNS TABLE (status text, responded_at timestamptz, expired boolean)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, recruiting AS $$
DECLARE current_offer recruiting.offers%ROWTYPE;
DECLARE deadline timestamptz;
BEGIN
  IF NULLIF(current_setting('app.organization_id', true), '')::uuid IS DISTINCT FROM p_organization_id THEN RETURN; END IF;
  SELECT o.* INTO current_offer FROM recruiting.offers o
  WHERE o.organization_id = p_organization_id AND o.id = p_offer_id AND o.token_hash = p_token_hash FOR UPDATE;
  IF NOT FOUND THEN RETURN; END IF;
  SELECT t.respond_by INTO deadline FROM recruiting.offer_terms t
  WHERE t.organization_id = p_organization_id AND t.id = current_offer.offer_terms_id;
  IF current_offer.status <> 'pending_response' THEN RETURN; END IF;
  IF p_at >= deadline THEN RETURN QUERY SELECT current_offer.status, current_offer.responded_at, true; RETURN; END IF;
  UPDATE recruiting.offers o SET status = p_response, responded_at = p_at, token_hash = NULL
  WHERE o.organization_id = p_organization_id AND o.id = p_offer_id;
  RETURN QUERY SELECT p_response, p_at, false;
END $$;
REVOKE ALL ON FUNCTION recruiting.consume_offer_token(uuid, uuid, text, text, timestamptz) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION recruiting.consume_offer_token(uuid, uuid, text, text, timestamptz) TO wyatt_app;
