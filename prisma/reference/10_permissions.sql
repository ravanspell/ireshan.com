-- Permission catalog, applied on every deploy (`npm run db:reference`).
--
-- Enforced: keys and descriptions here win. Keys must match PERMISSIONS in
-- src/lib/constants/permissions.ts. Add a key here; rename or remove one with a migration.

INSERT INTO permissions (id, key, description) VALUES
  (gen_random_uuid()::text, 'post:read',    'Read any post, drafts included. Published posts are public.'),
  (gen_random_uuid()::text, 'post:write',   'Create posts and edit their content.'),
  (gen_random_uuid()::text, 'post:publish', 'Change whether a post is live: publish or unpublish.'),
  (gen_random_uuid()::text, 'post:delete',  'Permanently delete posts.'),
  (gen_random_uuid()::text, 'tag:read',     'List tags.'),
  (gen_random_uuid()::text, 'tag:write',    'Create and rename tags.'),
  (gen_random_uuid()::text, 'tag:delete',   'Delete tags.'),
  (gen_random_uuid()::text, 'media:upload', 'Upload images for posts.'),
  (gen_random_uuid()::text, 'ai:generate',  'Use the AI writing assistant.'),
  (gen_random_uuid()::text, 'user:read',    'See users, their email addresses, and the roles and permissions they hold.'),
  (gen_random_uuid()::text, 'role:read',    'See roles and the permissions they grant.'),
  (gen_random_uuid()::text, 'role:write',   'Create custom roles and choose their permissions, granting only permissions they hold themselves.'),
  (gen_random_uuid()::text, 'role:delete',  'Delete custom roles. Users who held one lose what it gave them.')
ON CONFLICT (key) DO UPDATE
  SET description = EXCLUDED.description
  WHERE permissions.description IS DISTINCT FROM EXCLUDED.description;
