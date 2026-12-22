\set ON_ERROR_STOP on

\getenv role_name DEBEZIUM_POSTGRES_USER
\getenv role_password DEBEZIUM_POSTGRES_PASSWORD
\getenv db_name PGDATABASE

SELECT EXISTS (
	SELECT 1 
	FROM pg_roles
	WHERE rolname= :'role_name'
) AS role_exists
\gset

\if :role_exists
	\echo 'Role already exists'
\else
	CREATE ROLE :"role_name";
\endif

ALTER ROLE :"role_name" WITH
	LOGIN
	REPLICATION
	NOSUPERUSER
	NOCREATEDB
	NOCREATEROLE
	PASSWORD :'role_password';

GRANT CONNECT ON DATABASE :"db_name" TO :"role_name";

GRANT USAGE ON SCHEMA public TO :"role_name";

GRANT SELECT ON TABLE public.outbox_message TO :"role_name";