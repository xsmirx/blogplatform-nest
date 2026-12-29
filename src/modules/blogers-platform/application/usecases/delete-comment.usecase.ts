import { Command, CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { CommentsRepository } from '../../infrastucture/comments.repository.js';
import { DomainException } from '../../../../core/exceptions/domain-exception.js';
import { DomainExceptionCode } from '../../../../core/exceptions/domain-exception-codes.js';

export type DeleteCommentCommandDto = {
  commentId: string;
  userId: string;
};

export class DeleteCommentCommand extends Command<void> {
  constructor(public dto: DeleteCommentCommandDto) {
    super();
  }
}

@CommandHandler(DeleteCommentCommand)
export class DeleteCommentUseCase implements ICommandHandler<DeleteCommentCommand> {
  constructor(protected readonly commentsRepository: CommentsRepository) {}

  async execute(command: DeleteCommentCommand): Promise<void> {
    const comment = await this.commentsRepository.findById(
      command.dto.commentId,
    );
    if (!comment)
      throw new DomainException({
        code: DomainExceptionCode.NotFound,
        message: 'Comment not found',
      });
    if (!comment.isOwner(command.dto.userId)) {
      throw new DomainException({
        code: DomainExceptionCode.Forbidden,
        message: 'You are not the owner of this comment',
      });
    }
    await this.commentsRepository.delete(command.dto.commentId);
  }
}
