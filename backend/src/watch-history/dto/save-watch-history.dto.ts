import { Type } from 'class-transformer';
import { IsInt, IsNotEmpty, IsNumber, IsString, Min } from 'class-validator';

export class SaveWatchHistoryDto {
  @IsString()
  @IsNotEmpty()
  userId!: string;

  @Type(() => Number)
  @IsInt()
  movieId!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  progress!: number;
}
