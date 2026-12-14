CREATE TABLE workforce.employee_concern_charge_holds (
  organization_id uuid NOT NULL,
  concern_id uuid NOT NULL,
  charge_reference text NOT NULL,
  relevance text NOT NULL,
  lawsuit_reference text,
  placed_by text NOT NULL,
  placed_at timestamptz NOT NULL,
  charge_disposition_reference text,
  lawsuit_disposition_reference text,
  PRIMARY KEY (organization_id, concern_id, charge_reference),
  FOREIGN KEY (organization_id, concern_id)
    REFERENCES workforce.employee_manager_concerns (organization_id, id) ON DELETE CASCADE,
  CHECK (lawsuit_disposition_reference IS NULL OR lawsuit_reference IS NOT NULL)
);

ALTER TABLE workforce.employee_concern_charge_holds OWNER TO wyatt_owner;
ALTER TABLE workforce.employee_concern_charge_holds ENABLE ROW LEVEL SECURITY;
ALTER TABLE workforce.employee_concern_charge_holds FORCE ROW LEVEL SECURITY;
CREATE POLICY organization_isolation ON workforce.employee_concern_charge_holds
  USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON workforce.employee_concern_charge_holds TO wyatt_app;
GRANT UPDATE (charge_disposition_reference, lawsuit_disposition_reference) ON workforce.employee_concern_charge_holds TO wyatt_app;

CREATE FUNCTION workforce.prevent_held_employee_concern_deletion() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog, workforce AS $$
DECLARE
  case_id uuid;
BEGIN
  IF TG_ARGV[0] = 'case' THEN
    case_id := OLD.id;
  ELSE
    case_id := OLD.concern_id;
  END IF;
  IF case_id IS NULL THEN
    RETURN OLD;
  END IF;

  -- Serialize deletion of dependent records with hold placement on the case row.
  IF TG_ARGV[0] <> 'case' THEN
    PERFORM id FROM workforce.employee_manager_concerns
    WHERE organization_id = OLD.organization_id AND id = case_id FOR UPDATE;
  END IF;
  IF EXISTS (
    SELECT 1 FROM workforce.employee_concern_charge_holds hold
    WHERE hold.organization_id = OLD.organization_id AND hold.concern_id = case_id
      AND (hold.charge_disposition_reference IS NULL
        OR (hold.lawsuit_reference IS NOT NULL AND hold.lawsuit_disposition_reference IS NULL))
  ) THEN
    RAISE EXCEPTION 'Employee concern is subject to a charge preservation hold'
      USING ERRCODE = '23514', CONSTRAINT = 'employee_concern_charge_hold';
  END IF;
  RETURN OLD;
END;
$$;

CREATE TRIGGER preserve_charged_case BEFORE DELETE ON workforce.employee_manager_concerns
  FOR EACH ROW EXECUTE FUNCTION workforce.prevent_held_employee_concern_deletion('case');
CREATE TRIGGER preserve_charged_case_evidence BEFORE DELETE ON workforce.employee_manager_concern_evidence
  FOR EACH ROW EXECUTE FUNCTION workforce.prevent_held_employee_concern_deletion('related');
CREATE TRIGGER preserve_charged_case_retaliation_reports BEFORE DELETE ON workforce.employee_retaliation_reports
  FOR EACH ROW EXECUTE FUNCTION workforce.prevent_held_employee_concern_deletion('related');
CREATE TRIGGER preserve_charged_case_conflicts BEFORE DELETE ON workforce.employee_concern_conflicts
  FOR EACH ROW EXECUTE FUNCTION workforce.prevent_held_employee_concern_deletion('related');
CREATE TRIGGER preserve_charged_case_assessments BEFORE DELETE ON workforce.employee_concern_assessments
  FOR EACH ROW EXECUTE FUNCTION workforce.prevent_held_employee_concern_deletion('related');
CREATE TRIGGER preserve_charged_case_safety_alerts BEFORE DELETE ON workforce.urgent_safety_alerts
  FOR EACH ROW EXECUTE FUNCTION workforce.prevent_held_employee_concern_deletion('related');
CREATE TRIGGER preserve_charged_case_investigation_updates BEFORE DELETE ON workforce.employee_concern_investigation_updates
  FOR EACH ROW EXECUTE FUNCTION workforce.prevent_held_employee_concern_deletion('related');
