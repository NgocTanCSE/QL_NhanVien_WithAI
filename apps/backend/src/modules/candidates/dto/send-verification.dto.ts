import { IsEmail, IsOptional, IsString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class SendVerificationDto {
  @ApiProperty({
    description: 'Email cần xác thực',
    example: 'candidate@example.com',
  })
  @IsEmail()
  email: string;

  @ApiPropertyOptional({
    description: 'Họ và tên (tùy chọn)',
    example: 'Nguyen Van A',
  })
  @IsOptional()
  @IsString()
  fullName?: string;
}
