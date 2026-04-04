'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Card, CardContent } from '@/components/ui/card';
import { 
  Clock, 
  ChevronRight, 
  ChevronLeft, 
  CheckCircle2, 
  AlertCircle,
  Timer
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

const QUESTIONS = [
  {
    id: 1,
    text: "React component nào được sử dụng để tối ưu hóa việc render danh sách lớn?",
    options: ["React.memo", "React.Fragment", "React.Profiler", "React.Lazy"],
    correct: 0
  },
  {
    id: 2,
    text: "Hook nào được sử dụng để xử lý side effects trong functional component?",
    options: ["useMemo", "useCallback", "useEffect", "useReducer"],
    correct: 2
  },
  {
    id: 3,
    text: "Trong TypeScript, 'interface' khác gì so với 'type'?",
    options: ["Interface không thể mở rộng", "Type không thể dùng cho class", "Interface hỗ trợ declaration merging", "Không có sự khác biệt"],
    correct: 2
  },
  {
    id: 4,
    text: "Next.js hỗ trợ những phương thức rendering nào?",
    options: ["Chỉ SSR", "Chỉ CSR", "SSR, SSG, ISR và CSR", "Chỉ SSG"],
    correct: 2
  }
];

export default function AssessmentTestPage() {
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [timeLeft, setTimeLeft] = useState(2700); // 45 minutes in seconds
  const [isFinished, setIsFinished] = useState(false);
  const router = useRouter();

  useEffect(() => {
    if (timeLeft <= 0) {
      handleFinish();
      return;
    }
    const timer = setInterval(() => {
      setTimeLeft(prev => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [timeLeft]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleAnswer = (optionIndex: number) => {
    setAnswers(prev => ({ ...prev, [QUESTIONS[currentQuestion].id]: optionIndex }));
  };

  const handleFinish = () => {
    setIsFinished(true);
    toast.success('Bài thi đã được nộp thành công!');
    setTimeout(() => {
      router.push('/portal/status');
    }, 3000);
  };

  if (isFinished) {
    return (
      <div className="min-h-screen bg-[#F7F9FB] flex items-center justify-center p-6">
        <div className="text-center animate-in zoom-in duration-500">
           <div className="w-20 h-20 bg-[#BAEDBD] rounded-[28px] flex items-center justify-center mx-auto mb-6 shadow-xl shadow-emerald-500/10">
              <CheckCircle2 className="w-10 h-10 text-[#1C1C1C]" />
           </div>
           <h1 className="text-3xl font-bold text-[#1C1C1C] tracking-tight">Bài thi hoàn tất!</h1>
           <p className="text-[#1C1C1C]/40 mt-3 font-medium">Kết quả của bạn đang được hệ thống chấm điểm và gửi tới HR.</p>
           <p className="text-[10px] font-bold text-[#1C1C1C]/20 uppercase tracking-widest mt-8 italic">Đang chuyển hướng về trang trạng thái...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F9FB] flex flex-col">
      {/* Test Header */}
      <header className="bg-white border-b border-[#1C1C1C]/5 px-8 py-4 sticky top-0 z-50">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
           <div className="flex items-center gap-4">
              <div className="w-10 h-10 bg-[#1C1C1C] rounded-xl flex items-center justify-center shadow-lg shadow-[#1C1C1C]/10">
                 <ClipboardListIcon className="w-5 h-5 text-white" />
              </div>
              <div>
                 <h2 className="text-sm font-bold text-[#1C1C1C]">Kỹ năng Frontend (React/TS)</h2>
                 <p className="text-[10px] font-bold text-[#1C1C1C]/40 uppercase tracking-widest">Ứng viên: Nguyễn Văn A</p>
              </div>
           </div>
           
           <div className={cn(
             "flex items-center gap-3 px-4 py-2 rounded-xl border font-bold text-sm transition-colors",
             timeLeft < 300 ? "bg-red-50 border-red-100 text-red-500 animate-pulse" : "bg-[#F7F9FB] border-[#1C1C1C]/5 text-[#1C1C1C]"
           )}>
              <Timer className="w-4 h-4" />
              {formatTime(timeLeft)}
           </div>
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto p-8 flex flex-col gap-8">
        {/* Progress Bar */}
        <div className="space-y-3">
           <div className="flex justify-between text-[10px] font-bold text-[#1C1C1C]/40 uppercase tracking-widest px-1">
              <span>Câu hỏi {currentQuestion + 1} / {QUESTIONS.length}</span>
              <span>{Math.round(((currentQuestion + 1) / QUESTIONS.length) * 100)}% Hoàn thành</span>
           </div>
           <Progress value={((currentQuestion + 1) / QUESTIONS.length) * 100} className="h-2 bg-[#F7F9FB] rounded-full overflow-hidden" />
        </div>

        {/* Question Card */}
        <div className="flex-1 animate-in fade-in slide-in-from-right-5 duration-500">
           <Card className="rounded-[32px] border-none shadow-xl shadow-[#1C1C1C]/5 bg-white overflow-hidden min-h-[400px] flex flex-col">
              <CardContent className="p-10 flex flex-col flex-1">
                 <h3 className="text-xl font-bold text-[#1C1C1C] leading-tight mb-10">
                    {QUESTIONS[currentQuestion].text}
                 </h3>
                 
                 <div className="grid grid-cols-1 gap-4 flex-1">
                    {QUESTIONS[currentQuestion].options.map((option, idx) => (
                      <button
                        key={idx}
                        onClick={() => handleAnswer(idx)}
                        className={cn(
                          "group p-6 rounded-2xl border-2 text-left transition-all duration-200 flex items-center justify-between",
                          answers[QUESTIONS[currentQuestion].id] === idx 
                            ? "bg-[#1C1C1C] border-[#1C1C1C] text-white shadow-lg shadow-[#1C1C1C]/10" 
                            : "bg-white border-[#F7F9FB] hover:border-[#1C1C1C]/10 text-[#1C1C1C]/60"
                        )}
                      >
                         <span className="text-sm font-bold">{option}</span>
                         <div className={cn(
                           "w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all",
                           answers[QUESTIONS[currentQuestion].id] === idx 
                             ? "bg-white border-white" 
                             : "border-[#F7F9FB] group-hover:border-[#1C1C1C]/10"
                         )}>
                            {answers[QUESTIONS[currentQuestion].id] === idx && <div className="w-2 h-2 bg-[#1C1C1C] rounded-full" />}
                         </div>
                      </button>
                    ))}
                 </div>
              </CardContent>
           </Card>
        </div>

        {/* Footer Navigation */}
        <div className="flex items-center justify-between mt-auto py-6 border-t border-[#1C1C1C]/5">
           <Button 
            variant="ghost" 
            disabled={currentQuestion === 0}
            onClick={() => setCurrentQuestion(prev => prev - 1)}
            className="rounded-xl h-12 px-6 font-bold text-xs uppercase tracking-widest text-[#1C1C1C]/40 hover:text-[#1C1C1C] gap-2"
           >
              <ChevronLeft className="w-4 h-4" /> Câu trước
           </Button>

           {currentQuestion === QUESTIONS.length - 1 ? (
             <Button 
              onClick={handleFinish}
              className="bg-[#1C1C1C] text-white hover:bg-[#1C1C1C]/90 rounded-xl h-12 px-10 font-bold text-xs uppercase tracking-widest shadow-lg shadow-[#1C1C1C]/10"
             >
                Nộp bài thi
             </Button>
           ) : (
             <Button 
              onClick={() => setCurrentQuestion(prev => prev + 1)}
              className="bg-[#1C1C1C] text-white hover:bg-[#1C1C1C]/90 rounded-xl h-12 px-8 font-bold text-xs uppercase tracking-widest shadow-lg shadow-[#1C1C1C]/10 gap-2"
             >
                Câu tiếp theo <ChevronRight className="w-4 h-4" />
             </Button>
           )}
        </div>
      </main>

      <div className="bg-[#1C1C1C]/5 p-4 text-center">
         <div className="flex items-center justify-center gap-2 text-[10px] font-bold text-[#1C1C1C]/20 uppercase tracking-widest">
            <AlertCircle className="w-3 h-3" />
            Hệ thống đang ghi lại quá trình làm bài của bạn để đảm bảo tính công bằng.
         </div>
      </div>
    </div>
  );
}

function ClipboardListIcon(props: any) {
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
      <rect width="8" height="4" x="8" y="2" rx="1" ry="1" />
      <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
      <path d="M12 11h4" />
      <path d="M12 16h4" />
      <path d="M8 11h.01" />
      <path d="M8 16h.01" />
    </svg>
  )
}

/** Progress UI Component Mock (Usually from shadcn/ui) */
function Progress({ value, className }: { value: number, className?: string }) {
  return (
    <div className={cn("w-full bg-gray-200 rounded-full", className)}>
      <div 
        className="bg-[#1C1C1C] h-full transition-all duration-500" 
        style={{ width: `${value}%` }}
      />
    </div>
  );
}
