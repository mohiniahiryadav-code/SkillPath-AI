/**
 * Centralized API base URL for SkillPath AI frontend.
 * Reads VITE_API_URL in production builds (Vercel / Netlify / Docker / Render)
 * and defaults to local Express backend in development.
 */
export const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/+$/, '');

export default API_URL;
