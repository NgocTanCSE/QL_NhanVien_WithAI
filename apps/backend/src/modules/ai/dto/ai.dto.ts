import { IsString, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class SummarizeCvDto {
  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  cvUrl?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  candidateName?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  jobTitle?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  rawText?: string;
}

export class ParseCvDto {
  @ApiProperty()
  @IsString()
  cvText: string;
}

export class ScoreMatchDto {
  @ApiProperty()
  @IsString()
  jobDescription: string;

  @ApiProperty()
  @IsString()
  cvText: string;
}
