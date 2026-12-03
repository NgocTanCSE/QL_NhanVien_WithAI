import {
  IsString,
  IsOptional,
  IsDateString,
  IsEnum,
  IsArray,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateInterviewDto {
  @ApiProperty({ description: 'ID đơn ứng tuyển' })
  @IsString()
  applicationId: string;

  @ApiPropertyOptional({
    description: 'Tiêu đề phỏng vấn',
    default: 'Phong van vong 1',
  })
  @IsString()
  @IsOptional()
  title?: string;

  @ApiProperty({
    description: 'Thời gian phỏng vấn (ISO 8601)',
    example: '2026-07-15T09:00:00Z',
  })
  @IsDateString()
  scheduledAt: string;

  @ApiPropertyOptional({
    description: 'Hình thức phỏng vấn',
    enum: ['ONLINE', 'OFFLINE'],
    default: 'ONLINE',
  })
  @IsEnum(['ONLINE', 'OFFLINE'])
  @IsOptional()
  format?: 'ONLINE' | 'OFFLINE';

  @ApiPropertyOptional({ description: 'Link họp trực tuyến' })
  @IsString()
  @IsOptional()
  meetingLink?: string;

  @ApiPropertyOptional({
    description: 'Danh sách ID người phỏng vấn',
    type: [String],
  })
  @IsArray()
  @IsOptional()
  interviewerIds?: string[];
}
