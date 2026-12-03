import {
  Controller,
  Get,
  Post,
  Put,
  Param,
  Body,
  UseGuards,
  Query,
  Res,
} from '@nestjs/common';
import * as express from 'express';
import { AuthGuard } from '@nestjs/passport';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '@prisma/client';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { CandidatesService } from './candidates.service';
import { CreateCandidateDto } from './dto/create-candidate.dto';
import { SendVerificationDto } from './dto/send-verification.dto';

@ApiTags('candidates')
@Controller('candidates')
export class CandidatesController {
  constructor(private readonly candidatesService: CandidatesService) {}

  // --- Public Endpoints (Dành cho Ứng viên) ---

  @ApiOperation({ summary: 'Send verification email to candidate' })
  @Post('send-verification')
  sendVerification(@Body() dto: SendVerificationDto) {
    return this.candidatesService.sendVerification(dto.email, dto.fullName);
  }

  @ApiOperation({ summary: 'Verify candidate email via token' })
  @Get('verify-email')
  verifyEmail(@Query('token') token: string) {
    return this.candidatesService.verifyEmail(token);
  }

  @ApiOperation({ summary: 'Check verification status of a candidate email' })
  @Get('check-status')
  checkStatus(@Query('email') email: string) {
    return this.candidatesService.checkVerificationStatus(email);
  }

  @ApiOperation({
    summary: 'Get applications by candidate email (public portal)',
  })
  @Get('applications-by-email')
  findApplicationsByEmail(@Query('email') email: string) {
    return this.candidatesService.findApplicationsByEmail(email);
  }

  // --- Protected Endpoints (Dành cho Admin/HR) ---

  @ApiOperation({ summary: 'Create a new candidate (admin/HR)' })
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.HR, UserRole.ADMIN)
  @Post()
  create(@Body() data: CreateCandidateDto) {
    return this.candidatesService.createCandidate(data);
  }

  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.HR, UserRole.ADMIN)
  @Get()
  async findAll(
    @Query('blacklisted') blacklisted?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const isBlacklisted =
      blacklisted === 'true'
        ? true
        : blacklisted === 'false'
          ? false
          : undefined;
    const pageNum = Math.max(1, parseInt(page || '1', 10));
    const limitNum = Math.min(100, Math.max(1, parseInt(limit || '50', 10)));
    const [data, total] = await Promise.all([
      this.candidatesService.findAll(isBlacklisted, pageNum, limitNum),
      this.candidatesService.countAll(isBlacklisted),
    ]);
    return { data, total, page: pageNum, limit: limitNum };
  }

  @ApiOperation({ summary: 'Export all candidates as CSV file' })
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.HR, UserRole.ADMIN)
  @Get('export/csv')
  async exportCsv(@Res() res: express.Response) {
    const candidates = await this.candidatesService.findAllNoPagination();
    const headers = [
      'ID',
      'Full Name',
      'Email',
      'Phone',
      'Source',
      'Blacklisted',
      'Created At',
    ];
    const rows = candidates.map((c) => [
      c.id,
      c.fullName,
      c.email,
      c.phone,
      c.source,
      c.isBlacklisted ? 'YES' : 'NO',
      c.createdAt?.toISOString() ?? '',
    ]);
    const csv = [headers, ...rows]
      .map((row) =>
        row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','),
      )
      .join('\n');
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="candidates.csv"',
    );
    return res.send(csv);
  }

  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.HR, UserRole.ADMIN)
  @Put(':id/blacklist')
  blacklist(@Param('id') id: string, @Body('reason') reason: string) {
    return this.candidatesService.blacklist(id, reason);
  }

  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.HR, UserRole.ADMIN)
  @Put(':id/unblacklist')
  unblacklist(@Param('id') id: string) {
    return this.candidatesService.unblacklist(id);
  }

  @ApiOperation({ summary: 'View candidate CV in the browser (authenticated)' })
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.HR, UserRole.INTERVIEWER)
  @Get(':id/view-cv')
  async viewCv(@Param('id') id: string, @Res() res: express.Response) {
    const candidate = await this.candidatesService.findOne(id);
    if (!candidate) {
      return res.status(404).send('Không tìm thấy ứng viên trong hệ thống');
    }

    if (candidate.cvUrl?.startsWith('database://') || candidate.cvBinary) {
      if (!candidate.cvBinary) {
        return res.status(404).send('Dữ liệu CV trong Database bị trống');
      }
      res.set('Content-Type', 'application/pdf');
      return res.send(candidate.cvBinary);
    }

    if (!candidate.cvUrl) {
      return res.status(404).send('Không tìm thấy link CV');
    }

    try {
      if (candidate.cvUrl.startsWith('http')) {
        return res.redirect(candidate.cvUrl);
      }

      return this.candidatesService.streamCv(candidate.cvUrl, res);
    } catch (err) {
      return res.status(500).send('Lỗi khi tải CV: ' + err.message);
    }
  }

  @ApiOperation({
    summary: 'Download candidate CV as PDF file (HR/Admin/Interviewer only)',
  })
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.HR, UserRole.ADMIN, UserRole.INTERVIEWER)
  @Get(':id/download-cv')
  async getDownloadCvUrl(
    @Param('id') id: string,
    @Res() res: express.Response,
  ) {
    const candidate = await this.candidatesService.findOne(id);
    if (!candidate) {
      return res.status(404).send('Không tìm thấy ứng viên');
    }

    const fileName = `CV_${candidate.fullName.replace(/\s+/g, '_')}.pdf`;
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${fileName.replace(/[^\p{ASCII}]/gu, '')}"; filename*=UTF-8''${encodeURIComponent(fileName)}`,
    );

    if (candidate.cvUrl?.startsWith('database://') || candidate.cvBinary) {
      if (!candidate.cvBinary) {
        return res.status(404).send('Dữ liệu CV trong Database bị trống');
      }
      res.set('Content-Type', 'application/pdf');
      return res.send(candidate.cvBinary);
    }

    if (!candidate.cvUrl) {
      return res.status(404).send('Không tìm thấy link CV');
    }

    try {
      return this.candidatesService.streamCv(candidate.cvUrl, res);
    } catch (err) {
      return res.status(500).send('Lỗi khi tải CV: ' + err.message);
    }
  }
}
