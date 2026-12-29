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
import { CreatePostForBlogInputDTO } from './posts/input-dto/create-post.input-dto.js';
import { GetPostListQueryParams } from './posts/input-dto/post-list.input-dto.js';
import { BasicAuthGuard } from '../../../core/guards/basic/basic-auth.guard.js';
import { ObjectIdValidationPipe } from '../../../core/pipes/object-id-validation-pipe.service.js';
import { GetAllPostsQuery } from '../application/queries/get-all-posts.query.js';
import { GetPostByIdQuery } from '../application/queries/get-post-by-id.query.js';
import { CreatePostCommand } from '../application/usecases/create-post.usecase.js';
import { OptionalJwtAuthGuard } from '../../users-account/guargs/bearer/optional-jwt-auth.guard.js';
import { ExtractUserIfExistsFromRequest } from '../../users-account/decorators/extract-user-from-request-if-exist.decorator.js';
import { UserContextDto } from '../../users-account/guargs/dto/user-context.dto.js';

@Controller('blogs/:blogId/posts')
export class BlogsPostsController {
  constructor(
    protected readonly queryBus: QueryBus,
    protected readonly commandBus: CommandBus,
  ) {}

  @Get()
  @UseGuards(OptionalJwtAuthGuard)
  async getPostsForBlog(
    @Param('blogId', ObjectIdValidationPipe) blogId: string,
    @Query() query: GetPostListQueryParams,
    @ExtractUserIfExistsFromRequest() user: UserContextDto | null,
  ) {
    query.blogId = blogId;
    return await this.queryBus.execute(new GetAllPostsQuery(query, user?.id));
  }

  @Post()
  @UseGuards(BasicAuthGuard)
  async createPostForBlog(
    @Param('blogId', ObjectIdValidationPipe) blogId: string,
    @Body() body: CreatePostForBlogInputDTO,
  ) {
    const { id } = await this.commandBus.execute(
      new CreatePostCommand({
        title: body.title,
        shortDescription: body.shortDescription,
        content: body.content,
        blogId,
      }),
    );
    return await this.queryBus.execute(new GetPostByIdQuery(id));
  }
}
