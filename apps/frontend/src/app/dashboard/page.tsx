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
    <div className="min-h-[60vh] flex flex-col items-center justify-center space-y-6">
      <div className="relative">
           <p className="text-sm text-[#1C1C1C]/40 mt-1">Dành cho tin tuyển dụng: <span className="font-bold text-[#1C1C1C]">Senior Frontend Engineer (React/Next.js)</span></p>
      </div>
      <div className="text-center space-y-2">
        <p className="text-gray-500 font-medium animate-pulse">Đang chuẩn bị không gian làm việc của bạn...</p>
        <button 
          onClick={() => {
            document.cookie = "ats_access_token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
            localStorage.clear();
            window.location.href = '/login';
          }}
          className="text-[10px] font-bold uppercase tracking-widest text-red-500 hover:text-red-600 transition-colors block mx-auto mt-4"
        >
          Bạn bị kẹt? Nhấn để đăng xuất
        </button>
      </div>
    </div>
  );
}
