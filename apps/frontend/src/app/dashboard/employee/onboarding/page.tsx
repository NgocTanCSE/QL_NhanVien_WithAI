'use client';

export const dynamic = 'force-dynamic';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { CheckCircle2, Circle, Clock, ShieldAlert, Sparkles, SquareCheck } from 'lucide-react';
import { toast } from 'sonner';

export default function OnboardingPage() {
  const queryClient = useQueryClient();

  const { data: tasks, isLoading } = useQuery<any[]>({
    queryKey: ['my-onboarding'],
    queryFn: async () => {
      const res = await api.get('/employees/onboarding');
      return res.data;
    } });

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
      
      <div className="snow-card relative">
        <Sparkles className="absolute top-4 right-4 w-14 h-14 text-muted-foreground/20" />
        <h2 className="text-2xl font-black text-foreground mb-2">Chào mừng bạn gia nhập!</h2>
        <p className="text-muted-foreground font-medium text-sm max-w-lg mb-6">
          Hãy hoàn thành các bước dưới đây để quá trình nhận việc và làm quen văn hoá công ty diễn ra suôn sẻ nhất.
        </p>

        <div className="bg-secondary/60 rounded-[12px] p-4 flex items-center gap-4">
           <div className="w-16 h-16 rounded-full bg-secondary border-4 border-background flex flex-col items-center justify-center shrink-0">
             <span className="text-lg font-black text-foreground">{progressPercent}%</span>
           </div>
           <div className="flex-1">
             <h4 className="font-bold text-sm text-foreground mb-1">Tiến trình hội nhập</h4>
             <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
               <div className="h-full bg-foreground rounded-full transition-all duration-1000" style={{ width: `${progressPercent}%` }} />
             </div>
             <p className="text-xs mt-1 text-muted-foreground/60 font-medium uppercase tracking-widest">{completedCount} / {totalCount} công việc hoàn thành</p>
           </div>
        </div>
      </div>

      <div className="space-y-4">
        <h3 className="font-bold text-lg text-[#1C1C1C] flex items-center gap-2">
          <SquareCheck className="w-5 h-5 text-indigo-500" /> Checklist cần làm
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
                role="button"
                tabIndex={0}
                onClick={() => toggleMutation.mutate({ id: task.id, isCompleted: !task.isCompleted })}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleMutation.mutate({ id: task.id, isCompleted: !task.isCompleted }); } }}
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
