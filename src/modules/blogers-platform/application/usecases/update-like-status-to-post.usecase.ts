import { Command, CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { LikesRepository } from '../../infrastucture/likes.repository.js';
import { PostsRepository } from '../../infrastucture/posts.repository.js';
import { DomainException } from '../../../../core/exceptions/domain-exception.js';
import { DomainExceptionCode } from '../../../../core/exceptions/domain-exception-codes.js';

export type UpdateLikeStatusToPostDto = {
  userId: string;
  userLogin: string;
  parentId: string;
  status: 'None' | 'Like' | 'Dislike';
};

export class UpdateLikeStatusToPostCommand extends Command<void> {
  constructor(public dto: UpdateLikeStatusToPostDto) {
    super();
  }
}

@CommandHandler(UpdateLikeStatusToPostCommand)
export class UpdateLikeStatusToPostUseCase implements ICommandHandler<UpdateLikeStatusToPostCommand> {
  constructor(
    protected readonly likesRepository: LikesRepository,
    protected readonly postsRepository: PostsRepository,
  ) {}

  async execute(command: UpdateLikeStatusToPostCommand): Promise<void> {
    const post = await this.postsRepository.findById(command.dto.parentId);

    if (!post) {
      throw new DomainException({
        code: DomainExceptionCode.NotFound,
        message: `Post not found`,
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
    const newestLikes = await this.likesRepository.getNewestLikes(
      command.dto.parentId,
    );
    post.updateLikesInfo(likesInfo.likesCount, likesInfo.dislikesCount);
    post.updateNewestLikes(newestLikes);
    await this.postsRepository.save(post);
  }
}
