'use client';

import Link from 'next/link';
import { ChevronRight, Home } from 'lucide-react';
import { cn } from '@/lib/utils';

interface BreadcrumbItem {
  label: string;
  href?: string;
}

interface BreadcrumbProps {
  items: BreadcrumbItem[];
  className?: string;
}

export function Breadcrumb({ items, className }: BreadcrumbProps) {
  return (
    <nav className={cn('flex items-center gap-1 text-sm text-[#1C1C1C]/50', className)}>
      <Link
        href="/dashboard"
        className="flex items-center gap-1 hover:text-[#1C1C1C] transition-colors"
      >
        <Home className="w-3.5 h-3.5" />
      </Link>
      {items.map((item, index) => (
        <span key={index} className="flex items-center gap-1">
          <ChevronRight className="w-3.5 h-3.5" />
          {item.href ? (
            <Link
              href={item.href}
              className="hover:text-[#1C1C1C] transition-colors"
            >
              {item.label}
            </Link>
          ) : (
            <span className="text-[#1C1C1C] font-medium">{item.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}
