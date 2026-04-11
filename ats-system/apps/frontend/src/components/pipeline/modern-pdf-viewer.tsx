'use client';

import { useState, useEffect, useRef } from 'react';
import { 
  FileText, 
  Download, 
  Maximize2, 
  Loader2,
  ChevronLeft,
  ChevronRight,
  Plus,
  Minus,
  RotateCw,
  AlertCircle
} from 'lucide-react';
import { Button } from '@/components/ui/button';

// Load PDF.js from CDN
const PDFJS_VERSION = '3.11.174';
const PDFJS_URL = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${PDFJS_VERSION}/pdf.min.js`;
const PDFJS_WORKER_URL = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${PDFJS_VERSION}/pdf.worker.min.js`;

interface ModernPdfViewerProps {
  url: string;
  title?: string;
}

export function ModernPdfViewer({ url, title = 'Hồ sơ ứng viên' }: ModernPdfViewerProps) {
  const [numPages, setNumPages] = useState<number>(0);
  const [pageNumber, setPageNumber] = useState(1);
  const [scale, setScale] = useState(1.1);
  const [rotation, setRotation] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pdfRef = useRef<any>(null);
  const isInitialRender = useRef(true);

  useEffect(() => {
    let isMounted = true;

    const loadPdfJs = async () => {
      if (typeof window === 'undefined') return;

      try {
        if (!(window as any).pdfjsLib) {
          const script = document.createElement('script');
          script.src = PDFJS_URL;
          script.async = true;
          document.head.appendChild(script);

          await new Promise((resolve, reject) => {
            script.onload = resolve;
            script.onerror = reject;
          });
        }

        const pdfjsLib = (window as any).pdfjsLib;
        pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER_URL;

        if (!url) {
          setIsLoading(false);
          return;
        }

        setIsLoading(true);
        const loadingTask = pdfjsLib.getDocument(url);
        const pdf = await loadingTask.promise;
        
        if (isMounted) {
          pdfRef.current = pdf;
          setNumPages(pdf.numPages);
          setIsLoading(false);
          renderPage(1, scale, rotation);
        }
      } catch (err: any) {
        console.error('Lỗi nạp PDF:', err);
        if (isMounted) {
          setError(err.message || 'Không thể nạp tệp hồ sơ');
          setIsLoading(false);
        }
      }
    };

    loadPdfJs();

    return () => {
      isMounted = false;
    };
  }, [url]);

  useEffect(() => {
    if (isInitialRender.current) {
        isInitialRender.current = false;
        return;
    }
    renderPage(pageNumber, scale, rotation);
  }, [pageNumber, scale, rotation]);

  const renderPage = async (pageNum: number, currentScale: number, currentRotation: number) => {
    if (!pdfRef.current || !canvasRef.current) return;

    try {
      const page = await pdfRef.current.getPage(pageNum);
      const canvas = canvasRef.current;
      const context = canvas.getContext('2d');
      
      if (!context) return;

      const viewport = page.getViewport({ scale: currentScale, rotation: currentRotation });
      const dpr = window.devicePixelRatio || 1;
      
      canvas.width = viewport.width * dpr;
      canvas.height = viewport.height * dpr;
      canvas.style.width = `${viewport.width}px`;
      canvas.style.height = `${viewport.height}px`;
      
      context.scale(dpr, dpr);

      const renderContext = {
        canvasContext: context,
        viewport: viewport,
      };

      await page.render(renderContext).promise;
    } catch (err) {
      console.error('Lỗi render:', err);
    }
  };

  const changePage = (offset: number) => {
    setPageNumber(prev => Math.min(Math.max(1, prev + offset), numPages));
  };

  const adjustScale = (delta: number) => {
    setScale(prev => Math.min(Math.max(0.5, prev + delta), 2.5));
  };

  return (
    <div className="flex flex-col h-full w-full bg-[#fdfdfd] dark:bg-[#0c0c0c] rounded-[40px] overflow-hidden border border-black/5 dark:border-white/5 relative group shadow-2xl">
      {/* Premium Header */}
      <div className="shrink-0 h-16 px-8 flex items-center justify-between bg-white/60 dark:bg-[#111]/60 backdrop-blur-2xl border-b border-black/5 dark:border-white/5 z-20">
        <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-2xl bg-indigo-500/10 flex items-center justify-center">
                <FileText className="w-5 h-5 text-indigo-500" />
            </div>
            <div className="flex flex-col">
                <span className="text-xs font-black uppercase tracking-widest text-[#1C1C1C] dark:text-white leading-tight">Modern View</span>
                <span className="text-[9px] font-bold opacity-30 uppercase tracking-[0.2em]">{title}</span>
            </div>
        </div>
        <div className="flex items-center gap-3">
            <Button
                variant="ghost"
                size="icon"
                onClick={() => window.open(url, '_blank')}
                className="w-10 h-10 rounded-xl hover:bg-white dark:hover:bg-white/10"
            >
                <Maximize2 className="w-4 h-4" />
            </Button>
            <Button
                variant="ghost"
                size="icon"
                asChild
                className="w-10 h-10 rounded-xl hover:bg-white dark:hover:bg-white/10"
            >
                <a href={url} download target="_blank" rel="noreferrer">
                    <Download className="w-4 h-4" />
                </a>
            </Button>
        </div>
      </div>

      {/* Main Canvas Area */}
      <div className="flex-1 relative overflow-auto custom-scrollbar flex justify-center p-12 bg-gray-100/50 dark:bg-black/40">
        {isLoading && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center backdrop-blur-md bg-white/20 dark:bg-black/20">
            <div className="w-24 h-24 rounded-[36px] bg-white dark:bg-[#1A1A1A] shadow-2xl flex items-center justify-center">
                <Loader2 className="w-10 h-10 text-indigo-500 animate-spin" />
            </div>
          </div>
        )}

        {error ? (
          <div className="flex flex-col items-center justify-center text-center p-12 max-w-sm">
             <div className="w-24 h-24 rounded-[40px] bg-red-500/10 flex items-center justify-center text-red-500 mb-8">
                <AlertCircle className="w-12 h-12" />
             </div>
             <h3 className="text-base font-black uppercase tracking-widest mb-3 text-red-500">Lỗi nạp hồ sơ</h3>
             <p className="text-xs font-bold opacity-40 mb-10 leading-relaxed">Không tìm thấy hoặc không thể mở được tệp công việc này.</p>
             <Button 
                onClick={() => window.location.reload()}
                className="bg-indigo-500 text-white rounded-2xl px-10 h-14 text-[10px] font-black uppercase tracking-widest shadow-lg shadow-indigo-500/20"
             >
                Thử lại ngay
             </Button>
          </div>
        ) : (
          <div className="shadow-[0_30px_60px_rgba(0,0,0,0.2)] dark:shadow-[0_30px_60px_rgba(0,0,0,0.6)] rounded-sm overflow-hidden transition-all duration-700 ease-out animate-in zoom-in-95">
            <canvas ref={canvasRef} />
          </div>
        )}
      </div>

      {/* Ultra-Modern Floating Control */}
      <div className="absolute bottom-10 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 p-2 bg-white/80 dark:bg-[#1A1A1A]/80 backdrop-blur-3xl rounded-[28px] border border-white/20 dark:border-white/10 shadow-[0_20px_40px_rgba(0,0,0,0.3)] dark:shadow-[0_20px_40px_rgba(0,0,0,1)] translate-y-2 group-hover:translate-y-0 transition-all duration-500">
        <div className="flex items-center gap-1 border-r border-black/5 dark:border-white/5 pr-2 mr-1">
            <Button 
                variant="ghost" 
                size="icon" 
                disabled={pageNumber <= 1}
                onClick={() => changePage(-1)}
                className="w-11 h-11 rounded-2xl hover:bg-white dark:hover:bg-white/10 text-indigo-500 disabled:opacity-20"
            >
                <ChevronLeft className="w-5 h-5" />
            </Button>
            <div className="px-4 min-w-[70px] text-center">
                <span className="text-[11px] font-black text-[#1C1C1C] dark:text-white">{pageNumber} <span className="opacity-20 mx-1">/</span> {numPages || '-'}</span>
            </div>
            <Button 
                variant="ghost" 
                size="icon" 
                disabled={pageNumber >= numPages}
                onClick={() => changePage(1)}
                className="w-11 h-11 rounded-2xl hover:bg-white dark:hover:bg-white/10 text-indigo-500 disabled:opacity-20"
            >
                <ChevronRight className="w-5 h-5" />
            </Button>
        </div>

        <div className="flex items-center gap-1 pr-1">
            <Button 
                variant="ghost" 
                size="icon" 
                onClick={() => adjustScale(-0.1)}
                className="w-11 h-11 rounded-2xl hover:bg-white dark:hover:bg-white/10"
            >
                <Minus className="w-4 h-4" />
            </Button>
            <div className="px-3 min-w-[60px] text-center">
                <span className="text-[10px] font-black text-[#1C1C1C] dark:text-white">{Math.round(scale * 100)}%</span>
            </div>
            <Button 
                variant="ghost" 
                size="icon" 
                onClick={() => adjustScale(0.1)}
                className="w-11 h-11 rounded-2xl hover:bg-white dark:hover:bg-white/10"
            >
                <Plus className="w-4 h-4" />
            </Button>
        </div>

        <Button 
            variant="ghost" 
            size="icon" 
            onClick={() => setRotation(prev => (prev + 90) % 360)}
            className="w-11 h-11 rounded-2xl hover:bg-white dark:hover:bg-white/10 ml-1 border-l border-black/5 dark:border-white/5 pl-2"
        >
            <RotateCw className="w-4 h-4" />
        </Button>
      </div>

      <style jsx global>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 10px;
          height: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(0, 0, 0, 0.1);
          border-radius: 20px;
          border: 3px solid transparent;
          background-clip: content-box;
        }
        .dark .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(255, 255, 255, 0.1);
          background-clip: content-box;
        }
      `}</style>
    </div>
  );
}
