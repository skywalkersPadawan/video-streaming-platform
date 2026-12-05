import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsUUID } from 'class-validator';

export class MyListItemDto {
  @Type(() => Number)
  @IsInt()
  movieId!: number;

  @IsOptional()
  @IsUUID()
  profileId?: string;
}
