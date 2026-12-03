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
import { ApiProperty } from '@nestjs/swagger';
import { JobStatus } from '@prisma/client';

@ValidatorConstraint({ name: 'NoScriptTags', async: false })
export class NoScriptTagsConstraint implements ValidatorConstraintInterface {
  validate(value: string): boolean {
    if (!value) return true;
    return !/<script[\s>]/i.test(value);
  }
  defaultMessage(): string {
    return 'Content contains potentially dangerous script tags';
  }
}

export class CreateJobDto {
  @ApiProperty({ description: 'Tiêu đề công việc' })
  @IsString()
  title: string;

  @ApiProperty({ description: 'Bộ phận / phòng ban' })
  @IsString()
  department: string;

  @ApiProperty({ description: 'Mức lương tối thiểu (USD)', required: false })
  @IsOptional()
  @IsNumber()
  @Min(0)
  salaryMin?: number;

  @ApiProperty({ description: 'Mức lương tối đa (USD)', required: false })
  @IsOptional()
  @IsNumber()
  @Min(0)
  salaryMax?: number;

  @ApiProperty({ description: 'Số lượng tuyển (mặc định 1)' })
  @IsInt()
  @Min(1)
  headcount: number;

  @ApiProperty({
    description: 'Hạn chót tuyển dụng (yyyy-mm-dd)',
    required: false,
  })
  @IsOptional()
  @IsDateString()
  deadline?: string;

  @ApiProperty({
    description: 'Mô tả công việc (hỗ trợ HTML, tối đa 50000 ký tự)',
  })
  @IsString()
  @Validate(NoScriptTagsConstraint)
  description: string;

  @ApiProperty({
    description: 'Trạng thái công việc',
    enum: JobStatus,
    default: JobStatus.OPEN,
  })
  @IsEnum(JobStatus)
  status: JobStatus = JobStatus.OPEN;
}
