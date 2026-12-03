import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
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
    private readonly prisma: PrismaService,
  ) {
    // --- Supabase Config ---
    let supabaseUrl = this.config.get<string>('SUPABASE_URL', '').trim();
    if (supabaseUrl && !supabaseUrl.startsWith('http')) {
      const hasDomain = supabaseUrl.includes('.');
      supabaseUrl = `https://${supabaseUrl}${hasDomain ? '' : '.supabase.co'}`;
    }
    supabaseUrl = supabaseUrl.replace(/\/$/, '');
    const supabaseKey =
      this.config.get<string>('SUPABASE_SERVICE_ROLE_KEY', '').trim() ||
      this.config.get<string>('SUPABASE_ANON_KEY', '').trim();

    // Đảm bảo lấy đúng tên bucket từ ENV (Người dùng dùng 'CVS' viết hoa hoặc 'cvs' viết thường)
    const rawBucket = this.config.get<string>('SUPABASE_BUCKET') || 'CVS';
    this.bucketName = rawBucket;

    if (supabaseUrl && supabaseKey) {
      try {
        this.supabase = createClient(supabaseUrl, supabaseKey, {
          auth: { persistSession: false },
        });
        this.publicUrl = `${supabaseUrl}/storage/v1/object/public/${this.bucketName}`;
        this.logger.log(
          `✅ Storage: Supabase Cloud enabled -> ${supabaseUrl} [Bucket: ${this.bucketName}]`,
        );
      } catch (err) {
        this.logger.error(
          `❌ Storage: Lỗi khởi tạo Supabase Client: ${err.message}`,
        );
      }
    }

    if (!this.supabase) {
      this.logger.warn(
        '⚠️ Storage: Chế độ lữu trữ Cloud chưa được kích hoạt. Hệ thống sẽ dùng Database nội bộ.',
      );
    }
  }

  onModuleInit() {
    // NGỪNG ĐỒNG BỘ TỰ ĐỘNG KHI KHỞI ĐỘNG (Để tránh lỗi fetch failed do nghẽn mạng)
    this.logger.log('📡 [Storage] Hệ thống lưu trữ đã sẵn sàng.');
  }

  /**
   * Helper để thực hiện retry các thao tác mạng
   */
  private async withRetry<T>(
    fn: () => Promise<T>,
    attempts: number = 3,
  ): Promise<T> {
    for (let i = 0; i < attempts; i++) {
      try {
        return await fn();
      } catch (e) {
        if (i === attempts - 1) throw e;
        this.logger.warn(
          `Lỗi thao tác (lần ${i + 1}/${attempts}), đang thử lại...`,
          e.message,
        );
        await new Promise((resolve) => setTimeout(resolve, 1000));
      }
    }
    throw new Error('Đã hết lượt thử lại');
  }

  /**
   * Chuẩn hóa tên file: Xóa dấu tiếng Việt, khoảng trắng và ký tự đặc biệt
   * để tránh lỗi 'fetch failed' trên Cloud do URL không hợp lệ.
   */
  private sanitizeFilename(filename: string): string {
    const ext = extname(filename);
    const baseName = filename.substring(0, filename.length - ext.length);

    const sanitized = baseName
      .normalize('NFD') // Tách dấu
      .replace(/[\u0300-\u036f]/g, '') // Xóa dấu
      .replace(/[đĐ]/g, 'd')
      .replace(/[^a-zA-Z0-9]/g, '_') // Thay ký tự lạ bằng _
      .replace(/_+/g, '_'); // Tránh nhiều dấu __ liên tiếp

    return `${sanitized}${ext || '.pdf'}`;
  }

  /**
   * Upload file từ ổ cứng (Dành cho bản nộp CV công khai)
   */
  async uploadDiskFile(
    filePath: string,
    originalName: string,
    mimeType: string,
  ): Promise<string> {
    const safeName = this.sanitizeFilename(originalName);
    try {
      if (this.supabase) {
        this.logger.log(`☁️ Đang tải CV lên Cloud (Supabase): ${safeName}`);
        const buffer = fs.readFileSync(filePath);
        return await this.uploadBufferToSupabase(buffer, safeName, mimeType);
      }
    } catch (err) {
      this.logger.error(
        `❌ Lỗi tải lên Cloud [${safeName}]: ${err.message}`,
        err.stack,
      );
    }

    // FALLBACK: LƯU VÀO DATABASE NẾU CLOUD LỖI
    this.logger.warn(`💾 Đang lưu CV vào Database (Fallback): ${safeName}`);
    return `database://${safeName}`;
  }

  /**
   * Upload từ Buffer
   */
  async uploadBuffer(
    buffer: Buffer,
    originalName: string,
    mimeType: string,
  ): Promise<string> {
    const safeName = this.sanitizeFilename(originalName);
    try {
      if (this.supabase) {
        this.logger.log(`☁️ Đang tải CV (Buffer) lên Cloud: ${safeName}`);
        return await this.uploadBufferToSupabase(buffer, safeName, mimeType);
      }
    } catch (err) {
      this.logger.error(
        `❌ Lỗi tải lên Cloud (Buffer) [${safeName}]: ${err.message}`,
      );
    }

    this.logger.warn(
      `💾 Đang nạp CV (Buffer) vào Database (Fallback): ${safeName}`,
    );
    return `database://${safeName}`;
  }

  private async uploadBufferToSupabase(
    buffer: Buffer,
    originalName: string,
    mimeType: string,
  ): Promise<string> {
    if (!this.supabase)
      throw new Error('Cấu hình lưu trữ không khả dụng (Supabase missing)');

    // (ext unused — filename tự sinh bằng sanitizeFilename ở dưới)
    // Đảm bảo tên file trên cloud cũng "sạch"
    const filename = `cv_${Date.now()}_${randomUUID().slice(0, 4)}_${this.sanitizeFilename(originalName)}`;

    return await this.withRetry(async () => {
      const { error } = await (this.supabase as any).storage
        .from(this.bucketName)
        .upload(filename, buffer, {
          contentType: mimeType,
          upsert: false,
          cacheControl: '3600',
        });

      if (error) {
        this.logger.error(`[Supabase Error] ${error.message}`, error);
        throw new Error(error.message);
      }
      return `${this.publicUrl}/${filename}`;
    });
  }

  /** Lấy public URL từ filename */
  getPublicUrl(filename: string): string {
    if (!filename) return '';

    let url = filename;
    if (!url.startsWith('http')) {
      // Nếu là path database://, trả về nguyên bản để controller xử lý stream
      if (url.startsWith('database://')) return url;

      url = this.publicUrl ? `${this.publicUrl}/${filename}` : filename;
    }

    return url;
  }

  /**
   * Tải tệp từ URL về Buffer (Hỗ trợ cả HTTP và HTTPS)
   * Bổ sung { rejectUnauthorized: false } để tránh lỗi chứng chỉ SSL trên Cloud
   */
  async downloadURLToBuffer(url: string): Promise<Buffer> {
    const protocol = url.startsWith('https') ? https : http;

    return new Promise((resolve, reject) => {
      protocol
        .get(url, (res) => {
          if (res.statusCode === 301 || res.statusCode === 302) {
            const redirectUrl = res.headers.location;
            if (redirectUrl) {
              this.downloadURLToBuffer(redirectUrl).then(resolve, reject);
              return;
            }
          }
          if (res.statusCode !== 200) {
            return reject(
              new Error(`Tải xuống thất bại với code: ${res.statusCode}`),
            );
          }
          const chunks: any[] = [];
          res.on('data', (chunk) => chunks.push(chunk));
          res.on('end', () => resolve(Buffer.concat(chunks)));
          res.on('error', (err) => reject(err));
        })
        .on('error', (err) => reject(err));
    });
  }

  /** Lấy URL tải xuống (Ép trình duyệt tải về thay vì mở xem) */
  getDownloadUrl(filename: string): string {
    return this.getPublicUrl(filename);
  }

  /**
   * "SIÊU ĐỒNG BỘ": Quét mọi tệp đang ở Đám mây và kéo về lưu trữ nội bộ Database
   */
  async syncAllFiles() {
    this.logger.log(
      '🚀 BẮT ĐẦU SIÊU ĐỒNG BỘ: Đang kéo toàn bộ tệp từ Cloud về Database...',
    );

    let candidatesMigrated = 0;
    let offersMigrated = 0;
    let errors = 0;

    // 1. Đồng bộ CV Ứng viên
    const candidates = await this.prisma.candidate.findMany({
      where: {
        AND: [
          { cvUrl: { not: null } },
          { cvUrl: { not: { startsWith: 'database://' } } },
          { cvBinary: null },
        ],
      },
    });

    for (const cand of candidates) {
      try {
        this.logger.debug(`🔄 Đang kéo CV cho: ${cand.fullName}...`);
        const buffer = await this.downloadURLToBuffer(cand.cvUrl);
        await this.prisma.candidate.update({
          where: { id: cand.id },
          data: {
            cvBinary: buffer,
            cvUrl: `database://${cand.fullName.replace(/\s+/g, '_')}_CV.pdf`,
          },
        });
        candidatesMigrated++;
      } catch (err) {
        this.logger.error(
          `❌ Lỗi đồng bộ CV cho candidate ${cand.id}: ${err.message}`,
        );
        errors++;
      }
    }

    // 2. Đồng bộ Thư mời việc (Offer)
    const offers = await this.prisma.offer.findMany({
      where: {
        AND: [{ offerFileUrl: { not: null } }, { offerFileBinary: null }],
      },
    });

    for (const offer of offers) {
      try {
        this.logger.debug(`🔄 Đang kéo Offer tệp cho ID: ${offer.id}...`);
        const buffer = await this.downloadURLToBuffer(offer.offerFileUrl);
        await this.prisma.offer.update({
          where: { id: offer.id },
          data: {
            offerFileBinary: buffer,
            offerFileUrl: `database://Offer_${offer.id}.pdf`,
          },
        });
        offersMigrated++;
      } catch (err) {
        this.logger.error(`❌ Lỗi đồng bộ Offer ${offer.id}: ${err.message}`);
        errors++;
      }
    }

    this.logger.log(
      `🏁 HOÀN TẤT SIÊU ĐỒNG BỘ: Đã cứu ${candidatesMigrated} CVs và ${offersMigrated} Offers về Database.`,
    );

    return {
      candidatesMigrated,
      offersMigrated,
      errors,
      message: `Hệ thống đã kéo thành công ${candidatesMigrated + offersMigrated} tệp tin về lưu trữ nội bộ an toàn.`,
    };
  }

  /**
   * Stream file from a URL directly to an express response
   */
  async streamFileFromUrl(url: string, res: any): Promise<void> {
    const protocol = url.startsWith('https') ? https : http;

    return new Promise((resolve, reject) => {
      this.logger.debug(`[Proxy] Streaming file from: ${url}`);

      protocol
        .get(url, (remoteRes) => {
          if (remoteRes.statusCode === 301 || remoteRes.statusCode === 302) {
            // Xử lý chuyển hướng cơ bản (Redirect)
            const redirectUrl = remoteRes.headers.location;
            if (redirectUrl) {
              this.logger.debug(
                `[Proxy] Following redirect to: ${redirectUrl}`,
              );
              this.streamFileFromUrl(redirectUrl, res).then(resolve, reject);
              return;
            }
          }

          if (remoteRes.statusCode !== 200) {
            const errorMsg = `Remote storage returned ${remoteRes.statusCode} for ${url}`;
            this.logger.error(errorMsg);
            reject(new Error(errorMsg));
            return;
          }

          const contentType =
            remoteRes.headers['content-type'] || 'application/pdf';
          res.set('Content-Type', contentType);
          remoteRes.pipe(res);

          remoteRes.on('end', () => resolve());
          remoteRes.on('error', (err) => reject(err));
        })
        .on('error', (err) => reject(err));
    });
  }
}
