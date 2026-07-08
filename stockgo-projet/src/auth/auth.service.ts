import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { Shop } from '../shops/entities/shop.entity';
import { Employee } from '../employees/entities/employee.entity';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { generateUniqueUsername } from '../common/credentials-generator';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(Shop)
    private readonly shopsRepository: Repository<Shop>,
    @InjectRepository(Employee)
    private readonly employeesRepository: Repository<Employee>,
    private readonly jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const username = await generateUniqueUsername(dto.name, 0, async (candidate) => {
      const [existingShop, existingEmployee] = await Promise.all([
        this.shopsRepository.findOne({ where: { username: candidate } }),
        this.employeesRepository.findOne({ where: { username: candidate } }),
      ]);
      return !!(existingShop || existingEmployee);
    });

    const passwordHash = await bcrypt.hash(dto.password, 10);

    const shop = this.shopsRepository.create({
      name: dto.name,
      businessType: dto.businessType,
      username,
      passwordHash,
      ownerPhone: dto.phone ?? null,
      address: dto.address ?? null,
      ifu: dto.ifu ?? null,
    });
    const saved = await this.shopsRepository.save(shop);

    const token = this.jwtService.sign({
      sub: saved.id,
      shopId: saved.id,
      username,
      name: saved.name,
      role: 'owner',
    });

    return { token, role: 'owner', name: saved.name, username };
  }

  async login(dto: LoginDto) {
    const shop = await this.shopsRepository.findOne({
      where: { username: dto.username },
    });
    if (shop && shop.passwordHash) {
      const matches = await bcrypt.compare(dto.password, shop.passwordHash);
      if (matches) {
        const token = this.jwtService.sign({
          sub: shop.id,
          shopId: shop.id,
          username: dto.username,
          name: shop.name,
          role: 'owner',
        });
        return { token, role: 'owner', name: shop.name };
      }
    }

    const employee = await this.employeesRepository.findOne({
      where: { username: dto.username },
    });
    if (employee && employee.active) {
      const matches = await bcrypt.compare(dto.password, employee.passwordHash);
      if (matches) {
        const token = this.jwtService.sign({
          sub: employee.id,
          shopId: employee.shopId,
          username: dto.username,
          name: employee.name,
          role: 'seller',
        });
        return {
          token,
          role: 'seller',
          name: employee.name,
          mustChangePassword: employee.mustChangePassword,
        };
      }
    }

    throw new UnauthorizedException(
      "Nom d'utilisateur ou mot de passe incorrect",
    );
  }

  async resetPassword(dto: ResetPasswordDto) {
    if (dto.newPassword !== dto.confirmPassword) {
      throw new BadRequestException('Les deux mots de passe ne correspondent pas');
    }

    const shop = await this.shopsRepository.findOne({
      where: { username: dto.username },
    });
    if (!shop) {
      throw new NotFoundException(`Aucun compte avec l'identifiant "${dto.username}"`);
    }

    shop.passwordHash = await bcrypt.hash(dto.newPassword, 10);
    await this.shopsRepository.save(shop);

    return { message: 'Mot de passe mis a jour avec succes.' };
  }
}