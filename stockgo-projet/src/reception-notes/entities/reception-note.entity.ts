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

@Entity('reception_notes')
export class ReceptionNote {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ManyToOne(() => Shop, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'shop_id' })
  shop!: Shop;

  @Column({ name: 'shop_id' })
  shopId!: string;

  @Column()
  number!: string;

  @Column({ name: 'reception_date', type: 'date' })
  receptionDate!: string;

  @Column({ name: 'supplier_id', type: 'uuid', nullable: true })
  supplierId!: string | null;

  @Column({ name: 'supplier_name', type: 'varchar', nullable: true })
  supplierName!: string | null;

  @Column({ name: 'supplier_address', type: 'varchar', nullable: true })
  supplierAddress!: string | null;

  @Column({ name: 'supplier_phone', type: 'varchar', nullable: true })
  supplierPhone!: string | null;

  @Column({ name: 'order_reference', type: 'varchar', nullable: true })
  orderReference!: string | null;

  @Column({ name: 'total_amount', type: 'decimal', precision: 12, scale: 2 })
  totalAmount!: number;

  @Column({ name: 'created_by_name' })
  createdByName!: string;

  @OneToMany(() => ReceptionNoteLine, (line) => line.receptionNote, { cascade: true })
  lines!: ReceptionNoteLine[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;
}

@Entity('reception_note_lines')
export class ReceptionNoteLine {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ManyToOne(() => ReceptionNote, (note) => note.lines, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'reception_note_id' })
  receptionNote!: ReceptionNote;

  @Column({ name: 'reception_note_id' })
  receptionNoteId!: string;

  @Column({ name: 'product_id' })
  productId!: string;

  @Column({ name: 'product_name' })
  productName!: string;

  @Column({ type: 'varchar', nullable: true })
  unit!: string | null;

  @Column({ name: 'quantity_received', type: 'int' })
  quantityReceived!: number;

  @Column({ name: 'unit_price', type: 'decimal', precision: 12, scale: 2 })
  unitPrice!: number;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  amount!: number;
}