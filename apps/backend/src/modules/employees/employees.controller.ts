import {
  Controller,
  Get,
  Put,
  Post,
  Param,
  Body,
  UseGuards,
  Request,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '@prisma/client';
import { EmployeesService } from './employees.service';
import { UpdateEmployeeProfileDto } from './dto/update-employee-profile.dto';

@UseGuards(AuthGuard('jwt'))
@ApiTags('employees')
@Controller('employees')
export class EmployeesController {
  constructor(private readonly employeesService: EmployeesService) {}

  @ApiOperation({ summary: 'Get current employee profile' })
  @Get('profile')
  getProfile(@Request() req: any) {
    return this.employeesService.getProfile(req.user.id);
  }

  @ApiOperation({ summary: 'Update current employee profile' })
  @Put('profile')
  updateProfile(@Request() req: any, @Body() dto: UpdateEmployeeProfileDto) {
    return this.employeesService.updateProfile(req.user.id, dto);
  }

  @ApiOperation({ summary: 'Get onboarding tasks for current employee' })
  @Get('onboarding')
  getOnboardingTasks(@Request() req: any) {
    return this.employeesService.getOnboardingTasks(req.user.id);
  }

  @ApiOperation({ summary: 'Toggle completion status of an onboarding task' })
  @Put('onboarding/:id')
  toggleOnboardingTask(
    @Request() req: any,
    @Param('id') id: string,
    @Body('isCompleted') isCompleted: boolean,
  ) {
    return this.employeesService.toggleOnboardingTask(
      req.user.id,
      id,
      isCompleted,
    );
  }

  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.HR, UserRole.ADMIN)
  @ApiOperation({
    summary: 'Get onboarding tasks for all employees (HR/Admin)',
  })
  @Get('all-onboarding')
  getAllOnboarding() {
    return this.employeesService.getAllOnboarding();
  }

  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.HR, UserRole.ADMIN)
  @ApiOperation({
    summary: 'Initialize onboarding for a specific employee (HR/Admin)',
  })
  @Post(':id/setup-onboarding')
  setupOnboarding(@Param('id') id: string) {
    return this.employeesService.setupInitialOnboarding(id);
  }

  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.HR, UserRole.ADMIN)
  @ApiOperation({ summary: 'List all employees (HR/Admin)' })
  @Get('admin/all')
  getAllEmployees() {
    return this.employeesService.getAllEmployees();
  }

  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.HR, UserRole.ADMIN)
  @ApiOperation({ summary: 'Admin update of employee profile (HR/Admin)' })
  @Put('admin/:id')
  adminUpdateProfile(
    @Param('id') id: string,
    @Body() dto: UpdateEmployeeProfileDto,
  ) {
    return this.employeesService.adminUpdateProfile(id, dto);
  }
}
