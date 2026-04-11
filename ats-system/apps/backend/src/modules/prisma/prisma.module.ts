import { Module, Global } from '@nestjs/common';
import { PrismaService } from './prisma.service';

@Global() // Dùng toàn cục, không cần import lại ở từng module
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class PrismaModule {}
