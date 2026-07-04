import { IsNumber, Min, Max } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class GenerateMonthlyPayslipDto {
  @ApiProperty({ minimum: 1, maximum: 12 })
  @IsNumber()
  @Min(1)
  @Max(12)
  month: number;

  @ApiProperty({ minimum: 2020, maximum: 2030 })
  @IsNumber()
  @Min(2020)
  @Max(2030)
  year: number;
}
