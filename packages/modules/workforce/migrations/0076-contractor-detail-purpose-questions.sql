ALTER TABLE workforce.contractor_detail_requests
  ADD COLUMN purpose_question_asked_at timestamptz,
  ADD CHECK (purpose_question_asked_at IS NULL OR (kind = 'detail' AND purpose_question_asked_at >= requested_at));

GRANT UPDATE (purpose_question_asked_at) ON workforce.contractor_detail_requests TO wyatt_app;
