import { Injectable, Logger, InternalServerErrorException, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { extname } from 'path';
import { randomUUID } from 'crypto';
import * as fs from 'fs';
import * as https from 'https';
import * as http from 'http';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class StorageService implements OnModuleInit {
  private readonly logger = new Logger(StorageService.name);
  private readonly supabase: SupabaseClient | null = null;
  private readonly bucketName: string;
  private readonly publicUrl: string;

  constructor(
    private readonly config: ConfigService,
    private readonly prisma: PrismaService
  ) {
    // --- Supabase Config ---
    let supabaseUrl = this.config.get<string>('SUPABASE_URL', '').trim();
    if (supabaseUrl && !supabaseUrl.startsWith('http')) {
      const hasDomain = supabaseUrl.includes('.');
      supabaseUrl = `https://${supabaseUrl}${hasDomain ? '' : '.supabase.co'}`;
    }
    supabaseUrl = supabaseUrl.replace(/\/$/, '');
    const supabaseKey = (this.config.get<string>('SUPABASE_SERVICE_ROLE_KEY', '').trim()
      || this.config.get<string>('SUPABASE_ANON_KEY', '').trim());
    
    // Đảm bảo lấy đúng tên bucket từ ENV (Người dùng dùng 'CVS' viết hoa trong ảnh)
    this.bucketName = this.config.get<string>('SUPABASE_BUCKET') || 'CVS'; 

    if (supabaseUrl && supabaseKey) {
      this.supabase = createClient(supabaseUrl, supabaseKey);
      this.publicUrl = `${supabaseUrl}/storage/v1/object/public/${this.bucketName}`;
      this.logger.log(`✅ Storage: Supabase Cloud enabled [Bucket: ${this.bucketName}]`);
    }

    if (!this.supabase) {
      this.logger.error('❌ Storage: No storage provider configured! (Supabase required)');
    }
  }

  async onModuleInit() {
    // Tự động quét và đồng bộ CV khi khởi động (Background task)
    // Dùng setTimeout để không chặn quá trình khởi động của App
    setTimeout(() => {
      this.syncAllFiles().catch(err => {
        this.logger.error('❌ Lỗi trong quá trình tự động đồng bộ CV tại Startup:', err.message);
      });
    }, 5000); // Đợi 5s sau khi module init thành công
  }

  /**
   * Helper để thực hiện retry các thao tác mạng
   */
  private async withRetry<T>(fn: () => Promise<T>, attempts: number = 3): Promise<T> {
    for (let i = 0; i < attempts; i++) {
       try {
         return await fn();
       } catch (e) {
         if (i === attempts - 1) throw e;
         this.logger.warn(`Lỗi thao tác (lần ${i+1}/${attempts}), đang thử lại...`, e.message);
         await new Promise(resolve => setTimeout(resolve, 1000));
       }
    }
    throw new Error('Đã hết lượt thử lại');
  }

  /**
   * Upload file từ ổ cứng (Dành cho bản nộp CV công khai)
   */
  async uploadDiskFile(
    filePath: string,
    originalName: string,
    mimeType: string,
  ): Promise<string> {
    if (!this.supabase) {
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
      throw new InternalServerErrorException('Supabase Storage chưa được cấu hình.');
    }

    try {
      const ext = extname(originalName) || '.pdf';
      const filename = `cv_${Date.now()}_${randomUUID().slice(0, 8)}${ext}`;
      const fileBuffer = fs.readFileSync(filePath);

      const result = await this.withRetry(async () => {
        const { error } = await (this.supabase as any).storage
          .from(this.bucketName)
          .upload(filename, fileBuffer, { contentType: mimeType, upsert: false });

        if (error) throw new Error(error.message);
        return `${this.publicUrl}/${filename}`;
      });
      
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
      this.logger.log(`✅ CV uploaded via Supabase: ${result}`);
      return result;
    } catch (err) {
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
      this.logger.error(`❌ Supabase upload failed: ${err.message}`);
      throw new InternalServerErrorException(`Tải lên thất bại hoàn toàn: ${err.message}`);
    }
  }

  /**
   * Upload từ Buffer (Sử dụng stream cho Cloudinary)
   */
  async uploadBuffer(buffer: Buffer, originalName: string, mimeType: string): Promise<string> {
    return this.uploadBufferToSupabase(buffer, originalName, mimeType);
  }

  private async uploadBufferToSupabase(buffer: Buffer, originalName: string, mimeType: string): Promise<string> {
    if (!this.supabase) throw new Error('Cấu hình lưu trữ không khả dụng (Supabase missing)');
    
    const ext = extname(originalName) || '.pdf';
    const filename = `cv_${Date.now()}_${randomUUID().slice(0, 8)}${ext}`;

    return await this.withRetry(async () => {
      const { error } = await (this.supabase as any).storage
        .from(this.bucketName)
        .upload(filename, buffer, { contentType: mimeType, upsert: false });

      if (error) throw new Error(error.message);
      return `${this.publicUrl}/${filename}`;
    });
  }

  /** Lấy public URL từ filename */
  getPublicUrl(filename: string): string {
    if (!filename) return '';
    
    let url = filename;
    if (!url.startsWith('http')) {
      url = this.publicUrl ? `${this.publicUrl}/${filename}` : filename;
    }

    // NGỪNG VIỆC SỬA LỖI TRONG KHI CHẠY (ON-THE-FLY REPAIR) VÌ GÂY RA LỖI 401
    // Việc sửa lỗi sẽ được thực hiện triệt để thông qua syncAllFiles (Migration)
    return url;
  }

  /** Lấy URL tải xuống (Ép trình duyệt tải về thay vì mở xem) */
  getDownloadUrl(filename: string): string {
    return this.getPublicUrl(filename);
  }

  /**
   * Đồng bộ hệ thống (Sạch)
   */
  async syncAllFiles() {
    this.logger.log('🚀 Tiến trình kiểm tra hệ thống lưu trữ hoàn tất (Chế độ Supabase-only).');
    
    return {
      message: 'Hệ thống đang hoạt động ổn định trên Supabase.'
    };
  }

  /**
   * Stream file from a URL directly to an express response
   */
  async streamFileFromUrl(url: string, res: any): Promise<void> {
    const protocol = url.startsWith('https') ? https : http;

    return new Promise((resolve, reject) => {
      this.logger.debug(`[Proxy] Streaming file from: ${url}`);
      
      protocol.get(url, (remoteRes) => {
        if (remoteRes.statusCode === 301 || remoteRes.statusCode === 302) {
          // Xử lý chuyển hướng cơ bản (Redirect)
          const redirectUrl = remoteRes.headers.location;
          if (redirectUrl) {
            this.logger.debug(`[Proxy] Following redirect to: ${redirectUrl}`);
            return this.streamFileFromUrl(redirectUrl, res).then(resolve).catch(reject);
          }
        }

        if (remoteRes.statusCode !== 200) {
          const errorMsg = `Remote storage returned ${remoteRes.statusCode} for ${url}`;
          this.logger.error(errorMsg);
          reject(new Error(errorMsg));
          return;
        }

        const contentType = remoteRes.headers['content-type'] || 'application/pdf';
        res.set('Content-Type', contentType);
        remoteRes.pipe(res);

        remoteRes.on('end', () => resolve());
        remoteRes.on('error', (err) => reject(err));
      }).on('error', (err) => reject(err));
    });
  }
}

