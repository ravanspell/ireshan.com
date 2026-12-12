-- Local admin login: test@example.com / password123 (`npm run db:fixtures`,
-- local databases only).
--
-- Writes Supabase Auth's tables, so it follows the GoTrue version pinned in
-- docker-compose.yml. Token columns must be '', not NULL, or GoTrue can't read
-- the user.

-- User: bcrypt password, confirmed email. Skipped if the email exists.
INSERT INTO auth.users (
  instance_id,
  id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  raw_app_meta_data,
  raw_user_meta_data,
  created_at,
  updated_at,
  confirmation_token,
  recovery_token,
  email_change_token_new,
  email_change
)
SELECT
  '00000000-0000-0000-0000-000000000000',
  gen_random_uuid(),
  'authenticated',
  'authenticated',
  'test@example.com',
  extensions.crypt('password123', extensions.gen_salt('bf')),
  now(),
  '{"provider": "email", "providers": ["email"]}',
  '{}',
  now(),
  now(),
  '',
  '',
  '',
  ''
WHERE NOT EXISTS (SELECT 1 FROM auth.users WHERE email = 'test@example.com');

-- Email identity, needed for password sign-in.
INSERT INTO auth.identities (
  id,
  user_id,
  provider_id,
  provider,
  identity_data,
  last_sign_in_at,
  created_at,
  updated_at
)
SELECT
  gen_random_uuid(),
  u.id,
  u.id::text,
  'email',
  jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true),
  now(),
  now(),
  now()
FROM auth.users u
WHERE u.email = 'test@example.com'
  AND NOT EXISTS (
    SELECT 1 FROM auth.identities i WHERE i.user_id = u.id AND i.provider = 'email'
  );

-- Admin role.
INSERT INTO user_roles (user_id, role_id)
SELECT u.id::text, r.id
FROM auth.users u
JOIN roles r ON r.name = 'admin'
WHERE u.email = 'test@example.com'
ON CONFLICT DO NOTHING;
