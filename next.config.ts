import type { NextConfig } from 'next';
import path from 'path';

const nextConfig: NextConfig = {
  // Opt-in standalone output for self-hosted Docker deployments - bundles a
  // minimal server.js so the image doesn't need node_modules at runtime.
  ...(process.env.NEXT_OUTPUT === 'standalone' && { output: 'standalone' }),
  turbopack: {
    root: path.join(__dirname),
  },
};

export default nextConfig;
