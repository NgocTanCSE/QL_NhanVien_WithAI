import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import { Resend } from 'resend';

export interface SendMailOptions {
  to: string | string[];
  from?: string;
  subject: string;
  html: string;
  attachments?: Array<{ filename: string; path: string }>;
}

@Injectable()
export class MailerService {
  private readonly logger = new Logger(MailerService.name);
  private readonly resend: Resend | null = null;
  private readonly fromName: string;
  private readonly fromEmail: string;
  private transporter: nodemailer.Transporter | null = null;

  constructor(private readonly config: ConfigService) {
    const resendApiKey = this.config.get<string>('RESEND_API_KEY', '').trim();
    this.fromName = this.config.get<string>('SMTP_FROM_NAME', 'Visionary ATS');
    
    // SMTP_FROM_EMAIL là địa chỉ ưu tiên hiển thị cho người nhận
    this.fromEmail = this.config.get<string>('SMTP_FROM_EMAIL') || 'onboarding@resend.dev';

    // 1. Khởi tạo Resend SDK (Ưu tiên hàng đầu)
    if (resendApiKey) {
      this.logger.log('🚀 [Resend SDK] Khởi tạo thư viện gửi mail chuyên nghiệp.');
      this.resend = new Resend(resendApiKey);
    }

    // 2. Khởi tạo SMTP (Dự phòng)
    const smtpHost = this.config.get<string>('SMTP_HOST');
    const smtpUser = this.config.get<string>('SMTP_USER');
    const smtpPass = this.config.get<string>('SMTP_PASS') || this.config.get<string>('SMTP_PASSWORD');
    
    // Mặc định dùng cổng 587 (STARTTLS) vì ổn định hơn trên Cloud (Render/HF)
    const smtpPort = Number(this.config.get<string>('SMTP_PORT')) || 587;
    const smtpSecure = this.config.get<string>('SMTP_SECURE') === 'true' ? true : (smtpPort === 465);

    if (smtpHost && smtpUser && smtpPass) {
      this.logger.log(`[SMTP] Khởi tạo máy chủ gửi thư dự phòng (${smtpHost}:${smtpPort})`);
      this.transporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpSecure,
        auth: {
          user: smtpUser,
          pass: smtpPass,
        },
        connectionTimeout: 30000, // Tăng lên 30s để tránh Timeout
        greetingTimeout: 30000,
        tls: {
          rejectUnauthorized: false, // Cho phép các server tự ký hoặc bảo mật lớp thấp
        }
      });
    }

    if (!this.resend && !this.transporter) {
      this.logger.warn('[MAILER-WARNING] Thiếu cấu hình gửi mail (Cần Resend API Key hoặc SMTP).');
    }
  }

  async sendMail(options: SendMailOptions): Promise<void> {
    const to = Array.isArray(options.to) ? options.to : [options.to];
    
    // --- CASE 1: DÙNG RESEND SDK (ƯU TIÊN TUYỆT ĐỐI) ---
    if (this.resend) {
      try {
        this.logger.log(`[Resend SDK] Đang gửi mail cho ${to[0]}...`);
        
        // ĐỊA CHỈ NGƯỜI GỬI CHO RESEND: 
        // Nếu không có SMTP_FROM_EMAIL đã xác thực, bắt buộc dùng onboarding@resend.dev
        const resendFrom = this.config.get<string>('SMTP_FROM_EMAIL') 
          ? `"${this.fromName}" <${this.config.get('SMTP_FROM_EMAIL')}>`
          : `"${this.fromName}" <onboarding@resend.dev>`;

        const { data, error } = await this.resend.emails.send({
          from: resendFrom,
          to,
          subject: options.subject,
          html: options.html,
        });

        if (error) {
          this.logger.error('❌ [Resend SDK] Lỗi từ máy chủ Resend:', error.message);
          throw new Error(error.message);
        }

        this.logger.log('✅ [Resend SDK] Gửi mail thành công. ID: ' + data?.id);
        return;
      } catch (err) {
        this.logger.warn('[Resend SDK] Không gửi được mail, đang kiểm tra phương án dự phòng...');
        if (!this.transporter) throw err;
      }
    }

    // --- CASE 2: DÙNG SMTP (DỰ PHÒNG) ---
    if (this.transporter) {
      try {
        this.logger.log(`[SMTP] Đang gửi mail dự phòng cho ${to[0]}...`);
        
        // SMTP thường cho phép dùng SMTP_USER làm địa chỉ gửi (From)
        const smtpFrom = `"${this.fromName}" <${this.config.get('SMTP_FROM_EMAIL') || this.config.get('SMTP_USER') || this.fromEmail}>`;

        await this.transporter.sendMail({
          from: smtpFrom,
          to: to.join(','),
          subject: options.subject,
          html: options.html,
        });
        this.logger.log('✅ [SMTP] Gửi mail thành công qua máy chủ dự phòng');
        return;
      } catch (smtpErr) {
        this.logger.error('❌ [CRITICAL] Toàn bộ hệ thống gửi mail thất bại:', smtpErr.message || smtpErr);
        throw smtpErr;
      }
    }

    throw new Error('Hệ thống Mail chưa được cấu hình đúng.');
  }

  // -------------------------------------------------------
  // Email Templates (Kept for compatibility)
  // -------------------------------------------------------

  /** Email xác nhận đã nhận được CV */
  async sendApplicationReceivedEmail(to: string, candidateName: string, jobTitle: string) {
    await this.sendMail({
      to,
      subject: `[ATS] Chúng tôi đã nhận được hồ sơ của bạn - ${jobTitle}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 24px; background: #f9f9f9; border-radius: 8px;">
          <h2 style="color: #1a1a2e;">Xin chào ${candidateName} 👋</h2>
          <p>Cảm ơn bạn đã ứng tuyển vào vị trí <strong>${jobTitle}</strong>.</p>
          <p>Chúng tôi đã nhận được hồ sơ của bạn và đang trong quá trình xem xét. Chúng tôi sẽ liên hệ lại trong thời gian sớm nhất.</p>
          <p style="color: #888; font-size: 13px; margin-top: 32px;">Trân trọng,<br/>Đội ngũ Tuyển dụng</p>
        </div>
      `,
    });
  }

  /** Email mời phỏng vấn */
  async sendInterviewInviteEmail(
    to: string,
    candidateName: string,
    jobTitle: string,
    scheduledAt: Date,
    meetingLink: string | null,
  ) {
    const dateStr = scheduledAt.toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });
    await this.sendMail({
      to,
      subject: `[ATS] Thư mời phỏng vấn - ${jobTitle}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 24px; background: #f9f9f9; border-radius: 8px;">
          <h2 style="color: #1a1a2e;">Xin chào ${candidateName} 👋</h2>
          <p>Chúc mừng! Hồ sơ của bạn ứng tuyển vị trí <strong>${jobTitle}</strong> đã qua vòng sơ tuyển.</p>
          <p>Chúng tôi trân trọng mời bạn tham gia buổi phỏng vấn:</p>
          <ul>
            <li><strong>Thời gian:</strong> ${dateStr}</li>
            ${meetingLink ? `<li><strong>Link tham gia:</strong> <a href="${meetingLink}">${meetingLink}</a></li>` : ''}
          </ul>
          <p>Xin vui lòng xác nhận lịch hẹn theo đường link ứng viên đã được cung cấp.</p>
          <p style="color: #888; font-size: 13px; margin-top: 32px;">Trân trọng,<br/>Đội ngũ Tuyển dụng</p>
        </div>
      `,
    });
  }

  /** Email cảm ơn / từ chối khéo */
  async sendRejectionEmail(to: string, candidateName: string, jobTitle: string) {
    await this.sendMail({
      to,
      subject: `[ATS] Thông báo kết quả ứng tuyển - ${jobTitle}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 24px; background: #f9f9f9; border-radius: 8px;">
          <h2 style="color: #1a1a2e;">Xin chào ${candidateName},</h2>
          <p>Cảm ơn bạn đã dành thời gian ứng tuyển vị trí <strong>${jobTitle}</strong>.</p>
          <p>Sau quá trình xem xét kỹ lưỡng, chúng tôi rất tiếc phải thông báo rằng hồ sơ của bạn chưa phù hợp với yêu cầu hiện tại của chúng tôi.</p>
          <p>Chúng tôi sẽ lưu lại thông tin của bạn và liên hệ khi có cơ hội phù hợp hơn trong tương lai.</p>
          <p style="color: #888; font-size: 13px; margin-top: 32px;">Trân trọng,<br/>Đội ngũ Tuyển dụng</p>
        </div>
      `,
    });
  }
}
