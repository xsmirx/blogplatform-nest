import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Put,
  UseGuards,
} from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { GetCommentByIdQuery } from '../../application/queries/get-comment-by-id.query.js';
import { ObjectIdValidationPipe } from '../../../../core/pipes/object-id-validation-pipe.service.js';
import { JwtAuthGuard } from '../../../users-account/guargs/bearer/jwt-auth.guard.js';
import { DeleteCommentCommand } from '../../application/usecases/delete-comment.usecase.js';
import { UpdateCommentCommand } from '../../application/usecases/update-comment.usecase.js';
import { ExtractUserFromRequest } from '../../../users-account/decorators/extract-user-from-request.decorator.js';
import { UserContextDto } from '../../../users-account/guargs/dto/user-context.dto.js';
import { UpdateCommentInputDto } from './input-dto/update-comment.input-dto.js';
import { ExtractUserIfExistsFromRequest } from '../../../users-account/decorators/extract-user-from-request-if-exist.decorator.js';
import { OptionalJwtAuthGuard } from '../../../users-account/guargs/bearer/optional-jwt-auth.guard.js';

@Controller('comments')
export class CommentsController {
  constructor(
    protected readonly queryBus: QueryBus,
    protected readonly commandBus: CommandBus,
  ) {}

  @Get(':id')
  @UseGuards(OptionalJwtAuthGuard)
  async getComment(
    @Param('id', ObjectIdValidationPipe) id: string,
    @ExtractUserIfExistsFromRequest() user: UserContextDto | null,
  ) {
    return await this.queryBus.execute(new GetCommentByIdQuery(id, user?.id));
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  async updateComment(
    @Param('id', ObjectIdValidationPipe) id: string,
    @ExtractUserFromRequest() user: UserContextDto,
    @Body() body: UpdateCommentInputDto,
  ) {
    await this.commandBus.execute(
      new UpdateCommentCommand({
        userId: user.id,
        commentId: id,
        commentContent: body.content,
      }),
    );
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteComment(
    @Param('id', ObjectIdValidationPipe) id: string,
    @ExtractUserFromRequest() user: UserContextDto,
  ) {
    await this.commandBus.execute(
      new DeleteCommentCommand({ commentId: id, userId: user.id }),
    );
  }
}
