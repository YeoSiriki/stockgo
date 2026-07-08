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

@Entity('delivery_notes')
export class DeliveryNote {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ManyToOne(() => Shop, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'shop_id' })
  shop!: Shop;

  @Column({ name: 'shop_id' })
  shopId!: string;

  @Column()
  number!: string;

  @Column({ name: 'delivery_date', type: 'date' })
  deliveryDate!: string;

  @Column({ name: 'buyer_name' })
  buyerName!: string;

  @Column({ name: 'buyer_address', type: 'varchar', nullable: true })
  buyerAddress!: string | null;

  @Column({ name: 'buyer_phone', type: 'varchar', nullable: true })
  buyerPhone!: string | null;

  @Column({ name: 'order_reference', type: 'varchar', nullable: true })
  orderReference!: string | null;

  @Column({ name: 'total_amount', type: 'decimal', precision: 12, scale: 2 })
  totalAmount!: number;

  @Column({ name: 'created_by_name' })
  createdByName!: string;

  @OneToMany(() => DeliveryNoteLine, (line) => line.deliveryNote, { cascade: true })
  lines!: DeliveryNoteLine[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;
}

@Entity('delivery_note_lines')
export class DeliveryNoteLine {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ManyToOne(() => DeliveryNote, (note) => note.lines, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'delivery_note_id' })
  deliveryNote!: DeliveryNote;

  @Column({ name: 'delivery_note_id' })
  deliveryNoteId!: string;

  @Column({ name: 'product_id' })
  productId!: string;

  @Column({ name: 'product_name' })
  productName!: string;

  @Column({ type: 'varchar', nullable: true })
  unit!: string | null;

  @Column({ name: 'quantity_delivered', type: 'int' })
  quantityDelivered!: number;

  @Column({ name: 'unit_price', type: 'decimal', precision: 12, scale: 2 })
  unitPrice!: number;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  amount!: number;
}