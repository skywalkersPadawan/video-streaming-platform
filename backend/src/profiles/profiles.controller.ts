import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Request,
  UseGuards,
} from '@nestjs/common';
import { Request as ExpressRequest } from 'express';
import { JwtAuthGuard } from '../auth/jwt.guard';
import { ProfilesService } from './profiles.service';
import { CreateProfileDto } from './dto/create-profile.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { PinDto } from './dto/pin.dto';

interface AuthenticatedRequest extends ExpressRequest {
  user: {
    userId: string;
    email: string;
  };
}

@UseGuards(JwtAuthGuard)
@Controller('profiles')
export class ProfilesController {
  constructor(private profilesService: ProfilesService) {}

  @Get()
  getProfiles(@Request() req: AuthenticatedRequest) {
    return this.profilesService.getProfiles(req.user.userId);
  }

  @Post()
  createProfile(
    @Request() req: AuthenticatedRequest,
    @Body() body: CreateProfileDto,
  ) {
    return this.profilesService.createProfile(req.user.userId, body);
  }

  @Post('pin')
  setPin(@Request() req: AuthenticatedRequest, @Body() body: PinDto) {
    return this.profilesService.setParentalPin(req.user.userId, body.pin);
  }

  @Post('verify-pin')
  verifyPin(@Request() req: AuthenticatedRequest, @Body() body: PinDto) {
    return this.profilesService.verifyParentalPin(req.user.userId, body.pin);
  }

  @Delete('pin')
  clearPin(@Request() req: AuthenticatedRequest, @Body() body: PinDto) {
    return this.profilesService.clearParentalPin(req.user.userId, body.pin);
  }

  @Patch(':id')
  updateProfile(
    @Request() req: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() body: UpdateProfileDto,
  ) {
    return this.profilesService.updateProfile(req.user.userId, id, body);
  }

  @Delete(':id')
  deleteProfile(
    @Request() req: AuthenticatedRequest,
    @Param('id') id: string,
  ) {
    return this.profilesService.deleteProfile(req.user.userId, id);
  }
}
