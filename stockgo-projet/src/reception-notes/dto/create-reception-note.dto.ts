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

export class ReceptionNoteLineDto {
  @IsUUID()
  productId!: string;

  @IsInt()
  @Min(0)
  quantityReceived!: number;

  @IsNumber()
  @Min(0)
  unitPrice!: number;
}

export class CreateReceptionNoteDto {
  @IsString()
  receptionDate!: string;

  @IsOptional()
  @IsUUID()
  supplierId?: string;

  @IsOptional()
  @IsString()
  orderReference?: string;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => ReceptionNoteLineDto)
  lines!: ReceptionNoteLineDto[];
}