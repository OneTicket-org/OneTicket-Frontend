export const demoMode = import.meta.env.VITE_DEMO_MODE !== 'false'
export const apiBase = (import.meta.env.VITE_API_BASE_URL || '/api/v1').replace(/\/$/, '')

