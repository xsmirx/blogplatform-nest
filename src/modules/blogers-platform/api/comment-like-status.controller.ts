import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Param,
  Put,
  UseGuards,
} from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { JwtAuthGuard } from '../../users-account/guargs/bearer/jwt-auth.guard.js';
import { LikeStatusInputDto } from './likes/input-dto/like-status.input-dto.js';
import { ExtractUserFromRequest } from '../../users-account/decorators/extract-user-from-request.decorator.js';
import { UserContextDto } from '../../users-account/guargs/dto/user-context.dto.js';
import { UpdateLikeStatusToCommentCommand } from '../application/usecases/update-like-status-to-comment.usecase.js';
import { ObjectIdValidationPipe } from '../../../core/pipes/object-id-validation-pipe.service.js';

@Controller('comments/:commentId/like-status')
export class CommentsLikeStatusController {
  constructor(
    protected readonly commandBus: CommandBus,
    protected readonly queryBus: QueryBus,
  ) {}

  @Put()
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  async updateLikeStatus(
    @Param('commentId', ObjectIdValidationPipe) commentId: string,
    @Body() body: LikeStatusInputDto,
    @ExtractUserFromRequest() user: UserContextDto,
  ) {
    await this.commandBus.execute(
      new UpdateLikeStatusToCommentCommand({
        userId: user.id,
        parentId: commentId,
        status: body.likeStatus,
      }),
    );
  }
}
