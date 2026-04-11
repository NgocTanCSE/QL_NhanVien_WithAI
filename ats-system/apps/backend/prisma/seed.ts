import { PrismaClient, UserRole } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash('password123', 10);

  // 1. Create Admin
  const admin = await prisma.user.upsert({
    where: { email: 'admin@ats.com' },
    update: {},
    create: {
      email: 'admin@ats.com',
      passwordHash,
      role: UserRole.ADMIN,
    },
  });
  const adminId = admin.id;

  // 2. Create HR (Recruiter)
  await prisma.user.upsert({
    where: { email: 'hr@ats.com' },
    update: {},
    create: {
      email: 'hr@ats.com',
      passwordHash,
      role: UserRole.HR,
    },
  });

  // 3. Create Interviewer
  await prisma.user.upsert({
    where: { email: 'interviewer@ats.com' },
    update: {},
    create: {
      email: 'interviewer@ats.com',
      passwordHash,
      role: UserRole.INTERVIEWER,
    },
  });

  // 4. Create sample Job
  const job = await prisma.jobPosting.upsert({
    where: { id: 'sample-job-id' },
    update: {
      status: 'OPEN',
      deadline: new Date(Date.now() + 1000 * 60 * 60 * 24 * 30),
    },
    create: {
      id: 'sample-job-id',
      title: 'Senior Frontend Engineer (React/Next.js)',
      description: 'We are looking for a senior developer...',
      createdById: adminId, // Cần ID của Admin
      status: 'OPEN',
      deadline: new Date(Date.now() + 1000 * 60 * 60 * 24 * 30),
    },
  });

  // 5. Create Candidates and Applications
  const candidatesData = [
    { fullName: 'Nguyên Văn A', email: 'vana@example.com', score: 92, status: 'NEW' },
    { fullName: 'Trần Thị B', email: 'thib@example.com', score: 75, status: 'REVIEWING' },
    { fullName: 'Lê Văn C', email: 'vanc@example.com', score: 88, status: 'INTERVIEW' }
  ];

  for (const c of candidatesData) {
    const candidate = await prisma.candidate.upsert({
      where: { email: c.email },
      update: { fullName: c.fullName },
      create: {
        fullName: c.fullName,
        email: c.email,
        phone: '0901234567',
        cvUrl: 'https://example.com/cv.pdf',
      }
    });

    await prisma.application.upsert({
      where: {
        candidateId_jobId: { candidateId: candidate.id, jobId: job.id }
      },
      update: {
        status: c.status as any,
        aiMatchingScore: c.score
      },
      create: {
        candidateId: candidate.id,
        jobId: job.id,
        status: c.status as any,
        aiMatchingScore: c.score,
      }
    });
  }

  console.log('✅ Seeding complete: Created Admin, HR, Interviewer, and Sample Applications.');
  console.log('Credentials: email@ats.com / password123');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
