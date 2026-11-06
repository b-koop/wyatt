ALTER TABLE timekeeping.published_shifts
  ADD COLUMN publication_id uuid,
  ADD COLUMN published_by_principal_id text,
  ADD COLUMN published_at timestamptz,
  ADD CONSTRAINT published_shifts_publication_evidence_complete CHECK (
    (publication_id IS NULL AND published_by_principal_id IS NULL AND published_at IS NULL)
    OR (publication_id IS NOT NULL AND published_by_principal_id IS NOT NULL AND length(btrim(published_by_principal_id)) > 0 AND published_at IS NOT NULL)
  );

CREATE INDEX published_shifts_publication ON timekeeping.published_shifts (organization_id, publication_id);

GRANT INSERT ON timekeeping.published_shifts TO wyatt_app;
