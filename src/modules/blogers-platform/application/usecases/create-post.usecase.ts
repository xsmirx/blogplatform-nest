import { Command, CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { InjectModel } from '@nestjs/mongoose';
import { Post, type PostModel } from '../../domain/post.model.js';
import { PostsRepository } from '../../infrastucture/posts.repository.js';
import { BlogsRepository } from '../../infrastucture/blogs.repository.js';
import { DomainException } from '../../../../core/exceptions/domain-exception.js';
import { DomainExceptionCode } from '../../../../core/exceptions/domain-exception-codes.js';

export type CreatePostCommandDto = {
  title: string;
  shortDescription: string;
  content: string;
  blogId: string;
};

export class CreatePostCommand extends Command<{ id: string }> {
  constructor(public dto: CreatePostCommandDto) {
    super();
  }
}

@CommandHandler(CreatePostCommand)
export class CreatePostUseCase implements ICommandHandler<CreatePostCommand> {
  constructor(
    @InjectModel(Post.name) protected readonly PostModel: PostModel,
    protected readonly postsRepository: PostsRepository,
    protected readonly blogsRepository: BlogsRepository,
  ) {}

  async execute(command: CreatePostCommand): Promise<{ id: string }> {
    const blog = await this.blogsRepository.findById(command.dto.blogId);
    if (!blog)
      throw new DomainException({
        code: DomainExceptionCode.BadRequest,
        message: 'Blog not found',
        extensions: [{ key: 'blogId', message: 'Blog with blogId not found' }],
      });

    const post = this.PostModel.creeateInstance({
      title: command.dto.title,
      shortDescription: command.dto.shortDescription,
      content: command.dto.content,
      blogId: command.dto.blogId,
      blogName: blog.name,
    });

    await this.postsRepository.save(post);

    return { id: post.id };
  }
}
