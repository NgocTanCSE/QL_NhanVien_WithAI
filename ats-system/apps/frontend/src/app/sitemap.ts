import { MetadataRoute } from 'next';

export const dynamic = 'force-dynamic';

interface Job {
  id: string;
  updatedAt: string;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = 'https://ats-recruitment.vercel.app';
  
  // Safe way to get API URL without external dependencies for build resilience
  const getSafeApiUrl = () => {
    if (process.env.NEXT_PUBLIC_API_URL) return process.env.NEXT_PUBLIC_API_URL.replace(/\/$/, '');
    return 'http://localhost:4000';
  };

  const apiUrl = getSafeApiUrl();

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
  } catch (error) {
    console.warn('Sitemap fetch failed, using static routes only');
  }

  const jobRoutes = (Array.isArray(jobs) ? jobs : []).map((job) => ({
    url: `${baseUrl}/jobs/${job.id}`,
    lastModified: job.updatedAt ? new Date(job.updatedAt) : new Date(),
    changeFrequency: 'weekly' as const,
    priority: 0.7,
  }));

  return [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 1,
    },
    {
      url: `${baseUrl}/jobs`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.9,
    },
    ...jobRoutes,
  ];
}
