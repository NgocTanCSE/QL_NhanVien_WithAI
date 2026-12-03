import { MetadataRoute } from 'next';
import { config } from '@/lib/config';

export const dynamic = 'force-dynamic';

interface Job {
  id: string;
  updatedAt: string;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // URL được lấy từ config tập trung (được gán ở lib/config.ts)
  const { siteUrl: baseUrl, apiUrl } = config;

  // Fetch jobs for dynamic routes
  let jobs: Job[] = [];
  try {
    const res = await fetch(`${apiUrl}/jobs/public`, {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(5000) // Don't hang the build
    });

    if (res.ok) {
      jobs = await res.json();
    }
  } catch {
    console.warn('Sitemap fetch failed, using static routes only');
  }

  const jobRoutes = (Array.isArray(jobs) ? jobs : []).map((job) => ({
    url: `${baseUrl}/jobs/${job.id}`,
    lastModified: job.updatedAt ? new Date(job.updatedAt) : new Date(),
    changeFrequency: 'weekly' as const,
    priority: 0.7 }));

  return [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 1 },
    {
      url: `${baseUrl}/jobs`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.9 },
    ...jobRoutes,
  ];
}
