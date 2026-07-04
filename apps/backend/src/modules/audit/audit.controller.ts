import { Controller, Get, UseGuards, Query } from '@nestjs/common';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '@prisma/client';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { AuditService } from './audit.service';

@UseGuards(AuthGuard('jwt'), RolesGuard)
@Roles(UserRole.ADMIN)
@ApiTags('audit')
@Controller('audit')
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  @ApiOperation({ summary: 'Retrieve recent audit logs (Admin only)' })
  @Get('logs')
  async getLogs(@Query('limit') limit?: string) {
    // Ideally check if user.role === 'ADMIN'
    return this.auditService.getLogs(limit ? parseInt(limit) : 100);
  }
}
