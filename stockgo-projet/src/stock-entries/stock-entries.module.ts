import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { StockEntry, StockEntryLine } from './entities/stock-entry.entity';
import { Supplier } from '../suppliers/entities/supplier.entity';
import { Product } from '../products/entities/product.entity';
import { StockMovement } from '../stock/entities/stock-movement.entity';
import { ReceptionNote } from '../reception-notes/entities/reception-note.entity';
import { StockEntriesService } from './stock-entries.service';
import { StockEntriesController } from './stock-entries.controller';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      StockEntry,
      StockEntryLine,
      Supplier,
      Product,
      StockMovement,
      ReceptionNote,
    ]),
    AuthModule,
  ],
  controllers: [StockEntriesController],
  providers: [StockEntriesService],
})
export class StockEntriesModule {}