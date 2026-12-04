import { Type } from 'class-transformer';
import { IsInt } from 'class-validator';

export class MyListItemDto {
  @Type(() => Number)
  @IsInt()
  movieId!: number;
}
