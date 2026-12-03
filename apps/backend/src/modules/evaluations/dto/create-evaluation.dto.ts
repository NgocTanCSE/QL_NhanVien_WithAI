import {
  IsString,
  IsNumber,
  IsBoolean,
  IsOptional,
  Min,
  Max,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateEvaluationDto {
  @ApiProperty({ description: 'ID đơn ứng tuyển' })
  @IsString()
  applicationId: string;

  @ApiProperty({ description: 'ID người phỏng vấn' })
  @IsString()
  interviewerId: string;

  @ApiProperty({ description: 'Điểm kỹ năng (1-5)', minimum: 1, maximum: 5 })
  @IsNumber()
  @Min(1)
  @Max(5)
  skillsScore: number;

  @ApiProperty({ description: 'Điểm thái độ (1-5)', minimum: 1, maximum: 5 })
  @IsNumber()
  @Min(1)
  @Max(5)
  attitudeScore: number;

  @ApiProperty({ description: 'Điểm tiếng Anh (1-5)', minimum: 1, maximum: 5 })
  @IsNumber()
  @Min(1)
  @Max(5)
  englishScore: number;

  @ApiPropertyOptional({ description: 'Ghi chú đánh giá' })
  @IsString()
  @IsOptional()
  note?: string;

  @ApiProperty({ description: 'Đạt hay không' })
  @IsBoolean()
  isPassed: boolean;
}
