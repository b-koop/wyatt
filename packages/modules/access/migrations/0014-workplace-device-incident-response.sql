ALTER TABLE access.workplace_devices ADD COLUMN support_owner_principal_id text;
ALTER TABLE access.workplace_device_incidents ADD COLUMN exposed_information_categories text[];
ALTER TABLE access.workplace_device_incidents ADD CHECK (
  exposed_information_categories IS NULL OR assessed_at IS NOT NULL
);
GRANT UPDATE (exposed_information_categories) ON access.workplace_device_incidents TO wyatt_app;
