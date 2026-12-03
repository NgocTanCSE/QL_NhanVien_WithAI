import { IsEnum } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateLeaveStatusDto {
  @ApiProperty({
    description: 'Trạng thái đơn nghỉ phép',
    enum: ['PENDING', 'APPROVED', 'REJECTED'],
  })
  @IsEnum(['PENDING', 'APPROVED', 'REJECTED'])
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
}
