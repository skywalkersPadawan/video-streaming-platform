import ffmpeg from 'fluent-ffmpeg';
import { join, extname } from 'path';
import { existsSync, mkdirSync, unlinkSync } from 'fs';

import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  Get,
  Post,
  Param,
  Query,
  Request,
  UseInterceptors,
  UploadedFile,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Request as ExpressRequest } from 'express';
import { VideosService } from './videos.service';
import { CreateVideoDto } from './dto/create-video.dto';
import { JwtAuthGuard } from '../auth/jwt.guard';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiConsumes, ApiBody } from '@nestjs/swagger';
import { diskStorage } from 'multer';

interface AuthenticatedRequest extends ExpressRequest {
  user: {
    userId: string;
    email: string;
  };
}

@Controller('videos')
export class VideosController {
  constructor(
    private videosService: VideosService,
    private configService: ConfigService,
  ) {}

  private async assertCanUpload(userEmail: string) {
    const adminEmail = this.configService.get<string>('UPLOAD_ADMIN_EMAIL');
    if (adminEmail && userEmail.toLowerCase() !== adminEmail.toLowerCase()) {
      throw new ForbiddenException(
        'Uploads are restricted to the site admin in this environment',
      );
    }

    const maxVideos = this.configService.get<number>('MAX_VIDEOS_COUNT');
    if (maxVideos) {
      const currentCount = await this.videosService.countVideos();
      if (currentCount >= maxVideos) {
        throw new BadRequestException(
          `Demo video limit (${maxVideos}) reached`,
        );
      }
    }
  }

  @UseGuards(JwtAuthGuard)
  @Post()
  async createVideo(
    @Request() req: AuthenticatedRequest,
    @Body() body: CreateVideoDto,
  ) {
    await this.assertCanUpload(req.user.email);
    return this.videosService.createVideo(body);
  }

  @UseGuards(JwtAuthGuard)
  @Post('upload')
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
        },
      },
    },
  })
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: (_req, _file, callback) => {
          if (!existsSync('./uploads')) {
            mkdirSync('./uploads', { recursive: true });
          }
          callback(null, './uploads');
        },
        filename: (_req, file, callback) => {
          const uniqueSuffix =
            Date.now() + '-' + Math.round(Math.random() * 1e9);
          const ext = extname(file.originalname);
          callback(null, `video-${uniqueSuffix}${ext}`);
        },
      }),
      limits: {
        fileSize: 500 * 1024 * 1024, // 500 MB
      },
      fileFilter: (_req, file, callback) => {
        if (!file.mimetype.startsWith('video/')) {
          return callback(
            new BadRequestException('Only video files are allowed'),
            false,
          );
        }
        callback(null, true);
      },
    }),
  )
  async uploadVideo(
    @Request() req: AuthenticatedRequest,
    @UploadedFile() file: Express.Multer.File,
  ) {
    if (!file) {
      throw new BadRequestException('Video file is required');
    }

    const inputPath = file.path;
    const cleanupRawUpload = () => {
      try {
        if (existsSync(inputPath)) {
          unlinkSync(inputPath);
        }
      } catch {
        // Ignore cleanup errors
      }
    };

    try {
      await this.assertCanUpload(req.user.email);

      const maxMb = this.configService.get<number>('MAX_UPLOAD_MB') ?? 500;
      if (file.size > maxMb * 1024 * 1024) {
        throw new BadRequestException(
          `Video exceeds maximum allowed size of ${maxMb} MB`,
        );
      }

      const videoId = file.filename.split('.')[0];
      const outputDir = join('streams', videoId);

      if (!existsSync(outputDir)) {
        mkdirSync(outputDir, { recursive: true });
      }

      const outputPath = join(outputDir, 'playlist.m3u8');

      await new Promise((resolve, reject) => {
        ffmpeg(inputPath)
          .outputOptions([
            '-profile:v baseline',
            '-level 3.0',
            '-start_number 0',
            '-hls_time 10',
            '-hls_list_size 0',
            '-hls_segment_filename',
            `${outputDir}/segment_%03d.seg`,
            '-f hls',
          ])
          .output(outputPath)
          .on('end', resolve)
          .on('error', reject)
          .run();
      });

      return {
        streamUrl: `/streams/${videoId}/playlist.m3u8`,
      };
    } finally {
      cleanupRawUpload();
    }
  }

  @Get()
  getVideos(@Query('page') page = 1, @Query('limit') limit = 10) {
    return this.videosService.getVideos(Number(page), Number(limit));
  }

  @Get(':id')
  getVideo(@Param('id') id: string) {
    return this.videosService.getVideoById(id);
  }
}
