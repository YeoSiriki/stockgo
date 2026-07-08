import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Shop } from '../../shops/entities/shop.entity';

@Entity('category_budgets')
export class CategoryBudget {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ManyToOne(() => Shop, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'shop_id' })
  shop!: Shop;

  @Column({ name: 'shop_id' })
  shopId!: string;

  @Column()
  category!: string;

  @Column({ name: 'monthly_budget', type: 'decimal', precision: 12, scale: 2 })
  monthlyBudget!: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;
}