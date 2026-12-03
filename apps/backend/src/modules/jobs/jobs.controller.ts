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
} from '@nestjs/common';
import { CreateJobDto } from './dto/create-job.dto';
import { UpdateJobDto } from './dto/update-job.dto';
import { JobsService } from './jobs.service';
import { AuthGuard } from '@nestjs/passport';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole, JobStatus } from '@prisma/client';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';

@ApiTags('jobs')
@Controller('jobs')
export class JobsController {
  constructor(private readonly jobsService: JobsService) {}

  // Public: Danh sách job đang mở (Cho Career Site)
  @ApiOperation({ summary: 'Get list of open jobs (public)' })
  @ApiResponse({ status: 200, description: 'Danh sách tin tuyển dụng đang mở' })
  @Get('public')
  findPublic() {
    return this.jobsService.findPublic();
  }

  // Public: Chi tiết job cho Career Site
  @ApiOperation({ summary: 'Get public job details by ID' })
  @Get('public/:id')
  findPublicOne(@Param('id') id: string) {
    return this.jobsService.findPublicOne(id);
  }

  // Protected: Danh sách toàn bộ job (Admin/HR)
  @ApiOperation({
    summary: 'Get all jobs with optional status filter and pagination',
  })
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.HR, UserRole.ADMIN)
  @Get()
  findAll(
    @Query('status') status?: JobStatus,
    @Query() pagination?: PaginationDto,
  ) {
    return this.jobsService.findAll(status, pagination);
  }

  @ApiOperation({ summary: 'Get job detail by ID (protected)' })
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.HR)
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.jobsService.findOne(id);
  }

  @ApiOperation({ summary: 'Create a new job (HR/Admin only)' })
  @ApiResponse({ status: 201, description: 'Tạo tin tuyển dụng thành công' })
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.HR, UserRole.ADMIN)
  @Post()
  create(@Body() body: CreateJobDto, @Request() req: any) {
    // Đối tượng tạo sẽ được kiểm tra bằng ValidationPipe (global). Khi cần DTO chi tiết, thay thế `any` bằng `CreateJobDto`.
    return this.jobsService.create({ ...body, createdById: req.user.id });
  }

  @ApiOperation({ summary: 'Update a job by ID (HR/Admin only)' })
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.HR, UserRole.ADMIN)
  @Put(':id')
  update(@Param('id') id: string, @Body() body: UpdateJobDto) {
    // Thay đổi `any` thành `UpdateJobDto` để nhận validation.
    return this.jobsService.update(id, body);
  }

  // Clone tin tuyển dụng
  @ApiOperation({ summary: 'Clone a job (HR/Admin only)' })
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.HR, UserRole.ADMIN)
  @Post(':id/clone')
  clone(@Param('id') id: string, @Request() req: any) {
    return this.jobsService.clone(id, req.user.id);
  }

  @ApiOperation({ summary: 'Delete a job (HR/Admin only)' })
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.HR, UserRole.ADMIN)
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.jobsService.remove(id);
  }
}
