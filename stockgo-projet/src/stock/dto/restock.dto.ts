import { IsNumber, IsOptional, IsString, IsUUID, Min } from 'class-validator';

export class RestockDto {
  @IsUUID()
  productId!: string;

  @IsNumber()
  @Min(1)
  quantity!: number;

  @IsOptional()
  @IsString()
  supplier?: string;
}