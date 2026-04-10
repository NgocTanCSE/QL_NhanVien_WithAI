import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

export interface SendMailOptions {
  to: string | string[];
  subject: string;
  html: string;
  attachments?: Array<{ filename: string; path: string }>;
}

@Injectable()
export class MailerService {
  private readonly logger = new Logger(MailerService.name);
  private readonly resendApiKey: string;
  private readonly fromName: string;
  private readonly fromEmail: string;
  private transporter: nodemailer.Transporter | null = null;

  constructor(private readonly config: ConfigService) {
    this.resendApiKey = this.config.get<string>('RESEND_API_KEY', '').trim();
    this.fromName = this.config.get<string>('SMTP_FROM_NAME', 'Visionary ATS');
    this.fromEmail = this.config.get<string>('SMTP_FROM_EMAIL', 'onboarding@resend.dev');

    // --- CẤU HÌNH GMAIL SMTP (ƯU TIÊN) ---
    const smtpHost = this.config.get<string>('SMTP_HOST');
    const smtpUser = this.config.get<string>('SMTP_USER');
    const smtpPass = this.config.get<string>('SMTP_PASS');

    if (smtpHost && smtpUser && smtpPass) {
      this.logger.log(`[SMTP] Khởi tạo máy chủ gửi thư Gmail: ${smtpUser}`);
      this.transporter = nodemailer.createTransport({
        host: smtpHost,
        port: 465,
        secure: true, // true cho port 465
        auth: {
          user: smtpUser,
          pass: smtpPass,
        },
      });
    } else if (!this.resendApiKey) {
      this.logger.warn('[MAILER-WARNING] Không tìm thấy cấu hình Gmail SMTP hoặc Resend. Email sẽ không được gửi.');
    }
  }

  async sendMail(options: SendMailOptions): Promise<void> {
    const to = Array.isArray(options.to) ? options.to : [options.to];
    const from = `${this.fromName} <${this.fromEmail}>`;

    // --- CASE 1: DÙNG GMAIL (ƯU TIÊN) ---
    if (this.transporter) {
      try {
        this.logger.log(`[SMTP] Đang gửi mail cho ${to[0]} bằng Gmail...`);
        await this.transporter.sendMail({
          from: `"${this.fromName}" <${this.config.get('SMTP_USER')}>`,
          to: to.join(','),
          subject: options.subject,
          html: options.html,
        });
        this.logger.log('✅ [SMTP] Gửi mail thành công via Gmail');
        return;
      } catch (smtpErr) {
        this.logger.error('❌ [SMTP] Gmail failed, falling back to Resend...', smtpErr.message);
      }
    }

    // --- CASE 2: DÙNG RESEND (DỰ PHÒNG) ---
    if (!this.resendApiKey) {
      throw new Error('Dịch vụ Mail chưa được cấu hình (Thiếu SMTP hoặc Resend Key)');
    }

    try {
      this.logger.log(`[Resend] Đang gửi mail cho ${to[0]}...`);
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.resendApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from,
          to,
          subject: options.subject,
          html: options.html,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        this.logger.error('❌ [Resend] Failed to send email:', JSON.stringify(result));
        throw new Error(`Resend error: ${JSON.stringify(result)}`);
      }

      this.logger.log('✅ [Resend] Gửi mail thành công. ID: ' + result.id);
    } catch (error) {
      this.logger.error('❌ [CRITICAL] Toàn bộ hệ thống gửi mail thất bại:', error);
      throw error;
    }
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
