import { IsString, IsNotEmpty, IsOptional, IsEmail } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ApplyPublicDto {
  @ApiProperty({ example: 'Nguyen Van A' })
  @IsString()
  @IsNotEmpty()
  fullName: string;

  @ApiProperty({ example: 'candidate@example.com' })
  @IsEmail()
  email: string;

  @ApiPropertyOptional({ example: '0901234567' })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiProperty({ description: 'Job posting ID' })
  @IsString()
  @IsNotEmpty()
  jobId: string;

  @ApiPropertyOptional({ enum: ['FACEBOOK', 'LINKEDIN', 'DIRECT', 'OTHER'] })
  @IsOptional()
  @IsString()
  source?: string;
}
