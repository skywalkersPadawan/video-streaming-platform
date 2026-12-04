import {
  Controller,
  Post,
  Body,
  Get,
  Param,
  ParseIntPipe,
} from '@nestjs/common';
import { WatchHistoryService } from './watch-history.service';
import { SaveWatchHistoryDto } from './dto/save-watch-history.dto';

@Controller('watch-history')
export class WatchHistoryController {
  constructor(private service: WatchHistoryService) {}

  @Post('save')
  save(@Body() body: SaveWatchHistoryDto) {
    return this.service.save(body.userId, body.movieId, body.progress);
  }

  @Get('list/:userId')
  getAll(@Param('userId') userId: string) {
    return this.service.getAll(userId);
  }

  @Get(':userId/:movieId')
  get(
    @Param('userId') userId: string,
    @Param('movieId', ParseIntPipe) movieId: number,
  ) {
    return this.service.get(userId, movieId);
  }
}
