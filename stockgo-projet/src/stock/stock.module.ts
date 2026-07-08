import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { StockMovement } from './entities/stock-movement.entity';
import { Product } from '../products/entities/product.entity';
import { ReceptionNote, ReceptionNoteLine } from '../reception-notes/entities/reception-note.entity';
import { StockEntry, StockEntryLine } from '../stock-entries/entities/stock-entry.entity';
import { StockExit, StockExitLine } from '../stock-exits/entities/stock-exit.entity';
import { DeliveryNote, DeliveryNoteLine } from '../delivery-notes/entities/delivery-note.entity';
import { Sale, SaleLine } from '../sales/entities/sale.entity';
import { StockService } from './stock.service';
import { StockController } from './stock.controller';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      StockMovement,
      Product,
      ReceptionNote,
      ReceptionNoteLine,
      StockEntry,
      StockEntryLine,
      StockExit,
      StockExitLine,
      DeliveryNote,
      DeliveryNoteLine,
      Sale,
      SaleLine,
    ]),
    AuthModule,
  ],
  controllers: [StockController],
  providers: [StockService],
})
export class StockModule {}