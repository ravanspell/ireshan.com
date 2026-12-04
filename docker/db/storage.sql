-- Minimal storage schema stub for local dev without the Supabase Storage microservice.
-- Creates the tables that Prisma migrations reference so `migrate deploy` can run.
-- File uploads will not work without the full storage microservice.

CREATE TABLE IF NOT EXISTS storage.buckets (
    id                 text        NOT NULL PRIMARY KEY,
    name               text        NOT NULL,
    owner              uuid,
    created_at         timestamptz DEFAULT now(),
    updated_at         timestamptz DEFAULT now(),
    public             boolean     DEFAULT false,
    avif_autodetection boolean     DEFAULT false,
    file_size_limit    bigint,
    allowed_mime_types text[],
    owner_id           text
);

CREATE TABLE IF NOT EXISTS storage.objects (
    id               uuid        NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    bucket_id        text        REFERENCES storage.buckets(id),
    name             text,
    owner            uuid,
    created_at       timestamptz DEFAULT now(),
    updated_at       timestamptz DEFAULT now(),
    last_accessed_at timestamptz DEFAULT now(),
    metadata         jsonb,
    path_tokens      text[]      GENERATED ALWAYS AS (string_to_array(name, '/')) STORED,
    version          text,
    owner_id         text,
    user_metadata    jsonb
);

ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;
ALTER TABLE storage.buckets ENABLE ROW LEVEL SECURITY;
