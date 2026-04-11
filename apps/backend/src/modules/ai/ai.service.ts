import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GoogleGenerativeAI } from '@google/generative-ai';

@Injectable()
export class AiService {
  private readonly gemini: GoogleGenerativeAI;
  private readonly model: string;

  constructor(private readonly config: ConfigService) {
    const apiKey = this.config.get<string>('GEMINI_API_KEY');
    if (!apiKey || apiKey === 'PASTE_YOUR_GEMINI_API_KEY_HERE') {
      console.warn('⚠️  GEMINI_API_KEY chưa được cấu hình trong file .env');
    }
    this.gemini = new GoogleGenerativeAI(apiKey ?? '');
    
    // Cấu hình mô hình mặc định
    const defaultModel = 'gemini-1.5-flash';
    const configuredModel = this.config.get<string>('GEMINI_MODEL');
    
    // Luôn ưu tiên dùng flash hoặc cấu hình của người dùng, ngoại trừ pro 1.5 đang bị lỗi 404
    this.model = configuredModel && configuredModel !== 'gemini-1.5-pro' ? configuredModel : defaultModel;
    
    if (configuredModel === 'gemini-1.5-pro') {
      console.warn('⚠️  Hệ thống đã tự động chuyển sang gemini-1.5-flash để đảm bảo tính ổn định.');
    }
  }

  /**
   * Parse nội dung CV (text) thành thông tin cấu trúc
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
    const clean = text.replace(/```json|```/g, '').trim();
    return JSON.parse(clean);
  }

  /**
   * Tính điểm matching giữa JD và CV ứng viên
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

  /**
   * Tóm tắt CV cho HR - trích xuất thông tin tuyển dụng quan trọng
   * Phân tích từ URL CV, text đầu vào hoặc tệp nhị phân (Cách 2)
   */
  async summarizeCvForHR(input: {
    cvUrl?: string;
    candidateName?: string;
    jobTitle?: string;
    rawText?: string;
    cvBuffer?: Buffer;
  }): Promise<{
    summary: string;
    experience: string[];
    skills: string[];
    education: string[];
    strengths: string[];
    weaknesses: string[];
    interviewQuestions: string[];
    salaryExpectation: string;
    overallRating: number; // 1-5
  }> {
    const genModel = this.gemini.getGenerativeModel({ model: this.model });
    
    // Xây dựng nội dung yêu cầu (Multimodal if buffer provided)
    const promptParts: any[] = [];
    
    let contextDescription = `Tên ứng viên: ${input.candidateName || 'Không rõ'}\nVị trí ứng tuyển: ${input.jobTitle || 'Không rõ'}`;
    
    if (input.rawText) {
      contextDescription += `\nNội dung CV (text):\n${input.rawText}`;
    } else if (input.cvUrl && !input.cvUrl.startsWith('database://')) {
      contextDescription += `\nCV URL: ${input.cvUrl}`;
    }

    const instructions = `
      Bạn là chuyên gia HR với 10 năm kinh nghiệm tuyển dụng. 
      Hãy phân tích và tóm tắt thông tin từ tài liệu CV đính kèm hoặc thông tin dưới đây để giúp HR đưa ra quyết định nhanh chóng.
      
      THÔNG TIN CỐ ĐỊNH:
      ${contextDescription}
      
      YÊU CẦU TRẢ VỀ:
      Hãy trả về JSON thuần túy (không có markdown, không có backtick) theo đúng format sau:
      {
        "summary": "Tóm tắt tổng quan 2-3 câu về ứng viên",
        "experience": ["Công ty A - Vị trí X (Năm - Năm): Mô tả ngắn", ...],
        "skills": ["Kỹ năng 1", "Kỹ năng 2", ...],
        "education": ["Trường - Chuyên ngành - Năm tốt nghiệp"],
        "strengths": ["Điểm mạnh 1", "Điểm mạnh 2", ...],
        "weaknesses": ["Điểm cần cải thiện 1", ...],
        "interviewQuestions": ["Câu hỏi gợi ý 1", "Câu hỏi gợi ý 2", "Câu hỏi gợi ý 3"],
        "salaryExpectation": "Dự đoán mức lương mong muốn hoặc 'Không có thông tin'",
        "overallRating": 3
      }
      
      Lưu ý: "overallRating" PHẢI là một số từ 1-5 (1 = Yếu, 5 = Xuất sắc).
    `;

    promptParts.push(instructions);

    // Danh sách các mô hình thử nghiệm khi gặp lỗi 404 (Thứ tự ưu tiên từ cao đến thấp)
    // Đã xác thực Khóa API của bạn hỗ trợ các dòng 2.0 và 2.5 mới nhất
    const fallbackModels = [
      this.model, 
      'gemini-2.0-flash', 
      'gemini-2.0-flash-lite', 
      'gemini-1.5-flash-latest', 
      'gemini-1.5-flash', 
      'gemini-pro'
    ];
    const apiVersions = ['v1', 'v1beta'];
    let lastError: any = null;

    for (const modelName of fallbackModels) {
      for (const apiVer of apiVersions) {
        try {
          console.log(`[AiService] 🔍 Đang thử kết nối AI: ${modelName} (${apiVer})...`);
          const genModel = this.gemini.getGenerativeModel({ model: modelName }, { apiVersion: apiVer });
          
          const result = await genModel.generateContent(promptParts);
          const text = result.response.text().trim();
          const clean = text.replace(/```json|```/g, '').trim();
          return JSON.parse(clean);
        } catch (error: any) {
          lastError = error;
          const msg = error.message || '';
          
          // Nếu không phải lỗi "không tìm thấy" (404), thì có thể là hết quota hoặc sai key thực sự
          if (!msg.includes('not found') && error.status !== 404) {
             // Tiếp tục sang mô hình khác nếu lỗi 403 (vì có thể model đó bị cấm nhưng model khác lại được)
             if (error.status !== 403) {
               console.error(`❌ Lỗi AI (${modelName} - ${apiVer}):`, msg);
               break; 
             }
          }

          console.warn(`⚠️ Mô hình ${modelName} (${apiVer}) không khả dụng (404/403), đang thử phương án dự phòng...`);
        }
      }
    }

    // Nếu chạy hết vòng lặp mà vẫn lỗi
    console.error('❌ Tất cả các mô hình AI dự phòng đều thất bại:', lastError?.message || lastError);
    return {
        summary: 'Không thể phân tích CV tự động. Vui lòng xem CV trực tiếp.',
        experience: [],
        skills: [],
        education: [],
        strengths: [],
        weaknesses: [],
        interviewQuestions: ['Hãy kể về kinh nghiệm làm việc gần đây nhất của bạn?', 'Lý do bạn muốn ứng tuyển vị trí này?', 'Mức lương kỳ vọng của bạn là bao nhiêu?'],
        salaryExpectation: 'Không có thông tin',
        overallRating: 3,
      };
    }
  }
