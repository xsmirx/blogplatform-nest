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
import { GetBlogListQueryParams } from './input-dto/blog-list.input-dto.js';
import { UpdateBlogDto } from './input-dto/update-blog.intut-dto.js';
import { CreateBlogInputDTO } from './input-dto/create-blog.input-dto.js';
import { BasicAuthGuard } from '../../../../core/guards/basic/basic-auth.guard.js';
import { ObjectIdValidationPipe } from '../../../../core/pipes/object-id-validation-pipe.service.js';
import { GetAllBlogsQuery } from '../../application/queries/get-all-blogs.query.js';
import { GetBlogByIdQuery } from '../../application/queries/get-blog-by-id.query.js';
import { CreateBlogCommand } from '../../application/usecases/create-blog.usecase.js';
import { UpdateBlogCommand } from '../../application/usecases/update-blog.usecase.js';
import { DeleteBlogCommand } from '../../application/usecases/delete-blog.usecase.js';

@Controller('blogs')
export class BlogsController {
  constructor(
    protected readonly queryBus: QueryBus,
    protected readonly commandBus: CommandBus,
  ) {}

  @Get()
  async getAllBlogs(@Query() query: GetBlogListQueryParams) {
    return await this.queryBus.execute(new GetAllBlogsQuery(query));
  }

  @Get(':id')
  async getBlog(@Param('id', ObjectIdValidationPipe) id: string) {
    return await this.queryBus.execute(new GetBlogByIdQuery(id));
  }

  @Post()
  @UseGuards(BasicAuthGuard)
  async createBlog(@Body() body: CreateBlogInputDTO) {
    const { id } = await this.commandBus.execute(
      new CreateBlogCommand({
        name: body.name,
        description: body.description,
        websiteUrl: body.websiteUrl,
      }),
    );
    return await this.queryBus.execute(new GetBlogByIdQuery(id));
  }

  @Put(':id')
  @UseGuards(BasicAuthGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  async updateBlog(
    @Param('id', ObjectIdValidationPipe) id: string,
    @Body() body: UpdateBlogDto,
  ) {
    await this.commandBus.execute(
      new UpdateBlogCommand({
        blogId: id,
        name: body.name,
        description: body.description,
        websiteUrl: body.websiteUrl,
      }),
    );
  }

  @Delete(':id')
  @UseGuards(BasicAuthGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteBlog(@Param('id', ObjectIdValidationPipe) id: string) {
    await this.commandBus.execute(new DeleteBlogCommand({ blogId: id }));
  }
}
