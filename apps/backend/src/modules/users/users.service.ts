import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import * as bcrypt from 'bcrypt';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.user.findMany({ select: { id: true, email: true, role: true, createdAt: true } });
  }

  async create(data: { email: string; password: string; role: 'ADMIN' | 'HR' | 'INTERVIEWER' }) {
    const passwordHash = await bcrypt.hash(data.password, 10);
    return this.prisma.user.create({ data: { email: data.email, passwordHash, role: data.role } });
  }

  remove(id: string) {
    return this.prisma.user.delete({ where: { id } });
  }
}
