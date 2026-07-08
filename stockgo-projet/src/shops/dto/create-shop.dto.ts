import { IsString } from 'class-validator';

export class CreateShopDto {
  @IsString()
  name!: string;

  @IsString()
  businessType!: string;
}