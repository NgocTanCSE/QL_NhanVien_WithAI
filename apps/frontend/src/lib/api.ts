import axios from 'axios';

export const getBaseURL = () => {
  if (typeof window !== 'undefined') {
    if (process.env.NEXT_PUBLIC_API_URL) {
      return process.env.NEXT_PUBLIC_API_URL.replace(/\/$/, '');
    }
    return window.location.origin;
  }
  return (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001').replace(/\/$/, '');
};

const api = axios.create({
  baseURL: getBaseURL(),
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json' } });

api.interceptors.request.use((config) => {
  // Gửi kèm CSRF token (cookie XSRF-TOKEN do backend set) cho mọi request.
  if (typeof document !== 'undefined') {
    const match = document.cookie.match(/(?:^|;\s*)XSRF-TOKEN=([^;]*)/);
    if (match) {
      config.headers['x-xsrf-token'] = decodeURIComponent(match[1]);
    }
  }
  return config;
});

api.interceptors.response.use(
  (response) => {
    const body = response.data;
    if (body && typeof body === 'object' && 'success' in body && 'data' in body) {
      response.data = body.data;
    }
    return response;
  },
  (error) => {
    if (error.response?.status === 401) {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('ats_user');
        if (!window.location.pathname.includes('/login')) {
          window.location.href = '/login?unauthorized=1';
        }
      }
    }
    return Promise.reject(error);
  }
);

export default api;
