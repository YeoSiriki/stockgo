import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ExpensesService } from './expenses.service';
import { CreateExpenseDto } from './dto/create-expense.dto';
import { CreateRecurringExpenseDto } from './dto/create-recurring-expense.dto';
import { SetCategoryBudgetDto } from './dto/set-category-budget.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('owner')
@Controller('expenses')
export class ExpensesController {
  constructor(private readonly expensesService: ExpensesService) {}

  @Post()
  create(@Req() req: any, @Body() dto: CreateExpenseDto) {
    return this.expensesService.create(req.user.shopId, req.user.name, dto);
  }

  @Get()
  findAll(
    @Req() req: any,
    @Query('period') period?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('category') category?: string,
    @Query('paymentMethod') paymentMethod?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    return this.expensesService.findAllByShop(req.user.shopId, {
      period,
      from,
      to,
      category,
      paymentMethod,
      page: page ? parseInt(page, 10) : undefined,
      pageSize: pageSize ? parseInt(pageSize, 10) : undefined,
    });
  }

  @Get('summary')
  summary(
    @Req() req: any,
    @Query('period') period?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    return this.expensesService.getSummary(req.user.shopId, { period, from, to });
  }

  @Get('timeline')
  timeline(
    @Req() req: any,
    @Query('days') days?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    return this.expensesService.getExpensesTimeline(req.user.shopId, {
      days: days ? parseInt(days, 10) : undefined,
      from,
      to,
    });
  }

  @Get('budget')
  getBudget(@Req() req: any) {
    return this.expensesService.getBudgetStatus(req.user.shopId);
  }

  @Put('budget')
  setBudget(@Req() req: any, @Body() body: { monthlyBudget: number }) {
    return this.expensesService.setBudget(req.user.shopId, body.monthlyBudget);
  }

  @Post('recurring')
  createRecurring(@Req() req: any, @Body() dto: CreateRecurringExpenseDto) {
    return this.expensesService.createRecurring(req.user.shopId, dto);
  }

  @Get('recurring')
  findAllRecurring(@Req() req: any) {
    return this.expensesService.findAllRecurring(req.user.shopId);
  }

  @Patch('recurring/:id')
  updateRecurring(
    @Req() req: any,
    @Param('id') id: string,
    @Body() dto: CreateRecurringExpenseDto,
  ) {
    return this.expensesService.updateRecurring(id, req.user.shopId, dto);
  }

  @Put('recurring/:id/toggle')
  toggleRecurring(@Req() req: any, @Param('id') id: string) {
    return this.expensesService.toggleRecurring(id, req.user.shopId);
  }

  @Delete('recurring/:id')
  removeRecurring(@Req() req: any, @Param('id') id: string) {
    return this.expensesService.removeRecurring(id, req.user.shopId);
  }

  @Get('category-budgets')
  getCategoryBudgets(@Req() req: any) {
    return this.expensesService.getCategoryBudgets(req.user.shopId);
  }

  @Put('category-budgets')
  setCategoryBudget(@Req() req: any, @Body() dto: SetCategoryBudgetDto) {
    return this.expensesService.setCategoryBudget(req.user.shopId, dto);
  }

  @Delete('category-budgets/:id')
  removeCategoryBudget(@Req() req: any, @Param('id') id: string) {
    return this.expensesService.removeCategoryBudget(id, req.user.shopId);
  }

  @Delete(':id')
  remove(@Req() req: any, @Param('id') id: string) {
    return this.expensesService.remove(id, req.user.shopId);
  }
}