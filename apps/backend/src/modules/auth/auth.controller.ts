import { Controller, Post, Body, Get, Param, Delete, UseGuards, Req, Res } from '@nestjs/common';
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
    const authPayload = await this.authService.googleLoginCallback(req.user);
    // Về phía Client, FE sẽ extract URL Param
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    res.redirect(`${frontendUrl}/auth/callback?token=${authPayload.token}&isCandidate=true`);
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
