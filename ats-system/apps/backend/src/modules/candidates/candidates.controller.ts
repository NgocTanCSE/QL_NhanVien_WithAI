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

  @Get(':id/view-cv')
  async viewCv(@Param('id') id: string, @Res() res: express.Response) {
    console.log(`[CandidatesController] 🧐 Đang xem CV cho Candidate ID: "${id}"`);
    
    const candidate = await this.candidatesService.findOne(id);
    if (!candidate) {
      console.error(`[CandidatesController] ❌ Không tìm thấy Candidate với ID: "${id}"`);
      return res.status(404).send('Không tìm thấy ứng viên trong hệ thống');
    }

    // NẾU LƯU TRONG DATABASE (CÁCH 2)
    if (candidate.cvUrl?.startsWith('database://') || candidate.cvBinary) {
       if (!candidate.cvBinary) {
         return res.status(404).send('Dữ liệu CV trong Database bị trống');
       }
       res.set('Content-Type', 'application/pdf');
       return res.send(candidate.cvBinary);
    }

    // NẾU LƯU TRÊN MÂY (BACKWARD COMPATIBILITY)
    if (!candidate.cvUrl) {
      return res.status(404).send('Không tìm thấy link CV');
    }

    try {
      // NẾU LÀ ĐƯỜNG DẪN CLOUD TRỰC TIẾP, DÙNG REDIRECT ĐỂ TỐI ƯU TỐC ĐỘ (CDN)
      if (candidate.cvUrl.startsWith('http')) {
        console.log(`[CandidatesController] 🚀 Chuyển hướng trực tiếp đến Cloud CDN để tăng tốc độ xem PDF`);
        return res.redirect(candidate.cvUrl);
      }
      
      return this.candidatesService.streamCv(candidate.cvUrl, res);
    } catch (err) {
      return res.status(500).send('Lỗi khi tải CV: ' + err.message);
    }
  }

  @Get(':id/download-cv')
  async getDownloadCvUrl(@Param('id') id: string, @Res() res: express.Response) {
    const candidate = await this.candidatesService.findOne(id);
    if (!candidate) {
      return res.status(404).send('Không tìm thấy ứng viên');
    }

    // Thiết lập header để tải về an toàn với ký tự tiếng Việt
    const fileName = `CV_${candidate.fullName.replace(/\s+/g, '_')}.pdf`;
    res.setHeader('Content-Disposition', `attachment; filename="${fileName.replace(/[^\x00-\x7F]/g, '')}"; filename*=UTF-8''${encodeURIComponent(fileName)}`);

    // NẾU LƯU TRONG DATABASE (CÁCH 2)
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
