import { Body, Controller, Delete, Get, Param, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { StockExitsService } from './stock-exits.service';
import { CreateStockExitDto } from './dto/create-stock-exit.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('owner')
@Controller('stock-exits')
export class StockExitsController {
  constructor(private readonly stockExitsService: StockExitsService) {}

  @Post()
  create(@Req() req: any, @Body() dto: CreateStockExitDto) {
    return this.stockExitsService.create(req.user.shopId, req.user.name, dto);
  }

  @Get()
  findAll(@Req() req: any) {
    return this.stockExitsService.findAllByShop(req.user.shopId);
  }

  @Get(':id')
  findOne(@Req() req: any, @Param('id') id: string) {
    return this.stockExitsService.findOne(id, req.user.shopId);
  }

  @Patch(':id')
  update(@Req() req: any, @Param('id') id: string, @Body() dto: CreateStockExitDto) {
    return this.stockExitsService.update(id, req.user.shopId, dto);
  }

  @Delete(':id')
  remove(@Req() req: any, @Param('id') id: string) {
    return this.stockExitsService.remove(id, req.user.shopId);
  }
}