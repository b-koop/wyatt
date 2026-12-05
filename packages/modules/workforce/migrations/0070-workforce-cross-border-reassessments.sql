ALTER TABLE workforce.cross_border_work_proposals
  ADD COLUMN supersedes_id uuid,
  ADD COLUMN approval_reference text,
  ADD COLUMN approval_recorded_at timestamptz,
  ADD COLUMN approval_recorded_by text,
  ADD CONSTRAINT cross_border_work_predecessor
    FOREIGN KEY (organization_id, supersedes_id) REFERENCES workforce.cross_border_work_proposals (organization_id, id),
  ADD CONSTRAINT cross_border_work_one_successor UNIQUE (organization_id, supersedes_id),
  ADD CONSTRAINT cross_border_work_approval_evidence
    CHECK ((approval_recorded_at IS NULL) = (approval_reference IS NULL)
      AND (approval_recorded_at IS NULL) = (approval_recorded_by IS NULL)
      AND approval_recorded_at >= recorded_at);

GRANT UPDATE (approval_reference, approval_recorded_at, approval_recorded_by) ON workforce.cross_border_work_proposals TO wyatt_app;
