import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsEmail,
  IsEnum,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export enum CandidateSourceDto {
  FACEBOOK = 'FACEBOOK',
  LINKEDIN = 'LINKEDIN',
  DIRECT = 'DIRECT',
  OTHER = 'OTHER',
}

export class CreateCandidateDto {
  @ApiProperty({ example: 'Nguyen Van A' })
  @IsString()
  @IsNotEmpty()
  fullName: string;

  @ApiProperty({ example: 'candidate@example.com' })
  @IsEmail()
  email: string;

  @ApiPropertyOptional({ example: '0901234567' })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiPropertyOptional({ enum: CandidateSourceDto })
  @IsOptional()
  @IsEnum(CandidateSourceDto)
  source?: CandidateSourceDto;
}
