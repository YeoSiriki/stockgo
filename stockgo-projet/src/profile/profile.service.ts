import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { Shop } from '../shops/entities/shop.entity';
import { Employee } from '../employees/entities/employee.entity';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { ChangePasswordDto } from './dto/change-password.dto';

interface UserContext {
  sub: string;
  role: 'owner' | 'seller';
}

@Injectable()
export class ProfileService {
  constructor(
    @InjectRepository(Shop)
    private readonly shopsRepository: Repository<Shop>,
    @InjectRepository(Employee)
    private readonly employeesRepository: Repository<Employee>,
  ) {}

  async getProfile(user: UserContext) {
    if (user.role === 'owner') {
      const shop = await this.findShop(user.sub);
      return {
        name: shop.ownerName,
        photoUrl: shop.photoUrl,
        birthDate: shop.birthDate,
        birthCountry: shop.birthCountry,
        cniNumber: shop.cniNumber,
        phone: shop.ownerPhone,
        email: shop.email,
        hireDate: null,
        businessName: shop.name,
        address: shop.address,
        ifu: shop.ifu,
        logoUrl: shop.logoUrl,
        role: 'owner',
      };
    }

    const employee = await this.findEmployee(user.sub);
    const shop = await this.shopsRepository.findOne({
      where: { id: employee.shopId },
    });
    return {
      name: employee.name,
      photoUrl: employee.photoUrl,
      birthDate: employee.birthDate,
      birthCountry: employee.birthCountry,
      cniNumber: employee.cniNumber,
      phone: employee.phone,
      email: employee.email,
      hireDate: employee.hireDate,
      businessName: shop?.name ?? null,
      address: shop?.address ?? null,
      ifu: shop?.ifu ?? null,
      logoUrl: shop?.logoUrl ?? null,
      role: 'seller',
    };
  }

  async updateProfile(user: UserContext, dto: UpdateProfileDto) {
    if (user.role === 'owner') {
      const shop = await this.findShop(user.sub);
      if (dto.name !== undefined) shop.ownerName = dto.name;
      if (dto.photoUrl !== undefined) shop.photoUrl = dto.photoUrl;
      if (dto.birthDate !== undefined) shop.birthDate = dto.birthDate;
      if (dto.birthCountry !== undefined) shop.birthCountry = dto.birthCountry;
      if (dto.cniNumber !== undefined) shop.cniNumber = dto.cniNumber;
      if (dto.phone !== undefined) shop.ownerPhone = dto.phone;
      if (dto.email !== undefined) shop.email = dto.email;
      if (dto.address !== undefined) shop.address = dto.address;
      if (dto.ifu !== undefined) shop.ifu = dto.ifu;
      if (dto.logoUrl !== undefined) shop.logoUrl = dto.logoUrl;
      await this.shopsRepository.save(shop);
    } else {
      const employee = await this.findEmployee(user.sub);
      if (dto.name !== undefined) employee.name = dto.name;
      if (dto.photoUrl !== undefined) employee.photoUrl = dto.photoUrl;
      if (dto.birthDate !== undefined) employee.birthDate = dto.birthDate;
      if (dto.birthCountry !== undefined) employee.birthCountry = dto.birthCountry;
      if (dto.cniNumber !== undefined) employee.cniNumber = dto.cniNumber;
      if (dto.phone !== undefined) employee.phone = dto.phone;
      if (dto.email !== undefined) employee.email = dto.email;
      if (dto.hireDate !== undefined) employee.hireDate = dto.hireDate;
      await this.employeesRepository.save(employee);
    }

    return this.getProfile(user);
  }

  async changePassword(user: UserContext, dto: ChangePasswordDto) {
    if (dto.newPassword !== dto.confirmPassword) {
      throw new BadRequestException('Les deux mots de passe ne correspondent pas');
    }

    if (user.role === 'owner') {
      const shop = await this.findShop(user.sub);
      if (!shop.passwordHash) {
        throw new BadRequestException('Ce compte ne peut pas changer de mot de passe');
      }
      const matches = await bcrypt.compare(dto.currentPassword, shop.passwordHash);
      if (!matches) {
        throw new UnauthorizedException('Mot de passe actuel incorrect');
      }
      shop.passwordHash = await bcrypt.hash(dto.newPassword, 10);
      await this.shopsRepository.save(shop);
    } else {
      const employee = await this.findEmployee(user.sub);
      const matches = await bcrypt.compare(dto.currentPassword, employee.passwordHash);
      if (!matches) {
        throw new UnauthorizedException('Mot de passe actuel incorrect');
      }
      employee.passwordHash = await bcrypt.hash(dto.newPassword, 10);
      employee.mustChangePassword = false;
      await this.employeesRepository.save(employee);
    }

    return { message: 'Mot de passe mis a jour avec succes.' };
  }

  private async findShop(id: string) {
    const shop = await this.shopsRepository.findOne({ where: { id } });
    if (!shop) throw new NotFoundException('Boutique introuvable');
    return shop;
  }

  private async findEmployee(id: string) {
    const employee = await this.employeesRepository.findOne({ where: { id } });
    if (!employee) throw new NotFoundException('Employe introuvable');
    return employee;
  }
}