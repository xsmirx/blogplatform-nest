import { Command, CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { InjectModel } from '@nestjs/mongoose';
import { Blog, type BlogModel } from '../../domain/blog.model.js';
import { BlogsRepository } from '../../infrastucture/blogs.repository.js';

export type CreateBlogCommandDto = {
  name: string;
  description: string;
  websiteUrl: string;
};

export class CreateBlogCommand extends Command<{ id: string }> {
  constructor(public dto: CreateBlogCommandDto) {
    super();
  }
}

@CommandHandler(CreateBlogCommand)
export class CreateBlogUseCase implements ICommandHandler<CreateBlogCommand> {
  constructor(
    @InjectModel(Blog.name) protected readonly BlogModel: BlogModel,
    protected readonly blogsRepository: BlogsRepository,
  ) {}

  async execute(command: CreateBlogCommand): Promise<{ id: string }> {
    const blog = this.BlogModel.createInstance({
      name: command.dto.name,
      description: command.dto.description,
      websiteUrl: command.dto.websiteUrl,
    });

    await this.blogsRepository.save(blog);

    return { id: blog.id };
  }
}
