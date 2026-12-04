/**
 * `fetch` for the server-side Supabase clients (`server.ts`, `proxy.ts`).
 *
 * In Docker the browser reaches Supabase at NEXT_PUBLIC_SUPABASE_URL
 * (`http://localhost:8000`), but inside the app container `localhost` is the
 * container itself. When SUPABASE_URL is set, requests to the public origin are
 * sent to that origin instead. Without it - production - this is plain `fetch`.
 *
 * The clients keep the public URL rather than taking SUPABASE_URL directly:
 * supabase-js names the auth cookie after the URL's host, so a client built on
 * `http://api-gw:8000` would set `sb-api-gw-auth-token`, a cookie the browser
 * client (which looks for `sb-localhost-auth-token`) never reads.
 */
export const serverFetch: typeof fetch = (input, init) => {
  const internal = process.env.SUPABASE_URL;
  if (!internal) return fetch(input, init);

  const publicOrigin = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL!).origin;
  const url = input instanceof Request ? input.url : input.toString();
  if (!url.startsWith(`${publicOrigin}/`)) return fetch(input, init);

  const target = new URL(internal).origin + url.slice(publicOrigin.length);
  return fetch(input instanceof Request ? new Request(target, input) : target, init);
};
