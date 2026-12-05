ALTER TABLE workflow.record_transfer_authorizations
  ADD COLUMN business_deadline timestamptz CHECK (business_deadline > authorized_at);

ALTER TABLE workflow.record_transfer_acknowledgements
  ADD COLUMN disposition text NOT NULL DEFAULT 'acknowledged'
    CHECK (disposition IN ('acknowledged', 'late_rejected'));
