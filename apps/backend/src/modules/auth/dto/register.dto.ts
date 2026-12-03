import { IsEmail, IsEnum } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';

export class RegisterDto {
  @ApiProperty({ example: 'newuser@ats.com' })
  @IsEmail()
  email: string;

  @ApiProperty({ enum: UserRole, example: UserRole.HR })
  @IsEnum(UserRole, {
    message: 'Role must be one of: ADMIN, HR, INTERVIEWER, EMPLOYEE',
  })
  role: UserRole;
}
