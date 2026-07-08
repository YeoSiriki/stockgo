import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Shop } from './entities/shop.entity';
import { CreateShopDto } from './dto/create-shop.dto';

@Injectable()
export class ShopsService {
  constructor(
    @InjectRepository(Shop)
    private readonly shopsRepository: Repository<Shop>,
  ) {}

  create(dto: CreateShopDto) {
    const shop = this.shopsRepository.create({
      name: dto.name,
      businessType: dto.businessType,
    });
    return this.shopsRepository.save(shop);
  }

  findAll() {
    return this.shopsRepository.find();
  }

  async findOne(id: string) {
    const shop = await this.shopsRepository.findOne({ where: { id } });
    if (!shop) {
      throw new NotFoundException(`Boutique ${id} introuvable`);
    }
    return shop;
  }
}