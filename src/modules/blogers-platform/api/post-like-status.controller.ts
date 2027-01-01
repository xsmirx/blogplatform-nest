import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Param,
  Put,
  UseGuards,
} from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { JwtAuthGuard } from '../../users-account/guargs/bearer/jwt-auth.guard.js';
import { LikeStatusInputDto } from './likes/input-dto/like-status.input-dto.js';
import { ExtractUserFromRequest } from '../../users-account/decorators/extract-user-from-request.decorator.js';
import { UserContextDto } from '../../users-account/guargs/dto/user-context.dto.js';
import { UpdateLikeStatusToPostCommand } from '../application/usecases/update-like-status-to-post.usecase.js';
import { ObjectIdValidationPipe } from '../../../core/pipes/object-id-validation-pipe.service.js';

@Controller('posts/:postId/like-status')
export class PostsLikeStatusController {
  constructor(protected readonly commandBus: CommandBus) {}

  @Put()
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  async updateLikeStatus(
    @Param('postId', ObjectIdValidationPipe) postId: string,
    @Body() body: LikeStatusInputDto,
    @ExtractUserFromRequest() user: UserContextDto,
  ) {
    await this.commandBus.execute(
      new UpdateLikeStatusToPostCommand({
        userId: user.id,
        userLogin: user.login,
        parentId: postId,
        status: body.likeStatus,
      }),
    );
  }
}
