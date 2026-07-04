import { Controller, Get, Post, Put, Param, Body, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '@prisma/client';
import { TestsService } from './tests.service';
import { CreateTestDto } from './dto/create-test.dto';

@ApiTags('tests')
@Controller('tests')
export class TestsController {
  constructor(private readonly testsService: TestsService) {}

  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.HR)
  @ApiOperation({ summary: 'Create a new test entry' })
  @Post()
  create(@Body() dto: CreateTestDto) {
    return this.testsService.create(dto);
  }

  @UseGuards(AuthGuard('jwt'))
  @ApiOperation({ summary: 'Get all tests linked to a specific application' })
  @Get('application/:applicationId')
  findByApplication(@Param('applicationId') id: string) {
    return this.testsService.findByApplication(id);
  }

  @ApiOperation({ summary: 'Get quiz categories available' })
  @Get('quiz/categories')
  getQuizCategories() {
    return this.testsService.getQuizCategories();
  }

  @ApiOperation({ summary: 'Get quiz questions by category' })
  @Get('quiz/:category')
  getQuizQuestions(@Param('category') category: string) {
    return this.testsService.getQuizQuestions(category);
  }

  @ApiOperation({ summary: 'Submit test result' })
  @UseGuards(AuthGuard('jwt'))
  @Put(':id/submit')
  submitResult(@Param('id') id: string, @Body('score') score: number) {
    return this.testsService.submitResult(id, score);
  }
}
