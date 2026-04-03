import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class CandidatesService {
  constructor(private readonly prisma: PrismaService) {}

  findAll(isBlacklisted?: boolean) {
    return this.prisma.candidate.findMany({
      where: isBlacklisted !== undefined ? { isBlacklisted } : undefined,
      orderBy: { createdAt: 'desc' },
    });
  }

  findOne(id: string) {
    return this.prisma.candidate.findUniqueOrThrow({ where: { id } });
  }

  blacklist(id: string, reason: string) {
    return this.prisma.candidate.update({ where: { id }, data: { isBlacklisted: true, blacklistReason: reason } });
  }

  unblacklist(id: string) {
    return this.prisma.candidate.update({ where: { id }, data: { isBlacklisted: false, blacklistReason: null } });
  }
}
