import { Command, CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { InjectModel } from '@nestjs/mongoose';
import { Like, type LikeModel } from '../../domain/like.model.js';
import { LikesRepository } from '../../infrastucture/likes.repository.js';
import { CommentsRepository } from '../../infrastucture/comments.repository.js';
import { DomainException } from '../../../../core/exceptions/domain-exception.js';
import { DomainExceptionCode } from '../../../../core/exceptions/domain-exception-codes.js';

export type UpdateLikeStatusToCommentDto = {
  userId: string;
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
    @InjectModel(Like.name) protected readonly likeModel: LikeModel,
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
      parentId: command.dto.parentId,
      status: command.dto.status,
    });

    const likesInfo = await this.likesRepository.countByParent(
      command.dto.parentId,
    );

    comment.likesInfo = likesInfo;
    await this.commentsRepository.save(comment);
  }
}
