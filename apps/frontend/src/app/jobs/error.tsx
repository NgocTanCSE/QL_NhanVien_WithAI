'use client';

import { useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { AlertTriangle, RefreshCcw, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

export default function JobsError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Jobs error:', error);
  }, [error]);

  return (
    <div className="min-h-screen bg-[#F7F9FB] flex flex-col items-center justify-center p-8">
      <div className="w-16 h-16 rounded-full bg-red-50 flex items-center justify-center mb-6">
        <AlertTriangle className="w-8 h-8 text-red-500" />
      </div>
      <h2 className="text-xl font-bold text-[#1C1C1C] mb-2">Co loi xay ra</h2>
      <p className="text-sm text-[#1C1C1C]/40 mb-6 text-center max-w-md">
        {error.message || 'Khong the tai danh sach viec lam. Vui long thu lai.'}
      </p>
      <div className="flex gap-3">
        <Link href="/jobs">
          <Button variant="outline" className="rounded-xl px-6 h-10 font-bold text-xs gap-2">
            <ArrowLeft className="w-4 h-4" /> Quay lai
          </Button>
        </Link>
        <Button
          onClick={reset}
          className="bg-[#1C1C1C] hover:bg-[#1C1C1C]/90 text-white rounded-xl px-6 h-10 font-bold text-xs uppercase tracking-widest gap-2"
        >
          <RefreshCcw className="w-4 h-4" /> Thu lai
        </Button>
      </div>
    </div>
  );
}
