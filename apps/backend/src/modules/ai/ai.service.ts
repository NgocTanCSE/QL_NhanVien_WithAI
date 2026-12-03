import { BadRequestException, Injectable } from '@nestjs/common';
import axios from 'axios';
import { ConfigService } from '@nestjs/config';
import { GoogleGenerativeAI } from '@google/generative-ai';
import * as https from 'https';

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

    // Cấu hình mô hình mặc định: Sử dụng 2.0-flash-lite để tối ưu tốc độ và hạn mức (Quota)
    const defaultModel = 'gemini-2.0-flash-lite';
    const configuredModel = this.config.get<string>('GEMINI_MODEL');

    // Luôn ưu tiên dùng flash-lite hoặc cấu hình của người dùng
    this.model = configuredModel || defaultModel;

    if (apiKey) {
      console.log('✅ AI Service initialized with model:', this.model);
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
    // Try FastAPI AI microservice first; fallback to Gemini/HF on failure
    try {
      const micro = await this.callAiMicroservice('parse-cv', {
        cv_text: cvText,
      });
      if (micro) return micro;
    } catch {
      /* lỗi fallback — bỏ qua */
    }
    try {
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
    } catch (error) {
      console.error('❌ Parse CV Error:', error);
      return { fullName: 'Unknown', email: '', phone: '', skills: [] };
    }
  }

  /**
   * Tính điểm matching giữa JD và CV ứng viên
   * - Ưu tiên text (gọi AI microservice nếu có).
   * - Không có text nhưng có cvBuffer (PDF) → chấm điểm multimodal trực tiếp trên file.
   * - Không có gì → score 0 kèm lý do (caller sẽ không set điểm).
   */
  async scoreMatch(
    jobDescription: string,
    cvText: string,
    cvBuffer?: Buffer,
  ): Promise<{
    score: number;
    analysis: string;
    strengths: string[];
    gaps: string[];
  }> {
    const hasText = !!(cvText && cvText.trim());

    // Try FastAPI microservice first; fallback to Gemini/HF on failure
    if (hasText) {
      try {
        const micro = await this.callAiMicroservice('score-match', {
          job_description: jobDescription,
          cv_text: cvText,
        });
        if (micro) return micro;
      } catch {
        /* lỗi fallback — bỏ qua */
      }
    }

    if (!hasText && !cvBuffer) {
      return {
        score: 0,
        analysis: 'Lỗi: không đọc được nội dung CV để chấm điểm',
        strengths: [],
        gaps: [],
      };
    }

    const instruction = `
        Bạn là chuyên gia tuyển dụng. Hãy đánh giá mức độ phù hợp giữa Job Description và CV sau.
        Trả về dưới dạng JSON thuần túy (không markdown).
        Format: { "score": 0-100, "analysis": "Phân tích ngắn", "strengths": [], "gaps": [] }
        
        JOB DESCRIPTION:
        ${jobDescription}
        
        CV ỨNG VIÊN:
        ${hasText ? cvText : '(Nội dung CV nằm trong tệp PDF đính kèm)'}
      `;

    try {
      const genModel = this.gemini.getGenerativeModel({ model: this.model });
      const parts: any[] = [instruction];
      if (!hasText && cvBuffer) {
        parts.push({
          inlineData: {
            mimeType: 'application/pdf',
            data: cvBuffer.toString('base64'),
          },
        });
      }
      const result = await genModel.generateContent(parts);
      const text = result.response.text().trim();
      const clean = text.replace(/```json|```/g, '').trim();
      return JSON.parse(clean);
    } catch (error) {
      console.error('❌ Score Match Error:', error);
      return {
        score: 0,
        analysis: 'Lỗi AI phân tích',
        strengths: [],
        gaps: [],
      };
    }
  }

  /**
   * Tóm tắt CV cho HR - trích xuất thông tin tuyển dụng quan trọng
   * Phân tích từ URL CV, text đầu vào hoặc tệp nhị phân (Cách 2)
   */
  async summarizeCvForHR(input: {
    cvUrl?: string;
    candidateName?: string;
    jobTitle?: string;
    jobDescription?: string;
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
    fallback?: boolean;
  }> {
    // Không có BẤT KỲ nội dung CV nào (text / buffer / url) -> báo lỗi rõ ràng
    // thay vì lặng lẽ phân tích metadata (2 cái tên).
    const hasCvContent =
      !!(input.rawText && input.rawText.trim()) ||
      !!input.cvBuffer ||
      !!(input.cvUrl && input.cvUrl.trim());
    if (!hasCvContent) {
      throw new BadRequestException(
        'Không đọc được nội dung CV. Vui lòng thử lại với file CV hợp lệ.',
      );
    }

    // Try FastAPI AI microservice first; fallback to Gemini/HF on failure
    const cvText = input.rawText || '';
    if (cvText) {
      try {
        const micro = await this.callAiMicroservice('summarize-cv', {
          cv_text: cvText,
          candidate_name: input.candidateName || '',
          job_title: input.jobTitle || '',
        });
        if (micro) return micro;
      } catch {
        /* lỗi fallback — bỏ qua */
      }
    }

    // (genModel tạo lại trong block retry bên dưới — không cần ở đây)

    // Xây dựng nội dung yêu cầu (Multimodal if buffer provided)
    const promptParts: any[] = [];

    let contextDescription = `Tên ứng viên: ${input.candidateName || 'Không rõ'}\nVị trí ứng tuyển: ${input.jobTitle || 'Không rõ'}`;

    if (input.jobDescription) {
      contextDescription += `\nMÔ TẢ CÔNG VIỆC:\n${input.jobDescription}`;
    }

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

    // Đính kèm CV PDF (multimodal) — Gemini nhận mảng [text, {inlineData}]
    if (input.cvBuffer) {
      promptParts.push({
        inlineData: {
          mimeType: 'application/pdf',
          data: input.cvBuffer.toString('base64'),
        },
      });
    }

    // Danh sách dự phòng TIN CẬY
    const fallbackModels = [this.model, 'gemini-1.5-flash', 'gemini-1.5-pro'];
    const apiVersions = ['v1', 'v1beta'];

    for (const modelName of fallbackModels) {
      for (const apiVer of apiVersions) {
        try {
          console.log(
            `[AiService] 🔍 Đang thử kết nối AI: ${modelName} (${apiVer})...`,
          );
          const genModel = this.gemini.getGenerativeModel(
            { model: modelName },
            { apiVersion: apiVer },
          );

          const result = await genModel.generateContent(promptParts);
          const text = result.response.text().trim();
          const clean = text.replace(/```json|```/g, '').trim();
          return JSON.parse(clean);
        } catch (error: any) {
          const msg = error.message || '';
          const status = error.status || error.response?.status;

          // TRƯỜNG HỢP HẾT HẠN MỨC (QUOTA EXCEEDED) -> CHUYỂN SANG HUGGING FACE
          if (status === 429 || msg.includes('429') || msg.includes('quota')) {
            console.warn(
              `⚠️ Gemini hết hạn mức. Đang kích hoạt chế độ dự phòng qua Hugging Face...`,
            );
            return await this.callHuggingFace(instructions);
          }

          // Nếu không phải lỗi "không tìm thấy" (404), thì có thể là key thực sự lỗi
          if (status !== 404 && !msg.includes('not found')) {
            if (status !== 403) {
              console.error(`❌ Lỗi AI (${modelName} - ${apiVer}):`, msg);
              break;
            }
          }

          console.warn(
            `⚠️ Mô hình ${modelName} (${apiVer}) không khả dụng (${status}), đang thử phương án dự phòng...`,
          );
        }
      }
    }

    // Nếu chạy hết vòng lặp Gemini mà vẫn lỗi -> Thử HF lần cuối
    return await this.callHuggingFace(instructions);
  }

  /**
   * Gọi AI của Hugging Face qua Inference API (Sử dụng module https có sẵn)
   */
  private async callHuggingFace(prompt: string): Promise<any> {
    const hfToken = this.config.get<string>('HF_TOKEN');
    const hfModel =
      this.config.get<string>('HF_MODEL') || 'Qwen/Qwen2.5-7B-Instruct';

    if (!hfToken || hfToken === 'PASTE_YOUR_HF_TOKEN_HERE') {
      console.error(
        '❌ HF_TOKEN chưa được cấu hình. Không thể dùng AI dự phòng.',
      );
      throw new Error('AI Unavailable');
    }

    // (import https ở đầu file — thay require() động)

    return new Promise((resolve) => {
      const data = JSON.stringify({
        model: hfModel,
        messages: [
          {
            role: 'system',
            content:
              'You are a professional HR assistant. Return ONLY valid JSON.',
          },
          { role: 'user', content: prompt },
        ],
        max_tokens: 1500,
        stream: false,
      });

      const options = {
        hostname: 'router.huggingface.co',
        port: 443,
        path: '/v1/chat/completions',
        method: 'POST',
        headers: {
          Authorization: `Bearer ${hfToken}`,
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(data),
        },
        timeout: 30000,
      };

      const req = https.request(options, (res) => {
        let responseData = '';
        res.on('data', (chunk) => (responseData += chunk));
        res.on('end', () => {
          try {
            if (res.statusCode !== 200) {
              console.error(
                `❌ Hugging Face Error (${res.statusCode}):`,
                responseData,
              );
              return resolve(this.getFallbackResponse());
            }

            const result = JSON.parse(responseData);
            // OpenAI format: result.choices[0].message.content
            let text = '';
            if (
              result.choices &&
              result.choices[0] &&
              result.choices[0].message
            ) {
              text = result.choices[0].message.content;
            } else {
              text = responseData;
            }

            const clean = text.replace(/```json|```/g, '').trim();
            const jsonStart = clean.indexOf('{');
            const jsonEnd = clean.lastIndexOf('}');

            if (jsonStart !== -1 && jsonEnd !== -1) {
              resolve(JSON.parse(clean.substring(jsonStart, jsonEnd + 1)));
            } else {
              resolve(JSON.parse(clean));
            }
          } catch (e) {
            console.error('❌ Lỗi xử lý JSON từ Hugging Face:', e.message);
            resolve(this.getFallbackResponse());
          }
        });
      });

      req.on('error', (e) => {
        console.error('❌ Lỗi kết nối Hugging Face:', e.message);
        resolve(this.getFallbackResponse());
      });

      req.write(data);
      req.end();
    });
  }

  private getFallbackResponse() {
    return {
      summary:
        'Dữ liệu đang được xử lý. Vui lòng xem CV trực tiếp để biết thêm chi tiết.',
      experience: [],
      skills: [],
      education: [],
      strengths: [],
      weaknesses: [],
      interviewQuestions: [
        'Hãy kể về dự án tâm đắc nhất của bạn?',
        'Tại sao bạn chọn công ty chúng tôi?',
      ],
      salaryExpectation: 'Thỏa thuận',
      overallRating: 3,
      // Cờ để caller phân biệt đây là phản hồi dự phòng, KHÔNG phải điểm số thật
      fallback: true,
    };
  }

  // -------------------------------------------------------------------
  // Helper: call AI FastAPI microservice (fallback before Gemini/HF)
  // -------------------------------------------------------------------
  private async callAiMicroservice(
    endpoint: string,
    payload: any,
  ): Promise<any> {
    try {
      const baseUrl =
        this.config.get<string>('AI_SERVICE_URL') || 'http://ai-service:5000';
      const aiServiceKey = this.config.get<string>('AI_SERVICE_KEY') || '';
      const url = `${baseUrl}/${endpoint}`;
      const headers: Record<string, string> = {};
      if (aiServiceKey) {
        headers['X-API-Key'] = aiServiceKey;
      }
      const response = await axios.post(url, payload, {
        timeout: 60000,
        headers,
      });
      return response.data;
    } catch (e) {
      console.warn(
        '⚠️ AI microservice call failed, falling back to Gemini/HF:',
        e.message,
      );
      return null;
    }
  }
}
