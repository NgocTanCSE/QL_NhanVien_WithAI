import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { PrismaService } from '../prisma/prisma.service';

@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @ApiOperation({ summary: 'Detailed health check – DB, memory, uptime' })
  @ApiResponse({ status: 200, description: 'Trạng thái sức khỏe hệ thống' })
  @Get()
  async check() {
    const checks: Record<string, any> = {};
    const startTime = Date.now();

    try {
      await this.prisma.$queryRaw('SELECT 1');
      checks.database = { status: 'ok', latency: `${Date.now() - startTime}ms` };
    } catch (err) {
      checks.database = { status: 'error', message: (err as Error).message };
    }

    const memUsage = process.memoryUsage();
    checks.memory = {
      status: 'ok',
      rss: `${Math.round(memUsage.rss / 1024 / 1024)}MB`,
      heapUsed: `${Math.round(memUsage.heapUsed / 1024 / 1024)}MB`,
      heapTotal: `${Math.round(memUsage.heapTotal / 1024 / 1024)}MB`,
    };

    checks.uptime = {
      status: 'ok',
      seconds: Math.round(process.uptime()),
      formatted: this.formatUptime(process.uptime()),
    };

    checks.environment = process.env.NODE_ENV || 'development';
    checks.version = process.env.npm_package_version || '1.0.0';

    const allOk = Object.values(checks).every(
      (c: any) => c.status === 'ok' || typeof c.status === 'undefined',
    );

    return {
      status: allOk ? 'ok' : 'degraded',
      timestamp: new Date().toISOString(),
      checks,
    };
  }

  @ApiOperation({ summary: 'Liveness probe' })
  @Get('z')
  async live() {
    return { status: 'ok', live: true, timestamp: new Date().toISOString() };
  }

  private formatUptime(seconds: number): string {
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    const parts: string[] = [];
    if (days > 0) parts.push(`${days}d`);
    if (hours > 0) parts.push(`${hours}h`);
    if (minutes > 0) parts.push(`${minutes}m`);
    parts.push(`${secs}s`);
    return parts.join(' ');
  }
}
