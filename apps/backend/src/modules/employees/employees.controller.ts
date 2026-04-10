import { 
  Controller, 
  Get, 
  Put, 
  Post,
  Param, 
  Body, 
  UseGuards, 
  Request 
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { EmployeesService } from './employees.service';

@UseGuards(AuthGuard('jwt'))
@Controller('employees')
export class EmployeesController {
  constructor(private readonly employeesService: EmployeesService) {}

  @Get('profile')
  getProfile(@Request() req: any) {
    return this.employeesService.getProfile(req.user.id);
  }

  @Put('profile')
  updateProfile(@Request() req: any, @Body() body: any) {
    return this.employeesService.updateProfile(req.user.id, body);
  }

  @Get('onboarding')
  getOnboardingTasks(@Request() req: any) {
    return this.employeesService.getOnboardingTasks(req.user.id);
  }

  @Put('onboarding/:id')
  toggleOnboardingTask(
    @Request() req: any, 
    @Param('id') id: string, 
    @Body('isCompleted') isCompleted: boolean
  ) {
    return this.employeesService.toggleOnboardingTask(req.user.id, id, isCompleted);
  }

  // --- Cho Admin / HR ---
  @Get('all-onboarding')
  getAllOnboarding() {
    return this.employeesService.getAllOnboarding();
  }

  @Post(':id/setup-onboarding')
  setupOnboarding(@Param('id') id: string) {
    return this.employeesService.setupInitialOnboarding(id);
  }

  @Get('admin/all')
  getAllEmployees() {
    return this.employeesService.getAllEmployees();
  }

  @Put('admin/:id')
  adminUpdateProfile(@Param('id') id: string, @Body() body: any) {
    return this.employeesService.adminUpdateProfile(id, body);
  }
}
