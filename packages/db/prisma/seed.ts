import { PrismaClient, UserRole } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  const adminEmail = 'admin@example.com';
  const existing = await prisma.user.findUnique({ where: { email: adminEmail } });
  let admin;
  if (!existing) {
    const defaultPassword = process.env.SEED_ADMIN_PASSWORD || 'ChangeMe@123' + Math.random().toString(36).substring(2, 8).toUpperCase();
    const passwordHash = await bcrypt.hash(defaultPassword, 10);
    admin = await prisma.user.create({
      data: {
        email: adminEmail,
        passwordHash,
        role: UserRole.ADMIN,
        fullName: 'Admin User',
      },
    });
    console.log('Admin user created:', adminEmail);
  } else {
    admin = existing;
  }

  const hrEmail = 'hr@example.com';
  const hrExists = await prisma.user.findUnique({ where: { email: hrEmail } });
  let hrUser;
  if (!hrExists) {
    const defaultPassword = process.env.SEED_HR_PASSWORD || 'HrPass@123' + Math.random().toString(36).substring(2, 8).toUpperCase();
    const hrPasswordHash = await bcrypt.hash(defaultPassword, 10);
    hrUser = await prisma.user.create({
      data: {
        email: hrEmail,
        passwordHash: hrPasswordHash,
        role: UserRole.HR,
        fullName: 'HR Manager',
      },
    });
    console.log('HR user created:', hrEmail);
  } else {
    hrUser = hrExists;
  }

  const interviewerEmail = 'interviewer@example.com';
  const interviewerExists = await prisma.user.findUnique({ where: { email: interviewerEmail } });
  let interviewerUser;
  if (!interviewerExists) {
    const defaultPassword = process.env.SEED_INTERVIEWER_PASSWORD || 'InterviewPass@123' + Math.random().toString(36).substring(2, 8).toUpperCase();
    const interviewerPasswordHash = await bcrypt.hash(defaultPassword, 10);
    interviewerUser = await prisma.user.create({
      data: {
        email: interviewerEmail,
        passwordHash: interviewerPasswordHash,
        role: UserRole.INTERVIEWER,
        fullName: 'Interviewer User',
      },
    });
    console.log('Interviewer user created:', interviewerEmail);
  } else {
    interviewerUser = interviewerExists;
  }

  const empEmail = 'employee@example.com';
  const empExists = await prisma.user.findUnique({ where: { email: empEmail } });
  let empUser;
  if (!empExists) {
    const defaultPassword = process.env.SEED_EMPLOYEE_PASSWORD || 'EmpPass@123' + Math.random().toString(36).substring(2, 8).toUpperCase();
    const empPasswordHash = await bcrypt.hash(defaultPassword, 10);
    empUser = await prisma.user.create({
      data: {
        email: empEmail,
        passwordHash: empPasswordHash,
        role: UserRole.EMPLOYEE,
        fullName: 'John Doe',
      },
    });
    await prisma.employeeProfile.create({
      data: {
        userId: empUser.id,
        employeeCode: 'EMP001',
        department: 'IT',
        position: 'Software Engineer',
        baseSalary: 5000,
        joinDate: new Date(),
      },
    });
    console.log('Employee user and profile created:', empEmail);
  } else {
    empUser = empExists;
  }

  const existingJob = await prisma.jobPosting.findFirst({ where: { title: 'Software Engineer' } });
  let job1;
  if (!existingJob) {
    job1 = await prisma.jobPosting.create({
      data: {
        title: 'Software Engineer',
        description: '<p>Join our tech team to build amazing products.</p>',
        salaryMin: 5000,
        salaryMax: 8000,
        department: 'Engineering',
        headcount: 3,
        status: 'OPEN',
        isFeatured: true,
        createdById: admin.id,
      },
    });
    console.log('Sample job posting created');
  } else {
    job1 = existingJob;
  }

  const existingJob2 = await prisma.jobPosting.findFirst({ where: { title: 'Product Manager' } });
  let job2;
  if (!existingJob2) {
    job2 = await prisma.jobPosting.create({
      data: {
        title: 'Product Manager',
        description: '<p>Lead product strategy and execution.</p>',
        salaryMin: 6000,
        salaryMax: 10000,
        department: 'Product',
        headcount: 1,
        status: 'OPEN',
        isFeatured: false,
        createdById: admin.id,
      },
    });
    console.log('Second job posting created');
  } else {
    job2 = existingJob2;
  }

  const job3Exists = await prisma.jobPosting.findFirst({ where: { title: 'UI/UX Designer' } });
  let job3;
  if (!job3Exists) {
    job3 = await prisma.jobPosting.create({
      data: {
        title: 'UI/UX Designer',
        description: '<p>Design beautiful and intuitive user interfaces.</p>',
        salaryMin: 4000,
        salaryMax: 7000,
        department: 'Design',
        headcount: 2,
        status: 'OPEN',
        isFeatured: true,
        createdById: admin.id,
      },
    });
    console.log('Third job posting created');
  } else {
    job3 = job3Exists;
  }

  const candidateEmails = ['alice@example.com', 'bob@example.com', 'charlie@example.com', 'diana@example.com', 'eve@example.com'];
  const candidates = [];
  for (const email of candidateEmails) {
    const exists = await prisma.candidate.findUnique({ where: { email } });
    if (!exists) {
      const c = await prisma.candidate.create({
        data: {
          fullName: email.split('@')[0].charAt(0).toUpperCase() + email.split('@')[0].slice(1),
          email,
          phone: '0901234567',
          skills: ['JavaScript', 'TypeScript', 'React'],
          source: 'DIRECT',
          isEmailVerified: true,
        },
      });
      candidates.push(c);
    } else {
      candidates.push(exists);
    }
  }
  console.log('Candidates ensured');

  const targetJob = job1 || existingJob;
  if (targetJob && candidates.length > 0) {
    const statuses = ['NEW', 'SCREENING', 'INTERVIEW', 'OFFER', 'HIRED'] as const;
    for (let i = 0; i < candidates.length; i++) {
      const exists = await prisma.application.findUnique({
        where: { candidateId_jobId: { candidateId: candidates[i].id, jobId: targetJob.id } },
      });
      if (!exists) {
        const app = await prisma.application.create({
          data: {
            candidateId: candidates[i].id,
            jobId: targetJob.id,
            status: statuses[i % statuses.length],
            aiMatchingScore: Math.min(70 + i * 8, 100),
          },
        });

        if (statuses[i % statuses.length] === 'INTERVIEW' || statuses[i % statuses.length] === 'OFFER' || statuses[i % statuses.length] === 'HIRED') {
          const interview = await prisma.interview.create({
            data: {
              applicationId: app.id,
              title: 'Phỏng vấn vòng 1',
              scheduledAt: new Date(Date.now() + (i + 1) * 86400000),
              format: 'ONLINE',
              status: i === 4 ? 'COMPLETED' : 'SCHEDULED',
            },
          });

          await prisma.interviewerAssignment.create({
            data: {
              interviewId: interview.id,
              userId: interviewerUser.id,
              isPrimaryInterviewer: true,
            },
          });
        }

        if (statuses[i % statuses.length] === 'OFFER' || statuses[i % statuses.length] === 'HIRED') {
          await prisma.offer.create({
            data: {
              applicationId: app.id,
              salaryOffered: 6000,
              benefits: 'Health insurance, 13th month salary',
              status: statuses[i % statuses.length] === 'HIRED' ? 'ACCEPTED' : 'PENDING',
            },
          });
        }
      }
    }
    console.log('Applications with interviews and offers created');
  }

  const postExists = await prisma.post.findFirst({ where: { title: 'Welcome to ATS Premium' } });
  if (!postExists) {
    await prisma.post.create({
      data: {
        title: 'Welcome to ATS Premium',
        content: '<p>Welcome to our new ATS recruitment platform.</p>',
        category: 'announcement',
        status: 'PUBLISHED',
        authorId: admin.id,
        publishedAt: new Date(),
      },
    });
    console.log('Sample post created');
  }

  const post2Exists = await prisma.post.findFirst({ where: { title: 'Chính sách làm việc từ xa' } });
  if (!post2Exists) {
    await prisma.post.create({
      data: {
        title: 'Chính sách làm việc từ xa',
        content: '<p>Chính sách làm việc từ xa mới có hiệu lực từ tháng sau. Nhân viên được phép làm việc từ xa 3 ngày/tuần.</p>',
        excerpt: 'Chính sách mới về làm việc từ xa',
        category: 'policy',
        status: 'PUBLISHED',
        authorId: admin.id,
        publishedAt: new Date(),
      },
    });
  }

  const post3Exists = await prisma.post.findFirst({ where: { title: 'Kết quả Q3/2024' } });
  if (!post3Exists) {
    await prisma.post.create({
      data: {
        title: 'Kết quả Q3/2024',
        content: '<p>Chúc mừng toàn thể nhân viên đã hoàn thành xuất sắc quý 3 năm 2024.</p>',
        category: 'announcement',
        status: 'DRAFT',
        authorId: hrUser.id,
      },
    });
  }

  const quizExists = await prisma.quizQuestion.findFirst({ where: { category: 'frontend' } });
  if (!quizExists) {
    const frontendQuestions = [
      { question: 'React hook nào được sử dụng để tối ưu hóa việc render lại component khi props không thay đổi?', options: ['useMemo', 'useCallback', 'React.memo', 'useReducer'], correctAnswer: 2, explanation: 'React.memo là HOC, không phải hook. Nhưng trong context này, React.memo là câu trả lời đúng nhất.' },
      { question: 'Trong TypeScript, type nào cho phép tạo type mới từ một type đã có?', options: ['Partial<T>', 'Pick<T, K>', 'Omit<T, K>', 'Cả ba đều đúng'], correctAnswer: 3, explanation: 'Cả Partial, Pick và Omit đều có thể tạo type mới từ type đã có.' },
      { question: 'Khi nào useEffect callback được gọi trong React?', options: ['Chỉ khi component mount', 'Mỗi khi component render', 'Khi dependency thay đổi (hoặc mount nếu không có dep)', 'Chỉ khi state thay đổi'], correctAnswer: 2, explanation: 'useEffect chạy khi dependency thay đổi, hoặc chỉ một lần khi mount nếu không có dependency.' },
      { question: 'Trong Next.js App Router, directive nào bắt buộc cho client component?', options: ['"use server"', '"use client"', '"use strict"', '"use effect"'], correctAnswer: 1, explanation: '"use client" là directive bắt buộc để đánh dấu client component trong Next.js App Router.' },
      { question: 'Hook nào trong React cho phép truy cập DOM trực tiếp?', options: ['useState', 'useEffect', 'useRef', 'useContext'], correctAnswer: 2, explanation: 'useRef trả về một ref object có thể dùng để truy cập DOM element.' },
    ];

    const backendQuestions = [
      { question: 'NestJS sử dụng pattern nào để quản lý dependency?', options: ['Singleton', 'Dependency Injection', 'Factory', 'Observer'], correctAnswer: 1, explanation: 'NestJS sử dụng Dependency Injection pattern qua hệ thống IoC container.' },
      { question: 'Trong Node.js, Event Loop xử lý tasks theo thứ tự nào?', options: ['Timers - I/O - Check - Close', 'I/O - Timers - Check - Close', 'Check - Timers - I/O - Close', 'Close - Check - Timers - I/O'], correctAnswer: 0, explanation: 'Event Loop xử lý theo thứ tự: Timers, I/O callbacks, Idle/Prepare, Check, Close callbacks.' },
      { question: 'Prisma ORM dùng để làm gì?', options: ['Frontend routing', 'Database ORM cho Node.js/TypeScript', 'UI component library', 'Testing framework'], correctAnswer: 1, explanation: 'Prisma là ORM dành cho Node.js/TypeScript, giúp kết nối và quản lý database.' },
      { question: 'JWT token gồm mấy phần chính?', options: ['2: Header và Payload', '3: Header, Payload, Signature', '2: Token và Secret', '4: Header, Payload, Signature, Expiry'], correctAnswer: 1, explanation: 'JWT gồm 3 phần: Header (thông tin algorithm), Payload (data), Signature (xác thực).' },
      { question: 'Trong NestJS, decorator @UseGuards() dùng để?', options: ['Validate input', 'Kiểm tra quyền truy cập', 'Log requests', 'Handle errors'], correctAnswer: 1, explanation: '@UseGuards dùng để áp dụng Guard, kiểm tra quyền truy cập trước khi vào route handler.' },
    ];

    const generalQuestions = [
      { question: 'Git command nào dùng để tạo nhánh mới và chuyển sang nhánh đó?', options: ['git branch', 'git checkout -b', 'git switch', 'git init'], correctAnswer: 1, explanation: 'git checkout -b tạo nhánh mới và chuyển sang nhánh đó ngay lập tức.' },
      { question: 'Trong OOP, tính chất nào cho phép class con kế từ class cha?', options: ['Encapsulation', 'Inheritance', 'Polymorphism', 'Abstraction'], correctAnswer: 1, explanation: 'Inheritance là tính chất cho phép class con kế thừa từ class cha.' },
      { question: 'Docker container khác gì với virtual machine?', options: ['Container nặng hơn VM', 'Container dùng chung host OS, nhẹ hơn', 'VM chạy nhanh hơn container', 'Không có sự khác biệt'], correctAnswer: 1, explanation: 'Container dùng chung host OS nên nhẹ hơn và chạy nhanh hơn VM.' },
      { question: 'HTTP method nào an toàn nhất để lấy dữ liệu từ server?', options: ['POST', 'GET', 'DELETE', 'PUT'], correctAnswer: 1, explanation: 'GET là HTTP method an toàn nhất để lấy dữ liệu, không thay đổi trạng thái server.' },
      { question: 'CI/CD trong DevOps nghĩa là gì?', options: ['Continuous Integration / Continuous Deployment', 'Code Integration / Code Delivery', 'Custom Integration / Custom Deployment', 'Central Integration / Central Delivery'], correctAnswer: 0, explanation: 'CI/CD là Continuous Integration (tích hợp liên tục) và Continuous Deployment (phát triển liên tục).' },
    ];

    const allQuestions = [
      ...frontendQuestions.map(q => ({ ...q, category: 'frontend' })),
      ...backendQuestions.map(q => ({ ...q, category: 'backend' })),
      ...generalQuestions.map(q => ({ ...q, category: 'general' })),
    ];

    await prisma.quizQuestion.createMany({ data: allQuestions });
    console.log('Quiz questions seeded');
  }

  const leaveExists = await prisma.leaveRequest.findFirst();
  if (!leaveExists) {
    await prisma.leaveRequest.create({
      data: {
        userId: empUser.id,
        startDate: new Date('2024-12-23'),
        endDate: new Date('2024-12-25'),
        reason: 'Nghỉ phép cuối năm',
        type: 'ANNUAL',
        status: 'PENDING',
      },
    });
    await prisma.leaveRequest.create({
      data: {
        userId: empUser.id,
        startDate: new Date('2024-11-15'),
        endDate: new Date('2024-11-15'),
        reason: 'Khám sức khỏe định kỳ',
        type: 'SICK',
        status: 'APPROVED',
        approvedById: hrUser.id,
      },
    });
    console.log('Leave requests seeded');
  }

  const payslipExists = await prisma.payslip.findFirst();
  if (!payslipExists) {
    await prisma.payslip.create({
      data: {
        userId: empUser.id,
        month: 11,
        year: 2024,
        baseSalary: 5000,
        bonus: 500,
        deductions: 200,
        netSalary: 5300,
        status: 'PAID',
        processedBy: hrUser.id,
      },
    });
    await prisma.payslip.create({
      data: {
        userId: empUser.id,
        month: 12,
        year: 2024,
        baseSalary: 5000,
        bonus: 0,
        deductions: 200,
        netSalary: 4800,
        status: 'DRAFT',
        processedBy: hrUser.id,
      },
    });
    console.log('Payslips seeded');
  }

  const onboardingExists = await prisma.onboardingTask.findFirst();
  if (!onboardingExists) {
    await prisma.onboardingTask.createMany({
      data: [
        { userId: empUser.id, title: 'Hoàn thành hồ sơ nhân sự', description: 'Điền đầy đủ thông tin cá nhân', isCompleted: true },
        { userId: empUser.id, title: 'Tham gia orientation', description: 'Buổi giới thiệu công ty và đội ngũ', isCompleted: true },
        { userId: empUser.id, title: 'Setup email và tools', description: 'Cấu hình email, Slack, và các tool làm việc', isCompleted: false },
        { userId: empUser.id, title: 'Meeting với team', description: 'Gặp gỡ team và mentor', isCompleted: false },
      ],
    });
    console.log('Onboarding tasks seeded');
  }

  const notificationExists = await prisma.notification.findFirst();
  if (!notificationExists) {
    await prisma.notification.createMany({
      data: [
        { userId: empUser.id, title: 'Chào mừng bạn đến với công ty', message: 'Chúc mừng bạn đã gia nhập đội ngũ!', isRead: true, link: '/dashboard' },
        { userId: empUser.id, title: 'Đơn nghỉ phép đã được duyệt', message: 'Đơn nghỉ phép ngày 15/11 đã được HR phê duyệt.', isRead: false, link: '/dashboard/employee/leaves' },
        { userId: hrUser.id, title: 'Hồ sơ mới cần duyệt', message: 'Có 2 hồ sơ ứng tuyển mới cần xem xét.', isRead: false, link: '/dashboard/hr' },
        { userId: interviewerUser.id, title: 'Lịch phỏng vấn mới', message: 'Bạn có lịch phỏng vấn mới vào ngày mai.', isRead: false, link: '/dashboard/interviewer' },
      ],
    });
    console.log('Notifications seeded');
  }

  const auditExists = await prisma.auditLog.findFirst();
  if (!auditExists) {
    await prisma.auditLog.createMany({
      data: [
        { userId: admin.id, action: 'LOGIN_SUCCESS', entity: 'User', entityId: admin.id, details: { email: admin.email, role: 'ADMIN' } },
        { userId: hrUser.id, action: 'LOGIN_SUCCESS', entity: 'User', entityId: hrUser.id, details: { email: hrUser.email, role: 'HR' } },
        { userId: admin.id, action: 'USER_REGISTERED', entity: 'User', entityId: hrUser.id, details: { email: hrUser.email, role: 'HR' } },
      ],
    });
    console.log('Audit logs seeded');
  }

  const commentExists = await prisma.comment.findFirst();
  if (!commentExists) {
    const firstApp = await prisma.application.findFirst();
    if (firstApp) {
      await prisma.comment.createMany({
        data: [
          { applicationId: firstApp.id, userId: hrUser.id, content: 'Hồ sơ này có kỹ năng phù hợp với yêu cầu vị trí.' },
          { applicationId: firstApp.id, userId: interviewerUser.id, content: 'Đã phỏng vấn, ứng viên có tiềm năng tốt.' },
        ],
      });
      console.log('Comments seeded');
    }
  }

  console.log('Seed completed successfully');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
