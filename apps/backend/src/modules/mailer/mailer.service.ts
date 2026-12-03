import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import { Resend } from 'resend';

export interface SendMailOptions {
  to: string | string[];
  from?: string;
  subject: string;
  html: string;
  replyTo?: string;
  attachments?: Array<{ filename: string; path: string }>;
}

@Injectable()
export class MailerService {
  private readonly logger = new Logger(MailerService.name);
  private readonly resend: Resend | null = null;
  private readonly fromName: string;
  private readonly fromEmail: string;
  private transporter: {
    sendMail: (opts: Record<string, unknown>) => Promise<unknown>;
  } | null = null;

  constructor(private readonly config: ConfigService) {
    const resendApiKey = this.config.get<string>('RESEND_API_KEY', '').trim();
    const smtpHost = this.config.get<string>('SMTP_HOST', '').toLowerCase();
    const smtpUser = this.config.get<string>('SMTP_USER', '');
    const smtpPass =
      this.config.get<string>('SMTP_PASS') ||
      this.config.get<string>('SMTP_PASSWORD');

    this.fromName = this.config.get<string>('SMTP_FROM_NAME', 'Visionary ATS');
    this.fromEmail =
      this.config.get<string>('SMTP_FROM_EMAIL') || 'onboarding@resend.dev';

    // 1. Khởi tạo Resend SDK (ƯU TIÊN HÀNG ĐẦU trên Cloud/Hugging Face vì dùng HTTP - cổng 443)
    if (resendApiKey) {
      this.logger.log(
        '🚀 [Resend SDK] Khởi tạo thành công. Đây là kênh gửi mail chính qua HTTP.',
      );
      this.resend = new Resend(resendApiKey);
    }

    // 2. Khởi tạo SMTP (DỰ PHÒNG - Có thể bị chặn trên Cloud)
    if (smtpHost && smtpUser && smtpPass) {
      const isGmail = smtpHost.includes('gmail');
      const smtpPort = isGmail
        ? 587
        : Number(this.config.get<string>('SMTP_PORT')) || 587;
      const smtpSecure = isGmail
        ? false
        : this.config.get<string>('SMTP_SECURE') === 'true' || smtpPort === 465;

      this.logger.log(
        `[SMTP] Khởi tạo kênh dự phòng (${smtpHost}:${smtpPort})`,
      );
      this.transporter = nodemailer.createTransport({
        host: isGmail ? 'smtp.gmail.com' : smtpHost,
        port: smtpPort,
        secure: smtpSecure,
        auth: {
          user: smtpUser,
          pass: smtpPass,
        },
        family: 4, // Ép buộc IPv4
        connectionTimeout: 30000,
      });
    }

    if (!this.resend && !this.transporter) {
      this.logger.warn(
        '[MAILER-WARNING] Thiếu cấu hình gửi mail (Cần Resend API Key hoặc SMTP).',
      );
    }
  }

  async sendMail(options: SendMailOptions): Promise<void> {
    const to = Array.isArray(options.to) ? options.to : [options.to];

    // --- CASE 1: DÙNG RESEND SDK (ỨNG CỨU CHO CLOUD/HF) ---
    if (this.resend) {
      try {
        this.logger.log(`[Resend SDK] Đang gửi mail cho ${to[0]}...`);

        let resendFrom = `"${this.fromName}" <onboarding@resend.dev>`;
        if (this.config.get<string>('SMTP_FROM_EMAIL')) {
          resendFrom = `"${this.fromName}" <${this.config.get('SMTP_FROM_EMAIL')}>`;
        }

        const result = await this.resend.emails.send({
          from: resendFrom,
          to,
          subject: options.subject,
          html: options.html,
          replyTo: options.replyTo || this.config.get<string>('SMTP_USER'),
        });

        // TỰ SỬA LỖI: Nếu lỗi là do chưa verify domain, thử gửi lại bằng onboarding@resend.dev
        if (result.error && result.error.message.includes('not verified')) {
          this.logger.warn(
            `⚠️ [Self-Healing] Tên miền chưa được xác thực. Đang gửi lại bằng địa chỉ mặc định...`,
          );
          const retryResult = await this.resend.emails.send({
            from: `"${this.fromName}" <onboarding@resend.dev>`,
            to,
            subject: options.subject,
            html: options.html,
          });

          if (retryResult.error) {
            throw new Error(retryResult.error.message);
          }

          this.logger.log(
            '✅ [Self-Healing] Gửi lại thành công qua onboarding@resend.dev',
          );
          return;
        }

        if (result.error) {
          throw new Error(result.error.message);
        }

        this.logger.log(
          '✅ [Resend SDK] Gửi mail thành công qua HTTP! ID: ' +
            result.data?.id,
        );
        return;
      } catch (err) {
        this.logger.warn(
          `[Resend SDK] Thất bại (${err.message}). Đang thử dự phòng qua SMTP...`,
        );
        if (!this.transporter) throw err;
      }
    }

    // --- CASE 2: DÙNG SMTP (DỰ PHÒNG) ---
    if (this.transporter) {
      try {
        const isGmail = this.config
          .get<string>('SMTP_HOST', '')
          .includes('gmail');
        this.logger.log(`[SMTP] Đang gửi mail cho ${to[0]}...`);

        const smtpFrom = `"${this.fromName}" <${this.config.get('SMTP_FROM_EMAIL') || this.config.get('SMTP_USER') || this.fromEmail}>`;

        await this.transporter.sendMail({
          from: smtpFrom,
          to: to.join(','),
          subject: options.subject,
          html: options.html,
          replyTo: options.replyTo || this.config.get<string>('SMTP_USER'),
        });
        this.logger.log(
          `✅ [SMTP] Gửi mail thành công qua máy chủ ${isGmail ? 'Gmail' : 'SMTP'}`,
        );
        return;
      } catch (smtpErr) {
        this.logger.error(
          '❌ [CRITICAL] Toàn bộ hệ thống gửi mail thất bại:',
          smtpErr.message || smtpErr,
        );
        throw smtpErr;
      }
    }

    throw new Error('Hệ thống Mail chưa được cấu hình đúng.');
  }

  // -------------------------------------------------------
  // Email Templates (Kept for compatibility)
  // -------------------------------------------------------

  /** Email xác nhận đã nhận được CV */
  async sendApplicationReceivedEmail(
    to: string,
    candidateName: string,
    jobTitle: string,
  ) {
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

  /** Email xác thực ứng viên */
  async sendCandidateVerificationEmail(
    to: string,
    candidateName: string,
    verificationLink: string,
  ) {
    await this.sendMail({
      to,
      subject: `[ATS] Xác thực Email của bạn`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 32px; background: #ffffff; border: 1px solid #eee; border-radius: 16px;">
          <div style="text-align: center; margin-bottom: 32px;">
             <h1 style="color: #1a1acb; margin: 0; font-size: 24px;">Xác thực hồ sơ ứng tuyển</h1>
          </div>
          <p style="font-size: 16px; color: #333;">Xin chào <strong>${candidateName || 'bạn'}</strong>,</p>
          <p style="font-size: 16px; color: #333; line-height: 1.6;">
            Cảm ơn bạn đã quan tâm đến cơ hội nghề nghiệp tại công ty chúng tôi. Để tiếp tục quá trình nộp đơn, vui lòng nhấn vào nút bên dưới để xác thực địa chỉ email của bạn:
          </p>
          <div style="text-align: center; margin: 40px 0;">
            <a href="${verificationLink}" style="background-color: #1a1acb; color: white; padding: 16px 32px; text-decoration: none; border-radius: 8px; font-weight: bold; font-size: 16px; display: inline-block;">Xác thực Email ngay</a>
          </div>
          <p style="font-size: 14px; color: #666; line-height: 1.6;">
            Nếu bạn không thực hiện yêu cầu này, vui lòng bỏ qua email này. Liên kết này sẽ hết hạn trong vòng 30 phút.
          </p>
          <hr style="border: 0; border-top: 1px solid #eee; margin: 32px 0;" />
          <p style="color: #999; font-size: 12px; text-align: center;">Đây là email tự động từ hệ thống Visionary ATS. Vui lòng không trả lời email này.</p>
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
    const dateStr = scheduledAt.toLocaleString('vi-VN', {
      timeZone: 'Asia/Ho_Chi_Minh',
    });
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
  async sendRejectionEmail(
    to: string,
    candidateName: string,
    jobTitle: string,
  ) {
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

  async sendPasswordResetEmail(to: string, resetLink: string) {
    await this.sendMail({
      to,
      subject: '[ATS] Đặt lại mật khẩu',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 32px; background: #ffffff; border: 1px solid #eee; border-radius: 16px;">
          <div style="text-align: center; margin-bottom: 32px;">
             <h1 style="color: #1a1acb; margin: 0; font-size: 24px;">Đặt lại mật khẩu</h1>
          </div>
          <p style="font-size: 16px; color: #333;">Xin chào,</p>
          <p style="font-size: 16px; color: #333; line-height: 1.6;">
            Bạn đã yêu cầu đặt lại mật khẩu cho tài khoản ATS Premium. Vui lòng nhấn vào nút bên dưới để tạo mật khẩu mới:
          </p>
          <div style="text-align: center; margin: 40px 0;">
            <a href="${resetLink}" style="background-color: #1a1acb; color: white; padding: 16px 32px; text-decoration: none; border-radius: 8px; font-weight: bold; font-size: 16px; display: inline-block;">Đặt lại mật khẩu</a>
          </div>
          <p style="font-size: 14px; color: #666; line-height: 1.6;">
            Nếu bạn không thực hiện yêu cầu này, vui lòng bỏ qua email này. Liên kết này sẽ hết hạn trong vòng 1 giờ.
          </p>
          <hr style="border: 0; border-top: 1px solid #eee; margin: 32px 0;" />
          <p style="color: #999; font-size: 12px; text-align: center;">Đây là email tự động từ hệ thống ATS Premium.</p>
        </div>
      `,
    });
  }
}
