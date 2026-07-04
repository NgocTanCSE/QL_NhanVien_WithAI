import { Controller, Get, Post, Put, Delete, Param, Body, UseGuards, Res, Query } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '@prisma/client';
import { OffersService } from './offers.service';
import { CreateOfferDto } from './dto/create-offer.dto';
import { UpdateOfferStatusDto } from './dto/update-offer-status.dto';
import * as express from 'express';

@UseGuards(AuthGuard('jwt'))
@ApiTags('offers')
@Controller('offers')
export class OffersController {
  constructor(private readonly offersService: OffersService) {}

  @ApiOperation({ summary: 'List all offers (HR/Admin)' })
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.HR)
  @Get()
  async findAll(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const pageNum = Math.max(1, parseInt(page || '1', 10));
    const limitNum = Math.min(100, Math.max(1, parseInt(limit || '50', 10)));
    const [data, total] = await Promise.all([
      this.offersService.findAll(pageNum, limitNum),
      this.offersService.countAll(),
    ]);
    return { data, total, page: pageNum, limit: limitNum };
  }

  @ApiOperation({ summary: 'Create a new offer for an application' })
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.HR)
  @Post()
  create(@Body() dto: CreateOfferDto) { return this.offersService.create(dto); }

  @ApiOperation({ summary: 'Get offer details by application ID' })
  @Get(':applicationId')
  findOne(@Param('applicationId') id: string) { return this.offersService.findOne(id); }

  @ApiOperation({ summary: 'View offer PDF (inline or redirect) for an application' })
  @Get(':applicationId/view')
  async viewOffer(@Param('applicationId') id: string, @Res() res: express.Response) {
    const offer = await this.offersService.findOne(id);
    if (!offer) return res.status(404).send('Không tìm thấy thư mời');

    if (offer.offerFileBinary) {
      res.set('Content-Type', 'application/pdf');
      res.set('Content-Disposition', `inline; filename="Offer_${id}.pdf"`);
      return res.send(offer.offerFileBinary);
    }

    if (!offer.offerFileUrl) return res.status(404).send('Không tìm thấy link thư mời');

    return res.redirect(offer.offerFileUrl);
  }

  @ApiOperation({ summary: 'Update offer status for an application' })
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.HR)
  @Put(':applicationId/status')
  updateStatus(@Param('applicationId') id: string, @Body() dto: UpdateOfferStatusDto) {
    return this.offersService.updateStatus(id, dto.status);
  }

  @ApiOperation({ summary: 'Delete an offer' })
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.HR)
  @Delete(':applicationId')
  remove(@Param('applicationId') id: string) {
    return this.offersService.remove(id);
  }
}
