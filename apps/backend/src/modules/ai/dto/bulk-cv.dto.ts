import { IsArray, IsString, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

export class BulkJobDto {
  @ApiProperty({ description: 'Nội dung CV cần phân tích' })
  @IsString()
  cvText: string;

  @ApiProperty({ description: 'Mô tả công việc (JD)' })
  @IsString()
  jobDescription: string;
}

export class BulkCvDto {
  @ApiProperty({
    description: 'Danh sách CV cần phân tích',
    type: [BulkJobDto],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => BulkJobDto)
  jobs: BulkJobDto[];
}
