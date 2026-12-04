import { Type } from 'class-transformer';
import { IsInt, IsNotEmpty, IsString } from 'class-validator';

export class MyListItemDto {
  @IsString()
  @IsNotEmpty()
  userId!: string;

  @Type(() => Number)
  @IsInt()
  movieId!: number;
}
