import { Controller, Post, Body, Get, Param, Delete } from '@nestjs/common';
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

  @Post('register')
  register(@Body() dto: { email: string; role: string }) {
    // For demo/admin purposes, setting a default password
    return this.authService.register(dto.email, 'Welcome@123', dto.role);
  }

  @Get('users')
  findAll() {
    return this.authService.findAll();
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
