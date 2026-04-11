import axios from 'axios';

// Helper to get cookie on client side
const getCookie = (name: string) => {
  if (typeof document === 'undefined') return null;
  const value = `; ${document.cookie}`;
  const parts = value.split(`; ${name}=`);
  if (parts.length === 2) return parts.pop()?.split(';').shift();
  return null;
};

export const getBaseURL = () => {
  if (typeof window !== 'undefined') {
    // 1. Ưu tiên biến môi trường chính thức
    if (process.env.NEXT_PUBLIC_API_URL) {
      return process.env.NEXT_PUBLIC_API_URL.replace(/\/$/, '');
    }
    
    // 2. Local development
    const hostname = window.location.hostname;
    if (hostname === 'localhost' || hostname === '127.0.0.1') {
      return 'http://localhost:4000';
    }
    
    // 3. Dự phòng cho production (Dùng cùng domain với frontend)
    return window.location.origin;
  }
  return (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000').replace(/\/$/, '');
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
