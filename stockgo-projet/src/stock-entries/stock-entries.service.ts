import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { StockEntry, StockEntryLine } from './entities/stock-entry.entity';
import { Supplier } from '../suppliers/entities/supplier.entity';
import { Product } from '../products/entities/product.entity';
import { ReceptionNote } from '../reception-notes/entities/reception-note.entity';
import {
  StockMovement,
  StockMovementType,
} from '../stock/entities/stock-movement.entity';
import { CreateStockEntryDto } from './dto/create-stock-entry.dto';

@Injectable()
export class StockEntriesService {
  constructor(
    @InjectRepository(StockEntry)
    private readonly stockEntriesRepository: Repository<StockEntry>,
    private readonly dataSource: DataSource,
  ) {}

  private async generateNumber(shopId: string) {
    const count = await this.stockEntriesRepository.count({ where: { shopId } });
    return `BE-${String(count + 1).padStart(5, '0')}`;
  }

  async create(shopId: string, createdByName: string, dto: CreateStockEntryDto) {
    return this.dataSource.transaction(async (manager) => {
      const productRepo = manager.getRepository(Product);
      const supplierRepo = manager.getRepository(Supplier);
      const receptionRepo = manager.getRepository(ReceptionNote);
      const movementRepo = manager.getRepository(StockMovement);

      let supplierName: string | null = null;
      if (dto.supplierId) {
        const supplier = await supplierRepo.findOne({
          where: { id: dto.supplierId, shopId },
        });
        supplierName = supplier?.name ?? null;
      }

      let receptionNoteNumber: string | null = null;
      if (dto.receptionNoteId) {
        const reception = await receptionRepo.findOne({
          where: { id: dto.receptionNoteId, shopId },
        });
        receptionNoteNumber = reception?.number ?? null;
        if (!supplierName && reception?.supplierName) {
          supplierName = reception.supplierName;
        }
      }

      const number = await this.generateNumber(shopId);
      const lines: StockEntryLine[] = [];

      for (const line of dto.lines) {
        const product = await productRepo.findOne({ where: { id: line.productId } });
        if (!product || product.shopId !== shopId) {
          throw new NotFoundException(`Produit ${line.productId} introuvable`);
        }

        product.stockQuantity += line.quantity;
        await productRepo.save(product);

        await movementRepo.save(
          movementRepo.create({
            productId: product.id,
            type: StockMovementType.IN,
            quantity: line.quantity,
            reference: number,
          }),
        );

        lines.push(
          manager.create(StockEntryLine, {
            productId: product.id,
            productName: product.name,
            unit: product.unit,
            quantity: line.quantity,
            observation: line.observation ?? null,
          }),
        );
      }

      const stockEntry = manager.create(StockEntry, {
        shopId,
        number,
        entryDate: dto.entryDate,
        receptionNoteId: dto.receptionNoteId ?? null,
        receptionNoteNumber,
        supplierId: dto.supplierId ?? null,
        supplierName,
        warehouseName: dto.warehouseName ?? null,
        responsibleName: dto.responsibleName ?? null,
        createdByName,
        lines,
      });

      return manager.save(stockEntry);
    });
  }

  findAllByShop(shopId: string) {
    return this.stockEntriesRepository.find({
      where: { shopId },
      relations: ['lines'],
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: string, shopId: string) {
    const entry = await this.stockEntriesRepository.findOne({
      where: { id, shopId },
      relations: ['lines'],
    });
    if (!entry) throw new NotFoundException('Bon d\'entree introuvable');
    return entry;
  }

  async update(id: string, shopId: string, dto: CreateStockEntryDto) {
    return this.dataSource.transaction(async (manager) => {
      const entryRepo = manager.getRepository(StockEntry);
      const lineRepo = manager.getRepository(StockEntryLine);
      const productRepo = manager.getRepository(Product);
      const supplierRepo = manager.getRepository(Supplier);
      const receptionRepo = manager.getRepository(ReceptionNote);
      const movementRepo = manager.getRepository(StockMovement);

      const entry = await entryRepo.findOne({ where: { id, shopId }, relations: ['lines'] });
      if (!entry) throw new NotFoundException('Bon d\'entree introuvable');

      for (const oldLine of entry.lines) {
        const product = await productRepo.findOne({ where: { id: oldLine.productId } });
        if (product && product.stockQuantity - oldLine.quantity < 0) {
          throw new BadRequestException(
            `Impossible de modifier : le stock de "${product.name}" est deja descendu ` +
              `en dessous de ce que ce bon avait ajoute (probablement suite a des ventes ` +
              `depuis). Corrige d'abord le stock ou cree un nouveau bon a la place.`,
          );
        }
      }

      for (const oldLine of entry.lines) {
        const product = await productRepo.findOne({ where: { id: oldLine.productId } });
        if (product) {
          product.stockQuantity -= oldLine.quantity;
          await productRepo.save(product);
        }
      }
      await movementRepo.delete({ reference: entry.number });
      await lineRepo.delete({ stockEntryId: id });

      let supplierName: string | null = null;
      if (dto.supplierId) {
        const supplier = await supplierRepo.findOne({ where: { id: dto.supplierId, shopId } });
        supplierName = supplier?.name ?? null;
      }
      let receptionNoteNumber: string | null = null;
      if (dto.receptionNoteId) {
        const reception = await receptionRepo.findOne({
          where: { id: dto.receptionNoteId, shopId },
        });
        receptionNoteNumber = reception?.number ?? null;
        if (!supplierName && reception?.supplierName) {
          supplierName = reception.supplierName;
        }
      }

      const newLines: StockEntryLine[] = [];
      for (const line of dto.lines) {
        const product = await productRepo.findOne({ where: { id: line.productId } });
        if (!product || product.shopId !== shopId) {
          throw new NotFoundException(`Produit ${line.productId} introuvable`);
        }

        product.stockQuantity += line.quantity;
        await productRepo.save(product);

        await movementRepo.save(
          movementRepo.create({
            productId: product.id,
            type: StockMovementType.IN,
            quantity: line.quantity,
            reference: entry.number,
          }),
        );

        newLines.push(
          lineRepo.create({
            stockEntryId: id,
            productId: product.id,
            productName: product.name,
            unit: product.unit,
            quantity: line.quantity,
            observation: line.observation ?? null,
          }),
        );
      }
      await lineRepo.save(newLines);

      await entryRepo.update(id, {
        entryDate: dto.entryDate,
        receptionNoteId: dto.receptionNoteId ?? null,
        receptionNoteNumber,
        supplierId: dto.supplierId ?? null,
        supplierName,
        warehouseName: dto.warehouseName ?? null,
        responsibleName: dto.responsibleName ?? null,
      });

      const updated = await entryRepo.findOne({ where: { id, shopId }, relations: ['lines'] });
      return updated;
    });
  }

  async remove(id: string, shopId: string) {
    return this.dataSource.transaction(async (manager) => {
      const entryRepo = manager.getRepository(StockEntry);
      const productRepo = manager.getRepository(Product);
      const movementRepo = manager.getRepository(StockMovement);

      const entry = await entryRepo.findOne({ where: { id, shopId }, relations: ['lines'] });
      if (!entry) throw new NotFoundException('Bon d\'entree introuvable');

      for (const line of entry.lines) {
        const product = await productRepo.findOne({ where: { id: line.productId } });
        if (product && product.stockQuantity - line.quantity < 0) {
          throw new BadRequestException(
            `Impossible de supprimer : le stock de "${product.name}" est deja descendu ` +
              `en dessous de ce que ce bon avait ajoute (probablement suite a des ventes ` +
              `depuis).`,
          );
        }
      }

      for (const line of entry.lines) {
        const product = await productRepo.findOne({ where: { id: line.productId } });
        if (product) {
          product.stockQuantity -= line.quantity;
          await productRepo.save(product);
        }
      }
      await movementRepo.delete({ reference: entry.number });

      await entryRepo.remove(entry);
      return { message: `Bon d'entree ${entry.number} supprime` };
    });
  }
}