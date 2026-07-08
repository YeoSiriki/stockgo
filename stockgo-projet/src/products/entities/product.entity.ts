import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Shop } from '../../shops/entities/shop.entity';

@Entity('products')
export class Product {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ManyToOne(() => Shop, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'shop_id' })
  shop!: Shop;

  @Column({ name: 'shop_id' })
  shopId!: string;

  @Column()
  name!: string;

  @Column({ nullable: true })
  category!: string;

  @Column({ name: 'sale_price', type: 'decimal', precision: 12, scale: 2 })
  salePrice!: number;

  @Column({
    name: 'purchase_price',
    type: 'decimal',
    precision: 12,
    scale: 2,
    nullable: true,
  })
  purchasePrice!: number;

  @Column({ name: 'stock_quantity', type: 'int', default: 0 })
  stockQuantity!: number;

  @Column({ name: 'alert_threshold', type: 'int', default: 5 })
  alertThreshold!: number;

  @Column({ default: true })
  active!: boolean;

  @Column({ name: 'photo_url', type: 'text', nullable: true })
  photoUrl!: string | null;

  @Column({ type: 'varchar', nullable: true })
  location!: string | null;

  @Column({ type: 'varchar', nullable: true })
  unit!: string | null;

  @Column({ type: 'varchar', nullable: true })
  reference!: string | null;

  @Column({ name: 'max_stock', type: 'int', nullable: true })
  maxStock!: number | null;

  @Column({ type: 'varchar', nullable: true })
  barcode!: string | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;
}