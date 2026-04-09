import { 
  Controller, 
  Get, 
  Post, 
  Put, 
  Param, 
  Body, 
  Query, 
  UseGuards, 
  Request 
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { LeavesService } from './leaves.service';

@UseGuards(AuthGuard('jwt'))
@Controller('leaves')
export class LeavesController {
  constructor(private readonly leavesService: LeavesService) {}

  @Get('my-leaves')
  findMyLeaves(@Request() req: any) {
    return this.leavesService.findAllByUser(req.user.id);
  }

  @Get('balance')
  getMyBalance(@Request() req: any) {
    return this.leavesService.getLeaveBalance(req.user.id);
  }

  @Post()
  createRequest(@Body() body: any, @Request() req: any) {
    return this.leavesService.createLeaveRequest(req.user.id, body);
  }

  // HR / Admin endpoints
  @Get('all')
  findAllForAdmin(@Query('status') status?: string) {
    // Ideally should verify user.role == HR | ADMIN
    return this.leavesService.findAllForAdmin(status);
  }

  @Put(':id/status')
  updateStatus(@Param('id') id: string, @Body('status') status: string) {
    return this.leavesService.updateLeaveStatus(id, status);
  }
}
