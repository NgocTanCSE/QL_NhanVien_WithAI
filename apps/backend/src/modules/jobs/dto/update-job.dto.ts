import {
  IsString,
  IsEnum,
  IsNumber,
  IsOptional,
  IsDateString,
  Min,
  IsInt,
  ValidatorConstraint,
  ValidatorConstraintInterface,
  Validate,
} from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { JobStatus } from '@prisma/client';

@ValidatorConstraint({ name: 'NoScriptTagsUpdate', async: false })
export class NoScriptTagsConstraint implements ValidatorConstraintInterface {
  validate(value: string): boolean {
    if (!value) return true;
    return !/<script[\s>]/i.test(value);
  }
  defaultMessage(): string {
    return 'Content contains potentially dangerous script tags';
  }
}

export class UpdateJobDto {
  @ApiPropertyOptional({ description: 'Tiêu đề công việc' })
  @IsOptional()
  @IsString()
  title?: string;

  @ApiPropertyOptional({ description: 'Bộ phận / phòng ban' })
  @IsOptional()
  @IsString()
  department?: string;

  @ApiPropertyOptional({ description: 'Mức lương tối thiểu (USD)' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  salaryMin?: number;

  @ApiPropertyOptional({ description: 'Mức lương tối đa (USD)' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  salaryMax?: number;

  @ApiPropertyOptional({ description: 'Số lượng tuyển' })
  @IsOptional()
  @IsInt()
  @Min(1)
  headcount?: number;

  @ApiPropertyOptional({ description: 'Hạn chót tuyển dụng (yyyy-mm-dd)' })
  @IsOptional()
  @IsDateString()
  deadline?: string;

  @ApiPropertyOptional({
    description: 'Mô tả công việc (hỗ trợ HTML, tối đa 50000 ký tự)',
  })
  @IsOptional()
  @IsString()
  @Validate(NoScriptTagsConstraint)
  description?: string;

  @ApiPropertyOptional({ description: 'Trạng thái công việc', enum: JobStatus })
  @IsOptional()
  @IsEnum(JobStatus)
  status?: JobStatus;
}
