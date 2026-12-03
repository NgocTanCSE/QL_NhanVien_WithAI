'use client';

import { useState, useEffect } from 'react';
import { UserRole } from '@repo/shared-types';
import api from '@/lib/api';

interface User {
  id: string;
  email: string;
  role: UserRole;
}

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Only 'ats_user' is in localStorage now. The real token is an HttpOnly cookie managed by the BFF.
    const storedUser = localStorage.getItem('ats_user');

    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch (e) {
        console.error('Failed to parse user from localStorage', e);
        localStorage.removeItem('ats_user');
      }
    }

    // Server là source of truth: đồng bộ user/role từ GET /auth/me (không để localStorage
    // quyết định role). Chỉ gọi khi CÓ phiên cached — tránh 401 ở trang công khai làm
    // interceptor đá ra /login?unauthorized=1.
    const syncFromServer = async () => {
      try {
        const res = await api.get('/auth/me');
        const serverUser: User = {
          id: res.data.id,
          email: res.data.email,
          role: res.data.role };
        setUser(serverUser);
        localStorage.setItem('ats_user', JSON.stringify(serverUser));
      } catch (err: any) {
        const status = err?.response?.status;
        if (status === 401 || status === 403) {
          // Token không còn hợp lệ → clear cache, không giữ role cũ từ localStorage
          localStorage.removeItem('ats_user');
          setUser(null);
        }
        // Lỗi mạng/khác → giữ user cache; 401/403 còn lại do interceptor xử lý redirect
      } finally {
        setLoading(false);
      }
    };

    if (storedUser && typeof window !== 'undefined') {
      syncFromServer();
    } else {
      setLoading(false);
    }
  }, []);

  const logout = async () => {
    // Clear everything manually
    if (typeof document !== 'undefined') {
      document.cookie = "ats_access_token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
    }
    
    localStorage.removeItem('ats_user');
    localStorage.removeItem('ats_access_token');
    setUser(null);
    window.location.href = '/login';
  };

  return {
    user,
    role: user?.role,
    isAdmin: user?.role === UserRole.ADMIN,
    isHR: user?.role === UserRole.HR,
    isInterviewer: user?.role === UserRole.INTERVIEWER,
    isEmployee: user?.role === UserRole.EMPLOYEE,
    loading,
    logout
  };
}
