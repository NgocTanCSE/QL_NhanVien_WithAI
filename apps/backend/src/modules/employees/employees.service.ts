import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class EmployeesService {
  constructor(private readonly prisma: PrismaService) {}

  async getProfile(userId: string) {
    console.log(`[DEBUG] Fetching profile for userId: ${userId}`);
    const user = await (this.prisma as any).user.findUnique({
      where: { id: userId },
      include: {
        employeeProfile: true,
      }
    });
    
    if (!user) {
      console.error(`[ERROR] User with ID ${userId} not found in database!`);
      // Trả về dữ liệu giả thay vì ném lỗi 404 để tránh làm hỏng UI
      return {
        id: userId,
        email: 'unknown@ats.system',
        fullName: 'Người dùng mới',
        role: 'CANDIDATE',
        employeeProfile: {
          department: 'N/A',
          position: 'Candidate',
          baseSalary: 0,
          address: '',
          notes: ''
        }
      };
    }
    
    // Nếu chưa có profile (VD: Candidate mới đăng nhập), trả về object user kèm profile rỗng thay vì gây lỗi null ở frontend
    return {
      ...user,
      employeeProfile: user.employeeProfile || {
        department: 'N/A',
        position: 'N/A',
        baseSalary: 0,
        address: '',
        notes: ''
      }
    };
  }

  async updateProfile(userId: string, data: any) {
    // Upsert employee profile
    const profile = await (this.prisma as any).employeeProfile.upsert({
      where: { userId },
      update: {
        department: data.department,
        position: data.position,
        baseSalary: data.baseSalary ? parseFloat(data.baseSalary) : undefined,
        bankAccount: data.bankAccount,
        taxCode: data.taxCode,
        address: data.address,
        notes: data.notes || data.intro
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
        notes: data.notes || data.intro
      }
    });

    if (data.fullName) {
      await (this.prisma as any).user.update({
        where: { id: userId },
        data: { fullName: data.fullName }
      });
    }

    return profile;
  }

  // Onboarding Tasks
  async getOnboardingTasks(userId: string) {
    return (this.prisma as any).onboardingTask.findMany({
      where: { userId },
      orderBy: { createdAt: 'asc' }
    });
  }

  async toggleOnboardingTask(userId: string, taskId: string, isCompleted: boolean) {
    return (this.prisma as any).onboardingTask.update({
      where: { id: taskId, userId }, // Ensure task belongs to user
      data: { isCompleted }
    });
  }

  // Admin/HR endpoints to generate tasks
  async createOnboardingTask(data: any) {
    return (this.prisma as any).onboardingTask.create({ data });
  }

  async setupInitialOnboarding(userId: string) {
    const tasks = [
      { title: '1. Cập nhật thông tin cá nhân', description: 'Điền đầy đủ thông tin ngân hàng, MST, địa chỉ vào mục Hồ sơ' },
      { title: '2. Tham gia nhóm Chat nội bộ', description: 'Gia nhập nhóm Zalo/Teams của công ty' },
      { title: '3. Đọc hướng dẫn văn hoá công ty', description: 'Tham khảo tài liệu trên bảng tin nội bộ' },
      { title: '4. Cài đặt chữ ký Email', description: 'Thiết lập chữ ký Email chuẩn theo nhận diện thương hiệu' }
    ];
    
    await (this.prisma as any).onboardingTask.createMany({
      data: tasks.map(t => ({ ...t, userId }))
    });
    return { success: true, message: 'Đã thiết lập quy trình nhận việc' };
  }

  async getAllOnboarding() {
    return (this.prisma as any).user.findMany({
      where: {
        role: { in: ['EMPLOYEE', 'HR'] },
        onboardingTasks: { some: {} }
      },
      select: {
        id: true,
        email: true,
        fullName: true,
        onboardingTasks: true
      }
    });
  }

  // --- QUẢN TRỊ (ADMIN/HR) ---
  
  async getAllEmployees() {
    return (this.prisma as any).user.findMany({
      where: {
        role: { in: ['EMPLOYEE', 'HR', 'INTERVIEWER'] }
      },
      include: {
        employeeProfile: true
      },
      orderBy: { createdAt: 'desc' }
    });
  }

  async adminUpdateProfile(id: string, data: any) {
    const { fullName, ...profileData } = data;

    // Cập nhật User
    if (fullName) {
      await (this.prisma as any).user.update({
        where: { id },
        data: { fullName }
      });
    }

    // Upsert Profile
    return (this.prisma as any).employeeProfile.upsert({
      where: { userId: id },
      update: {
        department: profileData.department,
        position: profileData.position,
        baseSalary: profileData.baseSalary ? parseFloat(profileData.baseSalary) : undefined,
        bankAccount: profileData.bankAccount,
        taxCode: profileData.taxCode,
        address: profileData.address,
        notes: profileData.notes
      },
      create: {
        userId: id,
        employeeCode: profileData.employeeCode || `EMP-${Date.now()}`,
        department: profileData.department || '',
        position: profileData.position || '',
        baseSalary: profileData.baseSalary ? parseFloat(profileData.baseSalary) : 0,
        joinDate: new Date(),
        bankAccount: profileData.bankAccount,
        taxCode: profileData.taxCode,
        address: profileData.address,
        notes: profileData.notes
      }
    });
  }
}
