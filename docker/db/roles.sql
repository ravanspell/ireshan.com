-- Sets the password for the GoTrue auth role.
-- supabase/postgres creates supabase_auth_admin automatically; this aligns
-- its password with POSTGRES_PASSWORD so GoTrue's DATABASE_URL works.
\set pgpass `echo "$POSTGRES_PASSWORD"`

ALTER USER supabase_auth_admin WITH PASSWORD :'pgpass';
