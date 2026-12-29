import { Command, CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { CommentsRepository } from '../../infrastucture/comments.repository.js';
import { DomainException } from '../../../../core/exceptions/domain-exception.js';
import { DomainExceptionCode } from '../../../../core/exceptions/domain-exception-codes.js';

export type UpdateCommentCommandDto = {
  userId: string;
  commentId: string;
  commentContent: string;
};

export class UpdateCommentCommand extends Command<void> {
  constructor(public dto: UpdateCommentCommandDto) {
    super();
  }
}

@CommandHandler(UpdateCommentCommand)
export class UpdateCommentUseCase implements ICommandHandler<UpdateCommentCommand> {
  constructor(protected readonly commentsRepository: CommentsRepository) {}
  async execute(command: UpdateCommentCommand): Promise<void> {
    const comment = await this.commentsRepository.findById(
      command.dto.commentId,
    );
    if (!comment) {
      throw new DomainException({
        code: DomainExceptionCode.NotFound,
        message: 'Comment not found',
      });
    }
    if (!comment.isOwner(command.dto.userId)) {
      throw new DomainException({
        code: DomainExceptionCode.Forbidden,
        message: 'You are not the owner of this comment',
      });
    }

    comment.updateContent(command.dto.commentContent);

    await this.commentsRepository.save(comment);
  }
}
