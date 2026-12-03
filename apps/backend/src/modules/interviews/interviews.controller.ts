import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
  NotFoundException,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '@prisma/client';
import { InterviewsService } from './interviews.service';
import { CreateInterviewDto } from './dto/create-interview.dto';
import { UpdateInterviewDto } from './dto/update-interview.dto';
import { UpdateInterviewStatusDto } from './dto/update-interview-status.dto';

@UseGuards(AuthGuard('jwt'))
@ApiTags('interviews')
@Controller('interviews')
export class InterviewsController {
  constructor(private readonly interviewsService: InterviewsService) {}

  @ApiOperation({
    summary: 'List all interviews, optionally filtered by applicationId',
  })
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.HR, UserRole.INTERVIEWER)
  @Get()
  findAll(@Query('applicationId') applicationId?: string) {
    return this.interviewsService.findAll(applicationId);
  }

  @ApiOperation({ summary: 'Get a specific interview by ID' })
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.HR, UserRole.INTERVIEWER)
  @Get(':id')
  async findOne(@Param('id') id: string) {
    const interview = await this.interviewsService.findOne(id);
    if (!interview) throw new NotFoundException('Lịch phỏng vấn không tồn tại');
    return interview;
  }

  @ApiOperation({ summary: 'Create a new interview entry' })
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.HR)
  @Post()
  create(@Body() dto: CreateInterviewDto) {
    return this.interviewsService.create(dto);
  }

  @ApiOperation({ summary: 'Update interview details' })
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.HR)
  @Put(':id')
  update(@Param('id') id: string, @Body() dto: UpdateInterviewDto) {
    return this.interviewsService.update(id, dto);
  }

  @ApiOperation({ summary: 'Update interview status' })
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.HR)
  @Put(':id/status')
  updateStatus(@Param('id') id: string, @Body() dto: UpdateInterviewStatusDto) {
    return this.interviewsService.updateStatus(id, dto.status);
  }

  @ApiOperation({ summary: 'Delete an interview' })
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.HR)
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.interviewsService.remove(id);
  }
}
