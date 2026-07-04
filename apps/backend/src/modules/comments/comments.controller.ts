import { Controller, Get, Post, Delete, Body, Param, UseGuards, Req } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { CommentsService } from './comments.service';
import { CreateCommentDto } from './dto/create-comment.dto';

@ApiTags('comments')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'))
@Controller('comments')
export class CommentsController {
  constructor(private readonly commentsService: CommentsService) {}

  @ApiOperation({ summary: 'Get comments for an application' })
  @Get('application/:applicationId')
  findByApplication(@Param('applicationId') applicationId: string) {
    return this.commentsService.findByApplication(applicationId);
  }

  @ApiOperation({ summary: 'Add a comment to an application' })
  @Post()
  create(@Req() req, @Body() dto: CreateCommentDto) {
    return this.commentsService.create(req.user.sub, dto.applicationId, dto.content);
  }

  @ApiOperation({ summary: 'Delete a comment' })
  @Delete(':id')
  remove(@Param('id') id: string, @Req() req) {
    return this.commentsService.remove(id, req.user.sub);
  }
}
