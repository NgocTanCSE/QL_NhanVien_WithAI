'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/use-auth';
import { Loader2 } from 'lucide-react';

export default function DashboardRootPage() {
  const { isAdmin, isInterviewer, isHR } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (isAdmin) {
      router.replace('/dashboard/admin');
    } else if (isInterviewer) {
      router.replace('/dashboard/interviewer');
    } else if (isHR) {
      router.replace('/dashboard/hr');
    }
  }, [isAdmin, isInterviewer, isHR, router]);

  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center space-y-4">
      <Loader2 className="w-12 h-12 text-blue-500 animate-spin" />
      <p className="text-gray-500 font-medium animate-pulse">Đang chuẩn bị không gian làm việc của bạn...</p>
    </div>
  );
}
