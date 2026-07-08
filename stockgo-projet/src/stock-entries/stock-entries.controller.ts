import { Body, Controller, Delete, Get, Param, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { StockEntriesService } from './stock-entries.service';
import { CreateStockEntryDto } from './dto/create-stock-entry.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('owner')
@Controller('stock-entries')
export class StockEntriesController {
  constructor(private readonly stockEntriesService: StockEntriesService) {}

  @Post()
  create(@Req() req: any, @Body() dto: CreateStockEntryDto) {
    return this.stockEntriesService.create(req.user.shopId, req.user.name, dto);
  }

  @Get()
  findAll(@Req() req: any) {
    return this.stockEntriesService.findAllByShop(req.user.shopId);
  }

  @Get(':id')
  findOne(@Req() req: any, @Param('id') id: string) {
    return this.stockEntriesService.findOne(id, req.user.shopId);
  }

  @Patch(':id')
  update(@Req() req: any, @Param('id') id: string, @Body() dto: CreateStockEntryDto) {
    return this.stockEntriesService.update(id, req.user.shopId, dto);
  }

  @Delete(':id')
  remove(@Req() req: any, @Param('id') id: string) {
    return this.stockEntriesService.remove(id, req.user.shopId);
  }
}