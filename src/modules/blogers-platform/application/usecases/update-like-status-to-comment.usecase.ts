import { Command, CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { LikesRepository } from '../../infrastucture/likes.repository.js';
import { CommentsRepository } from '../../infrastucture/comments.repository.js';
import { DomainException } from '../../../../core/exceptions/domain-exception.js';
import { DomainExceptionCode } from '../../../../core/exceptions/domain-exception-codes.js';

export type UpdateLikeStatusToCommentDto = {
  userId: string;
  userLogin: string;
  parentId: string;
  status: 'None' | 'Like' | 'Dislike';
};

export class UpdateLikeStatusToCommentCommand extends Command<void> {
  constructor(public dto: UpdateLikeStatusToCommentDto) {
    super();
  }
}

@CommandHandler(UpdateLikeStatusToCommentCommand)
export class UpdateLikeStatusToCommentUseCase implements ICommandHandler<UpdateLikeStatusToCommentCommand> {
  constructor(
    protected readonly likesRepository: LikesRepository,
    protected readonly commentsRepository: CommentsRepository,
  ) {}

  async execute(command: UpdateLikeStatusToCommentCommand): Promise<void> {
    const comment = await this.commentsRepository.findById(
      command.dto.parentId,
    );

    if (!comment) {
      throw new DomainException({
        code: DomainExceptionCode.NotFound,
        message: `Comment not found`,
      });
    }

    await this.likesRepository.setStatus({
      userId: command.dto.userId,
      userLogin: command.dto.userLogin,
      parentId: command.dto.parentId,
      status: command.dto.status,
    });

    const likesInfo = await this.likesRepository.countByParent(
      command.dto.parentId,
    );

    comment.updateLikesInfo(likesInfo.likesCount, likesInfo.dislikesCount);
    await this.commentsRepository.save(comment);
  }
}
