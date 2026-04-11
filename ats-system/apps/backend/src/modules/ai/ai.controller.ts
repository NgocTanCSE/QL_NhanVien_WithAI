import { Controller, Get, Post, Query, Body, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { AiService } from './ai.service';

@Controller('ai')
export class AiController {
  constructor(private readonly aiService: AiService) {}

  /**
   * Tóm tắt CV cho HR - gọi từ Dashboard khi click "Phân tích AI"
   * POST /ai/summarize-cv
   */
  @UseGuards(AuthGuard('jwt'))
  @Post('summarize-cv')
  async summarizeCv(
    @Body() body: { cvUrl?: string; candidateName?: string; jobTitle?: string; rawText?: string },
  ) {
    return this.aiService.summarizeCvForHR(body);
  }
}
