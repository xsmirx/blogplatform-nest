import { Command, CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { PostsRepository } from '../../infrastucture/posts.repository.js';
import { BlogsRepository } from '../../infrastucture/blogs.repository.js';
import { DomainException } from '../../../../core/exceptions/domain-exception.js';
import { DomainExceptionCode } from '../../../../core/exceptions/domain-exception-codes.js';

export type UpdatePostCommandDto = {
  postId: string;
  title: string;
  shortDescription: string;
  content: string;
  blogId: string;
};

export class UpdatePostCommand extends Command<void> {
  constructor(public dto: UpdatePostCommandDto) {
    super();
  }
}

@CommandHandler(UpdatePostCommand)
export class UpdatePostUseCase implements ICommandHandler<UpdatePostCommand> {
  constructor(
    protected readonly postsRepository: PostsRepository,
    protected readonly blogsRepository: BlogsRepository,
  ) {}

  async execute(command: UpdatePostCommand): Promise<void> {
    const post = await this.postsRepository.findById(command.dto.postId);
    if (!post)
      throw new DomainException({
        code: DomainExceptionCode.NotFound,
        message: 'Post not found',
      });

    const blog = await this.blogsRepository.findById(command.dto.blogId);
    if (!blog)
      throw new DomainException({
        code: DomainExceptionCode.BlogNotFound,
        message: 'Blog not found',
      });

    post.update({
      title: command.dto.title,
      shortDescription: command.dto.shortDescription,
      content: command.dto.content,
      blogId: blog.id,
      blogName: blog.name,
    });

    await this.postsRepository.save(post);
  }
}
