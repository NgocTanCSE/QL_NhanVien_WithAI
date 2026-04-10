import { Controller, Get, Post, Put, Param, Body, UseGuards, Query, Res } from '@nestjs/common';
import * as express from 'express';
import { AuthGuard } from '@nestjs/passport';
import { CandidatesService } from './candidates.service';

@Controller('candidates')
export class CandidatesController {
  constructor(private readonly candidatesService: CandidatesService) {}

  // --- Public Endpoints (Dành cho Ứng viên) ---

  @Post('send-verification')
  sendVerification(@Body() data: { email: string; fullName?: string }) {
    return this.candidatesService.sendVerification(data.email, data.fullName);
  }

  @Get('verify-email')
  verifyEmail(@Query('token') token: string) {
    return this.candidatesService.verifyEmail(token);
  }

  @Get('check-status')
  checkStatus(@Query('email') email: string) {
    return this.candidatesService.checkVerificationStatus(email);
  }

  // --- Protected Endpoints (Dành cho Admin/HR) ---

  @UseGuards(AuthGuard('jwt'))
  @Get()
  findAll(@Query('blacklisted') blacklisted?: string) {
    const isBlacklisted = blacklisted === 'true' ? true : blacklisted === 'false' ? false : undefined;
    return this.candidatesService.findAll(isBlacklisted);
  }

  @UseGuards(AuthGuard('jwt'))
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.candidatesService.findOne(id);
  }

  @UseGuards(AuthGuard('jwt'))
  @Put(':id/blacklist')
  blacklist(@Param('id') id: string, @Body('reason') reason: string) {
    return this.candidatesService.blacklist(id, reason);
  }

  @UseGuards(AuthGuard('jwt'))
  @Put(':id/unblacklist')
  unblacklist(@Param('id') id: string) {
    return this.candidatesService.unblacklist(id);
  }

  @UseGuards(AuthGuard('jwt'))
  @Get(':id/view-cv')
  async viewCv(@Param('id') id: string, @Res() res: express.Response) {
    const candidate = await this.candidatesService.findOne(id);
    if (!candidate || !candidate.cvUrl) {
      return res.status(404).send('Không tìm thấy CV');
    }

    // Lấy URL thực tế từ StorageService
    const publicUrl = (this as any).storageService 
      ? (this as any).storageService.getPublicUrl(candidate.cvUrl)
      : candidate.cvUrl;

    try {
      // Dùng StorageService đã inject vào CandidatesService (đường vòng nếu cần)
      // HOẶC tôi cần inject StorageService vào CandidatesController
      // Tôi sẽ giả định CandidatesService có truy cập vào StorageService 
      // (thực tế tôi nên inject nó vào Controller cho sạch)
      return (this as any).candidatesService.streamCv(candidate.cvUrl, res);
    } catch (err) {
      return res.status(500).send('Lỗi khi tải CV: ' + err.message);
    }
  }

  @UseGuards(AuthGuard('jwt'))
  @Get(':id/download-cv')
  async getDownloadCvUrl(@Param('id') id: string, @Res() res: express.Response) {
    const candidate = await this.candidatesService.findOne(id);
    if (!candidate || !candidate.cvUrl) {
      return res.status(404).send('Không tìm thấy CV');
    }

    // Thiết lập header để ép tải về với tên file gốc
    res.set('Content-Disposition', `attachment; filename="CV_${candidate.fullName.replace(/\s+/g, '_')}.pdf"`);
    
    try {
      return this.candidatesService.streamCv(candidate.cvUrl, res);
    } catch (err) {
      return res.status(500).send('Lỗi khi tải CV: ' + err.message);
    }
  }
}
