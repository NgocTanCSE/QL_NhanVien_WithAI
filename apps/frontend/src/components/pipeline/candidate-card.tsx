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
  ExternalLink
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { CandidateDetailContent } from './candidate-detail-content';
import {
  Dialog,
  DialogContent,
  DialogTrigger,
  DialogHeader,
  DialogTitle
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
    if (process.env.NEXT_PUBLIC_API_URL) return process.env.NEXT_PUBLIC_API_URL;
    if (typeof window !== 'undefined') {
       if (window.location.hostname === 'localhost') return 'http://localhost:4000';
       return window.location.origin;
    }
    return 'http://localhost:4000';
  };
   
  const API_URL = getApiUrl();
  const cvUrl = propCvUrl 
    ? (propCvUrl.startsWith('http') ? propCvUrl : `${API_URL}/uploads/${propCvUrl}`)
    : ''; // Placeholder instead of external dummy to avoid CSP issues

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

            {/* Split View Right: CV Preview */}
            <div className="flex-1 h-full bg-[#F7F9FB] dark:bg-black/20 p-6 flex flex-col relative">
              <div className="flex items-center justify-between mb-4">
                <div className="px-4 py-2 bg-white dark:bg-[#1C1C1C] rounded-xl border border-[#1C1C1C]/5 font-black text-[10px] uppercase tracking-[0.2em] shadow-sm">
                  Trình xem hồ sơ CV (Live Preview)
                </div>
                <Button 
                  variant="ghost" 
                  size="sm"
                  onClick={() => window.open(cvUrl, '_blank')}
                  className="rounded-xl text-[10px] font-black uppercase tracking-widest gap-2 bg-white/50 dark:bg-white/5"
                >
                  <ExternalLink className="w-3 h-3" /> Mở tab mới
                </Button>
              </div>
              
              <div className="flex-1 w-full rounded-[32px] overflow-hidden bg-white dark:bg-[#282828] shadow-2xl border border-[#1C1C1C]/5 relative group">
                {cvUrl ? (
                  <iframe 
                    src={cvUrl.includes('cloudinary') 
                      ? `https://docs.google.com/viewer?url=${encodeURIComponent(cvUrl)}&embedded=true` 
                      : `${cvUrl}#view=FitH`
                    }
                    className="w-full h-full border-none"
                    title="CV Document"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-center p-12 opacity-30">
                    <FileText className="w-16 h-16 mb-4" />
                    <p className="font-black uppercase tracking-widest text-xs">Không có tệp CV được đính kèm</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
