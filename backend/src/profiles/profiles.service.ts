import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { CreateProfileDto } from './dto/create-profile.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';

const MAX_PROFILES = 5;

@Injectable()
export class ProfilesService {
  constructor(private prisma: PrismaService) {}

  async getProfiles(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { parentalPinHash: true },
    });

    let profiles = await this.prisma.profile.findMany({
      where: { userId },
      orderBy: { createdAt: 'asc' },
    });

    if (profiles.length === 0) {
      const defaultProfile = await this.prisma.profile.create({
        data: {
          name: 'Primary',
          userId,
          avatarColor: 'red',
          isKids: false,
          maturityRating: 'all',
        },
      });
      profiles = [defaultProfile];
    }

    return {
      profiles,
      hasParentalPin: Boolean(user?.parentalPinHash),
    };
  }

  async createProfile(userId: string, dto: CreateProfileDto) {
    const count = await this.prisma.profile.count({ where: { userId } });
    if (count >= MAX_PROFILES) {
      throw new BadRequestException(
        `Maximum of ${MAX_PROFILES} profiles allowed per account`,
      );
    }

    const isKids = Boolean(dto.isKids);
    return this.prisma.profile.create({
      data: {
        name: dto.name.trim(),
        userId,
        avatarColor: dto.avatarColor ?? (isKids ? 'kids' : 'blue'),
        isKids,
        maturityRating: isKids ? 'kids' : (dto.maturityRating ?? 'all'),
      },
    });
  }

  async updateProfile(
    userId: string,
    profileId: string,
    dto: UpdateProfileDto,
  ) {
    const existing = await this.prisma.profile.findUnique({
      where: { id: profileId },
    });

    if (!existing) {
      throw new NotFoundException('Profile not found');
    }

    if (existing.userId !== userId) {
      throw new ForbiddenException('You do not own this profile');
    }

    const nextIsKids = dto.isKids ?? existing.isKids;
    const nextMaturity = nextIsKids
      ? 'kids'
      : (dto.maturityRating ?? existing.maturityRating);

    return this.prisma.profile.update({
      where: { id: profileId },
      data: {
        name: dto.name !== undefined ? dto.name.trim() : existing.name,
        avatarColor: dto.avatarColor ?? existing.avatarColor,
        isKids: nextIsKids,
        maturityRating: nextMaturity,
      },
    });
  }

  async deleteProfile(userId: string, profileId: string) {
    const existing = await this.prisma.profile.findUnique({
      where: { id: profileId },
    });

    if (!existing) {
      throw new NotFoundException('Profile not found');
    }

    if (existing.userId !== userId) {
      throw new ForbiddenException('You do not own this profile');
    }

    const count = await this.prisma.profile.count({ where: { userId } });
    if (count <= 1) {
      throw new BadRequestException('Cannot delete the last remaining profile');
    }

    return this.prisma.profile.delete({ where: { id: profileId } });
  }

  async setParentalPin(userId: string, pin: string) {
    const parentalPinHash = await bcrypt.hash(pin, 10);
    await this.prisma.user.update({
      where: { id: userId },
      data: { parentalPinHash },
    });
    return { hasParentalPin: true };
  }

  async verifyParentalPin(userId: string, pin: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { parentalPinHash: true },
    });

    if (!user?.parentalPinHash) {
      return { valid: true };
    }

    const match = await bcrypt.compare(pin, user.parentalPinHash);
    if (!match) {
      throw new UnauthorizedException('Incorrect parental PIN');
    }

    return { valid: true };
  }

  async clearParentalPin(userId: string, pin: string) {
    await this.verifyParentalPin(userId, pin);
    await this.prisma.user.update({
      where: { id: userId },
      data: { parentalPinHash: null },
    });
    return { hasParentalPin: false };
  }
}
