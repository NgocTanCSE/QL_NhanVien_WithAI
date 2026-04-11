'use client';

export const dynamic = 'force-dynamic';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  CheckCircle2,
  Circle,
  Clock,
  Calendar,
  Video,
  FileText,
  ArrowLeft,
  ChevronRight,
  ExternalLink,
  MapPin,
  ClipboardList
} from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/utils';

const STEPS = [
  { id: 'NEW', title: 'Hồ sơ mới', date: '01/04/2026', status: 'COMPLETED', description: 'Hệ thống đã nhận được hồ sơ của bạn và đang chờ HR xem xét.' },
  { id: 'REVIEW', title: 'Sàng lọc CV', date: '02/04/2026', status: 'COMPLETED', description: 'HR đã xem xét CV và đánh giá mức độ phù hợp với vị trí.' },
  { id: 'TEST', title: 'Bài kiểm tra online', date: '03/04/2026', status: 'IN_PROGRESS', description: 'Chúc mừng! Bạn đã qua vòng CV. Hãy làm bài test năng lực dưới đây.' },
  { id: 'INTERVIEW', title: 'Phỏng vấn', date: null, status: 'PENDING', description: 'Vòng phỏng vấn chuyên môn với Hiring Manager.' },
  { id: 'OFFER', title: 'Mời nhận việc', date: null, status: 'PENDING', description: 'Thông báo kết quả cuối cùng và gửi thư mời làm việc.' },
];

export default function CandidateStatusPage() {
  const [activeStep, setActiveStep] = useState('TEST');

  return (
    <div className="min-h-screen bg-[#F7F9FB] pb-20">
      {/* Header Navigation */}
      <div className="bg-white/80 backdrop-blur-md sticky top-0 z-50 border-b border-[#1C1C1C]/5 px-6 py-4">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <Link href="/portal" className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-[#1C1C1C]/40 hover:text-[#1C1C1C] transition-colors">
            <ArrowLeft className="w-4 h-4" /> Trở lại tra cứu
          </Link>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-[#1C1C1C] rounded-lg flex items-center justify-center">
              <SearchIcon className="w-4 h-4 text-white" />
            </div>
            <span className="text-sm font-bold text-[#1C1C1C]">ATS Portal</span>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-6 pt-12">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">

          {/* Main Content (Timeline) */}
          <div className="lg:col-span-2 space-y-8 animate-in fade-in slide-in-from-bottom-10 duration-700">
            <div className="flex flex-col gap-4">
              <div>
                <h1 className="text-3xl font-bold text-[#1C1C1C] tracking-tight">Frontend Developer Premium</h1>
                <div className="flex items-center gap-4 mt-2 text-xs text-[#1C1C1C]/40 font-medium">
                  <span className="flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5" /> TP.Hồ Chí Minh</span>
                  <span className="flex items-center gap-1.5 font-bold text-[#1C1C1C]/60">• Đang xem xét</span>
                </div>
              </div>

              <div className="bg-white rounded-[32px] border border-[#1C1C1C]/5 p-8 shadow-sm">
                <h2 className="text-sm font-bold text-[#1C1C1C] mb-8 uppercase tracking-widest text-center">Tiến độ ứng tuyển</h2>

                <div className="relative space-y-8">
                  {/* Progress line */}
                  <div className="absolute left-[15px] top-2 bottom-2 w-0.5 bg-[#F7F9FB]" />

                  {STEPS.map((step, index) => (
                    <div key={step.id} className="relative flex gap-6 group">
                      <div className={cn(
                        "w-8 h-8 rounded-full border-2 flex items-center justify-center z-10 transition-all",
                        step.status === 'COMPLETED' ? "bg-[#1C1C1C] border-[#1C1C1C]" :
                          step.status === 'IN_PROGRESS' ? "bg-white border-[#1C1C1C] animate-pulse" : "bg-white border-[#F7F9FB]"
                      )}>
                        {step.status === 'COMPLETED' ? <CheckCircle2 className="w-4 h-4 text-white" /> : <Circle className={cn("w-2 h-2", step.status === 'IN_PROGRESS' ? "bg-[#1C1C1C] rounded-full" : "text-[#F7F9FB]")} />}
                      </div>

                      <div className="flex-1 pb-8 group-last:pb-0">
                        <div className="flex items-center justify-between mb-1">
                          <h3 className={cn("text-sm font-bold", step.status === 'PENDING' ? "text-[#1C1C1C]/20" : "text-[#1C1C1C]")}>{step.title}</h3>
                          {step.date && <span className="text-[10px] font-bold text-[#1C1C1C]/40 uppercase tracking-widest">{step.date}</span>}
                        </div>
                        <p className={cn("text-xs leading-relaxed", step.status === 'PENDING' ? "text-[#1C1C1C]/10" : "text-[#1C1C1C]/40")}>
                          {step.description}
                        </p>

                        {step.status === 'IN_PROGRESS' && step.id === 'TEST' && (
                          <div className="mt-6 p-6 bg-[#E3F5FF] rounded-2xl border border-[#1C1C1C]/5 flex flex-col md:flex-row items-center justify-between gap-6">
                            <div className="flex items-center gap-4">
                              <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center shadow-sm">
                                <ClipboardList className="w-6 h-6 text-[#1C1C1C]" />
                              </div>
                              <div>
                                <h4 className="text-sm font-bold text-[#1C1C1C]">Kỹ năng React & TypeScript</h4>
                                <p className="text-[10px] font-bold text-[#1C1C1C]/40 uppercase tracking-widest mt-1">Thời gian: 45 phút • 30 câu hỏi</p>
                              </div>
                            </div>
                            <Link href="/portal/test">
                              <Button className="bg-[#1C1C1C] text-white rounded-xl px-6 font-bold text-xs uppercase tracking-widest hover:bg-[#1C1C1C]/90 shadow-lg shadow-[#1C1C1C]/10 h-11">
                                Bắt đầu làm bài
                              </Button>
                            </Link>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Sidebar (Details) */}
          <div className="space-y-6 animate-in fade-in slide-in-from-right-10 duration-700 delay-100">
            <Card className="rounded-[32px] border-none shadow-xl shadow-[#1C1C1C]/5 bg-white overflow-hidden">
              <div className="p-8 pb-4">
                <div className="flex items-center justify-between mb-6">
                  <div className="w-12 h-12 rounded-2xl bg-[#F7F9FB] flex items-center justify-center font-bold text-lg text-[#1C1C1C]/60 italic">
                    N
                  </div>
                  <Badge className="bg-[#BAEDBD] text-[#1C1C1C] border-none text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-widest">Đang phỏng vấn</Badge>
                </div>
                <h3 className="text-lg font-bold text-[#1C1C1C]">Nguyễn Văn A</h3>
                <p className="text-xs text-[#1C1C1C]/40 font-medium">nguyenvana@gmail.com</p>
              </div>

              <div className="p-8 pt-0 space-y-6">
                <div className="h-px bg-[#F7F9FB] w-full" />

                <div className="space-y-4">
                  <h4 className="text-[10px] font-bold text-[#1C1C1C]/40 uppercase tracking-widest">Hồ sơ của bạn</h4>
                  <div className="p-4 rounded-2xl bg-[#F7F9FB] border border-[#1C1C1C]/5 flex items-center justify-between group hover:bg-[#E3F5FF] transition-colors cursor-pointer">
                    <div className="flex items-center gap-3">
                      <FileText className="w-4 h-4 text-[#1C1C1C]/40" />
                      <span className="text-xs font-bold text-[#1C1C1C]">CV_NguyenVanA.pdf</span>
                    </div>
                    <ExternalLink className="w-3.5 h-3.5 text-[#1C1C1C]/20" />
                  </div>
                </div>

                <div className="space-y-4">
                  <h4 className="text-[10px] font-bold text-[#1C1C1C]/40 uppercase tracking-widest">Cần hỗ trợ?</h4>
                  <div className="p-4 rounded-2xl bg-[#1C1C1C] text-white flex items-center gap-4 shadow-lg shadow-[#1C1C1C]/10">
                    <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center">
                      <Clock className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-widest opacity-40">Phản hồi trung bình</p>
                      <p className="text-xs font-bold">Dưới 48 giờ làm việc</p>
                    </div>
                  </div>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}

function SearchIcon(props: any) {
  return (
    <svg
      {...props}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  )
}
