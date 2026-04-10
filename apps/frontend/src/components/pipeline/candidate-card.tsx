'use client';

import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Card, CardContent } from '@/components/ui/card';
import { 
  Mail, 
  Calendar, 
  Star, 
  FileText, 
  Sparkles,
  ExternalLink,
  Loader2
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { CandidateDetailContent } from './candidate-detail-content';
import {
  Dialog,
  DialogContent,
  DialogTrigger,
  DialogHeader,
  DialogTitle,
  DialogDescription
} from "@/components/ui/dialog";

interface CandidateCardProps {
  id: string;
  name: string;
  email: string;
  score: number;
  date: string;
  isDragging?: boolean;
  cvUrl?: string;
  initialNotes?: string;
  initialStatus?: string;
  initialEvaluationScore?: number;
  aiAnalysis?: any;
}

export function CandidateCard({ 
  id, 
  name, 
  email, 
  score, 
  date, 
  isDragging, 
  cvUrl: propCvUrl,
  initialNotes,
  initialStatus,
  initialEvaluationScore,
  aiAnalysis
}: CandidateCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
  } = useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.3 : 1,
  };

  const getApiUrl = () => {
    if (process.env.NEXT_PUBLIC_API_URL) {
      return process.env.NEXT_PUBLIC_API_URL.replace(/\/$/, '');
    }
    
    // Logic dự phòng thông minh hơn
    if (typeof window !== 'undefined') {
       const hostname = window.location.hostname;
       if (hostname === 'localhost' || hostname === '127.0.0.1') {
         return 'http://localhost:4000';
       }
       
       // Thử đoán domain backend dựa trên pattern thông thường nếu đang chạy trên hf.space hoặc render
       // (Thay thế 'visionary-nst4' bằng domain backend nếu bạn biết chắc chắn)
       // Tuy nhiên tốt nhất vẫn là dùng v-env.
       return window.location.origin; 
    }
    return 'http://localhost:4000';
  };
  
  const getOptimizedCvUrl = (url?: string) => {
    if (!url) return '';
    
    // Nếu là URL tuyệt đối (Cloudinary, S3...)
    if (url.startsWith('http')) {
      // Đảm bảo dùng https cho Cloudinary
      if (url.includes('cloudinary.com')) {
         return url.replace('http://', 'https://');
      }
      return url;
    }

    // Nếu là URL tương đối (LocalStorage/Backend uploads)
    const API_URL = getApiUrl();
    // Đảm bảo không bị lặp lại origin nếu API_URL đã là origin của frontend
    return `${API_URL}/uploads/${url}`;
  };

  const cvUrl = getOptimizedCvUrl(propCvUrl);
  const googleDocsViewerUrl = cvUrl 
    ? `https://docs.google.com/viewer?url=${encodeURIComponent(cvUrl)}&embedded=true` 
    : '';

  return (
    <div ref={setNodeRef} style={style} {...attributes}>
      <Dialog>
        <DialogTrigger asChild>
          <Card className={cn(
            "bg-white dark:bg-[#282828] border-[#1C1C1C]/5 dark:border-white/5 shadow-sm hover:border-[#1C1C1C]/10 dark:hover:border-white/10 transition-all cursor-grab active:cursor-grabbing group mb-3 rounded-2xl overflow-hidden text-left",
            isDragging && "ring-2 ring-[#1C1C1C]/10"
          )} {...listeners}>
            <CardContent className="p-4">
              <div className="flex justify-between items-start mb-3">
                <div className="w-8 h-8 rounded-full bg-[#E5ECF6] dark:bg-white/5 flex items-center justify-center font-bold text-xs text-[#1C1C1C]/60 dark:text-white/40 italic font-outfit">
                  {name.charAt(0).toUpperCase()}
                </div>
                <div className={cn(
                  "px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider",
                  score >= 80 ? "bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400" : score >= 50 ? "bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400" : "bg-gray-50 dark:bg-gray-900/20 text-gray-500 dark:text-gray-400"
                )}>
                  {score >= 80 && <Sparkles className="w-2.5 h-2.5 inline mr-1" />}
                  AI Match: {score}%
                </div>
              </div>

              <h4 className="text-sm font-bold text-[#1C1C1C] dark:text-white truncate group-hover:text-primary transition-colors">{name}</h4>
              <p className="text-[10px] text-[#1C1C1C]/40 dark:text-white/40 mt-0.5 flex items-center gap-1">
                <Mail className="w-3 h-3" /> {email}
              </p>

              <div className="mt-4 pt-3 border-t border-[#1C1C1C]/5 dark:border-white/5 flex items-center justify-between">
                <div className="flex items-center gap-1 text-[10px] text-[#1C1C1C]/40 dark:text-white/40 font-bold uppercase tracking-widest">
                  <Calendar className="w-3 h-3 opacity-40" />
                  <span>{date ? new Date(date).toLocaleDateString('vi-VN', { day: '2-digit', month: 'short' }) : 'N/A'}</span>
                </div>
                <div className="flex gap-1">
                  {[1, 2, 3].map(i => (
                    <Star key={i} className={cn("w-3 h-3", i <= (score / 20) ? "text-yellow-400 fill-yellow-400" : "text-[#1C1C1C]/10 dark:text-white/10")} />
                  ))}
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  className="h-9 w-full text-[10px] font-bold rounded-lg bg-[#1C1C1C] dark:bg-white text-white dark:text-black hover:opacity-90 shadow-sm uppercase tracking-widest"
                >
                  Xem chi tiết hồ sơ
                </Button>
              </div>
            </CardContent>
          </Card>
        </DialogTrigger>

        <DialogContent className="max-w-[95vw] w-[1400px] h-[90vh] p-0 overflow-hidden bg-white dark:bg-[#121212] border-none rounded-[40px] shadow-2xl">
          <DialogHeader className="sr-only">
            <DialogTitle>Chi tiết ứng viên: {name}</DialogTitle>
            <DialogDescription>Xem thông tin và tóm tắt CV của ứng viên</DialogDescription>
          </DialogHeader>
          <div className="flex h-full w-full overflow-hidden">
            {/* Split View Left: Content */}
            <div className="w-[45%] h-full overflow-hidden border-r border-[#1C1C1C]/5 dark:border-white/5">
              <CandidateDetailContent 
                id={id}
                name={name}
                email={email}
                score={score}
                cvUrl={cvUrl}
                initialNotes={initialNotes}
                initialStatus={initialStatus}
                initialEvaluationScore={initialEvaluationScore}
                aiAnalysis={aiAnalysis}
              />
            </div>

            {/* Split View Right: PDF Preview */}
            <div className="w-[55%] h-full bg-[#F7F9FB] dark:bg-black/40 relative group/cv">
              {/* Toolbar */}
              <div className="absolute top-6 left-8 right-8 z-30 flex items-center justify-between pointer-events-none">
                 <div className="px-5 py-2.5 bg-white/90 dark:bg-[#1C1C1C]/90 backdrop-blur-xl rounded-2xl border border-[#1C1C1C]/5 shadow-sm flex items-center gap-3 pointer-events-auto">
                    <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="text-[10px] font-black uppercase tracking-[0.2em] italic">Live Preview</span>
                 </div>
                 
                 {cvUrl && (
                   <div className="flex items-center gap-2 pointer-events-auto">
                     <Button 
                       variant="outline" 
                       size="sm"
                       onClick={() => window.open(cvUrl, '_blank')}
                       className="h-10 px-5 bg-white/90 dark:bg-white/10 backdrop-blur-md rounded-xl border border-[#1C1C1C]/10 text-[9px] font-black uppercase tracking-widest gap-2 hover:bg-white transition-all shadow-sm"
                     >
                       <ExternalLink className="w-3.5 h-3.5" /> Mở tab mới
                     </Button>
                   </div>
                 )}
              </div>

              <div className="w-full h-full p-8 pt-20">
                <div className="w-full h-full bg-white dark:bg-[#1A1A1A] rounded-[40px] overflow-hidden shadow-2xl border border-[#1C1C1C]/5 relative flex items-center justify-center">
                  {cvUrl ? (
                    <div className="w-full h-full relative group">
                      <iframe 
                        src={`${cvUrl}#toolbar=0&view=FitH`}
                        className="w-full h-full border-none z-10"
                        title="PDF Preview"
                        key={cvUrl}
                      />
                      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 opacity-0 group-hover:opacity-100 transition-opacity">
                         <a 
                           href={`${getApiUrl()}/candidates/${id}/download-cv`} 
                           target="_blank" 
                           rel="noreferrer"
                           className="px-5 py-2.5 bg-indigo-500 text-white text-[10px] font-black uppercase tracking-widest rounded-xl hover:bg-indigo-600 transition-all shadow-lg flex items-center gap-2"
                         >
                           <FileText className="w-3.5 h-3.5" /> Tải CV về máy
                         </a>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center h-full p-12 text-center opacity-30">
                      <FileText className="w-16 h-16 mb-4" />
                      <p className="font-black uppercase tracking-widest text-xs">Không có dữ liệu CV</p>
                    </div>
                  )}
                  {/* Subtle Spinner in background while loading */}
                  <div className="absolute inset-0 flex items-center justify-center -z-0 opacity-10">
                    <Loader2 className="w-12 h-12 animate-spin" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
