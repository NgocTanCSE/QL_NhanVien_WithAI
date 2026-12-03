import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Body,
  UseGuards,
  Res,
  Query,
  Request,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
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

  /**
   * HR/ADMIN xem được mọi offer; CANDIDATE chỉ xem offer của chính mình.
   */
  private assertCanAccess(req: any, offer: any) {
    const role = req?.user?.role;
    if (role === UserRole.ADMIN || role === UserRole.HR) return;
    if (
      role === 'CANDIDATE' &&
      offer?.application?.candidateId === req?.user?.id
    )
      return;
    throw new ForbiddenException('Bạn không có quyền truy cập thư mời này');
  }

  @ApiOperation({ summary: 'List all offers (HR/Admin)' })
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.HR)
  @Get()
  async findAll(@Query('page') page?: string, @Query('limit') limit?: string) {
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
  create(@Body() dto: CreateOfferDto) {
    return this.offersService.create(dto);
  }

  @ApiOperation({
    summary: 'Get offer details by application ID (HR/Admin or chủ sở hữu)',
  })
  @Get(':applicationId')
  async findOne(@Param('applicationId') id: string, @Request() req: any) {
    const offer = await this.offersService.findOne(id);
    if (!offer) throw new NotFoundException('Thư mời không tồn tại');
    this.assertCanAccess(req, offer);
    return offer;
  }

  @ApiOperation({
    summary:
      'View offer PDF (inline or redirect) for an application (HR/Admin or chủ sở hữu)',
  })
  @Get(':applicationId/view')
  async viewOffer(
    @Param('applicationId') id: string,
    @Request() req: any,
    @Res() res: express.Response,
  ) {
    const offer = await this.offersService.findOne(id);
    if (!offer) return res.status(404).send('Không tìm thấy thư mời');
    this.assertCanAccess(req, offer);

    if (offer.offerFileBinary) {
      res.set('Content-Type', 'application/pdf');
      res.set('Content-Disposition', `inline; filename="Offer_${id}.pdf"`);
      return res.send(offer.offerFileBinary);
    }

    if (!offer.offerFileUrl)
      return res.status(404).send('Không tìm thấy link thư mời');

    return res.redirect(offer.offerFileUrl);
  }

  /**
   * HR/ADMIN đổi trạng thái; ứng viên CHỦ sở hữu offer cũng chấp nhận/từ chối được.
   * Khi ACCEPTED → tạo tài khoản EMPLOYEE + EmployeeProfile + onboarding (xem OffersService).
   */
  @ApiOperation({
    summary:
      'Update offer status for an application (HR/Admin hoặc ứng viên chủ sở hữu)',
  })
  @Put(':applicationId/status')
  async updateStatus(
    @Param('applicationId') id: string,
    @Body() dto: UpdateOfferStatusDto,
    @Request() req: any,
  ) {
    const offer = await this.offersService.findOne(id);
    if (!offer) throw new NotFoundException('Thư mời không tồn tại');
    this.assertCanAccess(req, offer);

    return this.offersService.updateStatus(id, dto.status, req.user);
  }

  @ApiOperation({ summary: 'Delete an offer' })
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.HR)
  @Delete(':applicationId')
  remove(@Param('applicationId') id: string) {
    return this.offersService.remove(id);
  }
}
