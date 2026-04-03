import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GoogleGenerativeAI } from '@google/generative-ai';

@Injectable()
export class AiService {
  private readonly gemini: GoogleGenerativeAI;
  private readonly model: string;

  constructor(private readonly config: ConfigService) {
    // Lấy API Key từ biến môi trường GEMINI_API_KEY
    const apiKey = this.config.get<string>('GEMINI_API_KEY');
    if (!apiKey || apiKey === 'PASTE_YOUR_GEMINI_API_KEY_HERE') {
      console.warn('⚠️  GEMINI_API_KEY chưa được cấu hình trong file .env');
    }
    this.gemini = new GoogleGenerativeAI(apiKey ?? '');
    this.model = this.config.get<string>('GEMINI_MODEL') ?? 'gemini-1.5-pro';
  }

  /**
   * Parse nội dung CV (text) thành thông tin cấu trúc
   * Dùng khi ứng viên upload CV PDF (đã convert sang text)
   */
  async parseCv(cvText: string): Promise<{
    fullName: string;
    email: string;
    phone: string;
    skills: string[];
  }> {
    const genModel = this.gemini.getGenerativeModel({ model: this.model });
    const prompt = `
      Bạn là trợ lý HR. Hãy đọc nội dung CV sau và trích xuất thông tin dưới dạng JSON thuần túy (không markdown).
      Format trả về: { "fullName": "", "email": "", "phone": "", "skills": [] }
      
      Nội dung CV:
      ---
      ${cvText}
      ---
    `;
    const result = await genModel.generateContent(prompt);
    const text = result.response.text().trim();
    // Xóa markdown code block nếu có
    const clean = text.replace(/```json|```/g, '').trim();
    return JSON.parse(clean);
  }

  /**
   * Tính điểm matching giữa JD và CV ứng viên
   * Trả về điểm 0-100 và phân tích ngắn
   */
  async scoreMatch(jobDescription: string, cvText: string): Promise<{
    score: number;
    analysis: string;
    strengths: string[];
    gaps: string[];
  }> {
    const genModel = this.gemini.getGenerativeModel({ model: this.model });
    const prompt = `
      Bạn là chuyên gia tuyển dụng. Hãy đánh giá mức độ phù hợp giữa Job Description và CV sau.
      Trả về dưới dạng JSON thuần túy (không markdown).
      Format: { "score": 0-100, "analysis": "Phân tích ngắn", "strengths": [], "gaps": [] }
      
      JOB DESCRIPTION:
      ${jobDescription}
      
      CV ỨNG VIÊN:
      ${cvText}
    `;
    const result = await genModel.generateContent(prompt);
    const text = result.response.text().trim();
    const clean = text.replace(/```json|```/g, '').trim();
    return JSON.parse(clean);
  }
}
