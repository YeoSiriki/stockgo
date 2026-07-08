import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Product } from '../../products/entities/product.entity';

export enum StockMovementType {
  IN = 'in',
  OUT = 'out',
  LOSS = 'loss',
  EXIT_VOUCHER = 'exit_voucher',
  DELIVERY = 'delivery',
}

@Entity('stock_movements')
export class StockMovement {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ManyToOne(() => Product, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'product_id' })
  product!: Product;

  @Column({ name: 'product_id' })
  productId!: string;

  @Column({ type: 'enum', enum: StockMovementType })
  type!: StockMovementType;

  @Column({ type: 'int' })
  quantity!: number;

  @Column({ nullable: true })
  reference!: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;
}