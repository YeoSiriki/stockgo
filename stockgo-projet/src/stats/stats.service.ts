import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Sale, SaleLine } from '../sales/entities/sale.entity';
import { Product } from '../products/entities/product.entity';
import { Expense } from '../expenses/entities/expense.entity';

interface TimelineOptions {
  days?: number;
  from?: string;
  to?: string;
}

interface PeriodOptions {
  period?: string;
  from?: string;
  to?: string;
}

@Injectable()
export class StatsService {
  constructor(
    @InjectRepository(Sale)
    private readonly salesRepository: Repository<Sale>,
    @InjectRepository(SaleLine)
    private readonly saleLinesRepository: Repository<SaleLine>,
    @InjectRepository(Product)
    private readonly productsRepository: Repository<Product>,
    @InjectRepository(Expense)
    private readonly expensesRepository: Repository<Expense>,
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

  private countDays(from: Date, to: Date): number {
    const fromMidnight = new Date(from.getFullYear(), from.getMonth(), from.getDate());
    const toMidnight = new Date(to.getFullYear(), to.getMonth(), to.getDate());
    return Math.round((toMidnight.getTime() - fromMidnight.getTime()) / 86400000) + 1;
  }

  private async sumRevenueInRange(shopId: string, from: Date, to?: Date) {
    const qb = this.salesRepository
      .createQueryBuilder('sale')
      .where('sale.shop_id = :shopId', { shopId })
      .andWhere('sale.created_at >= :from', { from });

    if (to) {
      qb.andWhere('sale.created_at < :to', { to });
    }

    const raw = await qb
      .select('COALESCE(SUM(sale.total_amount), 0)', 'total_revenue')
      .addSelect('COUNT(*)', 'sales_count')
      .getRawOne();

    return {
      totalRevenue: Number(raw.total_revenue),
      salesCount: Number(raw.sales_count),
    };
  }

  async getRevenue(shopId: string, options: PeriodOptions) {
    const range = this.resolvePeriod(options);

    const qb = this.salesRepository
      .createQueryBuilder('sale')
      .where('sale.shop_id = :shopId', { shopId });

    if (range) {
      qb.andWhere('sale.created_at >= :from', { from: range.from });
      if (range.to) {
        qb.andWhere('sale.created_at <= :to', { to: range.to });
      }
    }

    const raw = await qb
      .select('COALESCE(SUM(sale.total_amount), 0)', 'total_revenue')
      .addSelect('COUNT(*)', 'sales_count')
      .getRawOne();

    const result: {
      period: string;
      totalRevenue: number;
      salesCount: number;
      previousRevenue?: number;
      previousSalesCount?: number;
      revenueChangePercent?: number;
      salesCountChangePercent?: number;
    } = {
      period: options.period ?? (options.from ? 'custom' : 'all'),
      totalRevenue: Number(raw.total_revenue),
      salesCount: Number(raw.sales_count),
    };

    const previousRange = this.resolvePreviousPeriod(options);
    if (previousRange) {
      const previous = await this.sumRevenueInRange(
        shopId,
        previousRange.from,
        previousRange.to,
      );
      result.previousRevenue = previous.totalRevenue;
      result.previousSalesCount = previous.salesCount;
      result.revenueChangePercent = this.percentChange(
        previous.totalRevenue,
        result.totalRevenue,
      );
      result.salesCountChangePercent = this.percentChange(
        previous.salesCount,
        result.salesCount,
      );
    }

    return result;
  }

  async getTopProducts(shopId: string, limit = 5) {
    const raw = await this.saleLinesRepository
      .createQueryBuilder('line')
      .innerJoin('line.sale', 'sale')
      .innerJoin('line.product', 'product')
      .where('sale.shop_id = :shopId', { shopId })
      .select('product.id', 'product_id')
      .addSelect('product.name', 'name')
      .addSelect('SUM(line.quantity)', 'total_quantity')
      .addSelect('SUM(line.quantity * line.unit_sale_price)', 'total_revenue')
      .groupBy('product.id')
      .addGroupBy('product.name')
      .orderBy('total_quantity', 'DESC')
      .limit(limit)
      .getRawMany();

    return raw.map((row) => ({
      productId: row.product_id,
      name: row.name,
      totalQuantitySold: Number(row.total_quantity),
      totalRevenue: Number(row.total_revenue),
    }));
  }

  async getTopSellers(shopId: string, limit = 5) {
    const raw = await this.salesRepository
      .createQueryBuilder('sale')
      .where('sale.shop_id = :shopId', { shopId })
      .select('sale.seller_id', 'seller_id')
      .addSelect('sale.seller_name', 'seller_name')
      .addSelect('sale.seller_role', 'seller_role')
      .addSelect('COUNT(*)', 'sales_count')
      .addSelect('SUM(sale.total_amount)', 'total_revenue')
      .groupBy('sale.seller_id')
      .addGroupBy('sale.seller_name')
      .addGroupBy('sale.seller_role')
      .orderBy('total_revenue', 'DESC')
      .limit(limit)
      .getRawMany();

    return raw.map((row) => ({
      sellerId: row.seller_id,
      sellerName: row.seller_name,
      sellerRole: row.seller_role,
      salesCount: Number(row.sales_count),
      totalRevenue: Number(row.total_revenue),
    }));
  }

  private resolveRange(options: TimelineOptions): { from: Date; to: Date } {
    if (options.from && options.to) {
      const from = new Date(options.from);
      const to = new Date(options.to);
      from.setHours(0, 0, 0, 0);
      to.setHours(23, 59, 59, 999);
      return { from, to };
    }

    const days = options.days ?? 14;
    const to = new Date();
    to.setHours(23, 59, 59, 999);
    const from = new Date();
    from.setDate(from.getDate() - (days - 1));
    from.setHours(0, 0, 0, 0);
    return { from, to };
  }

  async getRevenueTimeline(shopId: string, options: TimelineOptions = {}) {
    const { from, to } = this.resolveRange(options);

    const raw = await this.salesRepository
      .createQueryBuilder('sale')
      .where('sale.shop_id = :shopId', { shopId })
      .andWhere('sale.created_at >= :from', { from })
      .andWhere('sale.created_at <= :to', { to })
      .select("TO_CHAR(sale.created_at, 'YYYY-MM-DD')", 'day')
      .addSelect('SUM(sale.total_amount)', 'revenue')
      .groupBy('day')
      .orderBy('day', 'ASC')
      .getRawMany();

    const byDay = new Map(raw.map((r) => [r.day, Number(r.revenue)]));
    const dayCount = this.countDays(from, to);
    const timeline: { date: string; revenue: number }[] = [];
    for (let i = 0; i < dayCount; i++) {
      const d = new Date(from);
      d.setDate(from.getDate() + i);
      const key = d.toISOString().slice(0, 10);
      timeline.push({ date: key, revenue: byDay.get(key) ?? 0 });
    }

    return timeline;
  }

  async getSalesCountTimeline(shopId: string, options: TimelineOptions = {}) {
    const { from, to } = this.resolveRange({ days: options.days ?? 7, ...options });

    const raw = await this.salesRepository
      .createQueryBuilder('sale')
      .where('sale.shop_id = :shopId', { shopId })
      .andWhere('sale.created_at >= :from', { from })
      .andWhere('sale.created_at <= :to', { to })
      .select("TO_CHAR(sale.created_at, 'YYYY-MM-DD')", 'day')
      .addSelect('COUNT(*)', 'count')
      .groupBy('day')
      .orderBy('day', 'ASC')
      .getRawMany();

    const byDay = new Map(raw.map((r) => [r.day, Number(r.count)]));
    const dayCount = this.countDays(from, to);
    const timeline: { date: string; count: number }[] = [];
    for (let i = 0; i < dayCount; i++) {
      const d = new Date(from);
      d.setDate(from.getDate() + i);
      const key = d.toISOString().slice(0, 10);
      timeline.push({ date: key, count: byDay.get(key) ?? 0 });
    }

    return timeline;
  }

  async getMyRevenue(shopId: string, sellerId: string, period?: string) {
    const range = this.resolvePeriod({ period });

    const qb = this.salesRepository
      .createQueryBuilder('sale')
      .where('sale.shop_id = :shopId', { shopId })
      .andWhere('sale.seller_id = :sellerId', { sellerId });

    if (range) {
      qb.andWhere('sale.created_at >= :from', { from: range.from });
    }

    const raw = await qb
      .select('COALESCE(SUM(sale.total_amount), 0)', 'total_revenue')
      .addSelect('COUNT(*)', 'sales_count')
      .getRawOne();

    return {
      period: period ?? 'all',
      totalRevenue: Number(raw.total_revenue),
      salesCount: Number(raw.sales_count),
    };
  }

  async getMyTopProducts(shopId: string, sellerId: string, limit = 5) {
    const raw = await this.saleLinesRepository
      .createQueryBuilder('line')
      .innerJoin('line.sale', 'sale')
      .innerJoin('line.product', 'product')
      .where('sale.shop_id = :shopId', { shopId })
      .andWhere('sale.seller_id = :sellerId', { sellerId })
      .select('product.id', 'product_id')
      .addSelect('product.name', 'name')
      .addSelect('SUM(line.quantity)', 'total_quantity')
      .addSelect('SUM(line.quantity * line.unit_sale_price)', 'total_revenue')
      .groupBy('product.id')
      .addGroupBy('product.name')
      .orderBy('total_quantity', 'DESC')
      .limit(limit)
      .getRawMany();

    return raw.map((row) => ({
      productId: row.product_id,
      name: row.name,
      totalQuantitySold: Number(row.total_quantity),
      totalRevenue: Number(row.total_revenue),
    }));
  }

  async getCategoryBreakdown(shopId: string, options: PeriodOptions = {}) {
    const range = this.resolvePeriod(options);

    const qb = this.saleLinesRepository
      .createQueryBuilder('line')
      .innerJoin('line.sale', 'sale')
      .innerJoin('line.product', 'product')
      .where('sale.shop_id = :shopId', { shopId });

    if (range) {
      qb.andWhere('sale.created_at >= :from', { from: range.from });
      if (range.to) {
        qb.andWhere('sale.created_at <= :to', { to: range.to });
      }
    }

    const raw = await qb
      .select("COALESCE(product.category, 'Autres')", 'category')
      .addSelect('SUM(line.quantity * line.unit_sale_price)', 'revenue')
      .groupBy('category')
      .orderBy('revenue', 'DESC')
      .getRawMany();

    const total = raw.reduce((sum, r) => sum + Number(r.revenue), 0) || 1;

    return raw.map((row) => ({
      category: row.category,
      revenue: Number(row.revenue),
      percentage: Math.round((Number(row.revenue) / total) * 100),
    }));
  }

  private async computeFinancials(shopId: string, range: { from: Date; to?: Date } | null) {
    const salesQb = this.saleLinesRepository
      .createQueryBuilder('line')
      .innerJoin('line.sale', 'sale')
      .innerJoin('line.product', 'product')
      .where('sale.shop_id = :shopId', { shopId });
    if (range) {
      salesQb.andWhere('sale.created_at >= :from', { from: range.from });
      if (range.to) salesQb.andWhere('sale.created_at <= :to', { to: range.to });
    }

    const salesRaw = await salesQb
      .select('COALESCE(SUM(line.quantity * line.unit_sale_price), 0)', 'revenue')
      .addSelect(
        'COALESCE(SUM(line.quantity * COALESCE(product.purchase_price, 0)), 0)',
        'cogs',
      )
      .getRawOne();

    const expensesQb = this.expensesRepository
      .createQueryBuilder('expense')
      .where('expense.shop_id = :shopId', { shopId });
    if (range) {
      expensesQb.andWhere('expense.expense_date >= :from', {
        from: range.from.toISOString().slice(0, 10),
      });
      if (range.to) {
        expensesQb.andWhere('expense.expense_date <= :to', {
          to: range.to.toISOString().slice(0, 10),
        });
      }
    }
    const expensesRaw = await expensesQb
      .select('COALESCE(SUM(expense.amount), 0)', 'total')
      .getRawOne();

    const revenue = Number(salesRaw.revenue);
    const cogs = Number(salesRaw.cogs);
    const expenses = Number(expensesRaw.total);
    const grossMargin = revenue - cogs;
    const netProfit = grossMargin - expenses;

    return { revenue, cogs, expenses, grossMargin, netProfit };
  }

  async getGlobalReport(shopId: string, options: PeriodOptions = {}) {
    const range = this.resolvePeriod(options);
    const current = await this.computeFinancials(shopId, range);

    const result: {
      period: string;
      revenue: number;
      cogs: number;
      grossMargin: number;
      expenses: number;
      netProfit: number;
      previous?: {
        revenue: number;
        netProfit: number;
        revenueChangePercent: number;
        netProfitChangePercent: number;
      };
      topProducts: { name: string; totalQuantitySold: number; totalRevenue: number }[];
      topExpenseCategories: { category: string; amount: number }[];
    } = {
      period: options.period ?? (options.from ? 'custom' : 'all'),
      ...current,
      topProducts: [],
      topExpenseCategories: [],
    };

    const previousRange = this.resolvePreviousPeriod(options);
    if (previousRange) {
      const previous = await this.computeFinancials(shopId, previousRange);
      result.previous = {
        revenue: previous.revenue,
        netProfit: previous.netProfit,
        revenueChangePercent: this.percentChange(previous.revenue, current.revenue),
        netProfitChangePercent: this.percentChange(previous.netProfit, current.netProfit),
      };
    }

    result.topProducts = await this.getTopProducts(shopId, 5);

    const expByCategoryQb = this.expensesRepository
      .createQueryBuilder('expense')
      .where('expense.shop_id = :shopId', { shopId });
    if (range) {
      expByCategoryQb.andWhere('expense.expense_date >= :from', {
        from: range.from.toISOString().slice(0, 10),
      });
      if (range.to) {
        expByCategoryQb.andWhere('expense.expense_date <= :to', {
          to: range.to.toISOString().slice(0, 10),
        });
      }
    }
    const expByCategory = await expByCategoryQb
      .select('expense.category', 'category')
      .addSelect('SUM(expense.amount)', 'amount')
      .groupBy('expense.category')
      .orderBy('amount', 'DESC')
      .limit(5)
      .getRawMany();
    result.topExpenseCategories = expByCategory.map((r) => ({
      category: r.category,
      amount: Number(r.amount),
    }));

    return result;
  }
}