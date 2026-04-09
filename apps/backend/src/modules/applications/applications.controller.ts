import { Controller, Get, Post, Put, Param, Body, Query, UseGuards, Request, UseInterceptors, UploadedFile, InternalServerErrorException } from '@nestjs/common';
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

  // Public: Nộp đơn từ Career Site (Lưu CV cục bộ)
  @Post('public/apply')
  @UseInterceptors(FileInterceptor('cv', {
    storage: diskStorage({
      destination: (req, file, cb) => {
        const uploadPath = process.env.STORAGE_LOCAL_PATH || './storage/uploads';
        cb(null, uploadPath);
      },
      filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
        cb(null, `${uniqueSuffix}-${file.originalname}`);
      },
    }),
  }))
  async applyPublic(@Body() body: any, @UploadedFile() file: Express.Multer.File) {
    const cvUrl = file ? file.filename : body.cvUrl;
    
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
