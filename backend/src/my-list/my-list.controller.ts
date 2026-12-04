import { Controller, Post, Delete, Get, Body, Param } from '@nestjs/common';
import { MyListService } from './my-list.service';
import { MyListItemDto } from './dto/my-list-item.dto';

@Controller('my-list')
export class MyListController {
  constructor(private service: MyListService) {}

  @Post('add')
  add(@Body() body: MyListItemDto) {
    return this.service.add(body.userId, body.movieId);
  }

  @Delete('remove')
  remove(@Body() body: MyListItemDto) {
    return this.service.remove(body.userId, body.movieId);
  }

  @Get(':userId')
  get(@Param('userId') userId: string) {
    return this.service.get(userId);
  }
}
