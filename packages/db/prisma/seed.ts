import { PrismaClient, UserRole, JobStatus, ApplicationStatus, InterviewFormat, InterviewStatus, CandidateSource, TestStatus, OfferStatus } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { faker } from '@faker-js/faker';

const prisma = new PrismaClient();

async function main() {
  console.log('--- RE-SEEDING DATABASE WITH REALISTIC & DIVERSE DATA ---');

  // --- 1. Tạo Users ---
  const passwordHash = await bcrypt.hash('password123', 10);

  const users = [
    { email: 'admin@ats.com', role: UserRole.ADMIN },
    { email: 'hr@ats.com', role: UserRole.HR },
    { email: 'interviewer@ats.com', role: UserRole.INTERVIEWER },
    { email: 'lead@ats.com', role: UserRole.INTERVIEWER },
  ];

  const userRecords = [];
  for (const u of users) {
    const user = await prisma.user.upsert({
      where: { email: u.email },
      update: { passwordHash },
      create: {
        email: u.email,
        passwordHash,
        role: u.role,
      },
    });
    userRecords.push(user);
  }
  const admin = userRecords[0];
  const hr = userRecords[1];
  const interviewer = userRecords[2];

  // --- 2. Tạo 12+ Job Postings đa dạng ---
  const jobTemplates = [
    { title: 'Senior Frontend Engineer (Next.js)', dep: 'Engineering', sMin: 1800, sMax: 3500 },
    { title: 'Backend Developer (NodeJS/NestJS)', dep: 'Engineering', sMin: 1500, sMax: 3000 },
    { title: 'UI/UX Lead Designer', dep: 'Design', sMin: 1200, sMax: 2500 },
    { title: 'Technical Recruiter', dep: 'Human Resources', sMin: 1000, sMax: 1800 },
    { title: 'AI/ML Engineer (Gemini/PyTorch)', dep: 'AI Hub', sMin: 2500, sMax: 5000 },
    { title: 'DevOps & SRE Specialist', dep: 'Infrastructure', sMin: 2000, sMax: 4000 },
    { title: 'QA Automation Engineer', dep: 'Engineering', sMin: 1200, sMax: 2200 },
    { title: 'Product Manager (B2B SaaS)', dep: 'Product', sMin: 2000, sMax: 3800 },
    { title: 'Golang Software Engineer', dep: 'Engineering', sMin: 1800, sMax: 3500 },
    { title: 'Mobile Developer (Flutter)', dep: 'Engineering', sMin: 1500, sMax: 2800 },
    { title: 'Marketing Growth Lead', dep: 'Marketing', sMin: 1500, sMax: 2500 },
    { title: 'Data Analyst (Tableau/SQL)', dep: 'Data', sMin: 1200, sMax: 2000 },
    { title: 'Security Engineer', dep: 'Security', sMin: 2200, sMax: 4500 },
  ];

  const jobs = [];
  for (let i = 0; i < jobTemplates.length; i++) {
    const t = jobTemplates[i];
    const job = await prisma.jobPosting.upsert({
      where: { id: `seed-job-${i}` },
      update: { title: t.title },
      create: {
        id: `seed-job-${i}`,
        title: t.title,
        description: `### Job Description\nChào mừng bạn đến với vị trí **${t.title}**. Chúng tôi đang tìm kiếm nhân tài cho bộ phận ${t.dep}.\n\n### Yêu cầu:\n- Có kinh nghiệm thực chiến ít nhất 3 năm.\n- Tư duy giải quyết vấn đề tốt.\n- Khả năng làm việc nhóm xuất sắc.\n\n### Quyền lợi:\n- Lương hấp dẫn: $${t.sMin} - $${t.sMax}\n- Bảo hiểm sức khỏe PVI.\n- Thưởng dự án hàng quý.`,
        department: t.dep,
        salaryMin: t.sMin,
        salaryMax: t.sMax,
        status: JobStatus.OPEN,
        deadline: faker.date.future(),
        createdById: admin.id,
      },
    });
    jobs.push(job);
  }

  // --- 3. Tạo Candidates & Applications (100+) ---
  const skillsList = ['React', 'Node.js', 'Figma', 'Python', 'AWS', 'Docker', 'TypeScript', 'SQL', 'NestJS', 'Go', 'Flutter', 'AI/ML'];
  const sources = [CandidateSource.DIRECT, CandidateSource.FACEBOOK, CandidateSource.LINKEDIN, CandidateSource.OTHER];
  const statuses = [ApplicationStatus.NEW, ApplicationStatus.REVIEWING, ApplicationStatus.INTERVIEW, ApplicationStatus.OFFER, ApplicationStatus.REJECTED];

  for (let i = 0; i < 115; i++) {
    const candidate = await prisma.candidate.create({
      data: {
        fullName: faker.person.fullName(),
        email: faker.internet.email().toLowerCase(),
        phone: faker.phone.number(),
        cvUrl: 'https://v1.nitrocdn.com/fMvXnKzWvWqZqBvYyqZz/assets/static/optimized/rev-8b3b3b3/wp-content/uploads/2021/01/sample-resume.pdf',
        skills: faker.helpers.arrayElements(skillsList, faker.number.int({ min: 2, max: 5 })),
        expectedSalary: faker.number.int({ min: 1000, max: 5000 }),
        source: faker.helpers.arrayElement(sources),
      },
    });

    const numJobs = faker.number.int({ min: 1, max: 2 });
    const appliedJobs = faker.helpers.arrayElements(jobs, numJobs);

    for (const job of appliedJobs) {
      const status = faker.helpers.arrayElement(statuses);
      const app = await prisma.application.create({
        data: {
          candidateId: candidate.id,
          jobId: job.id,
          status,
          aiMatchingScore: faker.number.int({ min: 50, max: 98 }),
          aiAnalysis: {
            strengths: [faker.lorem.sentence(), faker.lorem.sentence()],
            weaknesses: [faker.lorem.sentence()],
            summary: faker.lorem.paragraph(1)
          },
          appliedAt: faker.date.past({ years: 0.5 })
        },
      });

      // --- 4. Tạo dữ liệu bổ trợ cho các bảng đang trống ---
      
      // Assessment Tests cho NEW/REVIEWING
      if (status === ApplicationStatus.NEW || status === ApplicationStatus.REVIEWING) {
        if (faker.datatype.boolean()) {
           await prisma.assessmentTest.create({
             data: {
               applicationId: app.id,
               testUrl: 'https://www.hackerrank.com/test-sample',
               status: TestStatus.IN_PROGRESS,
               score: null,
             }
           });
        }
      }

      // Interview & Evaluation
      if (status === ApplicationStatus.INTERVIEW || status === ApplicationStatus.OFFER) {
        const interview = await prisma.interview.create({
          data: {
            applicationId: app.id,
            title: `Phỏng vấn chuyên sâu - ${candidate.fullName}`,
            scheduledAt: faker.date.recent({ days: 10 }),
            format: InterviewFormat.ONLINE,
            status: InterviewStatus.COMPLETED,
          }
        });

        // Tạo Evaluation (Phiếu đánh giá)
        await prisma.evaluation.create({
          data: {
            applicationId: app.id,
            interviewerId: userRecords[faker.number.int({ min: 2, max: 3 })].id,
            skillsScore: faker.number.int({ min: 3, max: 5 }),
            attitudeScore: faker.number.int({ min: 4, max: 5 }),
            englishScore: faker.number.int({ min: 3, max: 5 }),
            overallScore: faker.number.float({ min: 3.5, max: 5, fractionDigits: 1 }),
            note: "Ứng viên thể hiện thái độ cầu thị, nắm chắc kiến thức nền tảng.",
            isPassed: true,
          }
        });
      }

      // Offer (Thư mời việc)
      if (status === ApplicationStatus.OFFER) {
        await prisma.offer.create({
          data: {
            applicationId: app.id,
            salaryOffered: faker.number.int({ min: 2000, max: 4000 }),
            benefits: "Tháng lương 13, Bảo hiểm PVI, Gói Gym & Yoga miễn phí.",
            status: OfferStatus.PENDING,
          }
        });
      }
    }
  }

  console.log('✅ DATABASE RE-SEEDED SUCCESSFULLY!');
  console.log('--- Đã cập nhật 13 Vị trí tuyển dụng chuyên nghiệp ---');
  console.log('--- Đã lấp đầy bảng Evaluations, Offers và AssessmentTests ---');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
