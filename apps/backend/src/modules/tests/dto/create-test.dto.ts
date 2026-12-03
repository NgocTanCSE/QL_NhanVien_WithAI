import { IsString, IsNotEmpty, IsOptional } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateTestDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  applicationId: string;

  @ApiProperty({
    required: false,
    description:
      'URL portal test do FE HR sinh, ví dụ /portal/test?test=<id>&category=frontend',
  })
  @IsString()
  @IsOptional()
  testUrl?: string;
}
