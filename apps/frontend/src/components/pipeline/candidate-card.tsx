'use client';

import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import Link from 'next/link';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Mail, Calendar, Star, ExternalLink, FileText, Sparkles, Clock, MapPin } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogDescription,
  DialogClose
} from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

interface CandidateCardProps {
  id: string;
  name: string;
  email: string;
  score: number;
  date: string;
  isDragging?: boolean;
  cvUrl?: string;
}

export function CandidateCard({ id, name, email, score, date, isDragging, cvUrl: propCvUrl }: CandidateCardProps) {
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

  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
  const cvUrl = propCvUrl 
    ? (propCvUrl.startsWith('http') ? propCvUrl : `${API_URL}/uploads/${propCvUrl}`)
    : 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf';

  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
      <Card className={cn(
        "bg-white border-[#1C1C1C]/5 shadow-sm hover:border-[#1C1C1C]/10 transition-all cursor-grab active:cursor-grabbing group mb-3 rounded-2xl overflow-hidden text-left",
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
              <span>{date ? new Date(date).toLocaleDateString('vi-VN', { day: '2-digit', month: 'short' }) : 'N/A'}</span>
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
                  <div className="flex items-center gap-3 text-left">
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
                      <ExternalLink className="w-3 h-3" /> Mở tab mới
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

            <Dialog>
              <DialogTrigger asChild>
                <Button
                  size="sm"
                  className="h-8 w-full text-[10px] font-bold rounded-lg bg-[#1C1C1C] text-white hover:bg-[#1C1C1C]/90 shadow-sm"
                  onClick={(e) => e.stopPropagation()}
                >
                  Chi tiết
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl rounded-[32px] p-6 border-[#1C1C1C]/5 text-left">
                <DialogHeader>
                  <DialogTitle className="text-xl font-bold">Quản lý hồ sơ: {name}</DialogTitle>
                  <DialogDescription className="text-xs uppercase font-bold tracking-widest opacity-40">Tích hợp AI Analysis & Phỏng vấn</DialogDescription>
                </DialogHeader>
                
                <Tabs defaultValue="ai" className="mt-4">
                  <TabsList className="grid w-full grid-cols-3 bg-[#1C1C1C]/5 p-1 rounded-xl">
                    <TabsTrigger value="ai" className="rounded-lg text-[10px] font-bold uppercase tracking-widest">AI Hub</TabsTrigger>
                    <TabsTrigger value="interview" className="rounded-lg text-[10px] font-bold uppercase tracking-widest">Lịch hẹn</TabsTrigger>
                    <TabsTrigger value="notes" className="rounded-lg text-[10px] font-bold uppercase tracking-widest">Ghi nhận</TabsTrigger>
                  </TabsList>
                  
                  <TabsContent value="ai" className="py-6 space-y-4">
                     <div className="p-4 bg-[#E3F5FF] rounded-2xl border border-blue-100 flex items-start gap-3">
                        <Sparkles className="w-5 h-5 text-blue-600 mt-1" />
                        <div>
                           <p className="font-bold text-sm text-blue-900">Mức độ phù hợp: {score}%</p>
                           <p className="text-[11px] text-blue-800/80 mt-1 leading-relaxed italic">
                              "Ứng viên thể hiện kỹ năng xuất sắc trong việc xây dựng UI mượt mà. Đã có kinh nghiệm xử lý các bài toán phức tạp về State Management."
                           </p>
                        </div>
                     </div>
                     <div className="grid grid-cols-2 gap-3">
                        <div className="p-3 bg-white border border-[#1C1C1C]/5 rounded-xl text-[11px]">
                           <p className="font-bold mb-1 uppercase opacity-30 text-[9px]">Điểm mạnh</p>
                           <ul className="list-disc list-inside space-y-1 font-semibold text-[#1C1C1C]/70">
                             <li>React / Hooks</li>
                             <li>Tối ưu Bundle size</li>
                           </ul>
                        </div>
                        <div className="p-3 bg-white border border-[#1C1C1C]/5 rounded-xl text-[11px]">
                           <p className="font-bold mb-1 uppercase opacity-30 text-[9px]">Nhược điểm</p>
                           <ul className="list-disc list-inside space-y-1 font-semibold text-[#1C1C1C]/70">
                             <li>Viết Unit Test</li>
                             <li>Node.js nâng cao</li>
                           </ul>
                        </div>
                     </div>
                  </TabsContent>

                  <TabsContent value="interview" className="py-6 space-y-5">
                     <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                           <label className="text-[9px] font-bold uppercase opacity-40 flex items-center gap-1"><Calendar className="w-3 h-3" /> Ngày dự kiến</label>
                           <Input type="date" className="h-10 rounded-xl" />
                        </div>
                        <div className="space-y-1.5">
                           <label className="text-[9px] font-bold uppercase opacity-40 flex items-center gap-1"><MapPin className="w-3 h-3" /> Địa điểm / Link</label>
                           <select className="flex h-10 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm">
                             <option>Văn phòng Q9, HCM</option>
                             <option>Google Meet (Online)</option>
                           </select>
                        </div>
                     </div>
                     <Button className="w-full bg-[#1C1C1C] rounded-xl h-11 text-xs font-bold uppercase tracking-widest gap-2 shadow-lg active:scale-95 transition-all" onClick={() => toast.success('Đã gửi email mời phỏng vấn')}>
                        <Clock className="w-4 h-4" /> Xác nhận đặt lịch
                     </Button>
                  </TabsContent>

                  <TabsContent value="notes" className="py-6 space-y-4">
                     <Textarea 
                       placeholder="HR Note: Tính cách ứng viên ra sao? Mức lương mong muốn thực tế?..." 
                       className="min-h-[120px] rounded-2xl bg-[#F7F9FB] border-none text-sm p-4 placeholder:italic placeholder:opacity-40"
                     />
                     <Button variant="outline" className="w-full rounded-xl h-11 text-xs font-bold uppercase tracking-widest border-[#1C1C1C]/10 hover:bg-[#1C1C1C]/5" onClick={() => toast.success('Đã lưu ghi chú hệ thống')}>
                        Cập nhật ghi chú
                     </Button>
                  </TabsContent>
                </Tabs>
                
                <div className="mt-4 pt-4 border-t border-[#1C1C1C]/5 flex justify-end">
                  <DialogClose asChild>
                    <Button variant="ghost" className="rounded-xl text-[10px] font-bold uppercase tracking-widest opacity-40 hover:opacity-100">Đóng cửa sổ</Button>
                  </DialogClose>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
