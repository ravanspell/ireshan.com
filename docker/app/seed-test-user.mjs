// Creates the local test user through GoTrue, so the admin login works on a
// fresh `docker compose up`. Runs after `prisma migrate deploy` in the app
// container's start command.
//
// Docker only, and deliberately not a Prisma migration: migrations also run
// against production, and every signed-in user is an admin (`@Authenticated()`
// checks only that someone is signed in), so a known password there would be
// a working login to the live site. The host check below enforces that.
//
// Idempotent: an existing user is left untouched.

const base = process.env.SUPABASE_URL;
const email = process.env.TEST_USER_EMAIL;
const password = process.env.TEST_USER_PASSWORD;

if (!base || !email || !password) {
  console.error('[seed] SUPABASE_URL, TEST_USER_EMAIL and TEST_USER_PASSWORD must be set');
  process.exit(1);
}

const LOCAL_HOSTS = ['api-gw', 'auth', 'localhost', '127.0.0.1'];
const host = new URL(base).hostname;
if (!LOCAL_HOSTS.includes(host)) {
  console.error(`[seed] Refusing to create a test user on non-local host "${host}"`);
  process.exit(1);
}

const res = await fetch(`${base}/auth/v1/signup`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email, password }),
});

if (res.ok) {
  console.log(`[seed] Created test user ${email}`);
} else {
  const body = await res.json().catch(() => ({}));
  if (body.error_code === 'user_already_exists') {
    console.log(`[seed] Test user ${email} already exists`);
  } else {
    console.error(`[seed] Could not create test user (HTTP ${res.status}):`, body);
    process.exit(1);
  }
}
