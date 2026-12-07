import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { VideosController } from './videos.controller';
import { VideosService } from './videos.service';

describe('VideosController', () => {
  let controller: VideosController;
  let videosService: {
    createVideo: jest.Mock;
    countVideos: jest.Mock;
    getVideos: jest.Mock;
    getVideoById: jest.Mock;
  };
  let configService: { get: jest.Mock };

  beforeEach(async () => {
    videosService = {
      createVideo: jest.fn(),
      countVideos: jest.fn().mockResolvedValue(0),
      getVideos: jest.fn(),
      getVideoById: jest.fn(),
    };
    configService = {
      get: jest.fn().mockReturnValue(undefined),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [VideosController],
      providers: [
        { provide: VideosService, useValue: videosService },
        { provide: ConfigService, useValue: configService },
      ],
    }).compile();

    controller = module.get<VideosController>(VideosController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('blocks non-admin createVideo when UPLOAD_ADMIN_EMAIL is set', async () => {
    configService.get.mockImplementation((key: string) =>
      key === 'UPLOAD_ADMIN_EMAIL' ? 'admin@netstream.dev' : undefined,
    );

    await expect(
      controller.createVideo(
        { user: { userId: 'u1', email: 'user@example.com' } } as never,
        {
          title: 'Test',
          description: 'Desc',
          videoUrl: '/streams/test/playlist.m3u8',
          thumbnail: 'https://example.com/thumb.jpg',
        },
      ),
    ).rejects.toThrow(ForbiddenException);
  });

  it('blocks createVideo when MAX_VIDEOS_COUNT is reached', async () => {
    configService.get.mockImplementation((key: string) =>
      key === 'MAX_VIDEOS_COUNT' ? 2 : undefined,
    );
    videosService.countVideos.mockResolvedValue(2);

    await expect(
      controller.createVideo(
        { user: { userId: 'u1', email: 'user@example.com' } } as never,
        {
          title: 'Test',
          description: 'Desc',
          videoUrl: '/streams/test/playlist.m3u8',
          thumbnail: 'https://example.com/thumb.jpg',
        },
      ),
    ).rejects.toThrow(BadRequestException);
  });
});
