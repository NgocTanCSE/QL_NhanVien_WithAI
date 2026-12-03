import {
  Controller,
  Get,
  Post,
  Param,
  Body,
  Query,
  UseGuards,
  Request,
  Res,
} from '@nestjs/common';
import type { Response } from 'express';
import { AuthGuard } from '@nestjs/passport';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '@prisma/client';
import { PayslipsService } from './payslips.service';
import { CreatePayslipDto } from './dto/create-payslip.dto';
import { GenerateMonthlyPayslipDto } from './dto/generate-monthly.dto';

@UseGuards(AuthGuard('jwt'))
@ApiTags('payslips')
@Controller('payslips')
export class PayslipsController {
  constructor(private readonly payslipsService: PayslipsService) {}

  @ApiOperation({ summary: "Get current user's payslips (protected)" })
  @Get('my-payslips')
  findMyPayslips(@Request() req: any) {
    return this.payslipsService.findMyPayslips(req.user.id);
  }

  @ApiOperation({ summary: 'Mark a payslip as viewed' })
  @Post(':id/view')
  markAsViewed(@Param('id') id: string) {
    return this.payslipsService.markAsViewed(id);
  }

  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.HR, UserRole.ADMIN)
  @ApiOperation({
    summary: 'List all payslips with optional month/year filter (HR/Admin)',
  })
  @Get('all')
  findAll(@Query('month') month?: string, @Query('year') year?: string) {
    return this.payslipsService.findAll(month, year);
  }

  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.HR, UserRole.ADMIN)
  @ApiOperation({ summary: 'Export a payslip as PDF (HR/Admin)' })
  @Get(':id/export')
  async exportPayslip(
    @Param('id') id: string,
    @Res({ passthrough: true }) res: Response,
  ) {
    const buffer = await this.payslipsService.exportPayslip(id);
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="payslip-${id}.pdf"`,
      'Content-Length': buffer.length,
    });
    return buffer;
  }

  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.HR, UserRole.ADMIN)
  @ApiOperation({ summary: 'Create a new payslip entry (HR/Admin)' })
  @Post()
  createPayslip(@Body() body: CreatePayslipDto) {
    return this.payslipsService.createPayslip(body);
  }

  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.HR, UserRole.ADMIN)
  @ApiOperation({
    summary: 'Generate monthly payslips for given month/year (HR/Admin)',
  })
  @Post('generate-monthly')
  generateMonthly(@Body() dto: GenerateMonthlyPayslipDto, @Request() req: any) {
    return this.payslipsService.generateMonthlyPayslips(
      dto.month,
      dto.year,
      req.user.id,
    );
  }
}
