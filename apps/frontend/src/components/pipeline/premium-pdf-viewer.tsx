'use client';

import { useState } from 'react';
import { 
  FileText, 
  ExternalLink, 
  Download, 
  Maximize2, 
  Zap, 
  AlertCircle,
  Loader2,
  ChevronLeft,
  ChevronRight,
  Search
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface PremiumPdfViewerProps {
  url: string;
  title?: string;
}

export function PremiumPdfViewer({ url, title = 'CV Preview' }: PremiumPdfViewerProps) {
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  // Clean the URL for embedding
  const embedUrl = url ? `${url}#toolbar=0&navpanes=0&scrollbar=1` : '';

  return (
    <div className="flex flex-col h-full w-full bg-[#F7F9FB] dark:bg-black/40 rounded-[32px] overflow-hidden border border-[#1C1C1C]/5 dark:border-white/5 relative group">
      {/* Premium Header Bar */}
      <div className="absolute top-0 left-0 right-0 h-16 px-6 flex items-center justify-between bg-white/80 dark:bg-[#1C1C1C]/80 backdrop-blur-xl border-b border-[#1C1C1C]/5 dark:border-white/5 z-30 transition-all duration-300 group-hover:translate-y-0 -translate-y-2 opacity-0 group-hover:opacity-100">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-indigo-500/10 flex items-center justify-center">
            <FileText className="w-4 h-4 text-indigo-500" />
          </div>
          <span className="text-[10px] font-black uppercase tracking-[0.2em] text-[#1C1C1C]/60 dark:text-white/60">{title}</span>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => window.open(url, '_blank')}
            className="w-9 h-9 rounded-xl hover:bg-indigo-500/10 hover:text-indigo-500 transition-colors"
            title="Mở trong tab mới"
          >
            <Maximize2 className="w-4 h-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            asChild
            className="w-9 h-9 rounded-xl hover:bg-emerald-500/10 hover:text-emerald-500 transition-colors"
            title="Tải xuống"
          >
            <a href={url} download target="_blank" rel="noreferrer">
              <Download className="w-4 h-4" />
            </a>
          </Button>
        </div>
      </div>

      {/* Loading Overlay */}
      {isLoading && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#F7F9FB] dark:bg-[#121212]">
          <div className="relative">
            <div className="w-16 h-16 rounded-3xl border-2 border-indigo-500/20 animate-pulse" />
            <Loader2 className="absolute inset-0 w-16 h-16 text-indigo-500 animate-spin p-4" />
          </div>
          <p className="mt-6 text-[9px] font-black uppercase tracking-[0.4em] opacity-30 animate-pulse">Đang nạp dữ liệu hồ sơ</p>
        </div>
      )}

      {/* Error State */}
      {hasError || !url ? (
        <div className="flex-1 flex flex-col items-center justify-center p-12 text-center space-y-6">
          <div className="w-20 h-20 rounded-[32px] bg-red-500/10 flex items-center justify-center text-red-500">
            <AlertCircle className="w-10 h-10" />
          </div>
          <div className="space-y-2">
            <h3 className="text-sm font-black uppercase tracking-widest text-red-500">Không thể hiển thị CV</h3>
            <p className="text-xs opacity-50 font-bold max-w-[200px] leading-relaxed">
              Vui lòng kiểm tra lại tệp tin hoặc mở bằng nút bên dưới.
            </p>
          </div>
          <Button
            onClick={() => window.open(url, '_blank')}
            className="h-12 px-8 bg-red-500 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest gap-2 shadow-xl shadow-red-500/20"
          >
            <ExternalLink className="w-4 h-4" /> Mở trong tab mới
          </Button>
        </div>
      ) : (
        <object
          data={embedUrl}
          type="application/pdf"
          className="flex-1 w-full h-full rounded-[32px] bg-white dark:bg-[#282828] shadow-2xl"
          onLoad={() => setIsLoading(false)}
          onError={() => {
            setIsLoading(false);
            setHasError(true);
          }}
        >
          {/* Fallback for browsers that don't support objects */}
          <div className="flex-1 flex flex-col items-center justify-center p-12 text-center space-y-6">
             <div className="w-20 h-20 rounded-full bg-indigo-500/10 flex items-center justify-center mb-4">
                <FileText className="w-10 h-10 text-indigo-500" />
             </div>
             <p className="text-xs font-bold opacity-60">Trình duyệt của bạn không hỗ trợ xem PDF trực tiếp.</p>
             <Button
                onClick={() => window.open(url, '_blank')}
                className="bg-indigo-500 text-white rounded-xl h-12 px-8 font-black uppercase tracking-widest"
             >
                Nhấn để xem CV
             </Button>
          </div>
        </object>
      )}

      {/* Interactive Hint */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-20 px-6 py-2 bg-black/80 backdrop-blur-md rounded-full border border-white/10 text-[8px] font-black text-white/40 uppercase tracking-[0.3em] opacity-0 group-hover:opacity-100 transition-all duration-500 pointer-events-none">
        LIVE PREVIEW MODE
      </div>
    </div>
  );
}
