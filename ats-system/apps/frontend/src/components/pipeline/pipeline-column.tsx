'use client';

import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CandidateCard } from './candidate-card';
import { MoreHorizontal, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface PipelineColumnProps {
  id: string;
  title: string;
  candidates: any[];
}

export function PipelineColumn({ id, title, candidates }: PipelineColumnProps) {
  const { setNodeRef } = useDroppable({ id });

  return (
    <div className="flex flex-col h-full bg-[#F7F9FB]/50 rounded-[28px] border border-[#1C1C1C]/5 w-[280px] shrink-0 overflow-hidden">
      {/* Column Header */}
      <div className="p-4 py-5 flex items-center justify-between sticky top-0 bg-white/40 backdrop-blur-sm z-10">
        <div className="flex items-center gap-2">
           <h3 className="text-xs font-bold uppercase tracking-widest text-[#1C1C1C] opacity-40">{title}</h3>
           <div className="w-5 h-5 rounded-md bg-[#1C1C1C]/5 flex items-center justify-center text-[10px] font-bold text-[#1C1C1C]/40">
             {candidates.length}
           </div>
        </div>
        <div className="flex items-center gap-1">
           <Button variant="ghost" size="icon" className="h-6 w-6 text-[#1C1C1C]/20 hover:text-[#1C1C1C]/60 transition-colors">
              <Plus className="w-3.5 h-3.5" />
           </Button>
           <Button variant="ghost" size="icon" className="h-6 w-6 text-[#1C1C1C]/20 hover:text-[#1C1C1C]/60 transition-colors">
              <MoreHorizontal className="w-3.5 h-3.5" />
           </Button>
        </div>
      </div>

      {/* Column Body (Droppable Area) */}
      <div 
        ref={setNodeRef} 
        className="flex-1 p-3 overflow-y-auto custom-scrollbar"
      >
        <SortableContext 
          items={candidates.map(c => c.id)} 
          strategy={verticalListSortingStrategy}
        >
          <div className="space-y-1">
            {candidates.map((candidate) => (
              <CandidateCard 
                key={candidate.id}
                id={candidate.id}
                name={candidate.name}
                email={candidate.email}
                score={candidate.score}
                date={candidate.date}
              />
            ))}
          </div>
        </SortableContext>
      </div>
    </div>
  );
}
