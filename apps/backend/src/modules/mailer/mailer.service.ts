import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface SendMailOptions {
  to: string | string[];
  subject: string;
  html: string;
  attachments?: Array<{ filename: string; path: string }>;
}

@Injectable()
export class MailerService {
  private readonly resendApiKey: string;
  private readonly fromName: string;
  private readonly fromEmail: string;

  constructor(private readonly config: ConfigService) {
    this.resendApiKey = this.config.get<string>('RESEND_API_KEY', '').trim();
    this.fromName = this.config.get<string>('SMTP_FROM_NAME', 'ATS Recruitment');
    // Default to onboarding@resend.dev if not specified, required for Resend trial accounts
    this.fromEmail = this.config.get<string>('SMTP_FROM_EMAIL', 'onboarding@resend.dev');

    if (!this.resendApiKey) {
      console.warn('[MAILER-WARNING] RESEND_API_KEY is missing. Emails will not be sent.');
    }
  }

  async sendMail(options: SendMailOptions): Promise<void> {
    if (!this.resendApiKey) {
      console.error('[MAILER-ERROR] Cannot send email: RESEND_API_KEY is not configured.');
      return;
    }

    try {
      // Logic: If using typical Resend onboarding, the 'from' must be correct
      const from = `${this.fromName} <${this.fromEmail}>`;
      const to = Array.isArray(options.to) ? options.to : [options.to];
      
      console.log(`[MAILER-DEBUG] Sending attempt 1...`);
      console.log(`[MAILER-DEBUG] From: ${from} | To: ${to[0]}`);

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
        // SPECIAL CASE: Application not found or Unverified Domain
        const isUnverified = result.message?.toLowerCase().includes('verified');
        if (response.status === 404 || response.status === 403 || isUnverified) {
          console.warn('[MAILER-WARNING] Primary sending failed. Attempting fallback to onboarding@resend.dev...');
          
          const fallbackResponse = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${this.resendApiKey}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              from: `${this.fromName} <onboarding@resend.dev>`,
              to,
              subject: `${options.subject} (via Resend Onboarding)`,
              html: options.html,
            }),
          });
          
          const fallbackResult = await fallbackResponse.json();
          if (fallbackResponse.ok) {
            console.log('[MAILER-SUCCESS] Fallback sent successfully. ID:', fallbackResult.id);
            return;
          }
          
          console.error('[MAILER-ERROR] Fallback also failed:', JSON.stringify(fallbackResult));
        }
        
        throw new Error(JSON.stringify(result));
      }

      console.log('[MAILER-DEBUG] Primary attempt success. ID:', result.id);
    } catch (error) {
      console.error('[MAILER-ERROR] Critical failure in sendMail:', error);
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
