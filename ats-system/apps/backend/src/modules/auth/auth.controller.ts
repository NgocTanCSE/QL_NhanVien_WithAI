import { Controller, Post, Body, Get, Param, Delete, UseGuards, Req, Res, Query } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { AuthService } from './auth.service';
import { IsEmail, IsString, MinLength } from 'class-validator';

class LoginDto {
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(4)
  password: string;
}

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto.email, dto.password);
  }

  // --- Google OAuth ---
  @Get('google')
  @UseGuards(AuthGuard('google'))
  async googleAuth(@Req() req) {
    // Guards redirects to Google
  }

  @Get('google/callback')
  @UseGuards(AuthGuard('google'))
  async googleAuthRedirect(@Req() req, @Res() res) {
    const result = await this.authService.googleLoginCallback(req.user);
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';

    if (result.isNew) {
      // Chuyển hướng đến trang thông báo đợi xác thực
      return res.redirect(`${frontendUrl}/auth/verify-pending?email=${result.email}`);
    }

    if (result.isVerified === false) {
      // Đã có tài khoản nhưng chưa xác thực
      return res.redirect(`${frontendUrl}/auth/verify-pending?email=${req.user.email}&resend=true`);
    }

    // Đăng nhập thành công
    res.redirect(`${frontendUrl}/auth/callback?token=${result.token}&isCandidate=true`);
  }

  @Get('verify-email')
  async verifyEmail(@Query('token') token: string, @Res() res) {
    try {
      const result = await this.authService.verifyCandidateEmail(token);
      const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
      
      // Xác thực xong, cho đăng nhập luôn
      res.redirect(`${frontendUrl}/auth/callback?token=${result.token}&verified=true`);
    } catch (err) {
      const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
      res.redirect(`${frontendUrl}/auth/login?error=verification_failed&message=${err.message}`);
    }
  }

  @Post('register')
  register(@Body() dto: { email: string; role: string }) {
    // For demo/admin purposes, setting a default password
    return this.authService.register(dto.email, 'Welcome@123', dto.role);
  }

  @Get('users')
  findAll() {
    return this.authService.findAll();
  }

  @Get('candidates')
  findAllCandidates() {
    return this.authService.findAllCandidates();
  }

  @Post('users/:id/role')
  updateUser(@Param('id') id: string, @Body('role') role: string) {
    return this.authService.updateUser(id, role);
  }

  @Delete('users/:id')
  deleteUser(@Param('id') id: string) {
    return this.authService.deleteUser(id);
  }
}
