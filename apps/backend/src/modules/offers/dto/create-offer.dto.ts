import { IsString, IsNumber, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateOfferDto {
  @ApiProperty({ description: 'ID đơn ứng tuyển' })
  @IsString()
  applicationId: string;

  @ApiProperty({ description: 'Lương đề nghị (USD)', example: 5000 })
  @IsNumber()
  salaryOffered: number;

  @ApiPropertyOptional({ description: 'Phúc lợi đi kèm' })
  @IsString()
  @IsOptional()
  benefits?: string;
}
