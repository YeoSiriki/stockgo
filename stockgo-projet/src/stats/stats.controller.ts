import { Controller, Get, Query, Req, UseGuards } from '@nestjs/common';
import { StatsService } from './stats.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('owner')
@Controller('stats')
export class StatsController {
  constructor(private readonly statsService: StatsService) {}

  @Get('revenue')
  revenue(
    @Req() req: any,
    @Query('period') period?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    return this.statsService.getRevenue(req.user.shopId, { period, from, to });
  }

  @Get('top-products')
  topProducts(@Req() req: any, @Query('limit') limit?: string) {
    return this.statsService.getTopProducts(
      req.user.shopId,
      limit ? parseInt(limit, 10) : 5,
    );
  }

  @Get('top-sellers')
  topSellers(@Req() req: any, @Query('limit') limit?: string) {
    return this.statsService.getTopSellers(
      req.user.shopId,
      limit ? parseInt(limit, 10) : 5,
    );
  }

  @Get('revenue-timeline')
  revenueTimeline(
    @Req() req: any,
    @Query('days') days?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    return this.statsService.getRevenueTimeline(req.user.shopId, {
      days: days ? parseInt(days, 10) : undefined,
      from,
      to,
    });
  }

  @Get('category-breakdown')
  categoryBreakdown(
    @Req() req: any,
    @Query('period') period?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    return this.statsService.getCategoryBreakdown(req.user.shopId, { period, from, to });
  }

  @Get('sales-count-timeline')
  salesCountTimeline(
    @Req() req: any,
    @Query('days') days?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    return this.statsService.getSalesCountTimeline(req.user.shopId, {
      days: days ? parseInt(days, 10) : undefined,
      from,
      to,
    });
  }

  @Roles()
  @Get('my-revenue')
  myRevenue(@Req() req: any, @Query('period') period?: string) {
    return this.statsService.getMyRevenue(req.user.shopId, req.user.sub, period);
  }

  @Roles()
  @Get('my-top-products')
  myTopProducts(@Req() req: any, @Query('limit') limit?: string) {
    return this.statsService.getMyTopProducts(
      req.user.shopId,
      req.user.sub,
      limit ? parseInt(limit, 10) : 5,
    );
  }

  @Get('global-report')
  globalReport(
    @Req() req: any,
    @Query('period') period?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    return this.statsService.getGlobalReport(req.user.shopId, { period, from, to });
  }
}