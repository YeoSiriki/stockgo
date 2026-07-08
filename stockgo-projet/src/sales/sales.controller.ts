import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { SalesService } from './sales.service';
import { CreateSaleDto } from './dto/create-sale.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('sales')
export class SalesController {
  constructor(private readonly salesService: SalesService) {}

  @Post()
  create(@Req() req: any, @Body() dto: CreateSaleDto) {
    return this.salesService.create(
      req.user.shopId,
      {
        sellerId: req.user.sub,
        sellerName: req.user.name,
        sellerRole: req.user.role,
      },
      dto,
    );
  }

  @Roles('owner')
  @Get()
  findAll(@Req() req: any) {
    return this.salesService.findAllByShop(req.user.shopId);
  }
}