export interface KeepConfig {
  apiUrl: string
  extensionToken: string
  userId: string
}

export const config: KeepConfig = {
  apiUrl: (import.meta.env.VITE_API_URL || 'http://localhost:3005').replace(/\/+$/, ''),
  extensionToken: (import.meta.env.VITE_EXTENSION_TOKEN || '').trim(),
  userId: (import.meta.env.VITE_USER_ID || 'bottlerekt').trim(),
}
