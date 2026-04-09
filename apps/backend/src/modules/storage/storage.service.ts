import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { existsSync, mkdirSync, writeFileSync } from 'fs';
import { join, extname } from 'path';
import { randomUUID } from 'crypto';

@Injectable()
export class StorageService {
  private readonly logger = new Logger(StorageService.name);
  private readonly supabase: SupabaseClient | null = null;
  private readonly bucketName: string;
  private readonly publicUrl: string;
  private readonly useSupabase: boolean;
  private readonly localUploadDir: string;
  private readonly localPublicUrl: string;

  constructor(private readonly config: ConfigService) {
    const supabaseUrl = this.config.get<string>('SUPABASE_URL');
    const supabaseKey = this.config.get<string>('SUPABASE_SERVICE_ROLE_KEY')
      || this.config.get<string>('SUPABASE_ANON_KEY');
    this.bucketName = this.config.get<string>('SUPABASE_BUCKET') ?? 'cvs';

    if (supabaseUrl && supabaseKey) {
      this.supabase = createClient(supabaseUrl, supabaseKey);
      this.useSupabase = true;
      this.publicUrl = `${supabaseUrl}/storage/v1/object/public/${this.bucketName}`;
      this.logger.log(`✅ Storage: Đã kết nối Supabase Cloud [Bucket: ${this.bucketName}]`);
    } else {
      // Fallback: local storage (for development)
      this.useSupabase = false;
      this.localUploadDir = this.config.get<string>('STORAGE_LOCAL_PATH')
        ?? join(process.cwd(), 'storage', 'uploads');
      this.localPublicUrl = this.config.get<string>('STORAGE_PUBLIC_URL')
        ?? 'http://localhost:4000/uploads';

      if (!existsSync(this.localUploadDir)) {
        mkdirSync(this.localUploadDir, { recursive: true });
      }
      this.logger.warn('⚠️ Storage: Dùng local filesystem (chỉ phù hợp cho development)');
    }
  }

  /**
   * Upload file buffer lên Supabase Storage hoặc local disk
   * Trả về URL công khai để lưu vào database
   */
  async uploadBuffer(
    buffer: Buffer,
    originalName: string,
    mimeType: string,
  ): Promise<string> {
    const ext = extname(originalName) || '.pdf';
    const filename = `cv_${Date.now()}_${randomUUID().slice(0, 8)}${ext}`;

    if (this.useSupabase && this.supabase) {
      const { error } = await this.supabase.storage
        .from(this.bucketName)
        .upload(filename, buffer, {
          contentType: mimeType,
          upsert: false,
        });

      if (error) {
        this.logger.error('Supabase upload error:', error.message);
        throw new Error(`Upload thất bại: ${error.message}`);
      }

      return `${this.publicUrl}/${filename}`;
    } else {
      // Local fallback
      const filePath = join(this.localUploadDir, filename);
      writeFileSync(filePath, buffer);
      return `${this.localPublicUrl}/${filename}`;
    }
  }

  /** Legacy - lấy đường dẫn vật lý upload dir (dùng cho diskStorage fallback) */
  getUploadDir(): string {
    return this.localUploadDir ?? join(process.cwd(), 'storage', 'uploads');
  }

  /** Lấy public URL từ filename */
  getPublicUrl(filename: string): string {
    if (this.useSupabase) {
      return `${this.publicUrl}/${filename}`;
    }
    return `${this.localPublicUrl}/${filename}`;
  }
}
