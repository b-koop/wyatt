CREATE TABLE procurement.receiving_safety_holds (
  organization_id uuid NOT NULL,
  order_reference text NOT NULL,
  hold_reference text NOT NULL CHECK (length(btrim(hold_reference)) > 0),
  hazard text NOT NULL CHECK (length(btrim(hazard)) > 0),
  procedure_reference text NOT NULL CHECK (length(btrim(procedure_reference)) > 0),
  reported_by text NOT NULL,
  reported_at timestamptz NOT NULL,
  clearance_reference text CHECK (length(btrim(clearance_reference)) > 0),
  cleared_by text,
  cleared_at timestamptz,
  PRIMARY KEY (organization_id, order_reference, hold_reference),
  FOREIGN KEY (organization_id, order_reference)
    REFERENCES procurement.purchase_orders_for_receiving(organization_id, order_reference) ON DELETE CASCADE,
  CHECK (num_nonnulls(clearance_reference, cleared_by, cleared_at) IN (0, 3))
);

CREATE INDEX procurement_open_receiving_safety_holds_idx
  ON procurement.receiving_safety_holds (organization_id, order_reference)
  WHERE cleared_at IS NULL;

ALTER TABLE procurement.receiving_safety_holds ENABLE ROW LEVEL SECURITY;
ALTER TABLE procurement.receiving_safety_holds FORCE ROW LEVEL SECURITY;
CREATE POLICY procurement_receiving_safety_hold_scope ON procurement.receiving_safety_holds
  USING (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid)
  WITH CHECK (organization_id = NULLIF(current_setting('app.organization_id', true), '')::uuid);

GRANT SELECT, INSERT ON procurement.receiving_safety_holds TO wyatt_app;
GRANT UPDATE (clearance_reference, cleared_by, cleared_at) ON procurement.receiving_safety_holds TO wyatt_app;
