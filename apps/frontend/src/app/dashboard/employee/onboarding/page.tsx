'use client';

export const dynamic = 'force-dynamic';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import { CheckCircle2, Circle, Clock, Flame, ShieldAlert, Sparkles } from 'lucide-react';
import { toast } from 'sonner';

export default function OnboardingPage() {
  const queryClient = useQueryClient();

  const { data: tasks, isLoading } = useQuery<any[]>({
    queryKey: ['my-onboarding'],
    queryFn: async () => {
      const res = await api.get('/employees/onboarding');
      return res.data;
    },
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, isCompleted }: { id: string, isCompleted: boolean }) => 
      api.put(`/employees/onboarding/${id}`, { isCompleted }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-onboarding'] });
      toast.success('Đã cập nhật tiến độ');
    }
  });

  const completedCount = tasks?.filter(t => t.isCompleted).length || 0;
  const totalCount = tasks?.length || 0;
  const progressPercent = totalCount === 0 ? 0 : Math.round((completedCount / totalCount) * 100);

  if (isLoading) return <div className="p-8 text-center text-[#1C1C1C]/40">Đang tải tiến trình...</div>;

  return (
    <div className="max-w-3xl mx-auto space-y-8 animate-in fade-in duration-700">
      
      <div className="bg-gradient-to-r from-indigo-500 to-purple-600 rounded-3xl p-8 text-white shadow-lg relative overflow-hidden">
        <Sparkles className="absolute top-4 right-4 w-24 h-24 text-white/10" />
        <h2 className="text-2xl font-black mb-2 relative z-10">Chào mừng bạn gia nhập! 👋</h2>
        <p className="text-white/80 font-medium text-sm max-w-lg mb-6 relative z-10">
          Hãy hoàn thành các bước dưới đây để quá trình nhận việc và làm quen với văn hoá công ty diễn ra suôn sẻ nhất nhé.
        </p>
        
        <div className="bg-white/20 backdrop-blur-md rounded-2xl p-4 flex items-center gap-4 relative z-10">
           <div className="w-16 h-16 rounded-full bg-white/20 flex flex-col items-center justify-center border-4 border-white shrink-0">
             <span className="text-lg font-black">{progressPercent}%</span>
           </div>
           <div className="flex-1">
             <h4 className="font-bold text-sm mb-1">Tiến trình hội nhập</h4>
             <div className="w-full h-2 bg-white/20 rounded-full overflow-hidden">
               <div className="h-full bg-white rounded-full transition-all duration-1000" style={{ width: `${progressPercent}%` }} />
             </div>
             <p className="text-xs mt-1 text-white/80 font-bold tracking-widest uppercase">{completedCount} / {totalCount} công việc hoàn thành</p>
           </div>
        </div>
      </div>

      <div className="space-y-4">
        <h3 className="font-bold text-lg text-[#1C1C1C] flex items-center gap-2">
          <CheckSquare className="w-5 h-5 text-indigo-500" /> Checklist cần làm
        </h3>

        {totalCount === 0 ? (
          <div className="text-center p-12 bg-white border border-[#1C1C1C]/5 rounded-3xl flex flex-col items-center justify-center">
            <ShieldAlert className="w-12 h-12 text-[#1C1C1C]/20 mb-4" />
            <p className="text-sm font-bold text-[#1C1C1C]/40 uppercase tracking-widest">HR chưa thiết lập Onboarding cho bạn</p>
          </div>
        ) : (
          <div className="bg-white rounded-3xl border border-[#1C1C1C]/5 shadow-sm divide-y divide-[#1C1C1C]/5 overflow-hidden">
            {tasks?.map((task) => (
              <div 
                key={task.id} 
                className={`p-5 flex items-start gap-4 transition-colors hover:bg-[#F7F9FB] cursor-pointer ${task.isCompleted ? 'opacity-60 bg-gray-50' : ''}`}
                onClick={() => toggleMutation.mutate({ id: task.id, isCompleted: !task.isCompleted })}
              >
                 <button className="mt-0.5 shrink-0 transition-transform hover:scale-110">
                   {task.isCompleted ? (
                     <CheckCircle2 className="w-6 h-6 text-green-500" />
                   ) : (
                     <Circle className="w-6 h-6 text-[#1C1C1C]/20" />
                   )}
                 </button>
                 <div className="flex-1">
                   <h4 className={`text-sm font-bold ${task.isCompleted ? 'text-[#1C1C1C]/60 line-through' : 'text-[#1C1C1C]'}`}>
                     {task.title}
                   </h4>
                   {task.description && (
                     <p className={`text-xs mt-1 font-medium ${task.isCompleted ? 'text-[#1C1C1C]/40' : 'text-[#1C1C1C]/60'}`}>
                       {task.description}
                     </p>
                   )}
                 </div>
                 {!task.isCompleted && (
                   <span className="shrink-0 text-[9px] font-bold uppercase tracking-widest text-orange-500 bg-orange-50 px-2 py-1 rounded-md flex items-center gap-1">
                     <Clock className="w-3 h-3" /> Chờ xử lý
                   </span>
                 )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function CheckSquare({ className }: { className?: string }) {
  return (
    <svg className={className} 
      viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
    >
      <polyline points="9 11 12 14 22 4" />
      <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
    </svg>
  );
}
