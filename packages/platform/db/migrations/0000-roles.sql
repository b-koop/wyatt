CREATE ROLE wyatt_owner LOGIN PASSWORD 'wyatt_owner_local' NOSUPERUSER NOBYPASSRLS;
CREATE ROLE wyatt_app LOGIN PASSWORD 'wyatt_app_local' NOSUPERUSER NOBYPASSRLS;
CREATE ROLE wyatt_worker LOGIN PASSWORD 'wyatt_worker_local' NOSUPERUSER NOBYPASSRLS;
GRANT wyatt_owner TO postgres;
GRANT CREATE ON DATABASE wyatt TO wyatt_owner;
GRANT CREATE ON SCHEMA public TO wyatt_owner;
