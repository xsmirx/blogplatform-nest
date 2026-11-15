import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { CommentsQueryRepository } from '../infrastucture/query/comments.query-repository.js';
import { GetCommentListQueryParams } from './comments/input-dto/comment-list.input-dto.js';
import { ObjectIdValidationPipe } from '../../../core/pipes/object-id-validation-pipe.service.js';
import { JwtAuthGuard } from '../../users-account/guargs/bearer/jwt-auth.guard.js';
import { CreateCommentInputDto } from './posts/input-dto/create-comment.input-dto.js';

@Controller('posts/:postId/comments')
export class PostsCommentsController {
  constructor(
    protected readonly commentsQueryRepository: CommentsQueryRepository,
  ) {}

  @Get()
  async getAllCommentsForPost(
    @Param('postId', ObjectIdValidationPipe) postId: string,
    @Query() query: GetCommentListQueryParams,
  ) {
    query.postId = postId;
    return await this.commentsQueryRepository.getAll(query);
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  async createComment(@Body() body: CreateCommentInputDto) {}
}
