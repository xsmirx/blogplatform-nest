import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { GetCommentListQueryParams } from './comments/input-dto/comment-list.input-dto.js';
import { ObjectIdValidationPipe } from '../../../core/pipes/object-id-validation-pipe.service.js';
import { JwtAuthGuard } from '../../users-account/guargs/bearer/jwt-auth.guard.js';
import { CreateCommentInputDto } from './comments/input-dto/create-comment.input-dto.js';
import { GetAllCommentsQuery } from '../application/queries/get-all-comments.query.js';
import { ExtractUserFromRequest } from '../../users-account/decorators/extract-user-from-request.decorator.js';
import { UserContextDto } from '../../users-account/guargs/dto/user-context.dto.js';
import { CreateCommentCommand } from '../application/usecases/create-comment.usecase.js';
import { GetCommentByIdQuery } from '../application/queries/get-comment-by-id.query.js';
import { ExtractUserIfExistsFromRequest } from '../../users-account/decorators/extract-user-from-request-if-exist.decorator.js';
import { OptionalJwtAuthGuard } from '../../users-account/guargs/bearer/optional-jwt-auth.guard.js';

@Controller('posts/:postId/comments')
export class PostsCommentsController {
  constructor(
    protected readonly queryBus: QueryBus,
    protected readonly commandBus: CommandBus,
  ) {}

  @Get()
  @UseGuards(OptionalJwtAuthGuard)
  async getAllCommentsForPost(
    @Param('postId', ObjectIdValidationPipe) postId: string,
    @Query() query: GetCommentListQueryParams,
    @ExtractUserIfExistsFromRequest() user: UserContextDto | null,
  ) {
    query.postId = postId;
    return await this.queryBus.execute(
      new GetAllCommentsQuery(query, user?.id),
    );
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  async createComment(
    @Param('postId', ObjectIdValidationPipe) postId: string,
    @Body()
    body: CreateCommentInputDto,
    @ExtractUserFromRequest() user: UserContextDto,
  ) {
    const { id } = await this.commandBus.execute(
      new CreateCommentCommand({
        postId,
        content: body.content,
        userId: user.id,
        userLogin: user.login,
      }),
    );
    return await this.queryBus.execute(new GetCommentByIdQuery(id));
  }
}
