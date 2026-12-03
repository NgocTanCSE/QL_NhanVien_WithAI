import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  UseGuards,
  Req,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '@prisma/client';
import { CommentsService } from './comments.service';
import { CreateCommentDto } from './dto/create-comment.dto';

@ApiTags('comments')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'))
@Controller('comments')
export class CommentsController {
  constructor(private readonly commentsService: CommentsService) {}

  @ApiOperation({ summary: 'Get comments for an application' })
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.HR, UserRole.INTERVIEWER)
  @Get('application/:applicationId')
  findByApplication(@Param('applicationId') applicationId: string) {
    return this.commentsService.findByApplication(applicationId);
  }

  @ApiOperation({ summary: 'Add a comment to an application' })
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.HR, UserRole.INTERVIEWER)
  @Post()
  create(@Req() req, @Body() dto: CreateCommentDto) {
    return this.commentsService.create(
      req.user.id,
      dto.applicationId,
      dto.content,
    );
  }

  @ApiOperation({ summary: 'Delete a comment' })
  @Delete(':id')
  remove(@Param('id') id: string, @Req() req) {
    return this.commentsService.remove(id, req.user.id);
  }
}
