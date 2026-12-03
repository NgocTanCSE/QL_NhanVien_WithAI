import { IsEmail, IsString, IsOptional, IsEnum } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';

export class CreateUserDto {
  @ApiProperty({ description: 'Email người dùng', example: 'newuser@ats.com' })
  @IsEmail()
  email: string;

  @ApiPropertyOptional({ description: 'Họ và tên' })
  @IsString()
  @IsOptional()
  fullName?: string;

  @ApiPropertyOptional({ description: 'Mật khẩu (mặc định Welcome@123)' })
  @IsString()
  @IsOptional()
  password?: string;

  @ApiPropertyOptional({
    description: 'Vai trò',
    enum: UserRole,
    default: UserRole.HR,
  })
  @IsEnum(UserRole)
  @IsOptional()
  role?: UserRole;
}
