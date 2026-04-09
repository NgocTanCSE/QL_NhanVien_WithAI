import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
  Request,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { AuthGuard } from '@nestjs/passport';
import { ApplicationsService } from './applications.service';

@Controller('applications')
export class ApplicationsController {
  constructor(private readonly applicationsService: ApplicationsService) {}

  /**
   * Public: Nộp đơn từ Career Site
   * Dùng memoryStorage để tương thích với môi trường cloud (Render, Railway, etc.)
   */
  @Post('public/apply')
  @UseInterceptors(
    FileInterceptor('cv', {
      storage: memoryStorage(), // Lưu vào RAM, sau đó upload lên Supabase Storage
      limits: { fileSize: 5 * 1024 * 1024 }, // 5MB max
      fileFilter: (req, file, cb) => {
        if (file.mimetype === 'application/pdf' || file.mimetype.includes('pdf')) {
          cb(null, true);
        } else {
          cb(new BadRequestException('Chỉ chấp nhận file PDF'), false);
        }
      },
    }),
  )
  async applyPublic(
    @Body() body: any,
    @UploadedFile() file: any,
  ) {
    return this.applicationsService.applyPublic({
      fullName: body.fullName,
      email: body.email,
      phone: body.phone,
      jobId: body.jobId,
      cvFile: file, // Pass entire file buffer object
      source: body.source,
    });
  }

  @UseGuards(AuthGuard('jwt'))
  @Get()
  findAll(
    @Query('jobId') jobId?: string,
    @Query('status') status?: string,
  ) {
    return this.applicationsService.findAll(jobId, status as any);
  }

  @UseGuards(AuthGuard('jwt'))
  @Get(':id')
  findOne(@Param('id') id: string, @Request() req: any) {
    return this.applicationsService.findOne(id, req.user.role);
  }

  @UseGuards(AuthGuard('jwt'))
  @Put(':id/status')
  updateStatus(
    @Param('id') id: string,
    @Body('status') status: string,
  ) {
    return this.applicationsService.updateStatus(id, status as any);
  }

  @UseGuards(AuthGuard('jwt'))
  @Put(':id/talent-pool')
  toggleTalentPool(
    @Param('id') id: string,
    @Body('isTalentPool') isTalentPool: boolean,
  ) {
    return this.applicationsService.toggleTalentPool(id, isTalentPool);
  }
}
