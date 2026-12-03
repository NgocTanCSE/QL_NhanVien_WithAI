import {
  Controller,
  Get,
  Post,
  Put,
  Param,
  Body,
  Query,
  UseGuards,
  Request,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '@prisma/client';
import { LeavesService } from './leaves.service';
import { CreateLeaveRequestDto } from './dto/create-leave-request.dto';
import { UpdateLeaveStatusDto } from './dto/update-leave-status.dto';

@UseGuards(AuthGuard('jwt'))
@ApiTags('leaves')
@Controller('leaves')
export class LeavesController {
  constructor(private readonly leavesService: LeavesService) {}

  @ApiOperation({ summary: "Get current user's leave requests" })
  @Get('my-leaves')
  findMyLeaves(@Request() req: any) {
    return this.leavesService.findAllByUser(req.user.id);
  }

  @ApiOperation({ summary: "Get current user's leave balance" })
  @Get('balance')
  getMyBalance(@Request() req: any) {
    return this.leavesService.getLeaveBalance(req.user.id);
  }

  @ApiOperation({ summary: 'Create a new leave request' })
  @Post()
  createRequest(@Body() dto: CreateLeaveRequestDto, @Request() req: any) {
    // type là optional trong DTO — service mặc định 'ANNUAL'
    return this.leavesService.createLeaveRequest(req.user.id, {
      startDate: dto.startDate,
      endDate: dto.endDate,
      reason: dto.reason,
      type: dto.type ?? 'ANNUAL',
    });
  }

  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.HR, UserRole.ADMIN)
  @ApiOperation({ summary: 'List all leave requests (HR/Admin)' })
  @Get('all')
  findAllForAdmin(
    @Query('status') status?: string,
    @Query() pagination?: PaginationDto,
  ) {
    return this.leavesService.findAllForAdmin(status, pagination);
  }

  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.HR, UserRole.ADMIN)
  @ApiOperation({ summary: 'Update leave request status (HR/Admin)' })
  @Put(':id/status')
  updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateLeaveStatusDto,
    @Request() req: any,
  ) {
    return this.leavesService.updateLeaveStatus(id, dto.status, req.user?.id);
  }
}
