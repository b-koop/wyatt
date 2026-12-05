ALTER TABLE workforce.contractor_detail_requests
  ADD COLUMN kind text NOT NULL DEFAULT 'detail' CHECK (kind IN ('detail', 'evidence')),
  ADD COLUMN review_outcome text CHECK (review_outcome IN ('complete', 'needs_correction')),
  ADD COLUMN review_reason text,
  ADD COLUMN reviewed_at timestamptz,
  ADD CHECK (
    (reviewed_at IS NULL AND review_outcome IS NULL AND review_reason IS NULL)
    OR (kind = 'evidence' AND reviewed_at IS NOT NULL AND submitted_at IS NOT NULL
      AND reviewed_at >= submitted_at AND review_outcome IS NOT NULL
      AND (review_outcome <> 'needs_correction' OR review_reason IS NOT NULL))
  );

GRANT UPDATE (review_outcome, review_reason, reviewed_at) ON workforce.contractor_detail_requests TO wyatt_app;
