import { Controller, Get, Post, Put, Param, Body, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { TestsService } from './tests.service';

@Controller('tests')
export class TestsController {
  constructor(private readonly testsService: TestsService) {}

  @UseGuards(AuthGuard('jwt'))
  @Post()
  create(@Body() body: any) { return this.testsService.create(body); }

  @UseGuards(AuthGuard('jwt'))
  @Get('application/:applicationId')
  findByApplication(@Param('applicationId') id: string) { return this.testsService.findByApplication(id); }

  // Public: Ứng viên submit bài test (không cần đăng nhập)
  @Put(':id/submit')
  submitResult(@Param('id') id: string, @Body('score') score: number) {
    return this.testsService.submitResult(id, score);
  }
}
