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
  private readonly cloudinary: any = null;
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

    // --- Cloudinary Config (Fallback) ---
    const cloudName = this.config.get<string>('CLOUDINARY_CLOUD_NAME');
    const apiKey = this.config.get<string>('CLOUDINARY_API_KEY');
    const apiSecret = this.config.get<string>('CLOUDINARY_API_SECRET');

    if (cloudName && apiKey && apiSecret) {
      const { v2: cloudinaryInstance } = require('cloudinary');
      cloudinaryInstance.config({
        cloud_name: cloudName,
        api_key: apiKey,
        api_secret: apiSecret,
      });
      this.cloudinary = cloudinaryInstance;
      this.logger.log('✅ Storage: Cloudinary Backup enabled');
    }

    if (!this.supabase && !this.cloudinary) {
      this.logger.error('❌ Storage: No storage provider configured! (Supabase or Cloudinary required)');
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
   * Helper để tải file từ URL về Buffer
   */
  private async downloadFile(url: string): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      https.get(url, (res) => {
        if (res.statusCode !== 200) {
          reject(new Error(`Failed to download file: ${res.statusCode}`));
          return;
        }
        const data: any[] = [];
        res.on('data', (chunk) => data.push(chunk));
        res.on('end', () => resolve(Buffer.concat(data)));
        res.on('error', (err) => reject(err));
      }).on('error', (err) => reject(err));
    });
  }

  /**
   * Di chuyển file từ nguồn bất kỳ (Supabase hoặc Cloudinary Raw) sang Cloudinary Auto
   */
  async migrateToCloudinary(url: string): Promise<string | null> {
    if (!this.cloudinary) return null;

    try {
      this.logger.log(`🔄 Đang di chuyển tệp: ${url.slice(0, 50)}...`);
      const buffer = await this.downloadFile(url);
      
      return new Promise((resolve, reject) => {
        const uploadStream = this.cloudinary.uploader.upload_stream(
          {
            folder: 'visionary_cvs',
            resource_type: 'auto',
            access_mode: 'public',
            public_id: `migrated_${Date.now()}_${randomUUID().slice(0, 4)}`,
          },
          (error: any, result: any) => {
            if (error) {
              this.logger.error('Migration upload failed', error);
              reject(error);
            } else {
              this.logger.log(`✅ Di chuyển thành công: ${result.secure_url}`);
              resolve(result.secure_url);
            }
          }
        );
        uploadStream.end(buffer);
      });
    } catch (err) {
      this.logger.error(`❌ Di chuyển thất bại cho ${url}: ${err.message}`);
      return null;
    }
  }

  /**
   * Upload file từ ổ cứng (Dành cho bản nộp CV công khai)
   */
  async uploadDiskFile(
    filePath: string,
    originalName: string,
    mimeType: string,
  ): Promise<string> {
    // --- ƯU TIÊN CLOUDINARY SỐ 1 ---
    if (this.cloudinary) {
      try {
        this.logger.debug(`[Cloudinary] Đang tải lên file: ${originalName}...`);
        const result = await this.cloudinary.uploader.upload(filePath, {
          folder: 'visionary_cvs',
          resource_type: 'auto', // Đổi từ 'raw' sang 'auto' để Cloudinary tự nhận diện PDF là 'image'
          access_mode: 'public',
          public_id: `cv_${Date.now()}_${randomUUID().slice(0, 4)}`,
        });
        if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
        this.logger.log(`✅ CV uploaded via Cloudinary: ${result.secure_url}`);
        return result.secure_url;
      } catch (cloudErr) {
        this.logger.error('❌ Cloudinary failed, falling back to Supabase...', cloudErr.message);
      }
    }

    // --- DỰ PHÒNG SANG SUPABASE ---
    if (!this.supabase) {
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
      throw new InternalServerErrorException('Không có dịch vụ lưu trữ nào khả dụng (Cloudinary/Supabase).');
    }

    const ext = extname(originalName) || '.pdf';
    const filename = `cv_${Date.now()}_${randomUUID().slice(0, 8)}${ext}`;
    const fileBuffer = fs.readFileSync(filePath);

    try {
      const result = await this.withRetry(async () => {
        const { error } = await (this.supabase as any).storage
          .from(this.bucketName)
          .upload(filename, fileBuffer, { contentType: mimeType, upsert: false });

        if (error) throw new Error(error.message);
        return `${this.publicUrl}/${filename}`;
      });
      return result;
    } catch (finalError) {
      throw new InternalServerErrorException(`Upload thất bại hoàn toàn: ${finalError.message}`);
    } finally {
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    }
  }

  /**
   * Upload từ Buffer (Sử dụng stream cho Cloudinary)
   */
  async uploadBuffer(buffer: Buffer, originalName: string, mimeType: string): Promise<string> {
    // --- ƯU TIÊN CLOUDINARY SỐ 1 (Stream upload) ---
    if (this.cloudinary) {
      return new Promise((resolve, reject) => {
        const uploadStream = this.cloudinary.uploader.upload_stream(
          {
            folder: 'visionary_cvs',
            resource_type: 'auto', // Tự động nhận diện cho buffer
            access_mode: 'public',
            public_id: `buf_${Date.now()}_${randomUUID().slice(0, 4)}`,
          },
          (error: any, result: any) => {
            if (error) {
              this.logger.error('Cloudinary buffer upload failed', error);
              // Nếu lỗi Cloudinary, thử sang Supabase
              this.uploadBufferToSupabase(buffer, originalName, mimeType)
                .then(resolve)
                .catch(reject);
            } else {
              this.logger.log(`✅ Buffer uploaded via Cloudinary: ${result.secure_url}`);
              resolve(result.secure_url);
            }
          }
        );
        uploadStream.end(buffer);
      });
    }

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
    const publicUrl = this.getPublicUrl(filename);
    
    // Nếu là link Cloudinary, thêm flag fl_attachment để ép tải về
    // Lưu ý: Chỉ thêm nếu link chưa có tham số query để tránh làm hỏng signed URLs
    if (publicUrl.includes('cloudinary.com') && !publicUrl.includes('?')) {
      return publicUrl.replace('/upload/', '/upload/fl_attachment/');
    }
    
    return publicUrl;
  }

  /**
   * Đồng bộ & Chuyển đổi toàn bộ các tệp tin sang định dạng tối ưu trên Cloudinary
   */
  async syncAllFiles() {
    this.logger.log('🚀 Bắt đầu tiến trình DI CHUYỂN & tối ưu hóa toàn bộ File URLs...');
    
    let totalScanned = 0;
    let migrated = 0;
    let skipped = 0;

    const needsMigration = (url: string) => {
      if (!url) return false;
      // Cần di chuyển nếu tệp đang ở dạng 'raw' trên Cloudinary HOẶC đang ở Supabase
      const isCloudinaryRaw = url.includes('cloudinary.com') && url.includes('/raw/upload/');
      const isSupabase = url.includes('supabase.co');
      return isCloudinaryRaw || isSupabase;
    };

    // 1. Di chuyển Candidates (CV)
    const candidates = await (this.prisma as any).candidate.findMany({ where: { cvUrl: { not: null } } });
    for (const cand of candidates) {
      totalScanned++;
      if (needsMigration(cand.cvUrl)) {
        const newUrl = await this.migrateToCloudinary(cand.cvUrl);
        if (newUrl) {
          await (this.prisma as any).candidate.update({ where: { id: cand.id }, data: { cvUrl: newUrl } });
          migrated++;
        }
      } else {
        skipped++;
      }
    }

    // 2. Di chuyển Offers
    const offers = await (this.prisma as any).offer.findMany({ where: { offerFileUrl: { not: null } } });
    for (const offer of offers) {
      totalScanned++;
      if (needsMigration(offer.offerFileUrl)) {
        const newUrl = await this.migrateToCloudinary(offer.offerFileUrl);
        if (newUrl) {
          await (this.prisma as any).offer.update({ where: { id: offer.id }, data: { offerFileUrl: newUrl } });
          migrated++;
        }
      } else {
        skipped++;
      }
    }

    // 3. Di chuyển Payslips
    const payslips = await (this.prisma as any).payslip.findMany({ where: { fileUrl: { not: null } } });
    for (const slip of payslips) {
      totalScanned++;
      if (needsMigration(slip.fileUrl)) {
        const newUrl = await this.migrateToCloudinary(slip.fileUrl);
        if (newUrl) {
          await (this.prisma as any).payslip.update({ where: { id: slip.id }, data: { fileUrl: newUrl } });
          migrated++;
        }
      } else {
        skipped++;
      }
    }

    this.logger.log(`🏁 Hoàn tất: Đã quét ${totalScanned}, Di chuyển thành công ${migrated}, Bỏ qua ${skipped}.`);

    return {
      totalScanned,
      migrated,
      skipped,
      message: 'Tiến trình di chuyển & tối ưu hóa toàn bộ tệp tin hoàn tất.'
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

