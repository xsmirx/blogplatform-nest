import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { CreatePostInputDTO } from './input-dto/create-post.input-dto.js';
import { UpdatePostInputDTO } from './input-dto/update-post.input-dto.js';
import { GetPostListQueryParams } from './input-dto/post-list.input-dto.js';
import { ObjectIdValidationPipe } from '../../../../core/pipes/object-id-validation-pipe.service.js';
import { BasicAuthGuard } from '../../../../core/guards/basic/basic-auth.guard.js';
import { GetAllPostsQuery } from '../../application/queries/get-all-posts.query.js';
import { GetPostByIdQuery } from '../../application/queries/get-post-by-id.query.js';
import { CreatePostCommand } from '../../application/usecases/create-post.usecase.js';
import { UpdatePostCommand } from '../../application/usecases/update-post.usecase.js';
import { DeletePostCommand } from '../../application/usecases/delete-post.usecase.js';
import { DomainException } from '../../../../core/exceptions/domain-exception.js';
import { DomainExceptionCode } from '../../../../core/exceptions/domain-exception-codes.js';
import { OptionalJwtAuthGuard } from '../../../users-account/guargs/bearer/optional-jwt-auth.guard.js';
import { ExtractUserIfExistsFromRequest } from '../../../users-account/decorators/extract-user-from-request-if-exist.decorator.js';
import { UserContextDto } from '../../../users-account/guargs/dto/user-context.dto.js';

@Controller('posts')
export class PostsController {
  constructor(
    protected readonly queryBus: QueryBus,
    protected readonly commandBus: CommandBus,
  ) {}

  @Get()
  @UseGuards(OptionalJwtAuthGuard)
  async getAllPosts(
    @Query() query: GetPostListQueryParams,
    @ExtractUserIfExistsFromRequest() user: UserContextDto | null,
  ) {
    return await this.queryBus.execute(new GetAllPostsQuery(query, user?.id));
  }

  @Get(':id')
  @UseGuards(OptionalJwtAuthGuard)
  async getPost(
    @Param('id', ObjectIdValidationPipe) id: string,
    @ExtractUserIfExistsFromRequest() user: UserContextDto | null,
  ) {
    return await this.queryBus.execute(new GetPostByIdQuery(id, user?.id));
  }

  @Post()
  @UseGuards(BasicAuthGuard)
  async createPost(@Body() body: CreatePostInputDTO) {
    const { id } = await this.commandBus
      .execute(
        new CreatePostCommand({
          title: body.title,
          shortDescription: body.shortDescription,
          content: body.content,
          blogId: body.blogId,
        }),
      )
      .catch(this.mapBlogNotFoundToBadRequest);
    return await this.queryBus.execute(new GetPostByIdQuery(id));
  }

  @Put(':id')
  @UseGuards(BasicAuthGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  async updatePost(
    @Param('id', ObjectIdValidationPipe) id: string,
    @Body() body: UpdatePostInputDTO,
  ) {
    await this.commandBus
      .execute(
        new UpdatePostCommand({
          postId: id,
          title: body.title,
          shortDescription: body.shortDescription,
          content: body.content,
          blogId: body.blogId,
        }),
      )
      .catch(this.mapBlogNotFoundToBadRequest);
  }

  @Delete(':id')
  @UseGuards(BasicAuthGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  async deletePost(@Param('id', ObjectIdValidationPipe) id: string) {
    await this.commandBus.execute(new DeletePostCommand({ postId: id }));
  }

  // blogId comes from the request body here, so a missing blog is invalid input (400), not a missing resource (404)
  private mapBlogNotFoundToBadRequest(this: void, error: unknown): never {
    if (
      error instanceof DomainException &&
      error.code === DomainExceptionCode.BlogNotFound
    )
      throw new DomainException({
        code: DomainExceptionCode.BadRequest,
        message: error.message,
        extensions: [{ key: 'blogId', message: 'Blog with blogId not found' }],
      });
    throw error;
  }
}
