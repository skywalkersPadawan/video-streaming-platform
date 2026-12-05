import { Test, TestingModule } from '@nestjs/testing';
import { ForbiddenException } from '@nestjs/common';
import { MyListService } from './my-list.service';
import { PrismaService } from '../prisma/prisma.service';

describe('MyListService', () => {
  let service: MyListService;
  let prisma: {
    profile: { findFirst: jest.Mock };
    myList: {
      findFirst: jest.Mock;
      create: jest.Mock;
      deleteMany: jest.Mock;
      findMany: jest.Mock;
    };
  };

  beforeEach(async () => {
    prisma = {
      profile: {
        findFirst: jest.fn(),
      },
      myList: {
        findFirst: jest.fn(),
        create: jest.fn(),
        deleteMany: jest.fn(),
        findMany: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MyListService,
        {
          provide: PrismaService,
          useValue: prisma,
        },
      ],
    }).compile();

    service = module.get<MyListService>(MyListService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('scopes add to the requested profileId when owned by user', async () => {
    prisma.profile.findFirst.mockResolvedValue({ id: 'profile-1' });
    prisma.myList.findFirst.mockResolvedValue(null);
    prisma.myList.create.mockResolvedValue({
      id: 'item-1',
      userId: 'user-1',
      profileId: 'profile-1',
      movieId: 42,
    });

    await service.add('user-1', 42, 'profile-1');

    expect(prisma.myList.create).toHaveBeenCalledWith({
      data: { userId: 'user-1', profileId: 'profile-1', movieId: 42 },
    });
  });

  it('throws ForbiddenException when profileId does not belong to user', async () => {
    prisma.profile.findFirst.mockResolvedValue(null);

    await expect(service.get('user-1', 'other-profile')).rejects.toThrow(
      ForbiddenException,
    );
  });
});
