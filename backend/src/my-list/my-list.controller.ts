import {
  Controller,
  Post,
  Delete,
  Get,
  Body,
  Query,
  UseGuards,
  Request,
} from '@nestjs/common';
import { Request as ExpressRequest } from 'express';
import { MyListService } from './my-list.service';
import { MyListItemDto } from './dto/my-list-item.dto';
import { JwtAuthGuard } from '../auth/jwt.guard';

interface AuthenticatedRequest extends ExpressRequest {
  user: {
    userId: string;
    email: string;
  };
}

@UseGuards(JwtAuthGuard)
@Controller('my-list')
export class MyListController {
  constructor(private service: MyListService) {}

  @Post('add')
  add(@Request() req: AuthenticatedRequest, @Body() body: MyListItemDto) {
    return this.service.add(req.user.userId, body.movieId, body.profileId);
  }

  @Delete('remove')
  remove(@Request() req: AuthenticatedRequest, @Body() body: MyListItemDto) {
    return this.service.remove(req.user.userId, body.movieId, body.profileId);
  }

  @Get()
  get(
    @Request() req: AuthenticatedRequest,
    @Query('profileId') profileId?: string,
  ) {
    return this.service.get(req.user.userId, profileId);
  }
}
