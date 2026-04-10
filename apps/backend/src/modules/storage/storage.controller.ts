import { Controller, Post, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { StorageService } from './storage.service';

@UseGuards(AuthGuard('jwt'))
@Controller('storage')
export class StorageController {
  constructor(private readonly storageService: StorageService) {}

  @Post('admin/sync')
  async syncFiles() {
    // Lý tưởng nhất là kiểm tra role HR/ADMIN ở đây
    return this.storageService.syncAllFiles();
  }
}
