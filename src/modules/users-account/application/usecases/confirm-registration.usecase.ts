import { Command, CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { UsersRepository } from '../../infrastucture/users.repository.js';
import { DomainException } from '../../../../core/exceptions/domain-exception.js';
import { DomainExceptionCode } from '../../../../core/exceptions/domain-exception-codes.js';

export type ConfirmRegistrationCommandDto = {
  code: string;
};

export class ConfirmRegistrationCommand extends Command<void> {
  constructor(public dto: ConfirmRegistrationCommandDto) {
    super();
  }
}

@CommandHandler(ConfirmRegistrationCommand)
export class ConfirmRegistrationUseCase implements ICommandHandler<ConfirmRegistrationCommand> {
  constructor(protected readonly usersRepository: UsersRepository) {}

  async execute(command: ConfirmRegistrationCommand): Promise<void> {
    const user = await this.usersRepository.findByConfirmationCode(
      command.dto.code,
    );
    if (!user)
      throw new DomainException({
        code: DomainExceptionCode.ValidationError,
        message: 'Validation failed',
        extensions: [{ key: 'code', message: 'Code is wrong' }],
      });

    user.confirmEmail();

    await this.usersRepository.save(user);
  }
}
