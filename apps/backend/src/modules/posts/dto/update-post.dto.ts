import {
  IsString,
  IsOptional,
  IsEnum,
  ValidatorConstraint,
  ValidatorConstraintInterface,
  Validate,
} from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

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

export class UpdatePostDto {
  @ApiPropertyOptional({ description: 'Tiêu đề bài đăng' })
  @IsString()
  @IsOptional()
  title?: string;

  @ApiPropertyOptional({ description: 'Nội dung bài đăng (hỗ trợ HTML)' })
  @IsString()
  @IsOptional()
  @Validate(NoScriptTagsConstraint)
  content?: string;

  @ApiPropertyOptional({ description: 'Mô tả ngắn' })
  @IsString()
  @IsOptional()
  excerpt?: string;

  @ApiPropertyOptional({ description: 'Danh mục' })
  @IsString()
  @IsOptional()
  category?: string;

  @ApiPropertyOptional({
    description: 'Trạng thái',
    enum: ['DRAFT', 'PUBLISHED', 'ARCHIVED'],
  })
  @IsEnum(['DRAFT', 'PUBLISHED', 'ARCHIVED'])
  @IsOptional()
  status?: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
}
