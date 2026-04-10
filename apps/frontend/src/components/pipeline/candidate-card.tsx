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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { CandidateDetailContent } from './candidate-detail-content';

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

  // Dynamic detection for CV URL on HF/Render/Local
  const getApiUrl = () => {
    if (process.env.NEXT_PUBLIC_API_URL) return process.env.NEXT_PUBLIC_API_URL;
    if (typeof window !== 'undefined' && window.location.hostname.endsWith('.hf.space')) {
      return window.location.origin;
    }
    return 'http://localhost:4000';
  };
  
  const API_URL = getApiUrl();
  const cvUrl = propCvUrl 
    ? (propCvUrl.startsWith('http') ? propCvUrl : `${API_URL}/uploads/${propCvUrl}`)
    : 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf';

  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
      <Card className={cn(
        "bg-white dark:bg-[#282828] border-[#1C1C1C]/5 dark:border-white/5 shadow-sm hover:border-[#1C1C1C]/10 dark:hover:border-white/10 transition-all cursor-grab active:cursor-grabbing group mb-3 rounded-2xl overflow-hidden text-left",
        isDragging && "ring-2 ring-[#1C1C1C]/10"
      )}>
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

          <div className="mt-4 grid grid-cols-2 gap-2">
            <Dialog>
              <DialogTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 text-[10px] font-bold rounded-lg border-[#1C1C1C]/5 dark:border-white/5 hover:bg-[#1C1C1C]/5 dark:hover:bg-white/5 dark:text-white/60 uppercase tracking-widest"
                  onClick={(e) => e.stopPropagation()}
                >
                  Xem CV
                </Button>
              </DialogTrigger>
              <DialogContent 
                className="!sm:max-w-[95vw] !md:max-w-[95vw] !w-full h-[95vh] flex flex-col p-0 overflow-hidden border-none bg-white dark:bg-[#1C1C1C] rounded-[32px] md:rounded-[40px]"
                style={{ maxWidth: '1400px', width: '95vw' }}
              >
                <DialogHeader className="p-6 md:px-10 border-b border-[#1C1C1C]/5 dark:border-white/5 flex-row items-center justify-between bg-white dark:bg-[#1C1C1C] sticky top-0 z-10 shrink-0">
                  <div className="flex items-center gap-4 text-left">
                    <div className="w-12 h-12 rounded-2xl bg-[#E3F5FF] dark:bg-white/5 flex items-center justify-center shadow-sm">
                      <FileText className="w-6 h-6 text-[#1C1C1C] dark:text-white/60" />
                    </div>
                    <div>
                      <DialogTitle className="text-base font-black text-[#1C1C1C] dark:text-white font-outfit leading-tight">{name} - CV Ứng viên</DialogTitle>
                      <p className="text-[10px] font-black text-[#1C1C1C]/40 dark:text-white/40 uppercase tracking-[0.2em] mt-1 italic">{email}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 pr-10">
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-10 px-5 text-[10px] font-black uppercase tracking-widest rounded-xl gap-2 border-[#1C1C1C]/5 dark:border-white/5 dark:text-white/60 hover:bg-[#1C1C1C]/5"
                      onClick={() => window.open(cvUrl, '_blank')}
                    >
                      <ExternalLink className="w-3.5 h-3.5" /> Mở tab mới
                    </Button>
                  </div>
                </DialogHeader>
                <div className="flex-1 bg-[#F7F9FB] dark:bg-black/20 p-6 flex items-center justify-center overflow-hidden">
                  <iframe
                    src={`${cvUrl}#view=FitH&toolbar=0`}
                    className="w-full h-full rounded-[24px] border border-[#1C1C1C]/5 dark:border-white/5 shadow-2xl bg-white dark:bg-[#282828]"
                    title={`CV Preview - ${name}`}
                  />
                </div>
              </DialogContent>
            </Dialog>

            <Dialog>
              <DialogTrigger asChild>
                <Button
                  size="sm"
                  className="h-8 w-full text-[10px] font-bold rounded-lg bg-[#1C1C1C] dark:bg-white text-white dark:text-black hover:opacity-90 shadow-sm uppercase tracking-widest"
                  onClick={(e) => e.stopPropagation()}
                >
                  Chi tiết
                </Button>
              </DialogTrigger>
              <DialogContent 
                className="!sm:max-w-[95vw] !lg:max-w-[1400px] !w-full rounded-[40px] p-0 border-[#1C1C1C]/5 dark:border-white/5 dark:bg-[#1C1C1C] overflow-hidden min-h-[500px] max-h-[90vh] flex flex-col"
                style={{ maxWidth: '1400px', width: '95vw' }}
              >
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
              </DialogContent>
            </Dialog>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
