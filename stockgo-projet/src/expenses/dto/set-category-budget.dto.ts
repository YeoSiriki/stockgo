import { IsNumber, IsString, Min } from 'class-validator';

export class SetCategoryBudgetDto {
  @IsString()
  category!: string;

  @IsNumber()
  @Min(0)
  monthlyBudget!: number;
}