import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class EmployeesService {
  private readonly logger = new Logger(EmployeesService.name);
  constructor(private readonly prisma: PrismaService) {}

  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        employeeProfile: true,
      },
    });

    if (!user) {
      // Chỉ in lỗi ra console nếu không phải là CANDIDATE (vì Candidate không nằm trong bảng User)
      // fetch profile cho Candidate là bình thường khi họ đăng nhập portal.
      this.logger.debug(
        `[Info] No User record found for ID ${userId}. Checking if it is a Candidate...`,
      );

      const candidate = await this.prisma.candidate.findUnique({
        where: { id: userId },
      });

      if (candidate) {
        return {
          id: candidate.id,
          email: candidate.email,
          fullName: candidate.fullName,
          avatarUrl: candidate.avatarUrl,
          role: 'CANDIDATE',
          employeeProfile: {
            department: 'Candidate Portal',
            position: 'Ứng viên',
            baseSalary: 0,
            address: '',
            notes: 'Hồ sơ ứng viên tự phục vụ',
          },
        };
      }

      this.logger.error(
        `[ERROR] User/Candidate with ID ${userId} not found in database!`,
      );
      return null;
    }

    // Nếu chưa có profile (VD: Candidate mới đăng nhập), trả về object user kèm profile rỗng thay vì gây lỗi null ở frontend
    return {
      ...user,
      employeeProfile: user.employeeProfile || {
        department: 'N/A',
        position: 'N/A',
        baseSalary: 0,
        address: '',
        notes: '',
      },
    };
  }

  async updateProfile(userId: string, data: any) {
    // Upsert employee profile
    const profile = await this.prisma.employeeProfile.upsert({
      where: { userId },
      update: {
        department: data.department,
        position: data.position,
        baseSalary: data.baseSalary ? parseFloat(data.baseSalary) : undefined,
        bankAccount: data.bankAccount,
        taxCode: data.taxCode,
        address: data.address,
        notes: data.notes || data.intro,
      },
      create: {
        userId,
        employeeCode: data.employeeCode || `EMP-${Date.now()}`,
        department: data.department || '',
        position: data.position || '',
        baseSalary: data.baseSalary ? parseFloat(data.baseSalary) : 0,
        joinDate: data.joinDate ? new Date(data.joinDate) : new Date(),
        bankAccount: data.bankAccount,
        taxCode: data.taxCode,
        address: data.address,
        notes: data.notes || data.intro,
      },
    });

    if (data.fullName) {
      await this.prisma.user.update({
        where: { id: userId },
        data: { fullName: data.fullName },
      });
    }

    return profile;
  }

  // Onboarding Tasks
  async getOnboardingTasks(userId: string) {
    return this.prisma.onboardingTask.findMany({
      where: { userId },
      orderBy: { createdAt: 'asc' },
    });
  }

  async toggleOnboardingTask(
    userId: string,
    taskId: string,
    isCompleted: boolean,
  ) {
    return this.prisma.onboardingTask.update({
      where: { id: taskId, userId }, // Ensure task belongs to user
      data: { isCompleted },
    });
  }

  // Admin/HR endpoints to generate tasks
  async createOnboardingTask(data: any) {
    return this.prisma.onboardingTask.create({ data });
  }

  async setupInitialOnboarding(userId: string) {
    const tasks = [
      {
        title: '1. Cập nhật thông tin cá nhân',
        description:
          'Điền đầy đủ thông tin ngân hàng, MST, địa chỉ vào mục Hồ sơ',
      },
      {
        title: '2. Tham gia nhóm Chat nội bộ',
        description: 'Gia nhập nhóm Zalo/Teams của công ty',
      },
      {
        title: '3. Đọc hướng dẫn văn hoá công ty',
        description: 'Tham khảo tài liệu trên bảng tin nội bộ',
      },
      {
        title: '4. Cài đặt chữ ký Email',
        description: 'Thiết lập chữ ký Email chuẩn theo nhận diện thương hiệu',
      },
    ];

    await this.prisma.onboardingTask.createMany({
      data: tasks.map((t) => ({ ...t, userId })),
    });
    return { success: true, message: 'Đã thiết lập quy trình nhận việc' };
  }

  async getAllOnboarding() {
    return this.prisma.user.findMany({
      where: {
        role: { in: ['EMPLOYEE', 'HR'] },
        onboardingTasks: { some: {} },
      },
      select: {
        id: true,
        email: true,
        fullName: true,
        onboardingTasks: true,
      },
    });
  }

  // --- QUẢN TRỊ (ADMIN/HR) ---

  async getAllEmployees() {
    return this.prisma.user.findMany({
      where: {
        role: { in: ['EMPLOYEE', 'HR', 'INTERVIEWER'] },
      },
      include: {
        employeeProfile: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async adminUpdateProfile(id: string, data: any) {
    const { fullName, ...profileData } = data;

    // Cập nhật User
    if (fullName) {
      await this.prisma.user.update({
        where: { id },
        data: { fullName },
      });
    }

    // Upsert Profile
    return this.prisma.employeeProfile.upsert({
      where: { userId: id },
      update: {
        department: profileData.department,
        position: profileData.position,
        baseSalary: profileData.baseSalary
          ? parseFloat(profileData.baseSalary)
          : undefined,
        bankAccount: profileData.bankAccount,
        taxCode: profileData.taxCode,
        address: profileData.address,
        notes: profileData.notes,
      },
      create: {
        userId: id,
        employeeCode: profileData.employeeCode || `EMP-${Date.now()}`,
        department: profileData.department || '',
        position: profileData.position || '',
        baseSalary: profileData.baseSalary
          ? parseFloat(profileData.baseSalary)
          : 0,
        joinDate: new Date(),
        bankAccount: profileData.bankAccount,
        taxCode: profileData.taxCode,
        address: profileData.address,
        notes: profileData.notes,
      },
    });
  }
}
