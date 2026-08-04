import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatCurrency(amount: number | null | undefined): string {
  if (amount == null) return 'Thỏa thuận'
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
  }).format(amount)
}

export function formatSalary(salaryMin: number | null | undefined, salaryMax: number | null | undefined): string {
  if (!salaryMin && !salaryMax) return 'Thỏa thuận'
  if (salaryMin && salaryMax) {
    return `${formatCurrency(salaryMin)} - ${formatCurrency(salaryMax)}`
  }
  return salaryMin ? formatCurrency(salaryMin) : formatCurrency(salaryMax)
}
