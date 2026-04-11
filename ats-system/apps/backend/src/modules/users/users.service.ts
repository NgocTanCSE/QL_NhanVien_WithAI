import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import * as bcrypt from 'bcrypt';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return (this.prisma as any).user.findMany({ 
      select: { 
        id: true, 
        email: true, 
        role: true, 
        fullName: true, 
        isActive: true, 
        createdAt: true 
      } 
    });
  }

  findOne(id: string) {
    return (this.prisma as any).user.findUnique({ where: { id } });
  }

  async update(id: string, data: { role?: any; isActive?: boolean; fullName?: string }) {
    return (this.prisma as any).user.update({
      where: { id },
      data
    });
  }

  async create(data: { email: string; password: string; role: any; fullName?: string }) {
    const passwordHash = await bcrypt.hash(data.password, 10);
    return (this.prisma as any).user.create({ 
      data: { 
        email: data.email, 
        passwordHash, 
        role: data.role,
        fullName: data.fullName
      } 
    });
  }

  remove(id: string) {
    return (this.prisma as any).user.delete({ where: { id } });
  }
}
