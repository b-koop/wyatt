ALTER TABLE recruiting.accommodation_requests
  ADD COLUMN response_message text,
  ADD COLUMN response_coordinator_principal_id uuid,
  ADD COLUMN response_responded_at timestamptz,
  ADD CONSTRAINT recruiting_accommodation_requests_response_complete
    CHECK (
      (response_message IS NULL AND response_coordinator_principal_id IS NULL AND response_responded_at IS NULL)
      OR
      (response_message IS NOT NULL AND length(btrim(response_message)) > 0
        AND response_coordinator_principal_id IS NOT NULL AND response_responded_at IS NOT NULL)
    );

GRANT UPDATE (response_message, response_coordinator_principal_id, response_responded_at)
  ON recruiting.accommodation_requests TO wyatt_app;
