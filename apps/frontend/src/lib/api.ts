import axios from 'axios';

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'https://ats-backend-i65j.onrender.com',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Nếu token hết hạn hoặc không hợp lệ (BFF trả về 401)
    if (error.response?.status === 401) {
      // Xóa thông tin user cục bộ nếu cần
      if (typeof window !== 'undefined') {
        localStorage.removeItem('ats_user');
      }
    }
    return Promise.reject(error);
  }
);

export default api;
