import 'server-only';

import { headers } from 'next/headers';

/**
 * Client IP for rate-limiting. Source depends on deployment:
 * - Vercel: `x-vercel-forwarded-for` (edge-injected, unforgeable).
 * - Self-hosted + `TRUST_PROXY=1`: `x-real-ip` / `x-forwarded-for` trusted
 *   only when a reverse proxy strips client-supplied values first.
 * - Otherwise: `'unknown'` — per-email limit still protects individual accounts.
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
