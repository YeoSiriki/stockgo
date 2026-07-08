import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Min,
  ValidateNested,
} from 'class-validator';

export class DeliveryNoteLineDto {
  @IsUUID()
  productId!: string;

  @IsInt()
  @Min(1)
  quantityDelivered!: number;

  @IsNumber()
  @Min(0)
  unitPrice!: number;
}

export class CreateDeliveryNoteDto {
  @IsString()
  deliveryDate!: string;

  @IsString()
  buyerName!: string;

  @IsOptional()
  @IsString()
  buyerAddress?: string;

  @IsOptional()
  @IsString()
  buyerPhone?: string;

  @IsOptional()
  @IsString()
  orderReference?: string;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => DeliveryNoteLineDto)
  lines!: DeliveryNoteLineDto[];
}