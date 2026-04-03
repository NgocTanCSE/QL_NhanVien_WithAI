import { Controller, Get, Post, Put, Delete, Param, Body, Query, UseGuards, Request } from '@nestjs/common';
import { JobsService } from './jobs.service';
import { AuthGuard } from '@nestjs/passport';
import { JobStatus } from '@repo/db';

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
  @UseGuards(AuthGuard('jwt'))
  @Get()
  findAll(@Query('status') status?: JobStatus) {
    return this.jobsService.findAll(status);
  }

  @UseGuards(AuthGuard('jwt'))
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.jobsService.findOne(id);
  }

  @UseGuards(AuthGuard('jwt'))
  @Post()
  create(@Body() body: any, @Request() req: any) {
    return this.jobsService.create({ ...body, createdById: req.user.id });
  }

  @UseGuards(AuthGuard('jwt'))
  @Put(':id')
  update(@Param('id') id: string, @Body() body: any) {
    return this.jobsService.update(id, body);
  }

  // Clone tin tuyển dụng
  @UseGuards(AuthGuard('jwt'))
  @Post(':id/clone')
  clone(@Param('id') id: string, @Request() req: any) {
    return this.jobsService.clone(id, req.user.id);
  }

  @UseGuards(AuthGuard('jwt'))
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.jobsService.remove(id);
  }
}
