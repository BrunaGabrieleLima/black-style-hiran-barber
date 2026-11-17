# Standalone architecture
- Use TanStack Start file-based routing and Nitro's Vercel preset; this preserves SSR and deep-link routing.
- All current data operations use the standalone publishable client and database RLS; never put privileged keys in browser configuration.
- Google OAuth uses the destination project's provider configuration rather than an editor login broker.
