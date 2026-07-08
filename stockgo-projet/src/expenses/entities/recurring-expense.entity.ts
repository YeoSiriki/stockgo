import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Shop } from '../../shops/entities/shop.entity';

@Entity('recurring_expenses')
export class RecurringExpense {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ManyToOne(() => Shop, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'shop_id' })
  shop!: Shop;

  @Column({ name: 'shop_id' })
  shopId!: string;

  @Column()
  category!: string;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  amount!: number;

  @Column({ type: 'varchar', nullable: true })
  description!: string | null;

  @Column({ name: 'payment_method', type: 'varchar', default: 'Especes' })
  paymentMethod!: string;

  @Column({ name: 'supplier_id', type: 'uuid', nullable: true })
  supplierId!: string | null;

  @Column({ name: 'supplier_name', type: 'varchar', nullable: true })
  supplierName!: string | null;

  @Column({ name: 'day_of_month', type: 'int' })
  dayOfMonth!: number;

  @Column({ default: true })
  active!: boolean;

  @Column({ name: 'last_generated_period', type: 'varchar', nullable: true })
  lastGeneratedPeriod!: string | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;
}