import { Type } from 'class-transformer';
import { IsArray, IsInt, IsString, Min, ValidateNested } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class QuizAnswerDto {
  @ApiProperty({ description: 'ID của câu hỏi (uuid)' })
  @IsString()
  questionId: string;

  @ApiProperty({
    description: 'Đáp án đã chọn (index của options)',
    example: 0,
  })
  @IsInt()
  @Min(0)
  answer: number;
}

export class SubmitQuizDto {
  @ApiProperty({ type: [QuizAnswerDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => QuizAnswerDto)
  answers: QuizAnswerDto[];
}
