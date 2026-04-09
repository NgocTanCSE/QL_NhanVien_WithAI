'use client';

import { useState, useEffect } from 'react';
import { 
  DndContext, 
  DragOverlay, 
  closestCorners, 
  KeyboardSensor, 
  PointerSensor, 
  useSensor, 
  useSensors,
  DragStartEvent,
  DragOverEvent,
  DragEndEvent,
} from '@dnd-kit/core';
import { 
  arrayMove, 
  sortableKeyboardCoordinates, 
} from '@dnd-kit/sortable';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { PipelineColumn } from '@/components/pipeline/pipeline-column';
import { CandidateCard } from '@/components/pipeline/candidate-card';
import { toast } from 'sonner';
import { Loader2, Search, Filter, Plus } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

const STAGES = [
  { id: 'NEW', title: 'Hồ sơ mới' },
  { id: 'SCREENING', title: 'Sàng lọc' },
  { id: 'INTERVIEW', title: 'Phỏng vấn' },
  { id: 'OFFER', title: 'Mời làm việc' },
  { id: 'HIRED', title: 'Đã tuyển' },
  { id: 'REJECTED', title: 'Từ chối' },
];

export default function PipelinePage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [activeId, setActiveId] = useState<string | null>(null);
  const [columns, setColumns] = useState<Record<string, any[]>>({});
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // Fetch Jobs for the filter
  const { data: jobs } = useQuery<any[]>({
    queryKey: ['pipeline-jobs'],
    queryFn: async () => {
      const res = await api.get('/jobs');
      return res.data;
    }
  });

  // Fetch Applications (with optional jobId filter)
  const { data: applications, isLoading } = useQuery<any[]>({
    queryKey: ['applications', selectedJobId],
    queryFn: async () => {
      const res = await api.get('/applications', { params: { jobId: selectedJobId || undefined } });
      return res.data;
    }
  });

  useEffect(() => {
    if (applications) {
      const filteredApps = applications.filter(app => 
        app.candidate.fullName.toLowerCase().includes(search.toLowerCase()) ||
        app.candidate.email.toLowerCase().includes(search.toLowerCase())
      );

      const initialColumns: Record<string, any[]> = {};
      STAGES.forEach(stage => {
        initialColumns[stage.id] = filteredApps
          .filter(app => app.status === stage.id)
          .map(app => ({
            id: app.id,
            name: app.candidate.fullName,
            email: app.candidate.email,
            score: app.aiMatchingScore || 0,
            date: app.appliedAt || app.createdAt,
            cvUrl: app.candidate.cvUrl
          }));
      });
      setColumns(initialColumns);
    }
  }, [applications, search]);

  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string, status: string }) => {
      return api.put(`/applications/${id}/status`, { status });
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['applications'] });
    },
    onError: (error) => {
      toast.error('Không thể cập nhật trạng thái ứng viên');
    }
  });

  const findContainer = (id: string) => {
    if (activeId === id) return findContainerByItemId(id);
    if (id in columns) return id;
    return findContainerByItemId(id);
  };

  const findContainerByItemId = (itemId: string) => {
    return Object.keys(columns).find(key => columns[key].some(item => item.id === itemId));
  };

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id as string);
  };

  const handleDragOver = (event: DragOverEvent) => {
    const { active, over } = event;
    const overId = over?.id;

    if (!overId || active.id === overId) return;

    const activeContainer = findContainer(active.id as string);
    const overContainer = findContainer(overId as string);

    if (!activeContainer || !overContainer || activeContainer === overContainer) return;

    setColumns(prev => {
      const activeItems = prev[activeContainer];
      const overItems = prev[overContainer];

      const activeIndex = activeItems.findIndex(item => item.id === active.id);
      const overIndex = overItems.findIndex(item => item.id === overId);

      let newIndex;
      if (overId in prev) {
        newIndex = overItems.length + 1;
      } else {
        const isBelowLastItem = over && overIndex === overItems.length - 1;
        const modifier = isBelowLastItem ? 1 : 0;
        newIndex = overIndex >= 0 ? overIndex + modifier : overItems.length + 1;
      }

      return {
        ...prev,
        [activeContainer]: [...prev[activeContainer].filter(item => item.id !== active.id)],
        [overContainer]: [
          ...prev[overContainer].slice(0, newIndex),
          activeItems[activeIndex],
          ...prev[overContainer].slice(newIndex)
        ]
      };
    });
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    const activeId = active.id as string;
    const overId = over?.id as string;

    const activeContainer = findContainer(activeId);
    const overContainer = findContainer(overId);

    if (!activeContainer || !overContainer || activeContainer !== overContainer) {
       if (overContainer) {
          updateStatusMutation.mutate({ id: activeId, status: overContainer });
          toast.info(`Đã chuyển ứng viên sang trạng thái ${STAGES.find(s => s.id === overContainer)?.title}`);
       }
    } else {
      const activeIndex = columns[activeContainer].findIndex(item => item.id === activeId);
      const overIndex = columns[overContainer].findIndex(item => item.id === overId);

      if (activeIndex !== overIndex) {
        setColumns(prev => ({
          ...prev,
          [activeContainer]: arrayMove(prev[activeContainer], activeIndex, overIndex)
        }));
      }
    }

    setActiveId(null);
  };

  if (isLoading) return (
    <div className="h-[60vh] flex flex-col items-center justify-center opacity-40">
       <Loader2 className="w-12 h-12 animate-spin mb-4" />
       <p className="text-xs font-bold uppercase tracking-widest">Đang tải Pipeline...</p>
    </div>
  );

  const currentJob = jobs?.find(j => j.id === selectedJobId);

  return (
    <div className="h-full flex flex-col gap-6 animate-in fade-in duration-700">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
           <h2 className="text-2xl font-bold tracking-tight text-[#1C1C1C]">Pipeline Ứng viên</h2>
           <p className="text-sm text-[#1C1C1C]/40 mt-1">Dành cho tin tuyển dụng: <span className="font-bold text-[#1C1C1C]">{currentJob?.title || 'Tất cả vị trí'}</span></p>
        </div>
        
        <div className="flex items-center gap-3">
            <select 
              className="h-9 px-3 bg-white border border-[#1C1C1C]/10 rounded-xl text-[10px] font-bold uppercase tracking-widest focus:ring-1 focus:ring-[#1C1C1C]/20 outline-none"
              value={selectedJobId || ''}
              onChange={(e) => setSelectedJobId(e.target.value)}
            >
              <option value="">Tất cả vị trí</option>
              {jobs?.map(job => (
                <option key={job.id} value={job.id}>{job.title}</option>
              ))}
            </select>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#1C1C1C]/20" />
              <Input 
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm nhanh..." 
                className="w-48 h-9 pl-9 bg-[#1C1C1C]/5 border-none text-xs rounded-xl focus-visible:ring-1 focus-visible:ring-[#1C1C1C]/10" 
              />
            </div>
           <Button variant="outline" className="h-9 border-[#1C1C1C]/5 rounded-xl text-xs font-bold gap-2">
              <Filter className="w-3.5 h-3.5" /> Bộ lọc nâng cao
           </Button>
           <Button className="h-9 bg-[#1C1C1C] text-white hover:bg-[#1C1C1C]/90 rounded-xl text-xs font-bold gap-2 shadow-sm">
              <Plus className="w-3.5 h-3.5" /> Thêm Ứng Viên
           </Button>
        </div>
      </div>

      <div className="flex-1 overflow-x-auto pb-4 custom-scrollbar-x h-[calc(100vh-250px)]">
        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDragEnd={handleDragEnd}
        >
          <div className="flex gap-4 h-full min-w-max pr-6">
            {STAGES.map(stage => (
              <PipelineColumn 
                key={stage.id} 
                id={stage.id} 
                title={stage.title} 
                candidates={columns[stage.id] || []} 
              />
            ))}
          </div>

          <DragOverlay>
            {activeId ? (
              <div className="rotate-3 shadow-2xl scale-105 transition-transform">
                <CandidateCard 
                  {...Object.values(columns).flat().find(c => c.id === activeId)}
                  isDragging
                />
              </div>
            ) : null}
          </DragOverlay>
        </DndContext>
      </div>
    </div>
  );
}

function arrayMove<T>(array: T[], from: number, to: number): T[] {
  const newArray = array.slice();
  newArray.splice(to, 0, newArray.splice(from, 1)[0]);
  return newArray;
}
