import { Controller, Get, Post, Param, Body, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { EvaluationsService } from './evaluations.service';

@UseGuards(AuthGuard('jwt'))
@Controller('evaluations')
export class EvaluationsController {
  constructor(private readonly evaluationsService: EvaluationsService) {}

  @Post()
  create(@Body() body: any) {
    return this.evaluationsService.create(body);
  }

  @Get('application/:applicationId')
  findByApplication(@Param('applicationId') id: string) {
    return this.evaluationsService.findByApplication(id);
  }

  @Get('application/:applicationId/average')
  getAverageScore(@Param('applicationId') id: string) {
    return this.evaluationsService.getAverageScore(id);
  }
}
