ALTER TABLE onboarding.contractor_onboardings
  ADD COLUMN id uuid;

UPDATE onboarding.contractor_onboardings
SET id = gen_random_uuid()
WHERE id IS NULL;

ALTER TABLE onboarding.contractor_onboardings
  ALTER COLUMN id SET NOT NULL;

ALTER TABLE onboarding.contractor_onboardings
  DROP CONSTRAINT contractor_onboardings_pkey,
  ADD CONSTRAINT contractor_onboardings_pkey PRIMARY KEY (organization_id, id);
