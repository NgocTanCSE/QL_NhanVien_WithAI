import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '@prisma/client';

@UseGuards(AuthGuard('jwt'), RolesGuard)
@ApiTags('users')
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Roles(UserRole.ADMIN, UserRole.HR)
  @ApiOperation({
    summary: 'List users with optional pagination (ADMIN/HR only)',
  })
  @Get()
  findAll(@Query('page') page?: number, @Query('limit') limit?: number) {
    return this.usersService.findAll(page, limit);
  }

  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Create a new user (ADMIN only)' })
  @Post()
  create(@Body() body: CreateUserDto) {
    return this.usersService.create({
      email: body.email,
      password: body.password ?? 'Welcome@123',
      role: body.role,
      fullName: body.fullName,
    });
  }

  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Update a user by ID (ADMIN only)' })
  @Put(':id')
  update(@Param('id') id: string, @Body() body: UpdateUserDto) {
    return this.usersService.update(id, body);
  }

  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Delete a user by ID (ADMIN only)' })
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.usersService.remove(id);
  }
}
