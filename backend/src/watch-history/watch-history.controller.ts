import {
  Controller,
  Post,
  Body,
  Get,
  Param,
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
    return this.service.save(req.user.userId, body.movieId, body.progress);
  }

  @Get('list')
  getAll(@Request() req: AuthenticatedRequest) {
    return this.service.getAll(req.user.userId);
  }

  @Get(':movieId')
  get(
    @Request() req: AuthenticatedRequest,
    @Param('movieId', ParseIntPipe) movieId: number,
  ) {
    return this.service.get(req.user.userId, movieId);
  }
}
