import { 
    Controller, 
    Get, 
    Put, 
    Delete, 
    Param, 
    UseGuards, 
    Request 
  } from '@nestjs/common';
  import { AuthGuard } from '@nestjs/passport';
  import { NotificationsService } from './notifications.service';
  
  @UseGuards(AuthGuard('jwt'))
  @Controller('notifications')
  export class NotificationsController {
    constructor(private readonly notificationsService: NotificationsService) {}
  
    @Get()
    findAll(@Request() req: any) {
      return this.notificationsService.findAll(req.user.id);
    }
  
    @Get('unread-count')
    getUnreadCount(@Request() req: any) {
      return this.notificationsService.getUnreadCount(req.user.id);
    }
  
    @Put('mark-all-read')
    markAllAsRead(@Request() req: any) {
      return this.notificationsService.markAllAsRead(req.user.id);
    }
  
    @Put(':id/read')
    markAsRead(@Param('id') id: string, @Request() req: any) {
      return this.notificationsService.markAsRead(id, req.user.id);
    }
  
    @Delete(':id')
    remove(@Param('id') id: string, @Request() req: any) {
      return this.notificationsService.remove(id, req.user.id);
    }
  }
  
