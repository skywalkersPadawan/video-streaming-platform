import { Test, TestingModule } from '@nestjs/testing';
import { MyListController } from './my-list.controller';
import { MyListService } from './my-list.service';

describe('MyListController', () => {
  let controller: MyListController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [MyListController],
      providers: [
        {
          provide: MyListService,
          useValue: { add: jest.fn(), remove: jest.fn(), get: jest.fn() },
        },
      ],
    }).compile();

    controller = module.get<MyListController>(MyListController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
