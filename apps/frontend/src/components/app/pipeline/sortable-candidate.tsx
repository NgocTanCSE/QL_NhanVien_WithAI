'use client';

import React from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

export function SortableCandidateCard({ candidate }: { candidate: any }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({ id: candidate.id });

  const style = {
    transform: CSS.Translate.toString(transform),
    transition,
    opacity: isDragging ? 0.3 : 1,
    zIndex: isDragging ? 10 : 1,
  };

  return (
    <div 
      ref={setNodeRef} 
      style={style} 
      {...attributes} 
      {...listeners}
      className={cn(
        "bg-white rounded-[12px] p-4 border border-[#1C1C1C]/5 shadow-sm hover:shadow-md transition-shadow cursor-grab group active:cursor-grabbing touch-none",
        isDragging && "shadow-2xl border-primary/20 rotate-1 shadow-black/10"
      )}
    >
       <div className="flex justify-between items-start mb-3">
         <div className="w-8 h-8 rounded-full bg-[#E5ECF6] flex items-center justify-center text-[#1C1C1C]/60 text-xs font-bold ring-2 ring-white">
           {candidate.candidate?.fullName.charAt(0)}
         </div>
         <Badge className={cn("text-[8px] font-bold uppercase rounded-md shadow-none px-1.5 py-0", (candidate.aiMatchingScore || 0) > 80 ? "bg-[#BAEDBD] text-[#1C1C1C]" : "bg-[#FFD384] text-[#1C1C1C]")}>
           {candidate.aiMatchingScore || 0}% Match
         </Badge>
       </div>
       <h4 className="text-sm font-bold text-[#1C1C1C] group-hover:text-primary transition-colors truncate">
         {candidate.candidate?.fullName}
       </h4>
       <p className="text-[10px] font-medium text-[#1C1C1C]/40 mt-1 truncate">
         {candidate.job?.title}
       </p>
       
       <div className="mt-4 flex items-center justify-between border-t border-[#1C1C1C]/5 pt-3">
          <div className="flex -space-x-2">
             <div className="w-5 h-5 rounded-full bg-[#1C1C1C]/10 border border-white" />
             <div className="w-5 h-5 rounded-full bg-[#1C1C1C]/5 border border-white" />
          </div>
          <div className="text-[8px] font-bold text-[#1C1C1C]/20 uppercase tracking-widest">
            {new Date(candidate.appliedAt).toLocaleDateString([], { day: '2-digit', month: 'short' })}
          </div>
       </div>
    </div>
  );
}
