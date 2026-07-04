import { Controller, Get, Header } from '@nestjs/common';
import { Registry, collectDefaultMetrics } from 'prom-client';

// Create a global registry for metrics
const registry = new Registry();
collectDefaultMetrics({ register: registry });

@Controller('metrics')
export class MonitoringController {
  @Get()
  @Header('Content-Type', registry.contentType)
  async getMetrics() {
    // Return all collected metrics in Prometheus exposition format
    return registry.metrics();
  }
}
