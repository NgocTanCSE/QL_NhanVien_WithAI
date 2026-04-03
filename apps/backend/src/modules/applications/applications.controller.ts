import { Controller, Get, Post, Put, Param, Body, Query, UseGuards, Request } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApplicationsService } from './applications.service';
import { ApplicationStatus } from '@repo/db';

@Controller('applications')
export class ApplicationsController {
  constructor(private readonly applicationsService: ApplicationsService) {}

  // Public: Nộp đơn từ Career Site
  @Post('public/apply')
  applyPublic(@Body() body: any) {
    return this.applicationsService.applyPublic(body);
  }

  @UseGuards(AuthGuard('jwt'))
  @Get()
  findAll(@Query('jobId') jobId?: string, @Query('status') status?: ApplicationStatus) {
    return this.applicationsService.findAll(jobId, status);
  }

  @UseGuards(AuthGuard('jwt'))
  @Get(':id')
  findOne(@Param('id') id: string, @Request() req: any) {
    return this.applicationsService.findOne(id, req.user.role);
  }

  // Kéo thả trạng thái Kanban
  @UseGuards(AuthGuard('jwt'))
  @Put(':id/status')
  updateStatus(@Param('id') id: string, @Body('status') status: ApplicationStatus) {
    return this.applicationsService.updateStatus(id, status);
  }

  // Toggle Talent Pool
  @UseGuards(AuthGuard('jwt'))
  @Put(':id/talent-pool')
  toggleTalentPool(@Param('id') id: string, @Body('isTalentPool') isTalentPool: boolean) {
    return this.applicationsService.toggleTalentPool(id, isTalentPool);
  }
}
