import { IsOptional, IsInt, IsString, Min, Max } from 'class-validator';
import { Transform } from 'class-transformer';

/**
 * DTO nhận toàn bộ query object của các GET list endpoint.
 * Vì global ValidationPipe bật whitelist + forbidNonWhitelisted, mọi query param
 * gửi kèm (status, jobId, keyword, month, year...) PHẢI được khai báo ở đây,
 * nếu không request sẽ bị 400.
 */
export class PaginationDto {
  @IsOptional()
  @Transform(({ value }) => parseInt(value, 10))
  @IsInt()
  @Min(1)
  page?: number = 1;

  @IsOptional()
  @Transform(({ value }) => parseInt(value, 10))
  @IsInt()
  @Min(1)
  @Max(50)
  limit?: number = 20;

  // Bộ lọc trạng thái (applications/jobs/posts/leaves)
  @IsOptional()
  @IsString()
  status?: string;

  // Bộ lọc theo tin tuyển dụng
  @IsOptional()
  @IsString()
  jobId?: string;

  // Từ khóa tìm kiếm (nếu client có gửi)
  @IsOptional()
  @IsString()
  keyword?: string;

  // Bộ lọc tháng/năm (vd: payslips)
  @IsOptional()
  @IsString()
  month?: string;

  @IsOptional()
  @IsString()
  year?: string;
}
