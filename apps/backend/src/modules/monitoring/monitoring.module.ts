import { Module } from '@nestjs/common';
import { MonitoringController } from './monitoring.controller';

/**
 * Module exposing Prometheus metrics at /metrics.
 */
@Module({
  controllers: [MonitoringController],
})
export class MonitoringModule {}
