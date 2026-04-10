import { Controller, Get, Post, Put, Param, Body, UseGuards, Query } from '@nestjs/common';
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
}
