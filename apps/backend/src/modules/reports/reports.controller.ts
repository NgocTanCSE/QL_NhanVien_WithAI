import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { ReportsService } from './reports.service';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '@prisma/client';

@UseGuards(AuthGuard('jwt'), RolesGuard)
@ApiTags('reports')
@Controller('reports')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Roles(UserRole.ADMIN, UserRole.HR)
  @ApiOperation({ summary: 'Retrieve dashboard statistics (protected)' })
  @Get('dashboard')
  getDashboard() {
    return this.reportsService.getDashboard();
  }

  @Roles(UserRole.ADMIN, UserRole.HR)
  @ApiOperation({
    summary:
      'Get recruitment funnel data, optionally filtered by jobId (protected)',
  })
  @Get('funnel')
  getFunnel(@Query('jobId') jobId?: string) {
    return this.reportsService.getRecruitmentFunnel(jobId);
  }

  @Roles(UserRole.ADMIN, UserRole.HR)
  @ApiOperation({
    summary: 'Return source statistics for candidate acquisition (protected)',
  })
  @Get('sources')
  getSources() {
    return this.reportsService.getSourceStats();
  }

  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Provide overall system statistics (protected)' })
  @Get('system-stats')
  getSystemStats() {
    return this.reportsService.getSystemStats();
  }
}
