import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ReceptionNote, ReceptionNoteLine } from './entities/reception-note.entity';
import { Supplier } from '../suppliers/entities/supplier.entity';
import { Product } from '../products/entities/product.entity';
import { ReceptionNotesService } from './reception-notes.service';
import { ReceptionNotesController } from './reception-notes.controller';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([ReceptionNote, ReceptionNoteLine, Supplier, Product]),
    AuthModule,
  ],
  controllers: [ReceptionNotesController],
  providers: [ReceptionNotesService],
  exports: [ReceptionNotesService],
})
export class ReceptionNotesModule {}