// Override per-environment with VITE_API_URL (e.g. in a local .env file).
export const api_url =
  import.meta.env.VITE_API_URL || 'https://subscription-manager-qbip.onrender.com'
