import { Controller, Post, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '@prisma/client';
import { StorageService } from './storage.service';

@UseGuards(AuthGuard('jwt'))
@ApiTags('storage')
@Controller('storage')
export class StorageController {
  constructor(private readonly storageService: StorageService) {}

  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.HR, UserRole.ADMIN)
  @ApiOperation({ summary: 'Synchronize Cloudinary storage files (HR/Admin)' })
  @Post('admin/sync')
  async syncFiles() {
    return this.storageService.syncAllFiles();
  }
}
