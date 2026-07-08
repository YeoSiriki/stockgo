import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('shops')
export class Shop {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  name!: string;

  @Column({ name: 'business_type' })
  businessType!: string;

  @Column({ default: 'FCFA' })
  currency!: string;

  @Column({
    name: 'owner_phone',
    type: 'varchar',
    unique: true,
    nullable: true,
  })
  ownerPhone!: string | null;

  @Column({ type: 'varchar', unique: true, nullable: true })
  username!: string | null;

  @Column({ name: 'password_hash', type: 'varchar', nullable: true })
  passwordHash!: string | null;

  @Column({ name: 'owner_name', type: 'varchar', nullable: true })
  ownerName!: string | null;

  @Column({ type: 'varchar', nullable: true })
  email!: string | null;

  @Column({ name: 'birth_date', type: 'date', nullable: true })
  birthDate!: string | null;

  @Column({ name: 'birth_country', type: 'varchar', nullable: true })
  birthCountry!: string | null;

  @Column({ name: 'cni_number', type: 'varchar', nullable: true })
  cniNumber!: string | null;

  @Column({ name: 'photo_url', type: 'text', nullable: true })
  photoUrl!: string | null;

  @Column({ name: 'monthly_budget', type: 'decimal', precision: 12, scale: 2, nullable: true })
  monthlyBudget!: number | null;

  @Column({ type: 'varchar', nullable: true })
  address!: string | null;

  @Column({ type: 'varchar', nullable: true })
  ifu!: string | null;

  @Column({ name: 'logo_url', type: 'text', nullable: true })
  logoUrl!: string | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;
}