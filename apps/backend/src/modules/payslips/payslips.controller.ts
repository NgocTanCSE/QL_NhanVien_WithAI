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
  @Get('all')
  findAll(@Query('month') month?: string, @Query('year') year?: string) {
    // Should verify role == HR | ADMIN
    return this.payslipsService.findAll(month, year);
  }

  @Post()
  createPayslip(@Body() body: any) {
    // Should verify role == HR | ADMIN
    return this.payslipsService.createPayslip(body);
  }

  @Post('generate-monthly')
  generateMonthly(@Body() body: { month: number, year: number }, @Request() req: any) {
    // Should verify role == HR | ADMIN
    return this.payslipsService.generateMonthlyPayslips(body.month, body.year, req.user.id);
  }
}
