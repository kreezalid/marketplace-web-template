import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // `next dev` would otherwise write an AGENTS.md into the project on every start.
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
  // The Dockerfile asks for a standalone server. Left off otherwise: `next start` does
  // not serve a standalone build.
  ...(process.env.NEXT_OUTPUT === 'standalone' ? { output: 'standalone' as const } : {}),
  poweredByHeader: false,
};

export default nextConfig;
