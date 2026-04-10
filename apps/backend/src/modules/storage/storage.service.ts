import { Injectable, Logger, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { extname } from 'path';
import { randomUUID } from 'crypto';
import * as fs from 'fs';

@Injectable()
export class StorageService {
  private readonly logger = new Logger(StorageService.name);
  private readonly supabase: SupabaseClient | null = null;
  private readonly bucketName: string;
  private readonly publicUrl: string;

  constructor(private readonly config: ConfigService) {
    let supabaseUrl = this.config.get<string>('SUPABASE_URL', '').trim();
    if (supabaseUrl && !supabaseUrl.startsWith('http')) {
      supabaseUrl = `https://${supabaseUrl}`;
    }
    // Remove trailing slash
    supabaseUrl = supabaseUrl.replace(/\/$/, '');

    const supabaseKey = (this.config.get<string>('SUPABASE_SERVICE_ROLE_KEY', '').trim()
      || this.config.get<string>('SUPABASE_ANON_KEY', '').trim());
    this.bucketName = this.config.get<string>('SUPABASE_BUCKET') ?? 'cvs';

    if (supabaseUrl && supabaseKey) {
      this.supabase = createClient(supabaseUrl, supabaseKey);
      this.publicUrl = `${supabaseUrl}/storage/v1/object/public/${this.bucketName}`;
      this.logger.log(`✅ Storage: Supabase Cloud enabled [Bucket: ${this.bucketName}]`);
      this.logger.debug(`[DIAGNOSTIC] Supabase URL starts with: ${supabaseUrl.substring(0, 12)}...`);
    } else {
      this.logger.error('❌ Storage: Supabase credentials missing! Check SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.');
    }
  }

  /**
   * Upload file buffer lên Supabase Storage
   * Trả về URL công khai để lưu vào database
   */
  async uploadBuffer(
    buffer: Buffer,
    originalName: string,
    mimeType: string,
  ): Promise<string> {
    if (!this.supabase) {
      throw new InternalServerErrorException('Cấu hình lưu trữ đám mây (Supabase) chưa hoàn tất.');
    }

    const ext = extname(originalName) || '.pdf';
    const filename = `cv_${Date.now()}_${randomUUID().slice(0, 8)}${ext}`;

    const { error } = await this.supabase.storage
      .from(this.bucketName)
      .upload(filename, buffer, {
        contentType: mimeType,
        upsert: false,
      });

    if (error) {
      this.logger.error(`[CRITICAL] Supabase upload failed. Reason: ${error.message} (Type: ${error.name})`);
      throw new InternalServerErrorException(`Upload CV thất bại: ${error.message}`);
    }

    return `${this.publicUrl}/${filename}`;
  }

  /** Lấy public URL từ filename */
  getPublicUrl(filename: string): string {
    if (!this.publicUrl) {
      throw new InternalServerErrorException('Storage service not initialized');
    }
    return `${this.publicUrl}/${filename}`;
  }

  /**
   * Upload file từ ổ cứng lên Supabase Storage (dành cho Render platform)
   * Trả về URL công khai để lưu vào database
   */
  async uploadDiskFile(
    filePath: string,
    originalName: string,
    mimeType: string,
  ): Promise<string> {
    if (!this.supabase) {
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath); // Dọn dẹp nếu cấu hình lỗi
      throw new InternalServerErrorException('Cấu hình lưu trữ đám mây (Supabase) chưa hoàn tất.');
    }

    const ext = extname(originalName) || '.pdf';
    const filename = `cv_${Date.now()}_${randomUUID().slice(0, 8)}${ext}`;
    
    // Đọc file từ disk để giới hạn garbage collection footprint
    const fileBuffer = fs.readFileSync(filePath);

    this.logger.debug(`[DIAGNOSTIC] Attempting upload to bucket: ${this.bucketName}, file: ${filename}`);

    const { error } = await this.supabase.storage
      .from(this.bucketName)
      .upload(filename, fileBuffer, {
        contentType: mimeType,
        upsert: false,
      });

    // Bắt buộc dọn dẹp ổ cứng sau khi đẩy lên Supabase (Tránh hết disk trên Render)
    try {
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    } catch(e) {
       this.logger.warn(`Không thể xóa file rác: ${filePath}`, e);
    }

    if (error) {
      this.logger.error(`[CRITICAL] Storage Upload Failure: ${error.message} | URL context: ${this.publicUrl.substring(0, 20)}...`);
      throw new InternalServerErrorException(`Upload CV thất bại: ${error.message}`);
    }

    return `${this.publicUrl}/${filename}`;
  }
}

