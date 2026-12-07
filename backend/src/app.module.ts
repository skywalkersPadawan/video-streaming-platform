import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import * as Joi from 'joi';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { UsersModule } from './users/users.module';
import { AuthModule } from './auth/auth.module';
import { VideosModule } from './videos/videos.module';
import { MyListModule } from './my-list/my-list.module';
import { WatchHistoryModule } from './watch-history/watch-history.module';
import { ProfilesModule } from './profiles/profiles.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
      validationSchema: Joi.object({
        DATABASE_URL: Joi.string().required(),
        JWT_SECRET: Joi.string().min(32).required(),
        CORS_ORIGIN: Joi.string().optional(),
        PORT: Joi.number().optional(),
        UPLOAD_ADMIN_EMAIL: Joi.string().email().optional(),
        MAX_VIDEOS_COUNT: Joi.number().integer().min(1).optional(),
        MAX_UPLOAD_MB: Joi.number().integer().min(1).max(500).optional(),
      }),
    }),
    PrismaModule,
    UsersModule,
    AuthModule,
    VideosModule,
    MyListModule,
    WatchHistoryModule,
    ProfilesModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
