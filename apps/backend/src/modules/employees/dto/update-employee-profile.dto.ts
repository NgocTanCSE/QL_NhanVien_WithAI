import { IsString, IsOptional, IsNumber } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateEmployeeProfileDto {
  @ApiPropertyOptional({ description: 'Họ và tên' })
  @IsString()
  @IsOptional()
  fullName?: string;

  @ApiPropertyOptional({ description: 'Phòng ban' })
  @IsString()
  @IsOptional()
  department?: string;

  @ApiPropertyOptional({ description: 'Chức vụ' })
  @IsString()
  @IsOptional()
  position?: string;

  @ApiPropertyOptional({ description: 'Lương cơ bản' })
  @IsNumber()
  @IsOptional()
  baseSalary?: number;

  @ApiPropertyOptional({ description: 'Số tài khoản ngân hàng' })
  @IsString()
  @IsOptional()
  bankAccount?: string;

  @ApiPropertyOptional({ description: 'Mã số thuế' })
  @IsString()
  @IsOptional()
  taxCode?: string;

  @ApiPropertyOptional({ description: 'Địa chỉ' })
  @IsString()
  @IsOptional()
  address?: string;

  @ApiPropertyOptional({ description: 'Mã nhân viên' })
  @IsString()
  @IsOptional()
  employeeCode?: string;

  @ApiPropertyOptional({ description: 'Ngày vào làm (yyyy-mm-dd)' })
  @IsString()
  @IsOptional()
  joinDate?: string;

  @ApiPropertyOptional({ description: 'Ghi chú' })
  @IsString()
  @IsOptional()
  notes?: string;
}
