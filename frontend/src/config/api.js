/**
 * Centralized API base URL for CineMatch.
 * Set VITE_API_URL in frontend/.env (e.g. http://localhost:8000) to point at a local backend.
 */
export const API_URL =
  import.meta.env.VITE_API_URL?.replace(/\/+$/, "") ||
  "https://cinematch-backend-4e25.onrender.com";
