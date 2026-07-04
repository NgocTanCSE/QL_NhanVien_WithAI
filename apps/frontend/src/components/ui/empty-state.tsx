'use client';

import { FileX, Inbox, Users, Briefcase } from 'lucide-react';
import { cn } from '@/lib/utils';

interface EmptyStateProps {
  type?: 'default' | 'applications' | 'candidates' | 'jobs';
  title?: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

const icons = {
  default: Inbox,
  applications: FileX,
  candidates: Users,
  jobs: Briefcase,
};

const defaultContent = {
  default: {
    title: 'Khong co du lieu',
    description: 'Chua co du lieu nao de hien thi.',
  },
  applications: {
    title: 'Chua co don ung tuyen',
    description: 'Chua co don ung tuyen nao cho vi tri nay.',
  },
  candidates: {
    title: 'Chua co ung vien',
    description: 'Chua co ung vien nao trong he thong.',
  },
  jobs: {
    title: 'Chua co tin tuyen dung',
    description: 'Chua co tin tuyen dung nao duoc tao.',
  },
};

export function EmptyState({
  type = 'default',
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  const Icon = icons[type];
  const content = defaultContent[type];

  return (
    <div className={cn(
      'flex flex-col items-center justify-center py-16 px-4',
      className,
    )}>
      <div className="w-16 h-16 rounded-full bg-[#1C1C1C]/5 flex items-center justify-center mb-6">
        <Icon className="w-8 h-8 text-[#1C1C1C]/30" />
      </div>
      <h3 className="text-lg font-bold text-[#1C1C1C] mb-2">
        {title || content.title}
      </h3>
      <p className="text-sm text-[#1C1C1C]/50 text-center max-w-sm mb-6">
        {description || content.description}
      </p>
      {action && <div>{action}</div>}
    </div>
  );
}
