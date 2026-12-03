import {
  Controller,
  Post,
  Body,
  Get,
  Param,
  Delete,
  UseGuards,
  Req,
  Res,
  Query,
  BadRequestException,
  UnauthorizedException,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '@prisma/client';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @ApiOperation({ summary: 'User login with email/password' })
  @ApiResponse({
    status: 200,
    description: 'Đăng nhập thành công, trả về accessToken và thông tin user',
  })
  @ApiResponse({ status: 401, description: 'Sai email hoặc mật khẩu' })
  @Post('login')
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto.email, dto.password);
  }

  @ApiOperation({ summary: 'User logout' })
  @UseGuards(AuthGuard('jwt'))
  @Post('logout')
  async logout(@Req() req) {
    await this.authService.logLogout(req.user.id, req.user.email);
    return { success: true, message: 'Đăng xuất thành công' };
  }

  @ApiOperation({ summary: 'Redirect to Google OAuth' })
  @Get('google')
  @UseGuards(AuthGuard('google'))
  async googleAuth() {}

  @ApiOperation({ summary: 'Google OAuth callback handling' })
  @Get('google/callback')
  @UseGuards(AuthGuard('google'))
  async googleAuthRedirect(@Req() req, @Res() res) {
    const result = await this.authService.googleLoginCallback(req.user);
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';

    if (result.isNew) {
      return res.redirect(
        `${frontendUrl}/auth/verify-pending?email=${result.email}`,
      );
    }

    if (result.isVerified === false) {
      return res.redirect(
        `${frontendUrl}/auth/verify-pending?email=${req.user.email}&resend=true`,
      );
    }

    res.redirect(
      `${frontendUrl}/auth/callback?token=${result.token}&isCandidate=true`,
    );
  }

  @ApiOperation({ summary: 'Verify candidate email via token' })
  @Get('verify')
  async verifyEmail(@Query('token') token: string, @Res() res) {
    try {
      const result = await this.authService.verifyCandidateEmail(token);
      const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
      res.redirect(
        `${frontendUrl}/auth/callback?token=${result.token}&verified=true`,
      );
    } catch (err) {
      const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
      res.redirect(
        `${frontendUrl}/auth/login?error=verification_failed&message=${err.message}`,
      );
    }
  }

  @ApiOperation({
    summary:
      'Verify candidate email via token (JSON — dùng cho trang /verify-email)',
  })
  @Get('verify-email')
  async verifyEmailJson(@Query('token') token: string) {
    try {
      await this.authService.verifyCandidateEmail(token);
      return { success: true, message: 'Xác thực email thành công!' };
    } catch (err) {
      // 400 (không phải 401) để FE response interceptor không redirect /login?unauthorized=1
      throw new BadRequestException(err.message);
    }
  }

  @ApiOperation({
    summary: 'Get current logged-in user info (source of truth từ JWT)',
  })
  @UseGuards(AuthGuard('jwt'))
  @Get('me')
  me(@Req() req) {
    return { id: req.user.id, email: req.user.email, role: req.user.role };
  }

  @ApiOperation({ summary: 'Register a new user (admin only)' })
  @ApiResponse({ status: 201, description: 'Tạo user mới thành công' })
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.ADMIN)
  @Post('register')
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto.email, 'Welcome@123', dto.role);
  }

  @ApiOperation({ summary: 'Change current user password' })
  @UseGuards(AuthGuard('jwt'))
  @Post('change-password')
  async changePassword(@Req() req, @Body() dto: ChangePasswordDto) {
    try {
      return await this.authService.changePassword(
        req.user.id,
        dto.oldPassword,
        dto.newPassword,
      );
    } catch (err) {
      // 400 thay vì 401: FE response interceptor bắt 401 → redirect /login?unauthorized=1,
      // khiến lỗi "sai mật khẩu hiện tại" không hiển thị được toast.error ở trang settings.
      if (err instanceof UnauthorizedException) {
        throw new BadRequestException(err.message);
      }
      throw err;
    }
  }

  @ApiOperation({ summary: 'Request password reset link' })
  @ApiResponse({
    status: 200,
    description: 'Email đặt lại mật khẩu đã được gửi',
  })
  @Post('forgot-password')
  async forgotPassword(@Body() dto: ForgotPasswordDto) {
    return this.authService.forgotPassword(dto.email);
  }

  @ApiOperation({ summary: 'Reset password with token' })
  @Post('reset-password')
  async resetPassword(@Body() dto: ResetPasswordDto) {
    return this.authService.resetPassword(dto.token, dto.newPassword);
  }

  @ApiOperation({ summary: 'List all users (admin)' })
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.ADMIN)
  @Get('users')
  findAll() {
    return this.authService.findAll();
  }

  @ApiOperation({ summary: 'List all candidates (admin)' })
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.ADMIN)
  @Get('candidates')
  findAllCandidates() {
    return this.authService.findAllCandidates();
  }

  @ApiOperation({ summary: 'Update user role (admin)' })
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.ADMIN)
  @Post('users/:id/role')
  updateUser(@Param('id') id: string, @Body('role') role: string) {
    if (!Object.values(UserRole).includes(role as UserRole)) {
      throw new BadRequestException(
        `Invalid role: ${role}. Must be one of: ${Object.values(UserRole).join(', ')}`,
      );
    }
    return this.authService.updateUser(id, role);
  }

  @ApiOperation({ summary: 'Delete a user (admin)' })
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.ADMIN)
  @Delete('users/:id')
  deleteUser(@Param('id') id: string) {
    return this.authService.deleteUser(id);
  }
}
