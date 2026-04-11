import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ReportsService } from './reports.service';

@UseGuards(AuthGuard('jwt'))
@Controller('reports')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('dashboard')
  getDashboard() { return this.reportsService.getDashboard(); }

  @Get('funnel')
  getFunnel(@Query('jobId') jobId?: string) { return this.reportsService.getRecruitmentFunnel(jobId); }

  @Get('sources')
  getSources() { return this.reportsService.getSourceStats(); }

  @Get('system-stats')
  getSystemStats() { return this.reportsService.getSystemStats(); }
}
