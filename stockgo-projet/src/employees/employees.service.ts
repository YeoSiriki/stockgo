import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { Employee } from './entities/employee.entity';
import { Shop } from '../shops/entities/shop.entity';
import { CreateEmployeeDto } from './dto/create-employee.dto';
import {
  generateUniqueUsername,
  generateEmployeePassword,
} from '../common/credentials-generator';

@Injectable()
export class EmployeesService {
  constructor(
    @InjectRepository(Employee)
    private readonly employeesRepository: Repository<Employee>,
    @InjectRepository(Shop)
    private readonly shopsRepository: Repository<Shop>,
  ) {}

  async create(shopId: string, dto: CreateEmployeeDto) {
    const shop = await this.shopsRepository.findOne({ where: { id: shopId } });
    if (!shop) {
      throw new NotFoundException('Boutique introuvable');
    }

    const existingCount = await this.employeesRepository.count({
      where: { shopId },
    });
    const sequenceNumber = existingCount + 1;

    const username = await generateUniqueUsername(
      shop.name,
      sequenceNumber,
      async (candidate) => {
        const [existingEmployee, existingShop] = await Promise.all([
          this.employeesRepository.findOne({ where: { username: candidate } }),
          this.shopsRepository.findOne({ where: { username: candidate } }),
        ]);
        return !!(existingEmployee || existingShop);
      },
    );

    const generatedPassword = generateEmployeePassword(dto.lastName);
    const passwordHash = await bcrypt.hash(generatedPassword, 10);

    const employee = this.employeesRepository.create({
      shopId,
      username,
      name: `${dto.firstName} ${dto.lastName}`,
      passwordHash,
      mustChangePassword: true,
    });
    const saved = await this.employeesRepository.save(employee);

    const { passwordHash: _, ...rest } = saved;

    return { ...rest, generatedPassword };
  }

  async findAllByShop(shopId: string) {
    const employees = await this.employeesRepository.find({
      where: { shopId },
      order: { createdAt: 'DESC' },
    });
    return employees.map(({ passwordHash, ...rest }) => rest);
  }

  async deactivate(id: string, shopId: string) {
    const employee = await this.employeesRepository.findOne({
      where: { id, shopId },
    });
    if (!employee) {
      throw new NotFoundException('Employe introuvable dans votre boutique');
    }
    employee.active = false;
    const saved = await this.employeesRepository.save(employee);
    const { passwordHash, ...rest } = saved;
    return rest;
  }
  async activate(id: string, shopId: string) {
    const employee = await this.employeesRepository.findOne({
      where: { id, shopId },
    });
    if (!employee) {
      throw new NotFoundException('Employe introuvable dans votre boutique');
    }
    employee.active = true;
    const saved = await this.employeesRepository.save(employee);
    const { passwordHash, ...rest } = saved;
    return rest;
  }
}