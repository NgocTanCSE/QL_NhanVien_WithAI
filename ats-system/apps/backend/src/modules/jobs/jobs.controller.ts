import { Controller, Get, Post, Put, Delete, Param, Body, Query, UseGuards, Request } from '@nestjs/common';
import { JobsService } from './jobs.service';
import { AuthGuard } from '@nestjs/passport';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole, JobStatus } from '@prisma/client';

@Controller('jobs')
export class JobsController {
  constructor(private readonly jobsService: JobsService) { }

  // Public: Danh sách job đang mở (Cho Career Site)
  @Get('public')
  findPublic() {
    return this.jobsService.findPublic();
  }

  // Public: Chi tiết job cho Career Site
  @Get('public/:id')
  findPublicOne(@Param('id') id: string) {
    return this.jobsService.findPublicOne(id);
  }

  // Protected: Danh sách toàn bộ job (Admin/HR)
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.HR, UserRole.ADMIN)
  @Get()
  findAll(@Query('status') status?: JobStatus) {
    return this.jobsService.findAll(status);
  }

  @UseGuards(AuthGuard('jwt'))
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.jobsService.findOne(id);
  }

  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.HR, UserRole.ADMIN)
  @Post()
  create(@Body() body: any, @Request() req: any) {
    return this.jobsService.create({ ...body, createdById: req.user.id });
  }

  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.HR, UserRole.ADMIN)
  @Put(':id')
  update(@Param('id') id: string, @Body() body: any) {
    return this.jobsService.update(id, body);
  }

  // Clone tin tuyển dụng
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.HR, UserRole.ADMIN)
  @Post(':id/clone')
  clone(@Param('id') id: string, @Request() req: any) {
    return this.jobsService.clone(id, req.user.id);
  }

  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.HR, UserRole.ADMIN)
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.jobsService.remove(id);
  }
}
