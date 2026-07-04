'use client';

import { useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { AlertTriangle, RefreshCcw } from 'lucide-react';

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Dashboard error:', error);
  }, [error]);

  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center p-8">
      <div className="w-16 h-16 rounded-full bg-red-50 flex items-center justify-center mb-6">
        <AlertTriangle className="w-8 h-8 text-red-500" />
      </div>
      <h2 className="text-xl font-bold text-[#1C1C1C] mb-2">Co loi xay ra</h2>
      <p className="text-sm text-[#1C1C1C]/40 mb-6 text-center max-w-md">
        {error.message || 'Khong the tai du lieu dashboard. Vui long thu lai.'}
      </p>
      <Button
        onClick={reset}
        className="bg-[#1C1C1C] hover:bg-[#1C1C1C]/90 text-white rounded-xl px-6 h-10 font-bold text-xs uppercase tracking-widest gap-2"
      >
        <RefreshCcw className="w-4 h-4" /> Thu lai
      </Button>
    </div>
  );
}
