import { 
    Controller, 
    Get, 
    Put, 
    Delete, 
    Param, 
    Body,
    UseGuards, 
    Request 
  } from '@nestjs/common';
  import { AuthGuard } from '@nestjs/passport';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
  import { NotificationsService } from './notifications.service';
  
  @UseGuards(AuthGuard('jwt'))
  @ApiTags('notifications')
@Controller('notifications')
  export class NotificationsController {
    constructor(private readonly notificationsService: NotificationsService) {}
  
  @ApiOperation({ summary: 'List all notifications for the current user (protected)' })
  @Get()
  findAll(@Request() req: any) {
      return this.notificationsService.findAll(req.user.id);
    }
  
  @ApiOperation({ summary: 'Get unread notification count for the current user (protected)' })
  @Get('unread-count')
  getUnreadCount(@Request() req: any) {
      return this.notificationsService.getUnreadCount(req.user.id);
    }
  
  @ApiOperation({ summary: 'Mark all notifications as read for the current user (protected)' })
  @Put('mark-all-read')
  markAllAsRead(@Request() req: any) {
      return this.notificationsService.markAllAsRead(req.user.id);
    }
  
  @ApiOperation({ summary: 'Mark a specific notification as read (protected)' })
  @Put(':id/read')
  markAsRead(@Param('id') id: string, @Request() req: any) {
      return this.notificationsService.markAsRead(id, req.user.id);
    }
  
  @ApiOperation({ summary: 'Delete a notification (protected)' })
  @Delete(':id')
  remove(@Param('id') id: string, @Request() req: any) {
      return this.notificationsService.remove(id, req.user.id);
    }

  @ApiOperation({ summary: 'Get notification preferences for the current user' })
  @Get('preferences')
  getPreferences(@Request() req: any) {
    return this.notificationsService.getPreferences(req.user.id);
  }

  @ApiOperation({ summary: 'Update notification preferences for the current user' })
  @Put('preferences')
  updatePreferences(@Request() req: any, @Body() body: { emailEnabled?: boolean; pushEnabled?: boolean }) {
    return this.notificationsService.updatePreferences(req.user.id, body);
  }
  }
  
