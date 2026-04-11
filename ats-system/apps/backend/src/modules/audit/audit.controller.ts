import { Controller, Get, UseGuards, Query } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { AuditService } from './audit.service';

@UseGuards(AuthGuard('jwt'))
@Controller('audit')
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  @Get('logs')
  async getLogs(@Query('limit') limit?: string) {
    // Ideally check if user.role === 'ADMIN'
    return this.auditService.getLogs(limit ? parseInt(limit) : 100);
  }
}
