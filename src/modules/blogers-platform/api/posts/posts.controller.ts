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
import { CreatePostInputDTO } from './input-dto/create-post.input-dto.js';
import { UpdatePostInputDTO } from './input-dto/update-post.input-dto.js';
import { GetPostListQueryParams } from './input-dto/post-list.input-dto.js';
import { PostsService } from '../../application/posts.service.js';
import { PostsQueryRepository } from '../../infrastucture/query/posts.query-repository.js';
import { PostViewDTO } from './view-dto/post.view-dto.js';
import { ObjectIdValidationPipe } from '../../../../core/pipes/object-id-validation-pipe.service.js';
import { BasicAuthGuard } from '../../../../core/guards/basic/basic-auth.guard.js';

@Controller('posts')
export class PostsController {
  constructor(
    protected readonly postsQueryRepository: PostsQueryRepository,
    protected readonly postsService: PostsService,
  ) {}

  @Get()
  async getAllPosts(@Query() query: GetPostListQueryParams) {
    return await this.postsQueryRepository.getAll(query);
  }

  @Get(':id')
  async getPost(@Param('id', ObjectIdValidationPipe) id: string) {
    return await this.postsQueryRepository.get(id);
  }

  @Post()
  @UseGuards(BasicAuthGuard)
  async createPost(@Body() body: CreatePostInputDTO) {
    const post = await this.postsService.create(body);
    return PostViewDTO.mapToView(post);
  }

  @Put(':id')
  @UseGuards(BasicAuthGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  async updatePost(
    @Param('id', ObjectIdValidationPipe) id: string,
    @Body() body: UpdatePostInputDTO,
  ) {
    await this.postsService.update(id, body);
  }

  @Delete(':id')
  @UseGuards(BasicAuthGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  async deletePost(@Param('id', ObjectIdValidationPipe) id: string) {
    return await this.postsService.delete(id);
  }
}
