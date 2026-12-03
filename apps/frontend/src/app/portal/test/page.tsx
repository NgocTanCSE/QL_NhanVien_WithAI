'use client';

export const dynamic = 'force-dynamic';

import { useState, useEffect, useCallback, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import {
  ChevronRight,
  ChevronLeft,
  CheckCircle2,
  AlertCircle,
  Timer,
  Loader2,
  ClipboardList
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import api from '@/lib/api';

interface Question {
  id: string;
  text: string;
  options: string[];
}

interface QuizData {
  id: string;
  title: string;
  description: string;
  duration: number;
  questionCount: number;
  questions: Question[];
}

function AssessmentTestInner() {
  const searchParams = useSearchParams();
  const categoryParam = searchParams.get('category');
  const testId = searchParams.get('test') || searchParams.get('testId') || '';

  const [quiz, setQuiz] = useState<QuizData | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [timeLeft, setTimeLeft] = useState(2700);
  const [isFinished, setIsFinished] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitFailed, setSubmitFailed] = useState(false);
  const [result, setResult] = useState<{ score: number; correct: number; total: number } | null>(null);
  const [localResult, setLocalResult] = useState<{ answered: number; total: number } | null>(null);
  const router = useRouter();

  useEffect(() => {
    const fetchQuiz = async () => {
      try {
        let category = categoryParam;

        // Có ?test=<uuid> → lấy test thật, đọc category từ testUrl nếu thiếu param
        if (!category && testId) {
          const testRes = await api.get(`/tests/${testId}`);
          try {
            category = new URL(testRes.data.testUrl, window.location.origin).searchParams.get('category');
          } catch {
            category = null;
          }
        }
        if (!category) category = 'frontend';

        const res = await api.get(`/tests/quiz/${category}`);
        setQuiz(res.data);
        setTimeLeft((res.data.duration || 30) * 60);
      } catch {
        toast.error('Không thể tải câu hỏi quiz');
      } finally {
        setLoading(false);
      }
    };
    fetchQuiz();
  }, [categoryParam, testId]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleAnswer = (optionIndex: number) => {
    if (!quiz) return;
    setAnswers(prev => ({ ...prev, [quiz.questions[currentQuestion].id]: optionIndex }));
  };

  const buildPayload = useCallback(
    () => Object.entries(answers).map(([questionId, answer]) => ({ questionId, answer })),
    [answers]
  );

  const handleFinish = useCallback(async () => {
    if (isFinished) return;
    setIsFinished(true);

    // Không có testId → chỉ hiện kết quả local, KHÔNG gọi submit
    if (!testId) {
      setLocalResult({ answered: Object.keys(answers).length, total: quiz?.questions.length || 0 });
      toast.success('Bài thi đã hoàn tất!');
      setTimeout(() => router.push('/portal/status'), 3000);
      return;
    }

    setSubmitting(true);
    setSubmitFailed(false);
    // Server chấm điểm — CHỈ toast.success khi response 2xx
    try {
      const res = await api.put(`/tests/${testId}/submit`, { answers: buildPayload() });
      setResult(res.data);
      toast.success('Bài thi đã được nộp thành công!');
      setTimeout(() => router.push('/portal/status'), 3000);
    } catch {
      setSubmitFailed(true);
      toast.error('Nộp bài thất bại. Vui lòng thử lại.');
      // KHÔNG tự chuyển trang khi lỗi
    } finally {
      setSubmitting(false);
    }
  }, [isFinished, testId, answers, quiz, router, buildPayload]);

  useEffect(() => {
    if (timeLeft <= 0 && !isFinished) {
      handleFinish();
      return;
    }
    const timer = setInterval(() => {
      setTimeLeft(prev => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [timeLeft, isFinished, handleFinish]);

  const retrySubmit = async () => {
    if (submitting) return;
    setSubmitting(true);
    setSubmitFailed(false);
    try {
      const res = await api.put(`/tests/${testId}/submit`, { answers: buildPayload() });
      setResult(res.data);
      toast.success('Bài thi đã được nộp thành công!');
      setTimeout(() => router.push('/portal/status'), 3000);
    } catch {
      setSubmitFailed(true);
      toast.error('Nộp bài thất bại. Vui lòng thử lại.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F7F9FB] flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-[#1C1C1C]/20 mx-auto mb-4" />
          <p className="text-xs font-bold text-[#1C1C1C]/40 uppercase tracking-widest">Đang tải câu hỏi...</p>
        </div>
      </div>
    );
  }

  if (!quiz) {
    return (
      <div className="min-h-screen bg-[#F7F9FB] flex items-center justify-center p-6">
        <div className="text-center">
          <AlertCircle className="w-12 h-12 text-red-400 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-[#1C1C1C] mb-2">Không tìm thấy bài thi</h1>
          <p className="text-[#1C1C1C]/40 mb-6">Danh mục quiz không hợp lệ hoặc chưa có sẵn.</p>
          <Button onClick={() => router.push('/portal/status')} className="bg-[#1C1C1C] text-white rounded-xl">
            Quay lại
          </Button>
        </div>
      </div>
    );
  }

  if (isFinished) {
    if (submitFailed) {
      return (
        <div className="min-h-screen bg-[#F7F9FB] flex items-center justify-center p-6">
          <div className="text-center">
            <div className="w-20 h-20 bg-red-500/10 rounded-[28px] flex items-center justify-center mx-auto mb-6">
              <AlertCircle className="w-10 h-10 text-red-500" />
            </div>
            <h1 className="text-3xl font-bold text-[#1C1C1C] tracking-tight">Nộp bài thất bại</h1>
            <p className="text-[#1C1C1C]/40 mt-3 font-medium">Bài làm của bạn chưa được gửi đi. Vui lòng thử lại.</p>
            <Button
              onClick={retrySubmit}
              disabled={submitting}
              className="mt-6 bg-[#1C1C1C] text-white hover:bg-[#1C1C1C]/90 rounded-xl h-12 px-10 font-bold text-xs uppercase tracking-widest shadow-lg shadow-[#1C1C1C]/10"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
              Thử nộp lại
            </Button>
          </div>
        </div>
      );
    }

    return (
      <div className="min-h-screen bg-[#F7F9FB] flex items-center justify-center p-6">
        <div className="text-center animate-in zoom-in duration-500">
           <div className="w-20 h-20 bg-[#BAEDBD] rounded-[28px] flex items-center justify-center mx-auto mb-6 shadow-xl shadow-emerald-500/10">
              <CheckCircle2 className="w-10 h-10 text-[#1C1C1C]" />
           </div>
           <h1 className="text-3xl font-bold text-[#1C1C1C] tracking-tight">Bài thi hoàn tất!</h1>
           {result && (
             <p className="text-[#1C1C1C] mt-3 font-bold text-lg">
               Điểm của bạn: {result.score} / 100 ({result.correct}/{result.total} câu đúng)
             </p>
           )}
           {localResult && (
             <p className="text-[#1C1C1C] mt-3 font-medium">
               Bạn đã trả lời {localResult.answered}/{localResult.total} câu hỏi.
             </p>
           )}
           {!result && !localResult && (
             <p className="text-[#1C1C1C]/40 mt-3 font-medium">Kết quả của bạn đang được hệ thống chấm điểm và gửi tới HR.</p>
           )}
           <p className="text-[10px] font-bold text-[#1C1C1C]/20 uppercase tracking-widest mt-8 italic">Đang chuyển hướng về trang trạng thái...</p>
        </div>
      </div>
    );
  }

  const questions = quiz.questions;
  const progressValue = ((currentQuestion + 1) / questions.length) * 100;

  return (
    <div className="min-h-screen bg-[#F7F9FB] flex flex-col">
      <header className="bg-white border-b border-[#1C1C1C]/5 px-8 py-4 sticky top-0 z-50">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
           <div className="flex items-center gap-4">
              <div className="w-10 h-10 bg-[#1C1C1C] rounded-xl flex items-center justify-center shadow-lg shadow-[#1C1C1C]/10">
                 <ClipboardList className="w-5 h-5 text-white" />
              </div>
              <div>
                 <h2 className="text-sm font-bold text-[#1C1C1C]">{quiz.title}</h2>
                 <p className="text-[10px] font-bold text-[#1C1C1C]/40 uppercase tracking-widest">{quiz.description}</p>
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
        <div className="space-y-3">
           <div className="flex justify-between text-[10px] font-bold text-[#1C1C1C]/40 uppercase tracking-widest px-1">
              <span>Câu hỏi {currentQuestion + 1} / {questions.length}</span>
              <span>{Math.round(progressValue)}% Hoàn thành</span>
           </div>
           <Progress value={progressValue} className="h-2 bg-[#F7F9FB] rounded-full overflow-hidden" />
        </div>

        <div className="flex-1 animate-in fade-in slide-in-from-right-5 duration-500">
           <Card className="rounded-[32px] border-none shadow-xl shadow-[#1C1C1C]/5 bg-white overflow-hidden min-h-[400px] flex flex-col">
              <CardContent className="p-10 flex flex-col flex-1">
                 <h3 className="text-xl font-bold text-[#1C1C1C] leading-tight mb-10">
                    {questions[currentQuestion].text}
                 </h3>

                 <div className="grid grid-cols-1 gap-4 flex-1">
                    {questions[currentQuestion].options.map((option, idx) => (
                      <button
                        key={idx}
                        onClick={() => handleAnswer(idx)}
                        className={cn(
                          "group p-6 rounded-2xl border-2 text-left transition-all duration-200 flex items-center justify-between",
                          answers[questions[currentQuestion].id] === idx
                            ? "bg-[#1C1C1C] border-[#1C1C1C] text-white shadow-lg shadow-[#1C1C1C]/10"
                            : "bg-white border-[#F7F9FB] hover:border-[#1C1C1C]/10 text-[#1C1C1C]/60"
                        )}
                      >
                         <span className="text-sm font-bold">{option}</span>
                         <div className={cn(
                           "w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all",
                           answers[questions[currentQuestion].id] === idx
                             ? "bg-white border-white"
                             : "border-[#F7F9FB] group-hover:border-[#1C1C1C]/10"
                         )}>
                            {answers[questions[currentQuestion].id] === idx && <div className="w-2 h-2 bg-[#1C1C1C] rounded-full" />}
                         </div>
                      </button>
                    ))}
                 </div>
              </CardContent>
           </Card>
        </div>

        <div className="flex items-center justify-between mt-auto py-6 border-t border-[#1C1C1C]/5">
           <Button
            variant="ghost"
            disabled={currentQuestion === 0}
            onClick={() => setCurrentQuestion(prev => prev - 1)}
            className="rounded-xl h-12 px-6 font-bold text-xs uppercase tracking-widest text-[#1C1C1C]/40 hover:text-[#1C1C1C] gap-2"
           >
              <ChevronLeft className="w-4 h-4" /> Câu trước
           </Button>

           {currentQuestion === questions.length - 1 ? (
             <Button
              onClick={handleFinish}
              disabled={submitting}
              className="bg-[#1C1C1C] text-white hover:bg-[#1C1C1C]/90 rounded-xl h-12 px-10 font-bold text-xs uppercase tracking-widest shadow-lg shadow-[#1C1C1C]/10"
             >
                {submitting ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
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
/**
 * useSearchParams() bắt buộc có <Suspense> khi prerender tĩnh (Next.js):
 * không có thì build fail "missing-suspense-with-csr-bailout" ở route /portal/test.
 * Suspense fallback = null (client tự hiện skeleton theo loading state).
 */
export default function AssessmentTestPage() {
  return (
    <Suspense fallback={null}>
      <AssessmentTestInner />
    </Suspense>
  );
}
