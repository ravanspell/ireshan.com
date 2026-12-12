-- Built-in roles, applied on every deploy after 10_permissions.sql
-- (`npm run db:reference`). Deleted ones come back; runtime-created roles are
-- never touched. See "Database changes" in README.md.

-- admin (enforced): holds every permission, including newly added ones.
INSERT INTO roles (id, name, description, updated_at)
VALUES (gen_random_uuid()::text, 'admin', 'Full access. Holds every permission.', CURRENT_TIMESTAMP)
ON CONFLICT (name) DO UPDATE
  SET description = EXCLUDED.description, updated_at = CURRENT_TIMESTAMP
  WHERE roles.description IS DISTINCT FROM EXCLUDED.description;

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
CROSS JOIN permissions p
WHERE r.name = 'admin'
ON CONFLICT DO NOTHING;

-- editor (default): gets these grants only when first created. Editing the
-- list doesn't change existing databases; use a migration for that.
WITH created AS (
  INSERT INTO roles (id, name, description, updated_at)
  VALUES (
    gen_random_uuid()::text,
    'editor',
    'Writes and edits posts, but cannot publish, unpublish or delete them.',
    CURRENT_TIMESTAMP
  )
  ON CONFLICT (name) DO NOTHING
  RETURNING id
)
INSERT INTO role_permissions (role_id, permission_id)
SELECT created.id, p.id
FROM created
JOIN permissions p ON p.key IN (
  'post:read',
  'post:write',
  'tag:read',
  'tag:write',
  'media:upload',
  'ai:generate'
);
