import {
  Controller,
  Post,
  Body,
  Get,
  Param,
  Query,
  ParseIntPipe,
  UseGuards,
  Request,
} from '@nestjs/common';
import { Request as ExpressRequest } from 'express';
import { WatchHistoryService } from './watch-history.service';
import { SaveWatchHistoryDto } from './dto/save-watch-history.dto';
import { JwtAuthGuard } from '../auth/jwt.guard';

interface AuthenticatedRequest extends ExpressRequest {
  user: {
    userId: string;
    email: string;
  };
}

@UseGuards(JwtAuthGuard)
@Controller('watch-history')
export class WatchHistoryController {
  constructor(private service: WatchHistoryService) {}

  @Post('save')
  save(
    @Request() req: AuthenticatedRequest,
    @Body() body: SaveWatchHistoryDto,
  ) {
    return this.service.save(
      req.user.userId,
      body.movieId,
      body.progress,
      body.profileId,
    );
  }

  @Get('list')
  getAll(
    @Request() req: AuthenticatedRequest,
    @Query('profileId') profileId?: string,
  ) {
    return this.service.getAll(req.user.userId, profileId);
  }

  @Get(':movieId')
  get(
    @Request() req: AuthenticatedRequest,
    @Param('movieId', ParseIntPipe) movieId: number,
    @Query('profileId') profileId?: string,
  ) {
    return this.service.get(req.user.userId, movieId, profileId);
  }
}
