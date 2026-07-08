import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Sale, SaleLine } from './entities/sale.entity';
import { CreateSaleDto } from './dto/create-sale.dto';
import { Product } from '../products/entities/product.entity';
import {
  StockMovement,
  StockMovementType,
} from '../stock/entities/stock-movement.entity';

interface SellerInfo {
  sellerId: string;
  sellerName: string;
  sellerRole: 'owner' | 'seller';
}

@Injectable()
export class SalesService {
  constructor(
    @InjectRepository(Sale)
    private readonly salesRepository: Repository<Sale>,
    private readonly dataSource: DataSource,
  ) {}

  async create(shopId: string, seller: SellerInfo, dto: CreateSaleDto) {
    return this.dataSource.transaction(async (manager) => {
      const productRepo = manager.getRepository(Product);

      let subtotalAmount = 0;
      const saleLines: SaleLine[] = [];

      for (const line of dto.lines) {
        const product = await productRepo.findOne({
          where: { id: line.productId },
        });
        if (!product) {
          throw new NotFoundException(
            `Produit ${line.productId} introuvable`,
          );
        }

        if (product.shopId !== shopId) {
          throw new ForbiddenException(
            `Le produit "${product.name}" n'appartient pas a votre boutique`,
          );
        }

        if (product.stockQuantity < line.quantity) {
          throw new BadRequestException(
            `Stock insuffisant pour "${product.name}" ` +
              `(disponible: ${product.stockQuantity}, demande: ${line.quantity})`,
          );
        }

        product.stockQuantity -= line.quantity;
        await productRepo.save(product);

        const saleLine = manager.create(SaleLine, {
          productId: product.id,
          quantity: line.quantity,
          unitSalePrice: product.salePrice,
        });
        saleLines.push(saleLine);
        subtotalAmount += Number(product.salePrice) * line.quantity;
      }

      const discountPercent = dto.discountPercent
        ? Math.min(100, Math.max(0, dto.discountPercent))
        : 0;

      const totalAmount = Math.round(subtotalAmount * (1 - discountPercent / 100));

      let amountPaid: number | null = null;
      let changeAmount: number | null = null;
      if (dto.amountPaid !== undefined) {
        if (dto.amountPaid < totalAmount) {
          throw new BadRequestException(
            `Montant paye insuffisant (total: ${totalAmount} FCFA, recu: ${dto.amountPaid} FCFA)`,
          );
        }
        amountPaid = dto.amountPaid;
        changeAmount = dto.amountPaid - totalAmount;
      }

      const sale = manager.create(Sale, {
        shopId,
        sellerId: seller.sellerId,
        sellerName: seller.sellerName,
        sellerRole: seller.sellerRole,
        subtotalAmount,
        discountPercent,
        totalAmount,
        amountPaid,
        changeAmount,
        lines: saleLines,
      });

      const savedSale = await manager.save(sale);

      const reference = `RV-${savedSale.id.replace(/-/g, '').slice(-8).toUpperCase()}`;
      const movementRepo = manager.getRepository(StockMovement);
      for (const line of saleLines) {
        await movementRepo.save(
          movementRepo.create({
            productId: line.productId,
            type: StockMovementType.OUT,
            quantity: line.quantity,
            reference,
          }),
        );
      }

      return savedSale;
    });
  }

  findAllByShop(shopId: string) {
    return this.salesRepository.find({
      where: { shopId },
      relations: ['lines', 'lines.product'],
      order: { createdAt: 'DESC' },
    });
  }
}