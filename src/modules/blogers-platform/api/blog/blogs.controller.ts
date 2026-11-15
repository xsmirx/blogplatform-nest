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
import { GetBlogListQueryParams } from './input-dto/blog-list.input-dto.js';
import { UpdateBlogDto } from './input-dto/update-blog.intut-dto.js';
import { BlogsQueryRepository } from '../../infrastucture/query/blogs.query-repository.js';
import { BlogsService } from '../../application/blogs.service.js';
import { CreateBlogInputDTO } from './input-dto/create-blog.input-dto.js';
import { BlogViewDTO } from './view-dto/blog.view-dto.js';
import { BasicAuthGuard } from '../../../../core/guards/basic/basic-auth.guard.js';
import { ObjectIdValidationPipe } from '../../../../core/pipes/object-id-validation-pipe.service.js';

@Controller('blogs')
export class BlogsController {
  constructor(
    protected readonly blogsQueryRepository: BlogsQueryRepository,
    protected readonly blogsService: BlogsService,
  ) {}

  @Get()
  async getAllBlogs(@Query() query: GetBlogListQueryParams) {
    return await this.blogsQueryRepository.getAll(query);
  }

  @Get(':id')
  async getBlog(@Param('id', ObjectIdValidationPipe) id: string) {
    return await this.blogsQueryRepository.get(id);
  }

  @Post()
  @UseGuards(BasicAuthGuard)
  async createBlog(@Body() body: CreateBlogInputDTO) {
    const blog = await this.blogsService.create(body);
    return BlogViewDTO.mapToView(blog);
  }

  @Put(':id')
  @UseGuards(BasicAuthGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  async updateBlog(
    @Param('id', ObjectIdValidationPipe) id: string,
    @Body() body: UpdateBlogDto,
  ) {
    return await this.blogsService.update(id, body);
  }

  @Delete(':id')
  @UseGuards(BasicAuthGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteBlog(@Param('id', ObjectIdValidationPipe) id: string) {
    return await this.blogsService.delete(id);
  }
}
