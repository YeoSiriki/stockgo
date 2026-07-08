import { Body, Controller, Delete, Get, Param, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { ReceptionNotesService } from './reception-notes.service';
import { CreateReceptionNoteDto } from './dto/create-reception-note.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('owner')
@Controller('reception-notes')
export class ReceptionNotesController {
  constructor(private readonly receptionNotesService: ReceptionNotesService) {}

  @Post()
  create(@Req() req: any, @Body() dto: CreateReceptionNoteDto) {
    return this.receptionNotesService.create(req.user.shopId, req.user.name, dto);
  }

  @Get()
  findAll(@Req() req: any) {
    return this.receptionNotesService.findAllByShop(req.user.shopId);
  }

  @Get(':id')
  findOne(@Req() req: any, @Param('id') id: string) {
    return this.receptionNotesService.findOne(id, req.user.shopId);
  }

  @Patch(':id')
  update(@Req() req: any, @Param('id') id: string, @Body() dto: CreateReceptionNoteDto) {
    return this.receptionNotesService.update(id, req.user.shopId, dto);
  }

  @Delete(':id')
  remove(@Req() req: any, @Param('id') id: string) {
    return this.receptionNotesService.remove(id, req.user.shopId);
  }
}