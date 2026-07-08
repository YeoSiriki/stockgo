import { Body, Controller, Delete, Get, Param, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { DeliveryNotesService } from './delivery-notes.service';
import { CreateDeliveryNoteDto } from './dto/create-delivery-note.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('owner')
@Controller('delivery-notes')
export class DeliveryNotesController {
  constructor(private readonly deliveryNotesService: DeliveryNotesService) {}

  @Post()
  create(@Req() req: any, @Body() dto: CreateDeliveryNoteDto) {
    return this.deliveryNotesService.create(req.user.shopId, req.user.name, dto);
  }

  @Get()
  findAll(@Req() req: any) {
    return this.deliveryNotesService.findAllByShop(req.user.shopId);
  }

  @Get(':id')
  findOne(@Req() req: any, @Param('id') id: string) {
    return this.deliveryNotesService.findOne(id, req.user.shopId);
  }

  @Patch(':id')
  update(@Req() req: any, @Param('id') id: string, @Body() dto: CreateDeliveryNoteDto) {
    return this.deliveryNotesService.update(id, req.user.shopId, dto);
  }

  @Delete(':id')
  remove(@Req() req: any, @Param('id') id: string) {
    return this.deliveryNotesService.remove(id, req.user.shopId);
  }
}