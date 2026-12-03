import {
  Controller,
  Get,
  Post,
  Put,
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
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { AuthGuard } from '@nestjs/passport';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { UserRole } from '@prisma/client';
import { ApplicationsService } from './applications.service';
import { ApplyPublicDto } from './dto/apply-public.dto';
import { UpdateApplicationDto } from './dto/update-application.dto';

@ApiTags('applications')
@Controller('applications')
export class ApplicationsController {
  constructor(private readonly applicationsService: ApplicationsService) {}

  /**
   * Public: Nộp đơn từ Career Site
   * Dùng memoryStorage để tương thích với môi trường cloud (Render, Railway, etc.)
   */
  @ApiOperation({
    summary: 'Apply for a job via public Career Site (PDF upload)',
  })
  @ApiResponse({ status: 201, description: 'Nộp đơn ứng tuyển thành công' })
  @Post('public/apply')
  @UseInterceptors(
    FileInterceptor('cv', {
      storage: diskStorage({
        destination: os.tmpdir(), // Use OS temp folder so it handles Render's ephemeral disk space safely without blowing up memory
        filename: (req, file, cb) => {
          const uniqueSuffix =
            Date.now() + '-' + Math.round(Math.random() * 1e9);
          cb(
            null,
            file.fieldname +
              '-' +
              uniqueSuffix +
              path.extname(file.originalname),
          );
        },
      }),
      limits: { fileSize: 5 * 1024 * 1024 }, // 5MB max
      fileFilter: (req, file, cb) => {
        // Chỉ chấp nhận đúng PDF — không dùng includes('pdf') để tránh bypass
        if (file.mimetype === 'application/pdf') {
          cb(null, true);
        } else {
          cb(new BadRequestException('Chỉ chấp nhận file PDF'), false);
        }
      },
    }),
  )
  async applyPublic(@Body() body: ApplyPublicDto, @UploadedFile() file: any) {
    // Kiểm tra magic bytes: 5 byte đầu phải là "%PDF-"
    if (file && file.path) {
      let header = '';
      try {
        const fd = fs.openSync(file.path, 'r');
        try {
          const buf = Buffer.alloc(5);
          fs.readSync(fd, buf, 0, 5, 0);
          header = buf.toString('latin1');
        } finally {
          fs.closeSync(fd);
        }
      } catch {
        header = '';
      }
      if (header !== '%PDF-') {
        // Xoá file tạm rồi báo lỗi
        try {
          fs.rmSync(file.path, { force: true });
        } catch {
          /* bỏ qua lỗi xoá tạm */
        }
        throw new BadRequestException('File không phải PDF hợp lệ');
      }
    }

    return this.applicationsService.applyPublic({
      fullName: body.fullName,
      email: body.email,
      phone: body.phone,
      jobId: body.jobId,
      cvFile: file,
      source: body.source,
    });
  }

  /**
   * 1-Click Apply dùng Token Candidate
   */
  @ApiOperation({
    summary: 'Apply using stored candidate profile (requires JWT)',
  })
  @UseGuards(AuthGuard('jwt'))
  @Post('apply-with-profile')
  async applyWithProfile(@Body('jobId') jobId: string, @Request() req: any) {
    // JwtStrategy.validate() tra ve { id, email, role } — dung req.user.id
    return this.applicationsService.applyWithProfile(req.user.id, jobId);
  }

  /**
   * Lấy danh sách đơn ứng tuyển của chính tôi
   */
  @ApiOperation({ summary: 'Get my own applications (protected)' })
  @UseGuards(AuthGuard('jwt'))
  @Get('my')
  async findMy(@Request() req: any) {
    return this.applicationsService.findMyApplications(req.user.id);
  }

  @ApiOperation({
    summary:
      'Get all applications with optional filters and pagination (HR/Admin)',
  })
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.HR, UserRole.ADMIN)
  @Get()
  findAll(
    @Request() req: any,
    @Query('jobId') jobId?: string,
    @Query('status') status?: string,
    @Query() pagination?: PaginationDto,
  ) {
    return this.applicationsService.findAll(
      jobId,
      status as any,
      req.user,
      pagination,
    );
  }

  @ApiOperation({
    summary: 'Get a specific application by ID (HR/Admin/Interviewer)',
  })
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.HR, UserRole.ADMIN, UserRole.INTERVIEWER)
  @Get(':id')
  findOne(@Param('id') id: string, @Request() req: any) {
    return this.applicationsService.findOne(id, req.user.role);
  }

  @ApiOperation({ summary: 'Update an application (HR/Admin)' })
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.HR, UserRole.ADMIN)
  @Put(':id')
  update(
    @Param('id') id: string,
    @Body() body: UpdateApplicationDto,
    @Request() req: any,
  ) {
    return this.applicationsService.update(id, body, req.user?.id);
  }

  @ApiOperation({ summary: 'Change application status (HR/Admin)' })
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.HR, UserRole.ADMIN)
  @Put(':id/status')
  updateStatus(@Param('id') id: string, @Body('status') status: string) {
    return this.applicationsService.updateStatus(id, status as any);
  }

  @ApiOperation({
    summary: 'Toggle talent‑pool flag for an application (HR/Admin)',
  })
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.HR, UserRole.ADMIN)
  @Put(':id/talent-pool')
  toggleTalentPool(
    @Param('id') id: string,
    @Body('isTalentPool') isTalentPool: boolean,
  ) {
    return this.applicationsService.toggleTalentPool(id, isTalentPool);
  }

  @ApiOperation({
    summary: 'Trigger AI analysis for an application (HR/Admin)',
  })
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.HR, UserRole.ADMIN)
  @Post(':id/analyze')
  async analyze(@Param('id') id: string, @Request() req: any) {
    return this.applicationsService.analyzeWithAi(id, req.user?.id);
  }

  @ApiOperation({
    summary: 'Update offer status for an application (HR/Admin)',
  })
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.HR, UserRole.ADMIN)
  @Put(':id/offer-status')
  async updateOfferStatus(
    @Param('id') id: string,
    @Body('status') status: string,
    @Request() req: any,
  ) {
    return this.applicationsService.updateOfferStatus(id, status, req.user);
  }
}
