import axios from 'axios';

// Helper to get cookie on client side
const getCookie = (name: string) => {
  if (typeof document === 'undefined') return null;
  const value = `; ${document.cookie}`;
  const parts = value.split(`; ${name}=`);
  if (parts.length === 2) return parts.pop()?.split(';').shift();
  return null;
};

const getBaseURL = () => {
  if (typeof window !== 'undefined') {
    // If we have an explicit API URL set in environment, use it
    if (process.env.NEXT_PUBLIC_API_URL) {
      return process.env.NEXT_PUBLIC_API_URL;
    }
    
    // Default to current origin for production environments (Render, etc.)
    // but keep localhost:4000 for local development if not specified
    if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
      return 'http://localhost:4000';
    }
    
    return window.location.origin;
  }
  return process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
};

const api = axios.create({
  baseURL: getBaseURL(),
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor: Attach token to headers
api.interceptors.request.use((config) => {
  // Try localStorage first (most reliable on SPAs), then Cookie
  const token = (typeof window !== 'undefined' ? (localStorage.getItem('ats_access_token') || getCookie('ats_access_token')) : null);
  
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      if (typeof window !== 'undefined') {
        // Clear everything on unauthorized
        localStorage.removeItem('ats_user');
        localStorage.removeItem('ats_access_token');
        
        // Multi-domain cookie clearing attempt
        const clearCookie = "ats_access_token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
        document.cookie = clearCookie;
        
        // Only redirect if not already on login page to avoid loops
        if (!window.location.pathname.includes('/login')) {
          // Add 'unauthorized' to allow middleware to break the loop
          window.location.href = '/login?unauthorized=1';
        }
      }
    }
    return Promise.reject(error);
  }
);

export default api;
