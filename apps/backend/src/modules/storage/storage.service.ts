import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { existsSync, mkdirSync } from 'fs';
import { join } from 'path';

@Injectable()
export class StorageService {
  private readonly uploadDir: string;
  private readonly publicUrl: string;

  constructor(private readonly config: ConfigService) {
    this.uploadDir = this.config.get<string>('STORAGE_LOCAL_PATH') ?? join(process.cwd(), 'storage', 'uploads');
    this.publicUrl = this.config.get<string>('STORAGE_PUBLIC_URL') ?? 'http://localhost:4000/uploads';

    // Tự động tạo thư mục nếu chưa tồn tại
    if (!existsSync(this.uploadDir)) {
      mkdirSync(this.uploadDir, { recursive: true });
      console.log(`📁 Đã tạo thư mục Storage: ${this.uploadDir}`);
    }
  }

  /** Lấy đường dẫn vật lý của thư mục upload */
  getUploadDir(): string {
    return this.uploadDir;
  }

  /** Tạo URL công khai từ tên file */
  getPublicUrl(filename: string): string {
    return `${this.publicUrl}/${filename}`;
  }
}
