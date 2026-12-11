# VibeForge v2

Feature-oriented migration of the existing Spotify application. Original UI and API URLs retained.

## Setup

Install Node.js compatible with Next.js 16 and pnpm. Run `pnpm install`, copy `.env.example` to `.env.local`, fill in your existing credentials, and register `http://127.0.0.1:3000/api/auth/callback/spotify` in Spotify. Run `pnpm dev` and open http://127.0.0.1:3000. Run `pnpm exec tsc --noEmit` and `pnpm build` to validate.

## Structure

- `src/app`: Next.js routing, layouts, and thin API entrypoints.
- `src/features`: domain-specific components, hooks and utilities.
- `src/server`: authentication, Spotify client, AI configuration and API implementations.
- `src/shared`: reusable UI, layouts, hooks, types and utilities.

AI models can be changed through `.env.local` without editing route files. The existing AI request logic is retained. Before deploying, review Spotify developer terms: Spotify content may not be ingested into AI models. Existing playlist analysis, vibe maps and track-based AI prompts need a policy review and potentially redesign around independently sourced or user-entered information. No credentials, dependencies, caches or Git history are included. Live Spotify and Groq functionality requires local testing.
