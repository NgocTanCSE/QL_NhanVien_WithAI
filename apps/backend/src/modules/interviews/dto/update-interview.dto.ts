import { IsString, IsOptional, IsDateString, IsEnum } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateInterviewDto {
  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  title?: string;

  @ApiPropertyOptional()
  @IsDateString()
  @IsOptional()
  scheduledAt?: string;

  @ApiPropertyOptional({ enum: ['ONLINE', 'OFFLINE'] })
  @IsEnum(['ONLINE', 'OFFLINE'])
  @IsOptional()
  format?: 'ONLINE' | 'OFFLINE';

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  meetingLink?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  notes?: string;
}
