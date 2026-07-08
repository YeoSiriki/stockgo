import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { StockExit, StockExitLine } from './entities/stock-exit.entity';
import { Product } from '../products/entities/product.entity';
import { StockMovement } from '../stock/entities/stock-movement.entity';
import { StockExitsService } from './stock-exits.service';
import { StockExitsController } from './stock-exits.controller';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([StockExit, StockExitLine, Product, StockMovement]),
    AuthModule,
  ],
  controllers: [StockExitsController],
  providers: [StockExitsService],
})
export class StockExitsModule {}