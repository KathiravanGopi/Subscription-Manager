// Override per-environment with VITE_API_URL (e.g. in Netlify env or a local .env file).
// Default: production backend on Vercel (project: subscription-manager-api).
export const api_url =
  import.meta.env.VITE_API_URL || 'https://subscription-manager-api-gilt.vercel.app'
