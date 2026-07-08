import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Supplier } from './entities/supplier.entity';
import { CreateSupplierDto } from './dto/create-supplier.dto';
import { UpdateSupplierDto } from './dto/update-supplier.dto';

@Injectable()
export class SuppliersService {
  constructor(
    @InjectRepository(Supplier)
    private readonly suppliersRepository: Repository<Supplier>,
  ) {}

  create(shopId: string, dto: CreateSupplierDto) {
    const supplier = this.suppliersRepository.create({
      shopId,
      name: dto.name,
      phone: dto.phone ?? null,
      address: dto.address ?? null,
    });
    return this.suppliersRepository.save(supplier);
  }

  findAllByShop(shopId: string) {
    return this.suppliersRepository.find({
      where: { shopId, active: true },
      order: { name: 'ASC' },
    });
  }

  async findOne(id: string, shopId: string) {
    const supplier = await this.suppliersRepository.findOne({
      where: { id, shopId },
    });
    if (!supplier) {
      throw new NotFoundException('Fournisseur introuvable');
    }
    return supplier;
  }

  async update(id: string, shopId: string, dto: UpdateSupplierDto) {
    const supplier = await this.findOne(id, shopId);
    Object.assign(supplier, dto);
    return this.suppliersRepository.save(supplier);
  }

  async remove(id: string, shopId: string) {
    const supplier = await this.findOne(id, shopId);
    supplier.active = false;
    await this.suppliersRepository.save(supplier);
    return { message: `"${supplier.name}" retire de la liste des fournisseurs` };
  }
}