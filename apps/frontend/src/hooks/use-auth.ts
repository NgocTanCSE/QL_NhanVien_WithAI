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
      }
    }
    setLoading(false);
  }, []);

  const logout = async () => {
    // Clear the HttpOnly cookie via the new BFF endpoint
    try {
      await api.post('/auth/logout');
    } catch (e) {
      console.error('Lỗi khi xóa cookie', e);
    }
    
    localStorage.removeItem('ats_user');
    setUser(null);
    window.location.href = '/login';
  };


  return {
    user,
    role: user?.role,
    isAdmin: user?.role === UserRole.ADMIN,
    isHR: user?.role === UserRole.HR,
    isInterviewer: user?.role === UserRole.INTERVIEWER,
    loading,
    logout
  };
}
