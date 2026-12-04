import { Type } from 'class-transformer';
import { IsInt, IsNumber, Min } from 'class-validator';

export class SaveWatchHistoryDto {
  @Type(() => Number)
  @IsInt()
  movieId!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  progress!: number;
}
