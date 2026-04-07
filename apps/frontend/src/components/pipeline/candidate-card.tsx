'use client';

import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import Link from 'next/link';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Mail, Phone, Calendar, Star, MoreVertical, ExternalLink, FileText, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogClose
} from '@/components/ui/dialog';

interface CandidateCardProps {
  id: string;
  name: string;
  email: string;
  score: number;
  date: string;
  isDragging?: boolean;
}

export function CandidateCard({ id, name, email, score, date, isDragging }: CandidateCardProps) {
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

  const cvUrl = 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf';

  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
      <Card className={cn(
        "bg-white border-[#1C1C1C]/5 shadow-sm hover:border-[#1C1C1C]/10 transition-all cursor-grab active:cursor-grabbing group mb-3 rounded-2xl overflow-hidden",
        isDragging && "ring-2 ring-[#1C1C1C]/10"
      )}>
        <CardContent className="p-4">
          <div className="flex justify-between items-start mb-3">
            <div className="w-8 h-8 rounded-full bg-[#E5ECF6] flex items-center justify-center font-bold text-xs text-[#1C1C1C]/60 italic">
              {name.charAt(0).toUpperCase()}
            </div>
            <div className={cn(
              "px-2 py-0.5 rounded-md text-[10px] font-bold",
              score >= 80 ? "bg-green-100 text-green-700" : score >= 50 ? "bg-blue-100 text-blue-700" : "bg-gray-100 text-gray-500"
            )}>
              AI Match: {score}%
            </div>
          </div>

          <h4 className="text-sm font-bold text-[#1C1C1C] truncate group-hover:text-primary transition-colors">{name}</h4>
          <p className="text-[10px] text-[#1C1C1C]/40 mt-0.5 flex items-center gap-1">
            <Mail className="w-2.5 h-2.5" /> {email}
          </p>

          <div className="mt-4 pt-3 border-t border-[#1C1C1C]/5 flex items-center justify-between">
            <div className="flex items-center gap-1 text-[10px] text-[#1C1C1C]/40">
              <Calendar className="w-3 h-3 opacity-40" />
              <span>{new Date(date).toLocaleDateString([], { day: '2-digit', month: 'short' })}</span>
            </div>
            <div className="flex gap-1">
              {[1, 2, 3].map(i => (
                <Star key={i} className={cn("w-2.5 h-2.5", i <= (score / 20) ? "text-yellow-400 fill-yellow-400" : "text-[#1C1C1C]/10")} />
              ))}
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2">
            <Dialog>
              <DialogTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 text-[10px] font-bold rounded-lg border-[#1C1C1C]/5 hover:bg-[#1C1C1C]/5"
                  onClick={(e) => e.stopPropagation()}
                >
                  Xem CV
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-4xl h-[90vh] flex flex-col p-0 overflow-hidden border-none bg-white rounded-3xl">
                <DialogHeader className="p-4 border-b border-[#1C1C1C]/5 flex-row items-center justify-between bg-white sticky top-0 z-10">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#E3F5FF] flex items-center justify-center">
                      <FileText className="w-5 h-5 text-[#1C1C1C]" />
                    </div>
                    <div>
                      <DialogTitle className="text-sm font-bold text-[#1C1C1C]">{name} - CV</DialogTitle>
                      <p className="text-[10px] font-medium text-[#1C1C1C]/40 uppercase tracking-widest">{email}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 pr-8">
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 text-[10px] font-bold rounded-lg gap-2 border-[#1C1C1C]/5"
                      onClick={() => window.open(cvUrl, '_blank')}
                    >
                      <ExternalLink className="w-3 h-3" /> Tải về
                    </Button>
                  </div>
                </DialogHeader>
                <div className="flex-1 bg-[#F7F9FB] p-4 flex items-center justify-center">
                  <iframe
                    src={`${cvUrl}#toolbar=0`}
                    className="w-full h-full rounded-2xl border border-[#1C1C1C]/5 shadow-2xl bg-white"
                    title={`CV Preview - ${name}`}
                  />
                </div>
              </DialogContent>
            </Dialog>

            <Link href={`/dashboard/applications/${id}`} className="flex-1">
              <Button
                size="sm"
                className="h-8 w-full text-[10px] font-bold rounded-lg bg-[#1C1C1C] text-white hover:bg-[#1C1C1C]/90 shadow-sm"
                onClick={(e) => e.stopPropagation()}
              >
                Chi tiết
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
