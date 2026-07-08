import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Shop } from '../../shops/entities/shop.entity';
import { Product } from '../../products/entities/product.entity';

@Entity('sales')
export class Sale {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ManyToOne(() => Shop, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'shop_id' })
  shop!: Shop;

  @Column({ name: 'shop_id' })
  shopId!: string;

  @Column({ name: 'seller_id' })
  sellerId!: string;

  @Column({ name: 'seller_name' })
  sellerName!: string;

  @Column({ name: 'seller_role', type: 'enum', enum: ['owner', 'seller'] })
  sellerRole!: 'owner' | 'seller';

  @Column({ name: 'subtotal_amount', type: 'decimal', precision: 12, scale: 2 })
  subtotalAmount!: number;

  @Column({ name: 'discount_percent', type: 'decimal', precision: 5, scale: 2, default: 0 })
  discountPercent!: number;

  @Column({ name: 'total_amount', type: 'decimal', precision: 12, scale: 2 })
  totalAmount!: number;

  @Column({ name: 'amount_paid', type: 'decimal', precision: 12, scale: 2, nullable: true })
  amountPaid!: number | null;

  @Column({ name: 'change_amount', type: 'decimal', precision: 12, scale: 2, nullable: true })
  changeAmount!: number | null;

  @OneToMany(() => SaleLine, (line) => line.sale, { cascade: true })
  lines!: SaleLine[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;
}

@Entity('sale_lines')
export class SaleLine {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ManyToOne(() => Sale, (sale) => sale.lines, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'sale_id' })
  sale!: Sale;

  @Column({ name: 'sale_id' })
  saleId!: string;

  @ManyToOne(() => Product)
  @JoinColumn({ name: 'product_id' })
  product!: Product;

  @Column({ name: 'product_id' })
  productId!: string;

  @Column({ type: 'int' })
  quantity!: number;

  @Column({
    name: 'unit_sale_price',
    type: 'decimal',
    precision: 12,
    scale: 2,
  })
  unitSalePrice!: number;
}