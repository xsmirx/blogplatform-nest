import { Command, CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { InjectModel } from '@nestjs/mongoose';
import { Comment, type CommentModel } from '../../domain/comment.model.js';
import { PostsRepository } from '../../infrastucture/posts.repository.js';
import { DomainException } from '../../../../core/exceptions/domain-exception.js';
import { DomainExceptionCode } from '../../../../core/exceptions/domain-exception-codes.js';
import { CommentsRepository } from '../../infrastucture/comments.repository.js';

export type CreateCommentCommandDto = {
  content: string;
  postId: string;
  userId: string;
  userLogin: string;
};

export class CreateCommentCommand extends Command<{ id: string }> {
  constructor(public dto: CreateCommentCommandDto) {
    super();
  }
}

@CommandHandler(CreateCommentCommand)
export class CreateCommentUseCase implements ICommandHandler<CreateCommentCommand> {
  constructor(
    @InjectModel(Comment.name) protected readonly commentModel: CommentModel,
    protected readonly commentRepository: CommentsRepository,
    protected readonly postsRepository: PostsRepository,
  ) {}
  async execute(command: CreateCommentCommand): Promise<{ id: string }> {
    const post = await this.postsRepository.findById(command.dto.postId);
    if (!post) {
      throw new DomainException({
        code: DomainExceptionCode.NotFound,
        message: 'Post not found',
      });
    }

    const comment = this.commentModel.createInstance({
      content: command.dto.content,
      postId: command.dto.postId,
      userId: command.dto.userId,
      userLogin: command.dto.userLogin,
    });

    await this.commentRepository.save(comment);

    return { id: comment.id };
  }
}
