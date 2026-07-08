import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { StockExit, StockExitLine } from './entities/stock-exit.entity';
import { Product } from '../products/entities/product.entity';
import {
  StockMovement,
  StockMovementType,
} from '../stock/entities/stock-movement.entity';
import { CreateStockExitDto } from './dto/create-stock-exit.dto';

@Injectable()
export class StockExitsService {
  constructor(
    @InjectRepository(StockExit)
    private readonly stockExitsRepository: Repository<StockExit>,
    private readonly dataSource: DataSource,
  ) {}

  private async generateNumber(shopId: string) {
    const count = await this.stockExitsRepository.count({ where: { shopId } });
    return `BS-${String(count + 1).padStart(5, '0')}`;
  }

  async create(shopId: string, createdByName: string, dto: CreateStockExitDto) {
    return this.dataSource.transaction(async (manager) => {
      const productRepo = manager.getRepository(Product);
      const movementRepo = manager.getRepository(StockMovement);

      const number = await this.generateNumber(shopId);
      const lines: StockExitLine[] = [];

      for (const line of dto.lines) {
        const product = await productRepo.findOne({ where: { id: line.productId } });
        if (!product || product.shopId !== shopId) {
          throw new NotFoundException(`Produit ${line.productId} introuvable`);
        }
        if (product.stockQuantity < line.quantity) {
          throw new BadRequestException(
            `Stock insuffisant pour "${product.name}" ` +
              `(disponible: ${product.stockQuantity}, demande: ${line.quantity})`,
          );
        }

        product.stockQuantity -= line.quantity;
        await productRepo.save(product);

        await movementRepo.save(
          movementRepo.create({
            productId: product.id,
            type: StockMovementType.EXIT_VOUCHER,
            quantity: line.quantity,
            reference: `${number} (${dto.motif})`,
          }),
        );

        lines.push(
          manager.create(StockExitLine, {
            productId: product.id,
            productName: product.name,
            unit: product.unit,
            quantity: line.quantity,
            observation: line.observation ?? null,
          }),
        );
      }

      const stockExit = manager.create(StockExit, {
        shopId,
        number,
        exitDate: dto.exitDate,
        motif: dto.motif,
        destination: dto.destination ?? null,
        requesterName: dto.requesterName ?? null,
        warehouseName: dto.warehouseName ?? null,
        createdByName,
        lines,
      });

      return manager.save(stockExit);
    });
  }

  findAllByShop(shopId: string) {
    return this.stockExitsRepository.find({
      where: { shopId },
      relations: ['lines'],
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: string, shopId: string) {
    const exit = await this.stockExitsRepository.findOne({
      where: { id, shopId },
      relations: ['lines'],
    });
    if (!exit) throw new NotFoundException('Bon de sortie introuvable');
    return exit;
  }

  async update(id: string, shopId: string, dto: CreateStockExitDto) {
    return this.dataSource.transaction(async (manager) => {
      const exitRepo = manager.getRepository(StockExit);
      const lineRepo = manager.getRepository(StockExitLine);
      const productRepo = manager.getRepository(Product);
      const movementRepo = manager.getRepository(StockMovement);

      const exit = await exitRepo.findOne({ where: { id, shopId }, relations: ['lines'] });
      if (!exit) throw new NotFoundException('Bon de sortie introuvable');

      for (const oldLine of exit.lines) {
        const product = await productRepo.findOne({ where: { id: oldLine.productId } });
        if (product) {
          product.stockQuantity += oldLine.quantity;
          await productRepo.save(product);
        }
      }
      await movementRepo.delete({ reference: `${exit.number} (${exit.motif})` });
      await lineRepo.delete({ stockExitId: id });

      const newLines: StockExitLine[] = [];
      for (const line of dto.lines) {
        const product = await productRepo.findOne({ where: { id: line.productId } });
        if (!product || product.shopId !== shopId) {
          throw new NotFoundException(`Produit ${line.productId} introuvable`);
        }
        if (product.stockQuantity < line.quantity) {
          throw new BadRequestException(
            `Stock insuffisant pour "${product.name}" ` +
              `(disponible: ${product.stockQuantity}, demande: ${line.quantity})`,
          );
        }

        product.stockQuantity -= line.quantity;
        await productRepo.save(product);

        await movementRepo.save(
          movementRepo.create({
            productId: product.id,
            type: StockMovementType.EXIT_VOUCHER,
            quantity: line.quantity,
            reference: `${exit.number} (${dto.motif})`,
          }),
        );

        newLines.push(
          lineRepo.create({
            stockExitId: id,
            productId: product.id,
            productName: product.name,
            unit: product.unit,
            quantity: line.quantity,
            observation: line.observation ?? null,
          }),
        );
      }
      await lineRepo.save(newLines);

      await exitRepo.update(id, {
        exitDate: dto.exitDate,
        motif: dto.motif,
        destination: dto.destination ?? null,
        requesterName: dto.requesterName ?? null,
        warehouseName: dto.warehouseName ?? null,
      });

      return exitRepo.findOne({ where: { id, shopId }, relations: ['lines'] });
    });
  }

  async remove(id: string, shopId: string) {
    return this.dataSource.transaction(async (manager) => {
      const exitRepo = manager.getRepository(StockExit);
      const productRepo = manager.getRepository(Product);
      const movementRepo = manager.getRepository(StockMovement);

      const exit = await exitRepo.findOne({ where: { id, shopId }, relations: ['lines'] });
      if (!exit) throw new NotFoundException('Bon de sortie introuvable');

      for (const line of exit.lines) {
        const product = await productRepo.findOne({ where: { id: line.productId } });
        if (product) {
          product.stockQuantity += line.quantity;
          await productRepo.save(product);
        }
      }
      await movementRepo.delete({ reference: `${exit.number} (${exit.motif})` });

      await exitRepo.remove(exit);
      return { message: `Bon de sortie ${exit.number} supprime` };
    });
  }
}