import { Controller, Get, Post, Put, Param, Body, Query, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { InterviewsService } from './interviews.service';

@UseGuards(AuthGuard('jwt'))
@Controller('interviews')
export class InterviewsController {
  constructor(private readonly interviewsService: InterviewsService) {}

  @Get()
  findAll(@Query('applicationId') applicationId?: string) {
    return this.interviewsService.findAll(applicationId);
  }

  @Post()
  create(@Body() body: any) {
    return this.interviewsService.create(body);
  }

  @Put(':id/status')
  updateStatus(@Param('id') id: string, @Body('status') status: any) {
    return this.interviewsService.updateStatus(id, status);
  }
}
