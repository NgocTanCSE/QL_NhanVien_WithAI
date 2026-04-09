import { Controller, Get, Post, Put, Param, Body, Query, UseGuards, Request, UseInterceptors, UploadedFile } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { ApplicationsService } from './applications.service';
import { ApplicationStatus } from '@repo/db';
import type { Express } from 'express';
import 'multer';

@Controller('applications')
export class ApplicationsController {
  constructor(private readonly applicationsService: ApplicationsService) {}

  // Public: Nộp đơn từ Career Site (Kèm Upload CV lên Cloudinary)
  @Post('public/apply')
  @UseInterceptors(FileInterceptor('cv'))
  async applyPublic(@Body() body: any, @UploadedFile() file: Express.Multer.File) {
    let cvUrl = body.cvUrl;
    if (file) {
      cvUrl = await this.applicationsService.uploadToCloudinary(file);
    }
    return this.applicationsService.applyPublic({ 
      ...body, 
      cvUrl 
    });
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
