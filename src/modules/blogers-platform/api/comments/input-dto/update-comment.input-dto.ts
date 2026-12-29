import { Transform } from 'class-transformer';
import { IsString, MaxLength, MinLength } from 'class-validator';
import { trim } from '../../../../../core/dto/helpers/trim.js';

export class UpdateCommentInputDto {
  @Transform(trim)
  @IsString()
  @MinLength(20)
  @MaxLength(300)
  content: string;
}
