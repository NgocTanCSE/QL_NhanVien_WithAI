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
import { diskStorage } from 'multer';
import * as os from 'os';
import * as path from 'path';
import { AuthGuard } from '@nestjs/passport';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '@prisma/client';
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
      storage: diskStorage({
        destination: os.tmpdir(), // Use OS temp folder so it handles Render's ephemeral disk space safely without blowing up memory
        filename: (req, file, cb) => {
          const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
          cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
        }
      }),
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
      cvFile: file, // Now passing the disk file object (with .path) instead of a memory buffer
      source: body.source,
    });
  }

  /**
   * 1-Click Apply dùng Token Candidate
   */
  @UseGuards(AuthGuard('jwt'))
  @Post('apply-with-profile')
  async applyWithProfile(
    @Body('jobId') jobId: string,
    @Request() req: any
  ) {
    // req.user.sub is the ID stored in JWT
    return this.applicationsService.applyWithProfile(req.user.sub, jobId);
  }

  /**
   * Lấy danh sách đơn ứng tuyển của chính tôi
   */
  @UseGuards(AuthGuard('jwt'))
  @Get('my')
  async findMy(@Request() req: any) {
    return this.applicationsService.findMyApplications(req.user.sub);
  }

  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.HR, UserRole.ADMIN)
  @Get()
  findAll(
    @Request() req: any,
    @Query('jobId') jobId?: string,
    @Query('status') status?: string,
  ) {
    return this.applicationsService.findAll(jobId, status as any, req.user);
  }

  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.HR, UserRole.ADMIN, UserRole.INTERVIEWER)
  @Get(':id')
  findOne(@Param('id') id: string, @Request() req: any) {
    return this.applicationsService.findOne(id, req.user.role);
  }

  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.HR, UserRole.ADMIN)
  @Put(':id')
  update(
    @Param('id') id: string,
    @Body() body: { status?: string; notes?: string; isTalentPool?: boolean },
  ) {
    return this.applicationsService.update(id, body);
  }

  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.HR, UserRole.ADMIN)
  @Put(':id/status')
  updateStatus(
    @Param('id') id: string,
    @Body('status') status: string,
  ) {
    return this.applicationsService.updateStatus(id, status as any);
  }

  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.HR, UserRole.ADMIN)
  @Put(':id/talent-pool')
  toggleTalentPool(
    @Param('id') id: string,
    @Body('isTalentPool') isTalentPool: boolean,
  ) {
    return this.applicationsService.toggleTalentPool(id, isTalentPool);
  }

  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.HR, UserRole.ADMIN)
  @Post(':id/analyze')
  async analyze(@Param('id') id: string) {
    return this.applicationsService.analyzeWithAi(id);
  }

  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.HR, UserRole.ADMIN)
  @Put(':id/offer-status')
  async updateOfferStatus(
    @Param('id') id: string,
    @Body('status') status: string,
  ) {
    return this.applicationsService.updateOfferStatus(id, status);
  }
}
