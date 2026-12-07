const isLocalhost =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' ||
    window.location.hostname === '127.0.0.1');

const DEFAULT_API_URL = isLocalhost
  ? 'http://localhost:5000'
  : 'https://lead-management-dashboard-tan.vercel.app';

export const API_BASE_URL = (
  import.meta.env.VITE_API_URL || DEFAULT_API_URL
).replace(/\/$/, '');
