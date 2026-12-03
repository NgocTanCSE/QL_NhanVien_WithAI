import { IsString, IsDateString, IsEnum, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateLeaveRequestDto {
  @ApiProperty({
    description: 'Ngày bắt đầu (yyyy-mm-dd)',
    example: '2026-07-15',
  })
  @IsDateString()
  startDate: string;

  @ApiProperty({
    description: 'Ngày kết thúc (yyyy-mm-dd)',
    example: '2026-07-17',
  })
  @IsDateString()
  endDate: string;

  @ApiProperty({ description: 'Lý do nghỉ phép' })
  @IsString()
  reason: string;

  @ApiPropertyOptional({
    description: 'Loại nghỉ phép',
    enum: ['ANNUAL', 'SICK', 'UNPAID'],
    default: 'ANNUAL',
  })
  @IsEnum(['ANNUAL', 'SICK', 'UNPAID'])
  @IsOptional()
  type?: 'ANNUAL' | 'SICK' | 'UNPAID';
}
