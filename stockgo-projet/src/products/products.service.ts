import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Product } from './entities/product.entity';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';

@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(Product)
    private readonly productsRepository: Repository<Product>,
  ) {}

  private async assertBarcodeAvailable(
    shopId: string,
    barcode: string,
    excludeProductId?: string,
  ) {
    const existing = await this.productsRepository.findOne({
      where: { shopId, barcode },
    });
    if (existing && existing.id !== excludeProductId) {
      throw new BadRequestException(
        `Ce code-barres est deja utilise par "${existing.name}"`,
      );
    }
  }

  async create(shopId: string, dto: CreateProductDto) {
    if (dto.barcode) {
      await this.assertBarcodeAvailable(shopId, dto.barcode);
    }

    const product = this.productsRepository.create({
      shopId,
      name: dto.name,
      category: dto.category,
      salePrice: dto.salePrice,
      purchasePrice: dto.purchasePrice,
      stockQuantity: dto.stockQuantity ?? 0,
      alertThreshold: dto.alertThreshold ?? 5,
      photoUrl: dto.photoUrl ?? null,
      location: dto.location ?? null,
      unit: dto.unit ?? null,
      reference: dto.reference ?? null,
      maxStock: dto.maxStock ?? null,
      barcode: dto.barcode ?? null,
    });
    return this.productsRepository.save(product);
  }

  findAllByShop(shopId: string) {
    return this.productsRepository.find({
      where: { shopId, active: true },
      order: { name: 'ASC' },
    });
  }

  async findOne(id: string, shopId: string) {
    const product = await this.productsRepository.findOne({
      where: { id, shopId },
    });
    if (!product) {
      throw new NotFoundException(`Produit ${id} introuvable`);
    }
    return product;
  }

  async update(id: string, shopId: string, dto: UpdateProductDto) {
    const product = await this.findOne(id, shopId);
    if (dto.barcode) {
      await this.assertBarcodeAvailable(shopId, dto.barcode, id);
    }
    Object.assign(product, dto);
    return this.productsRepository.save(product);
  }

  async remove(id: string, shopId: string) {
    const product = await this.findOne(id, shopId);
    product.active = false;
    await this.productsRepository.save(product);
    return { message: `"${product.name}" retire du catalogue` };
  }

  async findOneRaw(id: string) {
    const product = await this.productsRepository.findOne({ where: { id } });
    if (!product) {
      throw new NotFoundException(`Produit ${id} introuvable`);
    }
    return product;
  }
}