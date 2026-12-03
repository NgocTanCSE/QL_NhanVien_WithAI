import { Controller, Post, Body, UseGuards } from '@nestjs/common';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '@prisma/client';
import { AuthGuard } from '@nestjs/passport';
import { BulkCvQueue } from './queues/bulk-cv.queue';
import { BulkCvDto } from './dto/bulk-cv.dto';
import { SummarizeCvDto, ParseCvDto, ScoreMatchDto } from './dto/ai.dto';
import { ApiBody, ApiTags, ApiOperation } from '@nestjs/swagger';
import { AiService } from './ai.service';

@ApiTags('ai')
@Controller('ai')
export class AiController {
  constructor(
    private readonly aiService: AiService,
    private readonly bulkCvQueue: BulkCvQueue,
  ) {}

  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.HR)
  @ApiOperation({ summary: 'Enqueue bulk CV processing (AI)' })
  @Post('bulk-cv')
  @ApiBody({ type: BulkCvDto })
  async enqueueBulk(@Body() bulkCvDto: BulkCvDto) {
    const jobIds = await Promise.all(
      bulkCvDto.jobs.map((item) => this.bulkCvQueue.addJob(item)),
    );
    return { queuedJobIds: jobIds.map((j) => (j as any).id) };
  }

  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.HR)
  @ApiOperation({ summary: 'Summarize a CV for HR (AI)' })
  @Post('summarize-cv')
  async summarizeCv(@Body() dto: SummarizeCvDto) {
    return this.aiService.summarizeCvForHR(dto);
  }

  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.HR)
  @ApiOperation({ summary: 'Parse raw CV text into structured JSON (AI)' })
  @Post('parse-cv')
  async parseCv(@Body() dto: ParseCvDto) {
    return this.aiService.parseCv(dto.cvText);
  }

  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.HR)
  @ApiOperation({ summary: 'Score CV vs job description matching (AI)' })
  @Post('score-match')
  async scoreMatch(@Body() dto: ScoreMatchDto) {
    return this.aiService.scoreMatch(dto.jobDescription, dto.cvText);
  }
}
