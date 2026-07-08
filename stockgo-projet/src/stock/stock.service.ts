import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  StockMovement,
  StockMovementType,
} from './entities/stock-movement.entity';
import { Product } from '../products/entities/product.entity';
import { ReceptionNoteLine } from '../reception-notes/entities/reception-note.entity';
import { StockEntryLine } from '../stock-entries/entities/stock-entry.entity';
import { StockExitLine } from '../stock-exits/entities/stock-exit.entity';
import { DeliveryNoteLine } from '../delivery-notes/entities/delivery-note.entity';
import { SaleLine } from '../sales/entities/sale.entity';
import { RestockDto } from './dto/restock.dto';

interface StockCardRow {
  date: Date;
  documentNumber: string;
  label: string;
  entryQuantity: number | null;
  entryUnitPrice: number | null;
  entryAmount: number | null;
  exitQuantity: number | null;
  exitUnitPrice: number | null;
  exitAmount: number | null;
  observation: string | null;
  affectsStock: boolean;
}

@Injectable()
export class StockService {
  constructor(
    @InjectRepository(StockMovement)
    private readonly movementsRepository: Repository<StockMovement>,
    @InjectRepository(Product)
    private readonly productsRepository: Repository<Product>,
    @InjectRepository(ReceptionNoteLine)
    private readonly receptionLinesRepository: Repository<ReceptionNoteLine>,
    @InjectRepository(StockEntryLine)
    private readonly entryLinesRepository: Repository<StockEntryLine>,
    @InjectRepository(StockExitLine)
    private readonly exitLinesRepository: Repository<StockExitLine>,
    @InjectRepository(DeliveryNoteLine)
    private readonly deliveryLinesRepository: Repository<DeliveryNoteLine>,
    @InjectRepository(SaleLine)
    private readonly saleLinesRepository: Repository<SaleLine>,
  ) {}

  async restock(shopId: string, dto: RestockDto) {
    const product = await this.productsRepository.findOne({
      where: { id: dto.productId },
    });
    if (!product) {
      throw new NotFoundException(`Produit ${dto.productId} introuvable`);
    }
    if (product.shopId !== shopId) {
      throw new ForbiddenException(
        `Le produit "${product.name}" n'appartient pas a votre boutique`,
      );
    }

    product.stockQuantity += dto.quantity;
    await this.productsRepository.save(product);

    const movement = this.movementsRepository.create({
      productId: dto.productId,
      type: StockMovementType.IN,
      quantity: dto.quantity,
      reference: dto.supplier ?? 'Reapprovisionnement',
    });
    return this.movementsRepository.save(movement);
  }

  async findMovementsByProduct(productId: string, shopId: string) {
    const product = await this.productsRepository.findOne({
      where: { id: productId },
    });
    if (!product || product.shopId !== shopId) {
      throw new NotFoundException(`Produit ${productId} introuvable`);
    }

    return this.movementsRepository.find({
      where: { productId },
      order: { createdAt: 'DESC' },
    });
  }

  findAlerts(shopId: string) {
    return this.productsRepository
      .createQueryBuilder('product')
      .where('product.shop_id = :shopId', { shopId })
      .andWhere('product.stock_quantity <= product.alert_threshold')
      .getMany();
  }

  async getStockCard(
    productId: string,
    shopId: string,
    from?: string,
    to?: string,
  ) {
    const product = await this.productsRepository.findOne({
      where: { id: productId },
    });
    if (!product || product.shopId !== shopId) {
      throw new NotFoundException(`Produit ${productId} introuvable`);
    }

    const purchasePrice = product.purchasePrice ? Number(product.purchasePrice) : 0;

    const [receptionLines, entryLines, exitLines, deliveryLines, saleLines] =
      await Promise.all([
        this.receptionLinesRepository
          .createQueryBuilder('line')
          .innerJoinAndSelect('line.receptionNote', 'note')
          .where('line.product_id = :productId', { productId })
          .andWhere('note.shop_id = :shopId', { shopId })
          .getMany(),
        this.entryLinesRepository
          .createQueryBuilder('line')
          .innerJoinAndSelect('line.stockEntry', 'entry')
          .where('line.product_id = :productId', { productId })
          .andWhere('entry.shop_id = :shopId', { shopId })
          .getMany(),
        this.exitLinesRepository
          .createQueryBuilder('line')
          .innerJoinAndSelect('line.stockExit', 'exit')
          .where('line.product_id = :productId', { productId })
          .andWhere('exit.shop_id = :shopId', { shopId })
          .getMany(),
        this.deliveryLinesRepository
          .createQueryBuilder('line')
          .innerJoinAndSelect('line.deliveryNote', 'note')
          .where('line.product_id = :productId', { productId })
          .andWhere('note.shop_id = :shopId', { shopId })
          .getMany(),
        this.saleLinesRepository
          .createQueryBuilder('line')
          .innerJoinAndSelect('line.sale', 'sale')
          .where('line.product_id = :productId', { productId })
          .andWhere('sale.shop_id = :shopId', { shopId })
          .getMany(),
      ]);

    const receptionPriceByNoteId = new Map<string, number>();
    for (const rl of receptionLines) {
      receptionPriceByNoteId.set(rl.receptionNoteId, Number(rl.unitPrice));
    }

    const rows: StockCardRow[] = [];

    for (const rl of receptionLines) {
      rows.push({
        date: new Date(rl.receptionNote.receptionDate),
        documentNumber: rl.receptionNote.number,
        label: 'Reception fournisseur',
        entryQuantity: rl.quantityReceived,
        entryUnitPrice: Number(rl.unitPrice),
        entryAmount: Number(rl.amount),
        exitQuantity: null,
        exitUnitPrice: null,
        exitAmount: null,
        observation: null,
        affectsStock: false,
      });
    }

    for (const el of entryLines) {
      const linkedPrice = el.stockEntry.receptionNoteId
        ? receptionPriceByNoteId.get(el.stockEntry.receptionNoteId)
        : undefined;
      const unitPrice = linkedPrice ?? purchasePrice;
      rows.push({
        date: new Date(el.stockEntry.entryDate),
        documentNumber: el.stockEntry.number,
        label: 'Entree en stock',
        entryQuantity: el.quantity,
        entryUnitPrice: unitPrice,
        entryAmount: unitPrice * el.quantity,
        exitQuantity: null,
        exitUnitPrice: null,
        exitAmount: null,
        observation: el.observation,
        affectsStock: true,
      });
    }

    for (const xl of exitLines) {
      rows.push({
        date: new Date(xl.stockExit.exitDate),
        documentNumber: xl.stockExit.number,
        label: `Sortie (${xl.stockExit.motif})`,
        entryQuantity: null,
        entryUnitPrice: null,
        entryAmount: null,
        exitQuantity: xl.quantity,
        exitUnitPrice: purchasePrice,
        exitAmount: purchasePrice * xl.quantity,
        observation: xl.observation,
        affectsStock: true,
      });
    }

    for (const dl of deliveryLines) {
      rows.push({
        date: new Date(dl.deliveryNote.deliveryDate),
        documentNumber: dl.deliveryNote.number,
        label: 'Livraison client',
        entryQuantity: null,
        entryUnitPrice: null,
        entryAmount: null,
        exitQuantity: dl.quantityDelivered,
        exitUnitPrice: Number(dl.unitPrice),
        exitAmount: Number(dl.amount),
        observation: null,
        affectsStock: true,
      });
    }

    for (const sl of saleLines) {
      rows.push({
        date: new Date(sl.sale.createdAt),
        documentNumber: `RV-${sl.sale.id.replace(/-/g, '').slice(-8).toUpperCase()}`,
        label: 'Vente comptoir',
        entryQuantity: null,
        entryUnitPrice: null,
        entryAmount: null,
        exitQuantity: sl.quantity,
        exitUnitPrice: Number(sl.unitSalePrice),
        exitAmount: Number(sl.unitSalePrice) * sl.quantity,
        observation: null,
        affectsStock: true,
      });
    }

    rows.sort((a, b) => a.date.getTime() - b.date.getTime());

    let runningQuantity = 0;
    const history = rows.map((row) => {
      if (row.affectsStock) {
        runningQuantity += row.entryQuantity ?? 0;
        runningQuantity -= row.exitQuantity ?? 0;
      }
      return {
        ...row,
        remainingStock: runningQuantity,
        remainingValue: Math.round(runningQuantity * purchasePrice),
      };
    });

    const fromDate = from ? new Date(from) : null;
    const toDate = to ? new Date(to) : null;
    const filtered = history.filter((h) => {
      if (fromDate && h.date < fromDate) return false;
      if (toDate && h.date > toDate) return false;
      return true;
    });

    const totalEntryQuantity = filtered.reduce((s, h) => s + (h.entryQuantity ?? 0), 0);
    const totalEntryAmount = filtered.reduce((s, h) => s + (h.entryAmount ?? 0), 0);
    const totalExitQuantity = filtered.reduce((s, h) => s + (h.exitQuantity ?? 0), 0);
    const totalExitAmount = filtered.reduce((s, h) => s + (h.exitAmount ?? 0), 0);

    return {
      product: {
        id: product.id,
        name: product.name,
        reference: product.reference,
        location: product.location,
        unit: product.unit,
        alertThreshold: product.alertThreshold,
        maxStock: product.maxStock,
        stockQuantity: product.stockQuantity,
      },
      history: filtered.reverse(),
      totals: {
        entryQuantity: totalEntryQuantity,
        entryAmount: totalEntryAmount,
        exitQuantity: totalExitQuantity,
        exitAmount: totalExitAmount,
      },
      finalStock: {
        quantity: product.stockQuantity,
        value: Math.round(product.stockQuantity * purchasePrice),
      },
    };
  }
}