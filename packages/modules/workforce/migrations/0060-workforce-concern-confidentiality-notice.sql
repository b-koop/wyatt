ALTER TABLE workforce.employee_manager_concerns
  ADD COLUMN confidentiality_notice_message text,
  ADD COLUMN confidentiality_notice_sent_at timestamptz,
  ADD CONSTRAINT employee_manager_concern_notice_requires_route
    CHECK ((confidentiality_notice_sent_at IS NULL) = (confidentiality_notice_message IS NULL)
      AND (confidentiality_notice_sent_at IS NULL OR (routed_by IS NOT NULL AND confidentiality_notice_sent_at >= received_at)));

GRANT UPDATE (confidentiality_notice_sent_at, confidentiality_notice_message) ON workforce.employee_manager_concerns TO wyatt_app;
