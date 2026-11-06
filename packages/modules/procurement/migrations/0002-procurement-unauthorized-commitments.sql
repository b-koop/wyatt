ALTER TABLE procurement.business_need_requests
  ADD COLUMN commitment_status text NOT NULL DEFAULT 'none'
  CHECK (commitment_status IN ('none', 'unauthorized_commitment'));
