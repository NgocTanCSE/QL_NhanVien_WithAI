'use client';

import { useState, useEffect } from 'react';
import { UserRole } from '@repo/shared-types';

interface User {
  id: string;
  email: string;
  role: UserRole;
}

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const storedUser = localStorage.getItem('ats_user');
    const token = localStorage.getItem('ats_token');

    if (storedUser && token) {
      try {
        setUser(JSON.parse(storedUser));
      } catch (e) {
        console.error('Failed to parse user from localStorage', e);
      }
    }
    setLoading(false);
  }, []);

  const logout = () => {
    localStorage.removeItem('ats_token');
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
