import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller';
import { Shop } from './shops/entities/shop.entity';
import { ShopsModule } from './shops/shops.module';
import { Product } from './products/entities/product.entity';
import { ProductsModule } from './products/products.module';
import { Sale, SaleLine } from './sales/entities/sale.entity';
import { SalesModule } from './sales/sales.module';
import { StockMovement } from './stock/entities/stock-movement.entity';
import { StockModule } from './stock/stock.module';
import { StatsModule } from './stats/stats.module';
import { AuthModule } from './auth/auth.module';
import { Employee } from './employees/entities/employee.entity';
import { EmployeesModule } from './employees/employees.module';
import { ProfileModule } from './profile/profile.module';
import { Expense } from './expenses/entities/expense.entity';
import { RecurringExpense } from './expenses/entities/recurring-expense.entity';
import { CategoryBudget } from './expenses/entities/category-budget.entity';
import { ExpensesModule } from './expenses/expenses.module';
import { Supplier } from './suppliers/entities/supplier.entity';
import { SuppliersModule } from './suppliers/suppliers.module';
import { StockEntry, StockEntryLine } from './stock-entries/entities/stock-entry.entity';
import { StockEntriesModule } from './stock-entries/stock-entries.module';
import { StockExit, StockExitLine } from './stock-exits/entities/stock-exit.entity';
import { StockExitsModule } from './stock-exits/stock-exits.module';
import { DeliveryNote, DeliveryNoteLine } from './delivery-notes/entities/delivery-note.entity';
import { DeliveryNotesModule } from './delivery-notes/delivery-notes.module';
import { ReceptionNote, ReceptionNoteLine } from './reception-notes/entities/reception-note.entity';
import { ReceptionNotesModule } from './reception-notes/reception-notes.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),

    TypeOrmModule.forRoot({
      type: 'postgres',
      host: process.env.DB_HOST,
      port: parseInt(process.env.DB_PORT || '5432', 10),
      username: process.env.DB_USERNAME,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
      entities: [
        Shop,
        Product,
        Sale,
        SaleLine,
        StockMovement,
        Employee,
        Expense,
        RecurringExpense,
        CategoryBudget,
        Supplier,
        StockEntry,
        StockEntryLine,
        StockExit,
        StockExitLine,
        DeliveryNote,
        DeliveryNoteLine,
        ReceptionNote,
        ReceptionNoteLine,
      ],
      synchronize: true,
    }),

    ShopsModule,
    ProductsModule,
    SalesModule,
    StockModule,
    StatsModule,
    AuthModule,
    EmployeesModule,
    ProfileModule,
    ExpensesModule,
    SuppliersModule,
    StockEntriesModule,
    StockExitsModule,
    DeliveryNotesModule,
    ReceptionNotesModule,
  ],
  controllers: [AppController],
  providers: [],
})
export class AppModule {}

