import { IsEnum } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateInterviewStatusDto {
  @ApiProperty({
    description: 'Trạng thái phỏng vấn',
    enum: ['SCHEDULED', 'COMPLETED', 'CANCELLED'],
  })
  @IsEnum(['SCHEDULED', 'COMPLETED', 'CANCELLED'])
  status: 'SCHEDULED' | 'COMPLETED' | 'CANCELLED';
}
