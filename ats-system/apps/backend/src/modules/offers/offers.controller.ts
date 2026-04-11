import { Controller, Get, Post, Put, Param, Body, UseGuards, Res } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { OffersService } from './offers.service';
import * as express from 'express';

@UseGuards(AuthGuard('jwt'))
@Controller('offers')
export class OffersController {
  constructor(private readonly offersService: OffersService) {}

  @Post()
  create(@Body() body: any) { return this.offersService.create(body); }

  @Get(':applicationId')
  findOne(@Param('applicationId') id: string) { return this.offersService.findOne(id); }

  @Get(':applicationId/view')
  async viewOffer(@Param('applicationId') id: string, @Res() res: express.Response) {
    const offer = await this.offersService.findOne(id);
    if (!offer) return res.status(404).send('Không tìm thấy thư mời');

    // NẾU CÓ DỮ LIỆU TRONG DB (CÁCH 2)
    if (offer.offerFileBinary) {
      res.set('Content-Type', 'application/pdf');
      res.set('Content-Disposition', `inline; filename="Offer_${id}.pdf"`);
      return res.send(offer.offerFileBinary);
    }

    if (!offer.offerFileUrl) return res.status(404).send('Không tìm thấy link thư mời');
    
    // Redirect hoặc stream từ URL cũ
    return res.redirect(offer.offerFileUrl);
  }

  @Put(':applicationId/status')
  updateStatus(@Param('applicationId') id: string, @Body('status') status: any) {
    return this.offersService.updateStatus(id, status);
  }
}
