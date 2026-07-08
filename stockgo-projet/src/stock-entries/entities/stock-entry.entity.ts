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

@Entity('stock_entries')
export class StockEntry {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ManyToOne(() => Shop, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'shop_id' })
  shop!: Shop;

  @Column({ name: 'shop_id' })
  shopId!: string;

  @Column()
  number!: string;

  @Column({ name: 'entry_date', type: 'date' })
  entryDate!: string;

  @Column({ name: 'reception_note_id', type: 'uuid', nullable: true })
  receptionNoteId!: string | null;

  @Column({ name: 'reception_note_number', type: 'varchar', nullable: true })
  receptionNoteNumber!: string | null;

  @Column({ name: 'supplier_id', type: 'uuid', nullable: true })
  supplierId!: string | null;

  @Column({ name: 'supplier_name', type: 'varchar', nullable: true })
  supplierName!: string | null;

  @Column({ name: 'warehouse_name', type: 'varchar', nullable: true })
  warehouseName!: string | null;

  @Column({ name: 'responsible_name', type: 'varchar', nullable: true })
  responsibleName!: string | null;

  @Column({ name: 'created_by_name' })
  createdByName!: string;

  @OneToMany(() => StockEntryLine, (line) => line.stockEntry, { cascade: true })
  lines!: StockEntryLine[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;
}

@Entity('stock_entry_lines')
export class StockEntryLine {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ManyToOne(() => StockEntry, (entry) => entry.lines, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'stock_entry_id' })
  stockEntry!: StockEntry;

  @Column({ name: 'stock_entry_id' })
  stockEntryId!: string;

  @Column({ name: 'product_id' })
  productId!: string;

  @Column({ name: 'product_name' })
  productName!: string;

  @Column({ type: 'varchar', nullable: true })
  unit!: string | null;

  @Column({ type: 'int' })
  quantity!: number;

  @Column({ type: 'varchar', nullable: true })
  observation!: string | null;
}