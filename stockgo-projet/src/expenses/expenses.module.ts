import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Expense } from './entities/expense.entity';
import { RecurringExpense } from './entities/recurring-expense.entity';
import { CategoryBudget } from './entities/category-budget.entity';
import { Shop } from '../shops/entities/shop.entity';
import { Supplier } from '../suppliers/entities/supplier.entity';
import { ExpensesService } from './expenses.service';
import { ExpensesController } from './expenses.controller';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Expense, RecurringExpense, CategoryBudget, Shop, Supplier]),
    AuthModule,
  ],
  controllers: [ExpensesController],
  providers: [ExpensesService],
})
export class ExpensesModule {}