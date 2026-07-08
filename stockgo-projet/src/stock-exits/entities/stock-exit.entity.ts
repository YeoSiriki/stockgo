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

@Entity('stock_exits')
export class StockExit {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ManyToOne(() => Shop, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'shop_id' })
  shop!: Shop;

  @Column({ name: 'shop_id' })
  shopId!: string;

  @Column()
  number!: string;

  @Column({ name: 'exit_date', type: 'date' })
  exitDate!: string;

  @Column()
  motif!: string;

  @Column({ type: 'varchar', nullable: true })
  destination!: string | null;

  @Column({ name: 'requester_name', type: 'varchar', nullable: true })
  requesterName!: string | null;

  @Column({ name: 'warehouse_name', type: 'varchar', nullable: true })
  warehouseName!: string | null;

  @Column({ name: 'created_by_name' })
  createdByName!: string;

  @OneToMany(() => StockExitLine, (line) => line.stockExit, { cascade: true })
  lines!: StockExitLine[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;
}

@Entity('stock_exit_lines')
export class StockExitLine {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ManyToOne(() => StockExit, (exit) => exit.lines, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'stock_exit_id' })
  stockExit!: StockExit;

  @Column({ name: 'stock_exit_id' })
  stockExitId!: string;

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