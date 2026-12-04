import { Test, TestingModule } from '@nestjs/testing';
import { MyListService } from './my-list.service';
import { PrismaService } from '../prisma/prisma.service';

describe('MyListService', () => {
  let service: MyListService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MyListService,
        {
          provide: PrismaService,
          useValue: {
            myList: {
              findFirst: jest.fn(),
              create: jest.fn(),
              deleteMany: jest.fn(),
              findMany: jest.fn(),
            },
          },
        },
      ],
    }).compile();

    service = module.get<MyListService>(MyListService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
