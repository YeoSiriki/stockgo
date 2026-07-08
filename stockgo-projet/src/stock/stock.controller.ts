import { Body, Controller, Get, Post, Query, Req, UseGuards } from '@nestjs/common';
import { StockService } from './stock.service';
import { RestockDto } from './dto/restock.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('owner')
@Controller('stock')
export class StockController {
  constructor(private readonly stockService: StockService) {}

  @Post('restock')
  restock(@Req() req: any, @Body() dto: RestockDto) {
    return this.stockService.restock(req.user.shopId, dto);
  }

  @Get('movements')
  movements(@Req() req: any, @Query('product') productId: string) {
    return this.stockService.findMovementsByProduct(productId, req.user.shopId);
  }

  @Get('card')
  stockCard(
    @Req() req: any,
    @Query('product') productId: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    return this.stockService.getStockCard(productId, req.user.shopId, from, to);
  }

  @Roles()
  @Get('alerts')
  alerts(@Req() req: any) {
    return this.stockService.findAlerts(req.user.shopId);
  }
}