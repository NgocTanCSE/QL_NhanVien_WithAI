import { PrismaClient, UserRole, JobStatus, ApplicationStatus, InterviewFormat, InterviewStatus, CandidateSource } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { faker } from '@faker-js/faker';

const prisma = new PrismaClient();

async function main() {
  console.log('--- RE-SEEDING DATABASE WITH REALISTIC DATA ---');

  // --- 1. Tạo Users (Xác nhận mật khẩu password123) ---
  const passwordHash = await bcrypt.hash('password123', 10);

  const users = [
    { email: 'admin@ats.com', role: UserRole.ADMIN },
    { email: 'hr@ats.com', role: UserRole.HR },
    { email: 'interviewer@ats.com', role: UserRole.INTERVIEWER },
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

  // --- 2. Tạo Job Postings thực tế ---
  const jobTemplates = [
    {
      title: 'Senior Frontend Engineer (React/Next.js)',
      dep: 'Engineering',
      salaryMin: 1800,
      salaryMax: 3500,
      description: `### Job Description
Chào mừng bạn gia nhập đội ngũ Frontend của chúng tôi. Chúng tôi tìm kiếm kỹ sư Senior có tư duy sản phẩm tốt.
### Yêu cầu công việc:
- 4+ năm kinh nghiệm làm React/Next.js.
- Thành thạo TypeScript, Tailwind CSS.
- Có kinh nghiệm với các state management như TanStack Query, Redux.
### Quyền lợi:
- Lương tháng 13 & thưởng hiệu suất.
- Bảo hiểm sức khỏe cao cấp.
- Hybrid working (2 ngày làm tại nhà).`
    },
    {
      title: 'Backend Developer (NodeJS/NestJS)',
      dep: 'Engineering',
      salaryMin: 1500,
      salaryMax: 3000,
      description: `### Job Description
Xây dựng hệ thống Microservices quy mô lớn phục vụ hàng triệu người dùng.
### Yêu cầu công việc:
- 3+ năm kinh nghiệm với Node.js.
- Mạnh về NestJS, Prisma, PostgreSQL.
- Hiểu biết về Redis, Kafka là lợi thế.
### Quyền lợi:
- Làm việc với tech stack mới nhất.
- Môi trường trẻ trung, năng động.`
    },
    {
      title: 'UI/UX Lead Designer',
      dep: 'Design',
      salaryMin: 1200,
      salaryMax: 2500,
      description: `### Job Description
Chịu trách nhiệm thiết kế trải nghiệm người dùng cuối cho toàn bộ hệ sinh thái ATS.
### Yêu cầu công việc:
- Thành thạo Figma, Adobe Creative Suite.
- Có portfolio chứng minh năng lực thiết kế Mobile & Web.
- Hiểu về Design System.`
    },
     {
      title: 'Technical Recruiter (HR)',
      dep: 'Human Resources',
      salaryMin: 1000,
      salaryMax: 1800,
      description: `### Job Description
Tìm kiếm và thu hút nhân tài mảng Tech phục vụ mục tiêu tăng trưởng công ty.
### Yêu cầu công việc:
- 2+ năm kinh nghiệm tuyển dụng mảng Tech.
- Kỹ năng giao tiếp và đàm phán tốt.
- Hiểu biết về thị trường lao động CNTT.`
    }
  ];

  const jobs = [];
  for (let i = 0; i < jobTemplates.length; i++) {
    const job = await prisma.jobPosting.upsert({
      where: { id: `seed-job-${i}` },
      update: {
          title: jobTemplates[i].title,
          description: jobTemplates[i].description,
          salaryMin: jobTemplates[i].salaryMin,
          salaryMax: jobTemplates[i].salaryMax,
      },
      create: {
        id: `seed-job-${i}`,
        title: jobTemplates[i].title,
        description: jobTemplates[i].description,
        department: jobTemplates[i].dep,
        salaryMin: jobTemplates[i].salaryMin,
        salaryMax: jobTemplates[i].salaryMax,
        status: JobStatus.OPEN,
        deadline: faker.date.future(),
        createdById: admin.id,
      },
    });
    jobs.push(job);
  }

  // --- 3. Tạo Candidates & Applications (100+) ---
  const skillsList = ['React', 'Node.js', 'Figma', 'Python', 'AWS', 'Docker', 'TypeScript', 'SQL', 'Agile'];
  const sources = [CandidateSource.DIRECT, CandidateSource.FACEBOOK, CandidateSource.LINKEDIN, CandidateSource.OTHER];
  const statuses = [ApplicationStatus.NEW, ApplicationStatus.REVIEWING, ApplicationStatus.INTERVIEW, ApplicationStatus.OFFER, ApplicationStatus.REJECTED];

  // Xóa bớt apps cũ nếu có để re-seed sạch (tuỳ chọn)
  // await prisma.application.deleteMany({});

  for (let i = 0; i < 110; i++) {
    const isBlacklisted = faker.number.int({ min: 1, max: 100 }) > 96; 
    const candidate = await prisma.candidate.create({
      data: {
        fullName: faker.person.fullName(),
        email: faker.internet.email().toLowerCase(),
        phone: faker.phone.number(),
        cvUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf', // Link PDF mẫu
        skills: faker.helpers.arrayElements(skillsList, faker.number.int({ min: 2, max: 4 })),
        expectedSalary: faker.number.int({ min: 1000, max: 4500 }),
        source: faker.helpers.arrayElement(sources),
        isBlacklisted,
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
          aiMatchingScore: faker.number.int({ min: 45, max: 96 }),
          aiAnalysis: {
            strengths: [faker.lorem.sentence(), faker.lorem.sentence()],
            weaknesses: [faker.lorem.sentence()],
            summary: faker.lorem.paragraph(1)
          },
          appliedAt: faker.date.past({ years: 0.5 }) // Phân bổ ngày ứng tuyển trong 6 tháng qua
        },
      });

      if (status === ApplicationStatus.INTERVIEW || status === ApplicationStatus.OFFER) {
        const interview = await prisma.interview.create({
          data: {
            applicationId: app.id,
            title: `Phỏng vấn chuyên môn - ${candidate.fullName}`,
            scheduledAt: faker.date.soon({ days: 15 }),
            format: InterviewFormat.ONLINE,
            meetingLink: 'https://meet.google.com/example-link',
            status: InterviewStatus.SCHEDULED,
          }
        });

        await prisma.interviewerAssignment.create({
          data: { interviewId: interview.id, userId: interviewer.id, isPrimaryInterviewer: true }
        });
      }
    }
  }

  console.log('✅ Seed dữ liệu thành công!');
  console.log('Mật khẩu của bạn là: password123');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
