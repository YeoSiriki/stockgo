import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { DeliveryNote, DeliveryNoteLine } from './entities/delivery-note.entity';
import { Product } from '../products/entities/product.entity';
import {
  StockMovement,
  StockMovementType,
} from '../stock/entities/stock-movement.entity';
import { CreateDeliveryNoteDto } from './dto/create-delivery-note.dto';
import { formatAmountInWords } from '../common/number-to-words';

@Injectable()
export class DeliveryNotesService {
  constructor(
    @InjectRepository(DeliveryNote)
    private readonly deliveryNotesRepository: Repository<DeliveryNote>,
    private readonly dataSource: DataSource,
  ) {}

  private async generateNumber(shopId: string) {
    const count = await this.deliveryNotesRepository.count({ where: { shopId } });
    return `BL-${String(count + 1).padStart(5, '0')}`;
  }

  async create(shopId: string, createdByName: string, dto: CreateDeliveryNoteDto) {
    return this.dataSource.transaction(async (manager) => {
      const productRepo = manager.getRepository(Product);
      const movementRepo = manager.getRepository(StockMovement);

      const number = await this.generateNumber(shopId);
      const lines: DeliveryNoteLine[] = [];
      let totalAmount = 0;

      for (const line of dto.lines) {
        const product = await productRepo.findOne({ where: { id: line.productId } });
        if (!product || product.shopId !== shopId) {
          throw new NotFoundException(`Produit ${line.productId} introuvable`);
        }
        if (product.stockQuantity < line.quantityDelivered) {
          throw new BadRequestException(
            `Stock insuffisant pour "${product.name}" ` +
              `(disponible: ${product.stockQuantity}, demande: ${line.quantityDelivered})`,
          );
        }

        product.stockQuantity -= line.quantityDelivered;
        await productRepo.save(product);

        await movementRepo.save(
          movementRepo.create({
            productId: product.id,
            type: StockMovementType.DELIVERY,
            quantity: line.quantityDelivered,
            reference: number,
          }),
        );

        const amount = line.quantityDelivered * line.unitPrice;
        totalAmount += amount;

        lines.push(
          manager.create(DeliveryNoteLine, {
            productId: product.id,
            productName: product.name,
            unit: product.unit,
            quantityDelivered: line.quantityDelivered,
            unitPrice: line.unitPrice,
            amount,
          }),
        );
      }

      const deliveryNote = manager.create(DeliveryNote, {
        shopId,
        number,
        deliveryDate: dto.deliveryDate,
        buyerName: dto.buyerName,
        buyerAddress: dto.buyerAddress ?? null,
        buyerPhone: dto.buyerPhone ?? null,
        orderReference: dto.orderReference ?? null,
        totalAmount,
        createdByName,
        lines,
      });

      const saved = await manager.save(deliveryNote);
      return { ...saved, totalAmountInWords: formatAmountInWords(saved.totalAmount) };
    });
  }

  findAllByShop(shopId: string) {
    return this.deliveryNotesRepository.find({
      where: { shopId },
      relations: ['lines'],
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: string, shopId: string) {
    const note = await this.deliveryNotesRepository.findOne({
      where: { id, shopId },
      relations: ['lines'],
    });
    if (!note) throw new NotFoundException('Bon de livraison introuvable');
    return { ...note, totalAmountInWords: formatAmountInWords(note.totalAmount) };
  }

  async update(id: string, shopId: string, dto: CreateDeliveryNoteDto) {
    return this.dataSource.transaction(async (manager) => {
      const noteRepo = manager.getRepository(DeliveryNote);
      const lineRepo = manager.getRepository(DeliveryNoteLine);
      const productRepo = manager.getRepository(Product);
      const movementRepo = manager.getRepository(StockMovement);

      const note = await noteRepo.findOne({ where: { id, shopId }, relations: ['lines'] });
      if (!note) throw new NotFoundException('Bon de livraison introuvable');

      for (const oldLine of note.lines) {
        const product = await productRepo.findOne({ where: { id: oldLine.productId } });
        if (product) {
          product.stockQuantity += oldLine.quantityDelivered;
          await productRepo.save(product);
        }
      }
      await movementRepo.delete({ reference: note.number });
      await lineRepo.delete({ deliveryNoteId: id });

      let totalAmount = 0;
      const newLines: DeliveryNoteLine[] = [];
      for (const line of dto.lines) {
        const product = await productRepo.findOne({ where: { id: line.productId } });
        if (!product || product.shopId !== shopId) {
          throw new NotFoundException(`Produit ${line.productId} introuvable`);
        }
        if (product.stockQuantity < line.quantityDelivered) {
          throw new BadRequestException(
            `Stock insuffisant pour "${product.name}" ` +
              `(disponible: ${product.stockQuantity}, demande: ${line.quantityDelivered})`,
          );
        }

        product.stockQuantity -= line.quantityDelivered;
        await productRepo.save(product);

        await movementRepo.save(
          movementRepo.create({
            productId: product.id,
            type: StockMovementType.DELIVERY,
            quantity: line.quantityDelivered,
            reference: note.number,
          }),
        );

        const amount = line.quantityDelivered * line.unitPrice;
        totalAmount += amount;

        newLines.push(
          lineRepo.create({
            deliveryNoteId: id,
            productId: product.id,
            productName: product.name,
            unit: product.unit,
            quantityDelivered: line.quantityDelivered,
            unitPrice: line.unitPrice,
            amount,
          }),
        );
      }
      await lineRepo.save(newLines);

      await noteRepo.update(id, {
        deliveryDate: dto.deliveryDate,
        buyerName: dto.buyerName,
        buyerAddress: dto.buyerAddress ?? null,
        buyerPhone: dto.buyerPhone ?? null,
        orderReference: dto.orderReference ?? null,
        totalAmount,
      });

      const updated = await noteRepo.findOne({ where: { id, shopId }, relations: ['lines'] });
      return { ...updated, totalAmountInWords: formatAmountInWords(updated!.totalAmount) };
    });
  }

  async remove(id: string, shopId: string) {
    return this.dataSource.transaction(async (manager) => {
      const noteRepo = manager.getRepository(DeliveryNote);
      const productRepo = manager.getRepository(Product);
      const movementRepo = manager.getRepository(StockMovement);

      const note = await noteRepo.findOne({ where: { id, shopId }, relations: ['lines'] });
      if (!note) throw new NotFoundException('Bon de livraison introuvable');

      for (const line of note.lines) {
        const product = await productRepo.findOne({ where: { id: line.productId } });
        if (product) {
          product.stockQuantity += line.quantityDelivered;
          await productRepo.save(product);
        }
      }
      await movementRepo.delete({ reference: note.number });

      await noteRepo.remove(note);
      return { message: `Bon de livraison ${note.number} supprime` };
    });
  }
}