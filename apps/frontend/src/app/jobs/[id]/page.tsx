import { Metadata } from 'next';
import { config } from '@/lib/config';
import JobDetailClient from '@/components/jobs/job-detail-client';

export const dynamic = 'force-dynamic';

interface JobDto {
  id: string;
  title: string;
  description: string;
  department: string;
  salaryMin: number | null;
  salaryMax: number | null;
  deadline: string | null;
  headcount: number;
  createdAt: string;
  _count?: {
    applications: number;
  };
}

// 1. Dynamic Metadata Generation
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const apiUrl = config.apiUrl;
  
  try {
    const res = await fetch(`${apiUrl}/jobs/public/${id}`, { next: { revalidate: 3600 } });
    if (!res.ok) throw new Error('Failed to fetch job');
    const job: JobDto = await res.json();

    const plainDescription = job.description.replace(/<[^>]*>/g, '').slice(0, 160) + '...';

    return {
      title: `Tuyển dụng ${job.title}`,
      description: plainDescription,
      openGraph: {
        title: `Tuyển dụng ${job.title} | ATS Premium`,
        description: plainDescription },
      twitter: {
        card: 'summary',
        title: `Tuyển dụng ${job.title}`,
        description: plainDescription } };
  } catch {
    return {
      title: 'Job Not Found | ATS Premium' };
  }
}

// 2. Server Component Page
export default async function JobDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const apiUrl = config.apiUrl;
  
  // Pre-fetch data for initial hydration if needed, 
  // though useQuery in client will also handle it.
  const res = await fetch(`${apiUrl}/jobs/public/${id}`, { cache: 'no-store' });
  const initialData = res.ok ? await res.json() : null;

  return <JobDetailClient initialData={initialData} id={id} />;
}

