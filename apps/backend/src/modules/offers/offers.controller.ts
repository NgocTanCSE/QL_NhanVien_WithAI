import { Controller, Get, Post, Put, Param, Body, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { OffersService } from './offers.service';

@UseGuards(AuthGuard('jwt'))
@Controller('offers')
export class OffersController {
  constructor(private readonly offersService: OffersService) {}

  @Post()
  create(@Body() body: any) { return this.offersService.create(body); }

  @Get(':applicationId')
  findOne(@Param('applicationId') id: string) { return this.offersService.findOne(id); }

  @Put(':applicationId/status')
  updateStatus(@Param('applicationId') id: string, @Body('status') status: any) {
    return this.offersService.updateStatus(id, status);
  }
}
