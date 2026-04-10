import { Injectable, Logger, InternalServerErrorException, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { extname } from 'path';
import { randomUUID } from 'crypto';
import * as fs from 'fs';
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
         this.logger.warn(`Lỗi upload (lần ${i+1}/${attempts}), đang thử lại...`, e.message);
         await new Promise(resolve => setTimeout(resolve, 1000));
       }
    }
    throw new Error('Đã hết lượt thử lại upload');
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
          (error, result) => {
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

  /** Lấy public URL từ filename & Tự động sửa lỗi nếu là link raw cũ */
  getPublicUrl(filename: string): string {
    if (!filename) return '';
    
    let url = filename;
    if (!url.startsWith('http')) {
      url = this.publicUrl ? `${this.publicUrl}/${filename}` : filename;
    }

    // TỰ ĐỘNG SỬA TRÊN FLY (AUTOMATIC REPAIR)
    if (url.includes('cloudinary.com') && url.includes('/raw/upload/')) {
      return url
        .replace('/raw/upload/', '/image/upload/')
        .replace(/\?.*$/, '')
        + (url.toLowerCase().endsWith('.pdf') ? '' : '.pdf');
    }

    return url;
  }

  /** Lấy URL tải xuống (Ép trình duyệt tải về thay vì mở xem) */
  getDownloadUrl(filename: string): string {
    const publicUrl = this.getPublicUrl(filename);
    
    // Nếu là link Cloudinary, thêm flag fl_attachment để ép tải về
    if (publicUrl.includes('cloudinary.com')) {
      return publicUrl.replace('/upload/', '/upload/fl_attachment/');
    }
    
    return publicUrl;
  }

  /**
   * Đồng bộ & Sửa lỗi toàn bộ các tệp tin (CV, Offer, Payslip) trong Database
   */
  async syncAllFiles() {
    this.logger.log('🚀 Bắt đầu tiến trình đồng bộ & sửa lỗi toàn bộ File URLs...');
    
    let totalScanned = 0;
    let repairedCloudinary = 0;
    let failed = 0;

    const repairUrl = (url: string) => {
      if (url.includes('cloudinary.com') && url.includes('/raw/upload/')) {
        return url
          .replace('/raw/upload/', '/image/upload/')
          .replace(/\?.*$/, '')
          + (url.toLowerCase().endsWith('.pdf') ? '' : '.pdf');
      }
      return null;
    };

    // 1. Đồng bộ Candidates (CV)
    const candidates = await (this.prisma as any).candidate.findMany({ where: { cvUrl: { not: null } } });
    for (const cand of candidates) {
      totalScanned++;
      const newUrl = repairUrl(cand.cvUrl);
      if (newUrl) {
        await (this.prisma as any).candidate.update({ where: { id: cand.id }, data: { cvUrl: newUrl } });
        repairedCloudinary++;
      }
    }

    // 2. Đồng bộ Offers
    const offers = await (this.prisma as any).offer.findMany({ where: { offerFileUrl: { not: null } } });
    for (const offer of offers) {
      totalScanned++;
      const newUrl = repairUrl(offer.offerFileUrl);
      if (newUrl) {
        await (this.prisma as any).offer.update({ where: { id: offer.id }, data: { offerFileUrl: newUrl } });
        repairedCloudinary++;
      }
    }

    // 3. Đồng bộ Payslips
    const payslips = await (this.prisma as any).payslip.findMany({ where: { fileUrl: { not: null } } });
    for (const slip of payslips) {
      totalScanned++;
      const newUrl = repairUrl(slip.fileUrl);
      if (newUrl) {
        await (this.prisma as any).payslip.update({ where: { id: slip.id }, data: { fileUrl: newUrl } });
        repairedCloudinary++;
      }
    }

    return {
      totalScanned,
      repairedCloudinary,
      message: 'Tiến trình đồng bộ toàn bộ tệp tin hoàn tất.'
    };
  }
}

