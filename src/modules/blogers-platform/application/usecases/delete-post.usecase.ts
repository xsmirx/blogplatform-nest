import { Command, CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { PostsRepository } from '../../infrastucture/posts.repository.js';
import { DomainException } from '../../../../core/exceptions/domain-exception.js';
import { DomainExceptionCode } from '../../../../core/exceptions/domain-exception-codes.js';

export type DeletePostCommandDto = {
  postId: string;
};

export class DeletePostCommand extends Command<void> {
  constructor(public dto: DeletePostCommandDto) {
    super();
  }
}

@CommandHandler(DeletePostCommand)
export class DeletePostUseCase implements ICommandHandler<DeletePostCommand> {
  constructor(protected readonly postsRepository: PostsRepository) {}

  async execute(command: DeletePostCommand): Promise<void> {
    const result = await this.postsRepository.delete(command.dto.postId);
    if (!result)
      throw new DomainException({
        code: DomainExceptionCode.NotFound,
        message: 'Post not found',
      });
  }
}
