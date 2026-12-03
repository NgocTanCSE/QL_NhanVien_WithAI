/* eslint-disable @next/next/no-img-element */
import * as React from 'react';
import Link from 'next/link'
import { cn } from '@/lib/utils';

/**
 * ATS Premium — thương hiệu chuyên nghiệp.
 *
 * Mark: hình funnels thu hẹp (tượng trưng ATS đang lọc ứng viên qua pipeline).
 * Không dùng chữ "A" hay gradient giả — màu sắc qua CSS token `var(--color-brand)`
 * để tự động thích ứng light/dark.
 */

export interface LogoProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Hiển thị bản ghi chú "Premium" cạnh mark */
  withWordmark?: boolean;
  /** Phiên bản chỉ icon (dùng cho favicon/avatar) */
  iconOnly?: boolean;
}

export function LogoIcon({ className, ...props }: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn('h-10 w-10 shrink-0 text-foreground', className)}
      {...props}
      aria-hidden="true"
    >
      {/* Thân funnels (viền) */}
      <path
        d="M11 8 L29 8 C30.1046 8 31 8.8954 31 10 L31 14 L28 20 L22 28 L18 28 L12 20 L9 14 L9 10 C9 8.8954 9.8954 8 11 8 Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {/* Vòng đường bám dấu (cửa sổ thời gian) */}
      <path
        d="M14 16 C14 16 17 22 20 26 C23 22 26 16 26 16"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeDasharray="1 3"
        opacity="0.35"
      />
      {/* Ứng viên đang được theo dõi (dot accent) */}
      <circle cx="20" cy="27" r="3.2" fill="var(--color-brand, #2563eb)" />
    </svg>
  );
}

export function LogoWordmark({ className }: React.HTMLAttributes<HTMLSpanElement>) {
  return (
    <span className={cn('font-sans font-extrabold tracking-tight', className)}>
      <span className="text-foreground">ATS</span>
      <span className="text-foreground/40 font-normal"> Premium</span>
    </span>
  );
}

export function Logo({ className, withWordmark = true, iconOnly = false, ...props }: LogoProps) {
  if (iconOnly) {
    return <LogoIcon className={cn('h-10 w-10', className)} aria-hidden="true" />;
  }
  return (
    <div className={cn('flex items-center gap-2.5', className)} {...props}>
      <LogoIcon className="h-10 w-10" aria-hidden="true" />
      {withWordmark && <LogoWordmark />}
    </div>
  );
}

/** Đường link dùng chung cho logo (luôn về trang chủ) */
export function LogoLink({ className }: { className?: string }) {
  return (
    <Link href="/" className={cn('flex items-center gap-2.5', className)} aria-label="ATS Premium — Trang chủ">
      <LogoIcon className="h-10 w-10" aria-hidden="true" />
      <LogoWordmark />
    </Link>
  );
}
