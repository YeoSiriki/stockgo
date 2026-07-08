import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { ReceptionNote, ReceptionNoteLine } from './entities/reception-note.entity';
import { Supplier } from '../suppliers/entities/supplier.entity';
import { Product } from '../products/entities/product.entity';
import { CreateReceptionNoteDto } from './dto/create-reception-note.dto';
import { formatAmountInWords } from '../common/number-to-words';

@Injectable()
export class ReceptionNotesService {
  constructor(
    @InjectRepository(ReceptionNote)
    private readonly receptionNotesRepository: Repository<ReceptionNote>,
    private readonly dataSource: DataSource,
  ) {}

  private async generateNumber(shopId: string) {
    const count = await this.receptionNotesRepository.count({ where: { shopId } });
    return `BR-${String(count + 1).padStart(5, '0')}`;
  }

  async create(shopId: string, createdByName: string, dto: CreateReceptionNoteDto) {
    return this.dataSource.transaction(async (manager) => {
      const productRepo = manager.getRepository(Product);
      const supplierRepo = manager.getRepository(Supplier);

      let supplierName: string | null = null;
      let supplierAddress: string | null = null;
      let supplierPhone: string | null = null;
      if (dto.supplierId) {
        const supplier = await supplierRepo.findOne({
          where: { id: dto.supplierId, shopId },
        });
        supplierName = supplier?.name ?? null;
        supplierAddress = supplier?.address ?? null;
        supplierPhone = supplier?.phone ?? null;
      }

      const number = await this.generateNumber(shopId);
      const lines: ReceptionNoteLine[] = [];
      let totalAmount = 0;

      for (const line of dto.lines) {
        const product = await productRepo.findOne({ where: { id: line.productId } });
        if (!product || product.shopId !== shopId) {
          throw new NotFoundException(`Produit ${line.productId} introuvable`);
        }

        const amount = line.quantityReceived * line.unitPrice;
        totalAmount += amount;

        lines.push(
          manager.create(ReceptionNoteLine, {
            productId: product.id,
            productName: product.name,
            unit: product.unit,
            quantityReceived: line.quantityReceived,
            unitPrice: line.unitPrice,
            amount,
          }),
        );
      }

      const receptionNote = manager.create(ReceptionNote, {
        shopId,
        number,
        receptionDate: dto.receptionDate,
        supplierId: dto.supplierId ?? null,
        supplierName,
        supplierAddress,
        supplierPhone,
        orderReference: dto.orderReference ?? null,
        totalAmount,
        createdByName,
        lines,
      });

      const saved = await manager.save(receptionNote);
      return { ...saved, totalAmountInWords: formatAmountInWords(saved.totalAmount) };
    });
  }

  findAllByShop(shopId: string) {
    return this.receptionNotesRepository.find({
      where: { shopId },
      relations: ['lines'],
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: string, shopId: string) {
    const note = await this.receptionNotesRepository.findOne({
      where: { id, shopId },
      relations: ['lines'],
    });
    if (!note) throw new NotFoundException('Bon de reception introuvable');
    return { ...note, totalAmountInWords: formatAmountInWords(note.totalAmount) };
  }

  async update(id: string, shopId: string, dto: CreateReceptionNoteDto) {
    return this.dataSource.transaction(async (manager) => {
      const noteRepo = manager.getRepository(ReceptionNote);
      const lineRepo = manager.getRepository(ReceptionNoteLine);
      const productRepo = manager.getRepository(Product);
      const supplierRepo = manager.getRepository(Supplier);

      const note = await noteRepo.findOne({ where: { id, shopId } });
      if (!note) throw new NotFoundException('Bon de reception introuvable');

      let supplierName: string | null = null;
      let supplierAddress: string | null = null;
      let supplierPhone: string | null = null;
      if (dto.supplierId) {
        const supplier = await supplierRepo.findOne({
          where: { id: dto.supplierId, shopId },
        });
        supplierName = supplier?.name ?? null;
        supplierAddress = supplier?.address ?? null;
        supplierPhone = supplier?.phone ?? null;
      }

      await lineRepo.delete({ receptionNoteId: id });

      let totalAmount = 0;
      const newLines: ReceptionNoteLine[] = [];
      for (const line of dto.lines) {
        const product = await productRepo.findOne({ where: { id: line.productId } });
        if (!product || product.shopId !== shopId) {
          throw new NotFoundException(`Produit ${line.productId} introuvable`);
        }
        const amount = line.quantityReceived * line.unitPrice;
        totalAmount += amount;
        newLines.push(
          lineRepo.create({
            receptionNoteId: id,
            productId: product.id,
            productName: product.name,
            unit: product.unit,
            quantityReceived: line.quantityReceived,
            unitPrice: line.unitPrice,
            amount,
          }),
        );
      }
      await lineRepo.save(newLines);

      note.receptionDate = dto.receptionDate;
      note.supplierId = dto.supplierId ?? null;
      note.supplierName = supplierName;
      note.supplierAddress = supplierAddress;
      note.supplierPhone = supplierPhone;
      note.orderReference = dto.orderReference ?? null;
      note.totalAmount = totalAmount;
      await noteRepo.save(note);

      const updated = await noteRepo.findOne({ where: { id, shopId }, relations: ['lines'] });
      return { ...updated, totalAmountInWords: formatAmountInWords(updated!.totalAmount) };
    });
  }

  async remove(id: string, shopId: string) {
    const note = await this.receptionNotesRepository.findOne({ where: { id, shopId } });
    if (!note) throw new NotFoundException('Bon de reception introuvable');
    await this.receptionNotesRepository.remove(note);
    return { message: `Bon de reception ${note.number} supprime` };
  }
}