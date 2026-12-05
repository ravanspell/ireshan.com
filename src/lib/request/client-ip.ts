import 'server-only';

import { headers } from 'next/headers';

/**
 * Returns the client IP for rate-limiting purposes.
 *
 * On Vercel, `x-vercel-forwarded-for` is injected by the edge and cannot be
 * forged by the caller — it is used exclusively.
 *
 * On self-hosted Docker deployments, `x-real-ip` / `x-forwarded-for` are only
 * trusted when TRUST_PROXY=1 is set, which signals that a reverse proxy
 * (nginx, Caddy, Traefik …) is in front and strips client-supplied headers
 * before they reach this app. Without that opt-in, those headers are
 * attacker-controlled and must not be used for security decisions.
 *
 * When no IP can be verified, all requests share the 'unknown' bucket. The
 * per-email rate limit still provides meaningful protection in that case.
 */
export async function getClientIp(): Promise<string> {
  // Vercel edge sets this header; clients cannot forge it.
  if (process.env.VERCEL) {
    const h = await headers();
    return h.get('x-vercel-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';
  }

  // Self-hosted: only read forwarding headers when a trusted proxy is confirmed.
  if (process.env.TRUST_PROXY === '1') {
    const h = await headers();
    return (
      h.get('x-real-ip')?.trim() || h.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown'
    );
  }

  // No trusted proxy — headers are unverifiable. Fall back to a shared bucket;
  // the per-email limit still bounds brute-force attempts per account.
  return 'unknown';
}
