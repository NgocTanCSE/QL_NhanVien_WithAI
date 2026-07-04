'use client';

export const dynamic = 'force-dynamic';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { CandidateCard } from '@/components/pipeline/candidate-card';
import { toast } from 'sonner';
import { Search, Filter, Plus, Briefcase, ChevronDown, Zap, Calendar as CalendarIcon, Loader2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from '@/hooks/use-auth';
import { cn } from '@/lib/utils';
import { Dialog, DialogTrigger, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { LoadingSkeleton } from '@/components/ui/loading-skeleton';

const STAGES = [
  { id: 'NEW', title: 'Hồ sơ mới', colorClass: 'data-[state=active]:bg-gray-800 data-[state=active]:text-white' },
  { id: 'SCREENING', title: 'Sàng lọc', colorClass: 'data-[state=active]:bg-blue-600 data-[state=active]:text-white' },
  { id: 'REVIEWING', title: 'Đang duyệt', colorClass: 'data-[state=active]:bg-indigo-600 data-[state=active]:text-white' },
  { id: 'INTERVIEW', title: 'Phỏng vấn', colorClass: 'data-[state=active]:bg-purple-600 data-[state=active]:text-white' },
  { id: 'OFFER', title: 'Mời làm việc', colorClass: 'data-[state=active]:bg-orange-500 data-[state=active]:text-white' },
  { id: 'HIRED', title: 'Đã tuyển', colorClass: 'data-[state=active]:bg-emerald-600 data-[state=active]:text-white' },
  { id: 'REJECTED', title: 'Từ chối', colorClass: 'data-[state=active]:bg-red-600 data-[state=active]:text-white' },
];

export default function PipelinePage() {
  const { isHR, isAdmin } = useAuth();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('NEW');
  const [dateFilter, setDateFilter] = useState('');
  const [isCandidateDialogOpen, setIsCandidateDialogOpen] = useState(false);
  const [candidateForm, setCandidateForm] = useState({ fullName: '', email: '', phone: '', source: 'DIRECT' });
  const [candidateLoading, setCandidateLoading] = useState(false);

  // Fetch Jobs
  const { data: jobs } = useQuery<any[]>({
    queryKey: ['pipeline-jobs'],
    queryFn: async () => {
      const res = await api.get('/jobs');
      return res.data;
    }
  });

  // Fetch Applications
  const { data: applications, isLoading } = useQuery<any[]>({
    queryKey: ['applications', selectedJobId],
    queryFn: async () => {
      const res = await api.get('/applications', { params: { jobId: selectedJobId || undefined } });
      return res.data;
    }
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string, status: string }) => {
      return api.put(`/applications/${id}/status`, { status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['applications'] });
      toast.success('Đã cập nhật trạng thái ứng viên');
    }
  });

  const handleCreateCandidate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCandidateLoading(true);
    try {
      await api.post('/candidates', candidateForm);
      toast.success('Đã tạo ứng viên mới');
      setIsCandidateDialogOpen(false);
      setCandidateForm({ fullName: '', email: '', phone: '', source: 'DIRECT' });
    } catch (err) {
      toast.error('Lỗi khi tạo ứng viên');
    } finally {
      setCandidateLoading(false);
    }
  };

  if (isLoading) return (
    <div className="space-y-6">
      <LoadingSkeleton type="list" rows={6} />
    </div>
  );

  if (!isHR && !isAdmin) {
    return null; // Layout guard redirects
  }

  const filteredApps = applications?.filter(app => {
    const matchesSearch = app.candidate.fullName.toLowerCase().includes(search.toLowerCase()) ||
                         app.candidate.email.toLowerCase().includes(search.toLowerCase());
    const matchesDate = !dateFilter || (app.appliedAt && app.appliedAt.startsWith(dateFilter));
    return matchesSearch && matchesDate;
  }) || [];

  const currentJob = jobs?.find(j => j.id === selectedJobId);

  return (
    <div className="h-full flex flex-col gap-6 animate-in fade-in duration-700 pb-10">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
           <h2 className="text-3xl font-extrabold tracking-tight text-[#1C1C1C] font-outfit">Pipeline Tuyển Dụng</h2>
           <p className="text-sm font-medium text-[#1C1C1C]/40 mt-1 uppercase tracking-widest">
            Theo dõi ứng viên: <span className="text-[#1C1C1C] font-bold">{currentJob?.title || 'Tất cả vị trí'}</span>
           </p>
        </div>
        
        <div className="flex flex-wrap items-center gap-3">
            <div className="relative group">
               <select 
                 className="h-10 pl-10 pr-4 bg-white border border-[#1C1C1C]/10 rounded-2xl text-[11px] font-bold uppercase tracking-wider appearance-none cursor-pointer hover:border-[#1C1C1C]/30 transition-all outline-none"
                 value={selectedJobId || ''}
                 onChange={(e) => setSelectedJobId(e.target.value || null)}
               >
                 <option value="">Tất cả vị trí</option>
                 {jobs?.map(job => (
                   <option key={job.id} value={job.id}>{job.title}</option>
                 ))}
               </select>
               <Briefcase className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#1C1C1C]/20" />
               <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#1C1C1C]/20 pointer-events-none" />
            </div>

            <div className="relative">
               <Input 
                 type="date"
                 value={dateFilter}
                 onChange={(e) => setDateFilter(e.target.value)}
                 className="h-10 pl-10 bg-white border border-[#1C1C1C]/10 text-xs font-bold rounded-2xl focus-visible:ring-1 focus-visible:ring-[#1C1C1C]/10 w-44" 
               />
               <CalendarIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#1C1C1C]/20" />
            </div>

            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#1C1C1C]/20" />
              <Input 
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm tên ứng viên..." 
                className="w-56 h-10 pl-10 bg-white border-[#1C1C1C]/10 text-xs font-semibold rounded-2xl focus-visible:ring-1 focus-visible:ring-[#1C1C1C]/10" 
              />
            </div>
            
            <Button variant="ghost" size="sm" className="h-8 text-[10px] font-bold text-[#1C1C1C]/40 mr-2" onClick={() => setIsCandidateDialogOpen(true)}>
  <Plus className="w-4 h-4 mr-2" /> Thêm Ứng viên
</Button>

        </div>
      </div>

      <Tabs defaultValue="NEW" className="w-full" onValueChange={setActiveTab}>
        <div className="bg-white/50 backdrop-blur-md p-1.5 rounded-[22px] border border-[#1C1C1C]/5 inline-flex mb-4">
          <TabsList className="bg-transparent gap-1">
            {STAGES.map(stage => (
              <TabsTrigger 
                key={stage.id} 
                value={stage.id}
                className={cn(
                  "rounded-2xl px-6 h-9 text-[10px] font-bold uppercase tracking-widest transition-all duration-300",
                  stage.colorClass,
                  activeTab !== stage.id && "text-[#1C1C1C]/60 hover:bg-[#1C1C1C]/5"
                )}
              >
                {stage.title}
                <Badge variant="secondary" className="ml-2 bg-[#1C1C1C]/5 text-[#1C1C1C]/60 group-data-[state=active]:bg-white/20 group-data-[state=active]:text-white border-none text-[9px]">
                  {filteredApps.filter(app => app.status === stage.id).length}
                </Badge>
              </TabsTrigger>
            ))}
          </TabsList>
        </div>

        {STAGES.map(stage => {
          const stageApps = filteredApps.filter(app => app.status === stage.id);
          return (
            <TabsContent key={stage.id} value={stage.id} className="mt-0 outline-none animate-in fade-in slide-in-from-bottom-2 duration-500">
              {stageApps.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                  {stageApps.map(app => (
                    <CandidateCard 
                      key={app.id}
                      id={app.id}
                      candidateId={app.candidate.id}
                      name={app.candidate.fullName}
                      email={app.candidate.email}
                      score={app.aiMatchingScore || 0}
                      date={app.appliedAt || app.createdAt}
                      cvUrl={app.candidate.cvUrl}
                      initialNotes={app.notes}
                      initialStatus={app.status}
                      initialEvaluationScore={app.evaluationScore}
                      aiAnalysis={app.aiAnalysis}
                    />
                  ))}
                  {/* Removed: Add Candidate Placeholder Card */}

                </div>
              ) : (
                <div className="h-[40vh] border-2 border-dashed border-[#1C1C1C]/5 rounded-[32px] flex flex-col items-center justify-center text-center p-12">
                   <div className="w-16 h-16 rounded-3xl bg-[#1C1C1C]/5 flex items-center justify-center mb-4">
                      <Zap className="w-8 h-8 text-[#1C1C1C]/10" />
                   </div>
                   <h3 className="text-sm font-bold text-[#1C1C1C]">Chưa có ứng viên nào</h3>
                   <p className="text-xs text-[#1C1C1C]/40 mt-1 uppercase tracking-widest font-bold">Giai đoạn: {stage.title}</p>
                    <Button 
                      className="mt-6 bg-[#1C1C1C]/5 hover:bg-[#1C1C1C]/10 text-[#1C1C1C] rounded-xl h-9 text-[10px] font-bold uppercase tracking-widest px-6 shadow-none"
                    >
                      Tiếp tục tìm kiếm
                    </Button>
                </div>
              )}
            </TabsContent>
          );
        })}
      </Tabs>
      {/* Add Candidate Dialog */}
      <Dialog open={isCandidateDialogOpen} onOpenChange={setIsCandidateDialogOpen}>

        <DialogContent className="sm:max-w-[500px] bg-white rounded-[24px] border-none shadow-2xl">
          <form onSubmit={handleCreateCandidate}>
            <DialogHeader>
              <DialogTitle className="text-xl font-black">Thêm Ứng viên mới</DialogTitle>
              <DialogDescription className="text-xs font-bold text-[#1C1C1C]/40 uppercase tracking-widest">
                Nhập thông tin cơ bản; email xác thực sẽ được gửi.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-6">
              <Input placeholder="Họ và tên" value={candidateForm.fullName} onChange={e => setCandidateForm({ ...candidateForm, fullName: e.target.value })} />
              <Input placeholder="Email" type="email" value={candidateForm.email} onChange={e => setCandidateForm({ ...candidateForm, email: e.target.value })} />
              <Input placeholder="Số điện thoại" value={candidateForm.phone} onChange={e => setCandidateForm({ ...candidateForm, phone: e.target.value })} />
              <select className="h-10 bg-white border border-[#1C1C1C]/10 rounded-xl px-3" value={candidateForm.source} onChange={e => setCandidateForm({ ...candidateForm, source: e.target.value })}>
                <option value="DIRECT">Direct</option>
                <option value="FACEBOOK">Facebook</option>
                <option value="LINKEDIN">LinkedIn</option>
                <option value="OTHER">Other</option>
              </select>
            </div>
            <DialogFooter>
              <Button type="submit" disabled={candidateLoading} className="w-full h-12 bg-[#1C1C1C] hover:bg-[#1C1C1C]/90 text-white rounded-xl font-bold text-xs uppercase tracking-widest">
                {candidateLoading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                {candidateLoading ? 'Đang tạo...' : 'Tạo ứng viên'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
