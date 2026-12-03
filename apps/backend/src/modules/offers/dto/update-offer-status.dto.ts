import { IsEnum } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateOfferStatusDto {
  @ApiProperty({
    description: 'Trạng thái thư mời',
    enum: ['PENDING', 'ACCEPTED', 'REJECTED'],
  })
  @IsEnum(['PENDING', 'ACCEPTED', 'REJECTED'])
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED';
}
