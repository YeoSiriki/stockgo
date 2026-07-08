import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Expense } from './entities/expense.entity';
import { RecurringExpense } from './entities/recurring-expense.entity';
import { CategoryBudget } from './entities/category-budget.entity';
import { Shop } from '../shops/entities/shop.entity';
import { Supplier } from '../suppliers/entities/supplier.entity';
import { CreateExpenseDto } from './dto/create-expense.dto';
import { CreateRecurringExpenseDto } from './dto/create-recurring-expense.dto';
import { SetCategoryBudgetDto } from './dto/set-category-budget.dto';

interface PeriodOptions {
  period?: string;
  from?: string;
  to?: string;
}

interface TimelineOptions {
  days?: number;
  from?: string;
  to?: string;
}

interface ListOptions extends PeriodOptions {
  category?: string;
  paymentMethod?: string;
  page?: number;
  pageSize?: number;
}

@Injectable()
export class ExpensesService {
  constructor(
    @InjectRepository(Expense)
    private readonly expensesRepository: Repository<Expense>,
    @InjectRepository(Shop)
    private readonly shopsRepository: Repository<Shop>,
    @InjectRepository(Supplier)
    private readonly suppliersRepository: Repository<Supplier>,
    @InjectRepository(RecurringExpense)
    private readonly recurringRepository: Repository<RecurringExpense>,
    @InjectRepository(CategoryBudget)
    private readonly categoryBudgetsRepository: Repository<CategoryBudget>,
    private readonly dataSource: DataSource,
  ) {}

  private resolvePeriod(options: PeriodOptions): { from: Date; to?: Date } | null {
    if (options.from && options.to) {
      const from = new Date(options.from);
      from.setHours(0, 0, 0, 0);
      const to = new Date(options.to);
      to.setHours(23, 59, 59, 999);
      return { from, to };
    }

    const now = new Date();
    switch (options.period) {
      case 'today':
        return { from: new Date(now.getFullYear(), now.getMonth(), now.getDate()) };
      case 'week': {
        const from = new Date(now);
        from.setDate(now.getDate() - 7);
        return { from };
      }
      case 'month':
        return { from: new Date(now.getFullYear(), now.getMonth(), 1) };
      case 'year':
        return { from: new Date(now.getFullYear(), 0, 1) };
      default:
        return null;
    }
  }

  private resolvePreviousPeriod(options: PeriodOptions): { from: Date; to: Date } | null {
    if (options.from && options.to) {
      const from = new Date(options.from);
      from.setHours(0, 0, 0, 0);
      const to = new Date(options.to);
      to.setHours(23, 59, 59, 999);
      const lengthMs = to.getTime() - from.getTime();
      const prevTo = new Date(from.getTime());
      const prevFrom = new Date(prevTo.getTime() - lengthMs - 1);
      return { from: prevFrom, to: prevTo };
    }

    const now = new Date();
    switch (options.period) {
      case 'today': {
        const to = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const from = new Date(to);
        from.setDate(from.getDate() - 1);
        return { from, to };
      }
      case 'week': {
        const to = new Date(now);
        to.setDate(now.getDate() - 7);
        const from = new Date(to);
        from.setDate(from.getDate() - 7);
        return { from, to };
      }
      case 'month': {
        const to = new Date(now.getFullYear(), now.getMonth(), 1);
        const from = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        return { from, to };
      }
      case 'year': {
        const to = new Date(now.getFullYear(), 0, 1);
        const from = new Date(now.getFullYear() - 1, 0, 1);
        return { from, to };
      }
      default:
        return null;
    }
  }

  private percentChange(previous: number, current: number): number {
    if (previous === 0) return current > 0 ? 100 : 0;
    return Math.round(((current - previous) / previous) * 100);
  }

  private toDateStr(d: Date) {
    return d.toISOString().slice(0, 10);
  }

  private applyDateRange(qb: any, range: { from: Date; to?: Date } | null) {
    if (range) {
      qb.andWhere('expense.expense_date >= :from', { from: this.toDateStr(range.from) });
      if (range.to) {
        qb.andWhere('expense.expense_date <= :to', { to: this.toDateStr(range.to) });
      }
    }
    return qb;
  }

  private async sumInRange(shopId: string, from: Date, to?: Date) {
    const qb = this.expensesRepository
      .createQueryBuilder('expense')
      .where('expense.shop_id = :shopId', { shopId })
      .andWhere('expense.expense_date >= :from', { from: this.toDateStr(from) });
    if (to) {
      qb.andWhere('expense.expense_date < :to', { to: this.toDateStr(to) });
    }
    const raw = await qb
      .select('COALESCE(SUM(expense.amount), 0)', 'total')
      .addSelect('COUNT(*)', 'count')
      .getRawOne();
    return { totalAmount: Number(raw.total), expenseCount: Number(raw.count) };
  }

  async create(shopId: string, recordedByName: string, dto: CreateExpenseDto) {
    let supplierName: string | null = null;
    if (dto.supplierId) {
      const supplier = await this.suppliersRepository.findOne({
        where: { id: dto.supplierId, shopId },
      });
      supplierName = supplier?.name ?? null;
    }

    const expense = this.expensesRepository.create({
      shopId,
      category: dto.category,
      amount: dto.amount,
      description: dto.description ?? null,
      expenseDate: dto.expenseDate,
      recordedByName,
      paymentMethod: dto.paymentMethod ?? 'Especes',
      supplierId: dto.supplierId ?? null,
      supplierName,
      attachmentUrl: dto.attachmentUrl ?? null,
    });
    return this.expensesRepository.save(expense);
  }

  async findAllByShop(shopId: string, options: ListOptions = {}) {
    await this.catchUpRecurringExpenses(shopId);

    const range = this.resolvePeriod(options);
    const page = options.page && options.page > 0 ? options.page : 1;
    const pageSize = options.pageSize && options.pageSize > 0 ? options.pageSize : 10;

    let qb = this.expensesRepository
      .createQueryBuilder('expense')
      .where('expense.shop_id = :shopId', { shopId });

    qb = this.applyDateRange(qb, range);

    if (options.category) {
      qb.andWhere('expense.category = :category', { category: options.category });
    }
    if (options.paymentMethod) {
      qb.andWhere('expense.payment_method = :paymentMethod', {
        paymentMethod: options.paymentMethod,
      });
    }

    const total = await qb.getCount();
    const items = await qb
      .orderBy('expense.expense_date', 'DESC')
      .addOrderBy('expense.created_at', 'DESC')
      .skip((page - 1) * pageSize)
      .take(pageSize)
      .getMany();

    return { items, total, page, pageSize };
  }

  async getSummary(shopId: string, options: PeriodOptions = {}) {
    await this.catchUpRecurringExpenses(shopId);

    const range = this.resolvePeriod(options);

    let qb = this.expensesRepository
      .createQueryBuilder('expense')
      .where('expense.shop_id = :shopId', { shopId });
    qb = this.applyDateRange(qb, range);

    const totalRaw = await qb
      .clone()
      .select('COALESCE(SUM(expense.amount), 0)', 'total')
      .addSelect('COUNT(*)', 'count')
      .getRawOne();

    const byCategory = await qb
      .clone()
      .select('expense.category', 'category')
      .addSelect('SUM(expense.amount)', 'amount')
      .groupBy('expense.category')
      .orderBy('amount', 'DESC')
      .getRawMany();

    const byPaymentMethod = await qb
      .clone()
      .select('expense.payment_method', 'method')
      .addSelect('SUM(expense.amount)', 'amount')
      .groupBy('expense.payment_method')
      .orderBy('amount', 'DESC')
      .getRawMany();

    const result: {
      totalAmount: number;
      expenseCount: number;
      byCategory: { category: string; amount: number }[];
      byPaymentMethod: { method: string; amount: number }[];
      previousTotalAmount?: number;
      previousExpenseCount?: number;
      amountChangePercent?: number;
      countChangePercent?: number;
    } = {
      totalAmount: Number(totalRaw.total),
      expenseCount: Number(totalRaw.count),
      byCategory: byCategory.map((r) => ({ category: r.category, amount: Number(r.amount) })),
      byPaymentMethod: byPaymentMethod.map((r) => ({
        method: r.method,
        amount: Number(r.amount),
      })),
    };

    const previousRange = this.resolvePreviousPeriod(options);
    if (previousRange) {
      const previous = await this.sumInRange(shopId, previousRange.from, previousRange.to);
      result.previousTotalAmount = previous.totalAmount;
      result.previousExpenseCount = previous.expenseCount;
      result.amountChangePercent = this.percentChange(previous.totalAmount, result.totalAmount);
      result.countChangePercent = this.percentChange(previous.expenseCount, result.expenseCount);
    }

    return result;
  }

  async getExpensesTimeline(shopId: string, options: TimelineOptions = {}) {
    let from: Date;
    let to: Date;

    if (options.from && options.to) {
      from = new Date(options.from);
      to = new Date(options.to);
    } else {
      const days = options.days ?? 14;
      to = new Date();
      from = new Date();
      from.setDate(from.getDate() - (days - 1));
    }
    from.setHours(0, 0, 0, 0);
    to.setHours(23, 59, 59, 999);

    const raw = await this.expensesRepository
      .createQueryBuilder('expense')
      .where('expense.shop_id = :shopId', { shopId })
      .andWhere('expense.expense_date >= :from', { from: this.toDateStr(from) })
      .andWhere('expense.expense_date <= :to', { to: this.toDateStr(to) })
      .select('expense.expense_date', 'day')
      .addSelect('SUM(expense.amount)', 'amount')
      .groupBy('expense.expense_date')
      .orderBy('expense.expense_date', 'ASC')
      .getRawMany();

    const byDay = new Map(raw.map((r) => [this.toDateStr(new Date(r.day)), Number(r.amount)]));
    const fromMidnight = new Date(from.getFullYear(), from.getMonth(), from.getDate());
    const toMidnight = new Date(to.getFullYear(), to.getMonth(), to.getDate());
    const dayCount =
      Math.round((toMidnight.getTime() - fromMidnight.getTime()) / 86400000) + 1;

    const timeline: { date: string; amount: number }[] = [];
    for (let i = 0; i < dayCount; i++) {
      const d = new Date(fromMidnight);
      d.setDate(fromMidnight.getDate() + i);
      const key = this.toDateStr(d);
      timeline.push({ date: key, amount: byDay.get(key) ?? 0 });
    }

    return timeline;
  }

  async getBudgetStatus(shopId: string) {
    const shop = await this.shopsRepository.findOne({ where: { id: shopId } });
    if (!shop) throw new NotFoundException('Boutique introuvable');

    if (shop.monthlyBudget === null || shop.monthlyBudget === undefined) {
      return {
        monthlyBudget: null,
        spent: 0,
        remaining: null,
        percentUsed: null,
        remainingChangePercent: null,
      };
    }

    const monthlyBudget = Number(shop.monthlyBudget);
    const now = new Date();
    const thisMonthFrom = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastMonthFrom = new Date(now.getFullYear(), now.getMonth() - 1, 1);

    const thisMonth = await this.sumInRange(shopId, thisMonthFrom);
    const lastMonth = await this.sumInRange(shopId, lastMonthFrom, thisMonthFrom);

    const remaining = monthlyBudget - thisMonth.totalAmount;
    const lastMonthRemaining = monthlyBudget - lastMonth.totalAmount;

    return {
      monthlyBudget,
      spent: thisMonth.totalAmount,
      remaining,
      percentUsed: Math.round((thisMonth.totalAmount / monthlyBudget) * 100),
      remainingChangePercent: this.percentChange(lastMonthRemaining, remaining),
    };
  }

  async setBudget(shopId: string, monthlyBudget: number) {
    const shop = await this.shopsRepository.findOne({ where: { id: shopId } });
    if (!shop) throw new NotFoundException('Boutique introuvable');
    shop.monthlyBudget = monthlyBudget;
    await this.shopsRepository.save(shop);
    return { monthlyBudget };
  }

  async remove(id: string, shopId: string) {
    const expense = await this.expensesRepository.findOne({
      where: { id, shopId },
    });
    if (!expense) {
      throw new NotFoundException('Depense introuvable');
    }
    await this.expensesRepository.remove(expense);
    return { message: 'Depense supprimee' };
  }

  private currentPeriod(): string {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  }

  async catchUpRecurringExpenses(shopId: string) {
    const period = this.currentPeriod();
    const today = new Date().getDate();

    await this.dataSource.transaction(async (manager) => {
      const recurringRepo = manager.getRepository(RecurringExpense);
      const expenseRepo = manager.getRepository(Expense);

      const templates = await recurringRepo
        .createQueryBuilder('template')
        .where('template.shop_id = :shopId', { shopId })
        .andWhere('template.active = true')
        .setLock('pessimistic_write')
        .getMany();

      for (const template of templates) {
        const alreadyGenerated = template.lastGeneratedPeriod === period;
        const dayHasArrived = today >= template.dayOfMonth;
        if (alreadyGenerated || !dayHasArrived) continue;

        const expense = expenseRepo.create({
          shopId,
          category: template.category,
          amount: template.amount,
          description: template.description,
          expenseDate: new Date().toISOString().slice(0, 10),
          recordedByName: 'Generation automatique',
          paymentMethod: template.paymentMethod,
          supplierId: template.supplierId,
          supplierName: template.supplierName,
          recurringExpenseId: template.id,
        });
        await expenseRepo.save(expense);

        template.lastGeneratedPeriod = period;
        await recurringRepo.save(template);
      }
    });
  }

  async createRecurring(shopId: string, dto: CreateRecurringExpenseDto) {
    let supplierName: string | null = null;
    if (dto.supplierId) {
      const supplier = await this.suppliersRepository.findOne({
        where: { id: dto.supplierId, shopId },
      });
      supplierName = supplier?.name ?? null;
    }

    const template = this.recurringRepository.create({
      shopId,
      category: dto.category,
      amount: dto.amount,
      description: dto.description ?? null,
      paymentMethod: dto.paymentMethod ?? 'Especes',
      supplierId: dto.supplierId ?? null,
      supplierName,
      dayOfMonth: dto.dayOfMonth,
      active: true,
      lastGeneratedPeriod: null,
    });
    return this.recurringRepository.save(template);
  }

  findAllRecurring(shopId: string) {
    return this.recurringRepository.find({
      where: { shopId },
      order: { createdAt: 'DESC' },
    });
  }

  async updateRecurring(id: string, shopId: string, dto: CreateRecurringExpenseDto) {
    const template = await this.recurringRepository.findOne({ where: { id, shopId } });
    if (!template) throw new NotFoundException('Modele de depense recurrente introuvable');

    let supplierName: string | null = null;
    if (dto.supplierId) {
      const supplier = await this.suppliersRepository.findOne({
        where: { id: dto.supplierId, shopId },
      });
      supplierName = supplier?.name ?? null;
    }

    template.category = dto.category;
    template.amount = dto.amount;
    template.description = dto.description ?? null;
    template.paymentMethod = dto.paymentMethod ?? 'Especes';
    template.supplierId = dto.supplierId ?? null;
    template.supplierName = supplierName;
    template.dayOfMonth = dto.dayOfMonth;
    return this.recurringRepository.save(template);
  }

  async toggleRecurring(id: string, shopId: string) {
    const template = await this.recurringRepository.findOne({ where: { id, shopId } });
    if (!template) throw new NotFoundException('Modele de depense recurrente introuvable');
    template.active = !template.active;
    await this.recurringRepository.save(template);
    return template;
  }

  async removeRecurring(id: string, shopId: string) {
    const template = await this.recurringRepository.findOne({ where: { id, shopId } });
    if (!template) throw new NotFoundException('Modele de depense recurrente introuvable');
    await this.recurringRepository.remove(template);
    return { message: 'Depense recurrente arretee' };
  }

  async getCategoryBudgets(shopId: string) {
    const budgets = await this.categoryBudgetsRepository.find({ where: { shopId } });
    const now = new Date();
    const thisMonthFrom = new Date(now.getFullYear(), now.getMonth(), 1);

    const results: {
      id: string;
      category: string;
      monthlyBudget: number;
      spent: number;
      remaining: number;
      percentUsed: number;
    }[] = [];
    for (const budget of budgets) {
      const spent = await this.expensesRepository
        .createQueryBuilder('expense')
        .where('expense.shop_id = :shopId', { shopId })
        .andWhere('expense.category = :category', { category: budget.category })
        .andWhere('expense.expense_date >= :from', { from: this.toDateStr(thisMonthFrom) })
        .select('COALESCE(SUM(expense.amount), 0)', 'total')
        .getRawOne();

      const spentAmount = Number(spent.total);
      const monthlyBudget = Number(budget.monthlyBudget);
      results.push({
        id: budget.id,
        category: budget.category,
        monthlyBudget,
        spent: spentAmount,
        remaining: monthlyBudget - spentAmount,
        percentUsed: Math.round((spentAmount / monthlyBudget) * 100),
      });
    }
    return results;
  }

  async setCategoryBudget(shopId: string, dto: SetCategoryBudgetDto) {
    let budget = await this.categoryBudgetsRepository.findOne({
      where: { shopId, category: dto.category },
    });
    if (budget) {
      budget.monthlyBudget = dto.monthlyBudget;
    } else {
      budget = this.categoryBudgetsRepository.create({
        shopId,
        category: dto.category,
        monthlyBudget: dto.monthlyBudget,
      });
    }
    return this.categoryBudgetsRepository.save(budget);
  }

  async removeCategoryBudget(id: string, shopId: string) {
    const budget = await this.categoryBudgetsRepository.findOne({ where: { id, shopId } });
    if (!budget) throw new NotFoundException('Budget de categorie introuvable');
    await this.categoryBudgetsRepository.remove(budget);
    return { message: 'Budget de categorie supprime' };
  }
}