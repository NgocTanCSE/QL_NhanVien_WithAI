'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function PayrollAdminPage() {
  const router = useRouter();
  
  useEffect(() => {
    router.replace('/dashboard/hr/payslips');
  }, [router]);

  return (
    <div className="flex items-center justify-center h-64">
      <p className="text-sm text-[#1C1C1C]/40">Dang chuyen huong...</p>
    </div>
  );
}
