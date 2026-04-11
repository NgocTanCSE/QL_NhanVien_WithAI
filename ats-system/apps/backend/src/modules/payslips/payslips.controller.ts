import { 
  Controller, 
  Get, 
  Post, 
  Param, 
  Body, 
  Query, 
  UseGuards, 
  Request 
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '@prisma/client';
import { PayslipsService } from './payslips.service';

@UseGuards(AuthGuard('jwt'))
@Controller('payslips')
export class PayslipsController {
  constructor(private readonly payslipsService: PayslipsService) {}

  @Get('my-payslips')
  findMyPayslips(@Request() req: any) {
    return this.payslipsService.findMyPayslips(req.user.id);
  }

  @Post(':id/view')
  markAsViewed(@Param('id') id: string) {
    return this.payslipsService.markAsViewed(id);
  }

  // HR / Admin endpoints
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.HR, UserRole.ADMIN)
  @Get('all')
  findAll(@Query('month') month?: string, @Query('year') year?: string) {
    return this.payslipsService.findAll(month, year);
  }

  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.HR, UserRole.ADMIN)
  @Post()
  createPayslip(@Body() body: any) {
    return this.payslipsService.createPayslip(body);
  }

  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.HR, UserRole.ADMIN)
  @Post('generate-monthly')
  generateMonthly(@Body() body: { month: number, year: number }, @Request() req: any) {
    return this.payslipsService.generateMonthlyPayslips(body.month, body.year, req.user.id);
  }
}
